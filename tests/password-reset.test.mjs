import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash, createHmac} from 'node:crypto';
import {registerHooks} from 'node:module';

const sha256 = value => createHash('sha256').update(value).digest('hex');
const hmac = (secret, message) => createHmac('sha256', secret).update(message).digest('hex');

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
  // Two ceilings per address actually mailed: the caller's own allowance for
  // that inbox, then the inbox's shared allowance, both on the canonical key.
  // RATE_LIMIT_PEPPER is set here, so the caller bucket is keyed on the HMAC of
  // the IP rather than its bare digest.
  const ipHash = hmac('rate-pepper', 'password-reset-ip:192.0.2.9');
  const mailed = ['verified.student@example.com','verified.staff@example.com','verified.student@example.com','signup.only@example.com'];
  // Shared inbox bucket first, then the caller's own: the shared one is the
  // only one a third party can exhaust, so a refusal there must not cost the
  // caller its private allowance.
  assert.deepEqual(
    rpcCalls.filter(([name])=>name==='consume_reset_destination_limit').map(([,args])=>args.p_destination_hash),
    mailed.flatMap(address => [sha256(address), sha256(`password-reset-dest-caller:${ipHash}:${address}`)])
  );
  assert.deepEqual(
    rpcCalls.filter(([name])=>name==='consume_reset_destination_limit').map(([,args])=>args.p_max),
    mailed.flatMap(()=>[20,5])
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

test('one inbox is one budget however it is spelled, at any provider', async t => {
  let handler;
  const ceilingCalls = [], deliveries = [];
  const accounts = new Map([
    ['victim-1', {auth_email:'ug21cs2001@gsuconnect.app',owner_id:'owner-1',recovery_email:'A.B+promo@GoogleMail.com'}],
    ['victim-2', {auth_email:'ug21cs2002@gsuconnect.app',owner_id:'owner-2',recovery_email:'ab@gmail.com'}],
    ['victim-3', {auth_email:'ug21cs2003@gsuconnect.app',owner_id:'owner-3',recovery_email:'AB+Trial@Example.invalid'}],
    // A +tag at a non-Google provider: same inbox, same budget.
    ['victim-4', {auth_email:'ug21cs2004@gsuconnect.app',owner_id:'owner-4',recovery_email:'victim+y@Yahoo.com'}],
    ['victim-5', {auth_email:'ug21cs2005@gsuconnect.app',owner_id:'owner-5',recovery_email:'victim@yahoo.com'}],
  ]);
  const api = {
    async rpc(name,args) {
      if (name === 'consume_password_reset_rate_limit') return {data:true,error:null};
      if (name === 'consume_reset_destination_limit') { ceilingCalls.push(args); return {data:true,error:null}; }
      if (name === 'resolve_password_reset_account') {
        const account = accounts.get(args.identifier);
        return {data:account ? [account] : [],error:null};
      }
      throw Error(`Unexpected RPC ${name}`);
    },
    auth:{admin:{async generateLink(){return {data:{properties:{hashed_token:'alias-token'}},error:null};}}},
    from(table){ throw Error(`Password reset must not query public table ${table}`); },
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
      deliveries.push(JSON.parse(options.body).to[0].email);
      return new Response('',{status:202});
    }
    throw Error(`Unexpected fetch ${url}`);
  });
  await import(`${new URL('../supabase/functions/password-reset/index.ts', import.meta.url).href}?alias-collapse`);

  const send = async identifier => {
    const response = await handler(new Request('https://app.example/reset',{
      method:'POST',headers:{origin:'https://app.example','x-forwarded-for':'192.0.2.9'},
      body:JSON.stringify({identifier,captchaToken:'valid-token'})
    }));
    assert.equal(response.status,200,identifier);
    assert.deepEqual(await response.json(),{ok:true},identifier);
  };
  for (const identifier of ['victim-1','victim-2','victim-3','victim-4','victim-5']) await send(identifier);

  const ipHash = hmac('rate-pepper', 'password-reset-ip:192.0.2.9');
  const budgetsFor = address => [sha256(address), sha256(`password-reset-dest-caller:${ipHash}:${address}`)];
  const hashesAt = (index) => ceilingCalls.slice(index, index + 2).map(call=>call.p_destination_hash);

  // Every gmail.com/googlemail.com spelling of one inbox (case, dots, +tag,
  // googlemail.com) lands on the same two rows.
  assert.deepEqual(hashesAt(0), budgetsFor('ab@gmail.com'));
  assert.deepEqual(hashesAt(2), budgetsFor('ab@gmail.com'));
  // A +tag at another provider is the same inbox too: it is a flood key, not an
  // identity, and Yahoo/Outlook/iCloud/Proton all deliver +tags to the box.
  assert.deepEqual(hashesAt(4), budgetsFor('ab@example.invalid'));
  assert.deepEqual(hashesAt(6), budgetsFor('victim@yahoo.com'));
  assert.deepEqual(hashesAt(8), budgetsFor('victim@yahoo.com'));
  assert.deepEqual(deliveries, [
    'A.B+promo@GoogleMail.com','ab@gmail.com','AB+Trial@Example.invalid','victim+y@Yahoo.com','victim@yahoo.com'
  ]);
});

