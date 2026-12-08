import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';

const sha256 = value => createHash('sha256').update(value).digest('hex');

test('missing and bogus Turnstile tokens return after the floor without spending reset quota or looking up accounts', async t => {
  let handler;
  const rpcCalls = [], lookups = [], envReads = [];
  const api = {
    rpc(name) { rpcCalls.push(name); return {data:true}; },
    from(table) { lookups.push(table); throw Error('Unexpected lookup'); },
  };
  t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
    return Response.json({success:false});
  });
  // Run the real Edge handler in Node, substituting only Deno and the JSR client.
  globalThis.resetTestClient = api;
  globalThis.Deno = {serve(fn){ handler = fn; }, env:{get(name){envReads.push(name);return 'fixture';}}};
  const hooks = registerHooks({resolve(specifier, context, next) {
    if (specifier === 'jsr:@supabase/supabase-js@2') return {url:'data:text/javascript,export const createClient=()=>globalThis.resetTestClient;',shortCircuit:true};
    return next(specifier,context);
  }});
  t.after(()=>{hooks.deregister();delete globalThis.Deno;delete globalThis.resetTestClient;});
  await import(new URL('../supabase/functions/password-reset/index.ts', import.meta.url).href);
  for (const captchaToken of ['bogus', undefined]) {
    const start = Date.now();
    const response = await handler(new Request('https://example.invalid/reset',{method:'POST',
      headers:{'x-forwarded-for':'192.0.2.1'},body:JSON.stringify({identifier:'qa@example.invalid',captchaToken})}));
    // A failed security check is its own answer (403 captcha_failed), decided
    // before any account lookup, so it can never be read as "account exists".
    assert.equal(response.status,403);
    assert.deepEqual(await response.json(),{error:'Security check failed, refresh and try again.',code:'captcha_failed'});
    assert.ok(Date.now()-start >= 350);
  }
  assert.equal(fetch.mock.callCount(),1);
  assert.deepEqual(rpcCalls,[]);
  assert.deepEqual(lookups,[]);
  // One allowlist read per request for CORS at the boundary, then the Turnstile
  // secret from the handler itself. Nothing else is touched before the decision.
  assert.deepEqual(envReads,['ALLOWED_APP_ORIGINS','TURNSTILE_SECRET_KEY','ALLOWED_APP_ORIGINS','TURNSTILE_SECRET_KEY']);
});

test('reset resolves matric, staff ID or email, falls back to the sign-up address, and keeps one generic account outcome', async t => {
  let handler;
  const rpcCalls = [], generated = [], deliveries = [];
  const accounts = new Map([
    ['UG21/CS/1001', {auth_email:'ug21cs1001@gsuconnect.app',owner_id:'owner-student',recovery_email:'verified.student@example.com'}],
    ['GSU/STF/1042', {auth_email:'gsustf1042@gsuconnect.app',owner_id:'owner-staff',recovery_email:'verified.staff@example.com'}],
    ['verified@example.com', {auth_email:'ug21cs1001@gsuconnect.app',owner_id:'owner-student',recovery_email:'verified.student@example.com'}],
    // No verified inbox: the resolver falls back to the sign-up address.
    ['UG21/CS/1002', {auth_email:'ug21cs1002@gsuconnect.app',owner_id:'owner-pending',recovery_email:'signup.only@example.com'}],
    // A synthetic destination is never mailed, even if an RPC returns one.
    ['UG21/CS/1003', {auth_email:'ug21cs1003@gsuconnect.app',owner_id:'owner-internal',recovery_email:'ug21cs1003@gsuconnect.app'}],
  ]);
  const api = {
    async rpc(name,args) {
      rpcCalls.push([name,args]);
      if (name === 'consume_password_reset_rate_limit') return {data:true,error:null};
      if (name === 'consume_reset_destination_limit') return {data:true,error:null};
      if (name === 'resolve_password_reset_account') {
        const account = accounts.get(args.identifier);
        return {data:account ? [account] : [],error:null};
      }
      throw Error(`Unexpected RPC ${name}`);
    },
    auth:{admin:{async generateLink(input){
      generated.push(input);
      return {data:{properties:{hashed_token:`token-${generated.length}`}},error:null};
    }}},
    from(table) { throw Error(`Password reset must not query public table ${table}`); },
  };
  globalThis.resetTestClient = api;
  globalThis.Deno = {
    serve(fn){ handler = fn; },
    env:{get(name){
      return ({
        ALLOWED_APP_ORIGINS:'https://app.example',
        APP_URL:'https://app.example',
        TURNSTILE_SECRET_KEY:'turnstile-secret',
        RATE_LIMIT_PEPPER:'rate-pepper',
        SUPABASE_URL:'https://project.supabase.co',
        SUPABASE_SERVICE_ROLE_KEY:'service-role',
        BREVO_API_KEY:'brevo-key',
        BREVO_SENDER_EMAIL:'sender@example.com',
      })[name];
    }},
  };
  const hooks = registerHooks({resolve(specifier, context, next) {
    if (specifier === 'jsr:@supabase/supabase-js@2') return {url:'data:text/javascript,export const createClient=()=>globalThis.resetTestClient;',shortCircuit:true};
    return next(specifier,context);
  }});
  t.after(()=>{hooks.deregister();delete globalThis.Deno;delete globalThis.resetTestClient;});
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') return Response.json({success:true});
    if (url === 'https://api.brevo.com/v3/smtp/email') {
      deliveries.push(JSON.parse(options.body));
      return new Response('',{status:202});
    }
    throw Error(`Unexpected fetch ${url}`);
  });
  await import(`${new URL('../supabase/functions/password-reset/index.ts', import.meta.url).href}?resolution`);

  const submit = async identifier => {
    const response = await handler(new Request('https://app.example/reset',{
      method:'POST',headers:{origin:'https://app.example','x-forwarded-for':'192.0.2.9'},
      body:JSON.stringify({identifier,captchaToken:'valid-token'})
    }));
    assert.equal(response.status,200,identifier);
    assert.deepEqual(await response.json(),{ok:true},identifier);
  };

  for (const identifier of ['UG21/CS/1001','GSU/STF/1042','verified@example.com','unverified@example.com','unknown@example.com','08031234567','UG21/CS/1002','UG21/CS/1003']) {
    await submit(identifier);
  }

  assert.deepEqual(
    rpcCalls.filter(([name])=>name==='resolve_password_reset_account').map(([,args])=>args.identifier),
    ['UG21/CS/1001','GSU/STF/1042','verified@example.com','unverified@example.com','unknown@example.com','08031234567','UG21/CS/1002','UG21/CS/1003']
  );
  // 1003 resolves to a synthetic login address, so it stops before any link is
  // minted and before the destination ledger is charged.
  assert.deepEqual(generated.map(item=>item.email),[
    'ug21cs1001@gsuconnect.app','gsustf1042@gsuconnect.app','ug21cs1001@gsuconnect.app','ug21cs1002@gsuconnect.app'
  ]);
  assert.deepEqual(deliveries.map(item=>item.to[0].email),[
    'verified.student@example.com','verified.staff@example.com','verified.student@example.com','signup.only@example.com'
  ]);
  // One ceiling call per address actually mailed, keyed on the normalised hash.
  assert.deepEqual(
    rpcCalls.filter(([name])=>name==='consume_reset_destination_limit').map(([,args])=>args.p_destination_hash),
    ['verified.student@example.com','verified.staff@example.com','verified.student@example.com','signup.only@example.com'].map(sha256)
  );
  assert.equal(rpcCalls.filter(([name])=>name==='consume_password_reset_rate_limit').length,8);
});