test('a third party spending its whole per-caller budget cannot stop the owner getting a link', async t => {
  let handler;
  const spent = new Map(), deliveries = [];
  const api = {
    async rpc(name,args) {
      if (name === 'consume_password_reset_rate_limit') return {data:true,error:null};
      if (name === 'resolve_password_reset_account') {
        return {data:[{auth_email:'ug21cs2010@gsuconnect.app',owner_id:'owner-victim',recovery_email:'victim@gmail.com'}],error:null};
      }
      if (name === 'consume_reset_destination_limit') {
        // The real ledger's contract: one row per key, refused past p_max.
        const used = (spent.get(args.p_destination_hash) ?? 0) + 1;
        spent.set(args.p_destination_hash, used);
        return {data: used <= args.p_max, error:null};
      }
      throw Error(`Unexpected RPC ${name}`);
    },
    auth:{admin:{async generateLink(){return {data:{properties:{hashed_token:'victim-token'}},error:null};}}},
    from(table){ throw Error(`Password reset must not query public table ${table}`); },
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
      deliveries.push(JSON.parse(options.body).to[0].email);
      return new Response('',{status:202});
    }
    throw Error(`Unexpected fetch ${url}`);
  });
  await import(`${new URL('../supabase/functions/password-reset/index.ts', import.meta.url).href}?denial-of-recovery`);

  const send = async ip => {
    const response = await handler(new Request('https://app.example/reset',{
      method:'POST',headers:{origin:'https://app.example','x-forwarded-for':ip},
      body:JSON.stringify({identifier:'UG21/CS/2010',captchaToken:'valid-token'})
    }));
    // Identical answer whether a link was sent or the request was dropped.
    assert.equal(response.status,200);
    assert.deepEqual(await response.json(),{ok:true});
  };

  // A stranger who knows the matric number, from one IP, burns its allowance.
  for (let attempt = 1; attempt <= 6; attempt += 1) await send('203.0.113.7');
  assert.equal(deliveries.length, 5);
  const total = sha256('victim@gmail.com');
  const attackerRow = sha256(`password-reset-dest-caller:${hmac('rate-pepper','password-reset-ip:203.0.113.7')}:victim@gmail.com`);
  const ownerRow = sha256(`password-reset-dest-caller:${hmac('rate-pepper','password-reset-ip:198.51.100.4')}:victim@gmail.com`);
  assert.equal(spent.get(attackerRow), 6, "the attacker's own row absorbed the refusal");
  assert.equal(spent.get(ownerRow), undefined, 'the owner has spent nothing yet');

  // The owner's own connection has its own untouched allowance.
  await send('198.51.100.4');
  assert.equal(deliveries.length, 6);
  assert.equal(deliveries.at(-1), 'victim@gmail.com');
  assert.equal(spent.get(ownerRow), 1);
  assert.equal(spent.get(total), 7);
});

test("a refused shared ceiling does not spend the caller's own allowance", async t => {
  let handler;
  const spent = new Map(), deliveries = [];
  const api = {
    async rpc(name,args) {
      if (name === 'consume_password_reset_rate_limit') return {data:true,error:null};
      if (name === 'resolve_password_reset_account') {
        return {data:[{auth_email:'ug21cs2020@gsuconnect.app',owner_id:'owner-blocked',recovery_email:'blocked@outlook.com'}],error:null};
      }
      if (name === 'consume_reset_destination_limit') {
        const used = (spent.get(args.p_destination_hash) ?? 0) + 1;
        spent.set(args.p_destination_hash, used);
        return {data: used <= args.p_max, error:null};
      }
      throw Error(`Unexpected RPC ${name}`);
    },
    auth:{admin:{async generateLink(){return {data:{properties:{hashed_token:'blocked-token'}},error:null};}}},
    from(table){ throw Error(`Password reset must not query public table ${table}`); },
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
      deliveries.push(JSON.parse(options.body).to[0].email);
      return new Response('',{status:202});
    }
    throw Error(`Unexpected fetch ${url}`);
  });
  await import(`${new URL('../supabase/functions/password-reset/index.ts', import.meta.url).href}?shared-ceiling`);

  const send = async () => {
    const response = await handler(new Request('https://app.example/reset',{
      method:'POST',headers:{origin:'https://app.example','x-forwarded-for':'198.51.100.9'},
      body:JSON.stringify({identifier:'UG21/CS/2020',captchaToken:'valid-token'})
    }));
    assert.equal(response.status,200);
    assert.deepEqual(await response.json(),{ok:true});
  };

  const total = sha256('blocked@outlook.com');
  const ownerRow = sha256(`password-reset-dest-caller:${hmac('rate-pepper','password-reset-ip:198.51.100.9')}:blocked@outlook.com`);

  // Somebody else has already spent this inbox's shared 20 for today.
  spent.set(total, 20);
  for (let attempt = 1; attempt <= 3; attempt += 1) await send();
  assert.equal(deliveries.length, 0, 'nothing is sent while the shared ceiling refuses');
  assert.equal(spent.get(ownerRow), undefined, "a refused request must not consume the owner's own five");

  // The shared window rolls over: the owner's first attempt goes through and
  // spends exactly one of their own five.
  spent.set(total, 0);
  await send();
  assert.equal(deliveries.length, 1);
  assert.equal(deliveries.at(-1), 'blocked@outlook.com');
  assert.equal(spent.get(ownerRow), 1);
});