test('a destination over its ceiling answers exactly like a send, and mails nothing', async t => {
  let handler;
  const rpcCalls = [], generated = [], deliveries = [];
  const api = {
    async rpc(name,args) {
      rpcCalls.push([name,args]);
      if (name === 'consume_password_reset_rate_limit') return {data:true,error:null};
      if (name === 'resolve_password_reset_account') {
        return {data:[{auth_email:'ug21cs1009@gsuconnect.app',owner_id:'owner-pending',recovery_email:'target@example.com'}],error:null};
      }
      if (name === 'consume_reset_destination_limit') return {data:false,error:null};
      throw Error(`Unexpected RPC ${name}`);
    },
    auth:{admin:{async generateLink(input){
      generated.push(input);
      return {data:{properties:{hashed_token:'t'}},error:null};
    }}},
    from(table) { throw Error(`Password reset must not query public table ${table}`); },
  };
  globalThis.resetTestClient = api;
  globalThis.Deno = {
    serve(fn){ handler = fn; },
    env:{get(name){
      return ({
        ALLOWED_APP_ORIGINS:'https://app.example',
        APP_URL:'https://app.example',
        TURNSTILE_SECRET_KEY:'turnstile-secret',
        RATE_LIMIT_PEPPER:'rate-pepper',
        SUPABASE_URL:'https://project.supabase.co',
        SUPABASE_SERVICE_ROLE_KEY:'service-role',
        BREVO_API_KEY:'brevo-key',
        BREVO_SENDER_EMAIL:'sender@example.com',
      })[name];
    }},
  };
  const hooks = registerHooks({resolve(specifier, context, next) {
    if (specifier === 'jsr:@supabase/supabase-js@2') return {url:'data:text/javascript,export const createClient=()=>globalThis.resetTestClient;',shortCircuit:true};
    return next(specifier,context);
  }});
  t.after(()=>{hooks.deregister();delete globalThis.Deno;delete globalThis.resetTestClient;});
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') return Response.json({success:true});
    if (url === 'https://api.brevo.com/v3/smtp/email') {
      deliveries.push(JSON.parse(options.body));
      return new Response('',{status:202});
    }
    throw Error(`Unexpected fetch ${url}`);
  });
  await import(`${new URL('../supabase/functions/password-reset/index.ts', import.meta.url).href}?destination-cap`);

  const response = await handler(new Request('https://app.example/reset',{
    method:'POST',headers:{origin:'https://app.example','x-forwarded-for':'192.0.2.11'},
    body:JSON.stringify({identifier:'UG21/CS/1009',captchaToken:'valid-token'})
  }));
  assert.equal(response.status,200);
  assert.deepEqual(await response.json(),{ok:true});
  // No link is minted for a request we are not going to send.
  assert.deepEqual(generated,[]);
  assert.deepEqual(deliveries,[]);
  assert.deepEqual(
    rpcCalls.map(([name])=>name),
    ['consume_password_reset_rate_limit','resolve_password_reset_account','consume_reset_destination_limit']
  );
});
