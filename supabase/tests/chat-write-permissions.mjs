// Disposable PGlite regression test for 20261319_chat_write_permissions.sql.
//
// Replays the migration chain up to 20261318, verifies the pre-fix staff rename
// path, applies 20261319, then checks the chat write rules and normal actions.
// Does not contact Supabase.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { replayChain, repoRoot } from './chain/run-chain.mjs';
import path from 'node:path';

const migration = readFileSync(
  path.join(repoRoot, 'supabase', 'migrations', '20261319_chat_write_permissions.sql'),
  'utf8'
);

const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const owner = id(1);
const member = id(2);
const member2 = id(3);
const invited = id(4);
const outsider = id(5);
const privileged = id(6);
const pending = id(7);
const expired = id(8);
const admin = id(9);
const decliner = id(10);
const adminAdded = id(11);
const session = (n) => id(n + 100);

const chat = id(20);
const tempOwnerChat = id(21);
const tempAdminChat = id(22);
const invite1 = id(31);
const invite2 = id(32);
const invite3 = id(33);
const invite4 = id(34);
const msg1 = id(41);
const msg2 = id(42);

const { db } = await replayChain({ stopAfter: '20261318_saved_posts_reactions_mutes.sql' });
const q = (sql, args = []) => db.query(sql, args);
const denied = async (sql, args, pattern) => {
  await assert.rejects(q(sql, args), pattern);
};
const asUser = async (uid, extra = {}) => {
  await db.exec('reset role');
  const n = Number(uid.slice(-12));
  await q(
    `select set_config('request.jwt.claims',$1,false)`,
    [JSON.stringify({ sub: uid, role: 'authenticated', session_id: session(n), ...extra })]
  );
  await db.exec('set role authenticated');
};
const asPostgres = async () => {
  await db.exec('reset role');
  await q(`select set_config('request.jwt.claims','{}',false)`);
};
const policy = async (table, name) => {
  const { rows } = await q(
    `select policyname, permissive, cmd, qual, with_check
       from pg_policies where schemaname='public' and tablename=$1 and policyname=$2`,
    [table, name]
  );
  return rows[0];
};

// The helper above derives the session from the numeric suffix used by id().
try {
  await asPostgres();
  await q("insert into public.app_settings(key,value) values ('policy_version','2026-12-01') on conflict(key) do update set value=excluded.value");
  for (const [uid, role, status, expires] of [
    [owner, 'student', 'approved', null],
    [member, 'student', 'approved', null],
    [member2, 'student', 'approved', null],
    [invited, 'student', 'approved', null],
    [outsider, 'student', 'approved', null],
    [privileged, 'class_rep', 'approved', null],
    [pending, 'student', 'pending', null],
    [expired, 'student', 'approved', "now() - interval '1 day'"],
    [admin, 'admin', 'approved', null],
    [decliner, 'student', 'approved', null],
    [adminAdded, 'student', 'approved', null],
  ]) {
    const n = Number(uid.slice(-12));
    await q(
      `insert into auth.users(id,email,raw_user_meta_data)
       values ($1,$2,$3)`,
      [
        uid,
        `chat-write-${n}@example.invalid`,
        JSON.stringify({
          full_name: `Synthetic ${n}`,
          recovery_email: `chat-write-${n}@example.invalid`,
          age_confirmed: true,
          terms_accepted: true,
          policy_version: '2026-12-01',
        }),
      ]
    );
    await q(
      `update public.profiles
          set role=$2, status=$3, department=null, level=null, grad_year=null,
              expires_at = ${expires ?? 'null'}
        where id=$1`,
      [uid, role, status]
    );
    await q('insert into auth.sessions(id,user_id) values ($1,$2)', [session(n), uid]);
  }

  // Seed a private custom group with owner, member, member2 and a privileged
  // (class_rep) member. The creator is added by the existing chat trigger.
  await asUser(owner);
  await q(
    `insert into public.chats(id,name,created_by,is_group,group_type,last_message)
     values ($1,'Study group',$2,true,'custom','Study group')`,
    [chat, owner]
  );
  await asPostgres();
  await q(
    `insert into public.chat_members(chat_id,user_id)
     values ($1,$2),($1,$3),($1,$4),($1,$5)`,
    [chat, member, member2, privileged, expired]
  );

  // 0. Before the fix, a privileged non-owner member could rename the chat.
  await asUser(privileged);
  let rows = (await q(
    `update public.chats set name='Renamed by staff' where id=$1 returning id`,
    [chat]
  )).rows;
  assert.equal(rows.length, 1, 'pre-fix: privileged non-owner can rename a chat');

  // Apply the migration under test.
  await asPostgres();
  await db.exec(migration);

  // Policy shape: the approval gate is restrictive on all four tables, and
  // write policies are present with narrow predicates.
  for (const table of ['chats', 'chat_members', 'chat_invites', 'messages']) {
    const gate = await policy(table, 'workspace_gate');
    assert.equal(gate?.permissive, 'RESTRICTIVE', `${table}: workspace_gate must be restrictive`);
    assert.match(gate.with_check, /is_approved/i, `${table}: approval gate must check is_approved`);
  }
  assert.match((await policy('chats', 'chats delete')).qual, /created_by/i);
  assert.match((await policy('chats', 'chats delete')).qual, /is_admin/i);
  assert.match((await policy('chat_members', 'members remove')).qual, /user_id/i);
  assert.match((await policy('chat_invites', 'group creator sends invites')).with_check, /can_invite_to_chat/i);
  assert.match((await policy('chat_invites', 'chat owner cancels invites')).qual, /is_chat_owner/i);
  assert.match((await policy('messages', 'messages update')).qual, /sender_id/i);
  assert.match((await policy('messages', 'messages delete')).qual, /sender_id/i);
  const tableGrants = (await q(
    `select has_table_privilege('authenticated','public.chat_invites','SELECT') as s,
            has_table_privilege('authenticated','public.chat_invites','INSERT') as i,
            has_table_privilege('authenticated','public.chat_invites','UPDATE') as u,
            has_table_privilege('authenticated','public.chat_invites','DELETE') as d,
            has_table_privilege('authenticated','public.chat_invites','TRUNCATE') as t,
            has_table_privilege('anon','public.chat_invites','UPDATE') as anon_u`
  )).rows[0];
  // UPDATE stays for the client's upsert; the UPDATE cases below show RLS refusing.
  assert.deepEqual(tableGrants, { s: true, i: true, u: true, d: true, t: false, anon_u: false });

  // 1. Owner normal actions: rename, send, edit, delete own message; non-owner
  //    member cannot rename or delete the chat; privileged non-owner rename is
  //    blocked but staff metadata/pin updates still pass.
  await asUser(owner);
  rows = (await q(
    `update public.chats set name='Study group v2' where id=$1 returning id`,
    [chat]
  )).rows;
  assert.equal(rows.length, 1, 'owner can rename the chat');

  await asUser(member);
  rows = (await q(
    `update public.chats set name='Member rename' where id=$1 returning id`,
    [chat]
  )).rows;
  assert.equal(rows.length, 0, 'non-owner member cannot rename the chat');
  rows = (await q(`delete from public.chats where id=$1 returning id`, [chat])).rows;
  assert.equal(rows.length, 0, 'non-owner member cannot delete the chat');

  await asUser(privileged);
  await denied(
    `update public.chats set name='Staff rename' where id=$1`,
    [chat],
    /Only the group owner can rename/
  );
  rows = (await q(
    `update public.chats set last_message='Moderator preview' where id=$1 returning id`,
    [chat]
  )).rows;
  assert.equal(rows.length, 1, 'privileged member can still update chat metadata');

  // Owner message insert and edit path.
  await asUser(owner);
  await q(
    `insert into public.messages(id,chat_id,sender_id,content)
     values ($1,$2,$3,'Owner message')`,
    [msg1, chat, owner]
  );
  rows = (await q(
    `update public.messages set content='Owner edited', is_edited=true
      where id=$1 returning id`,
    [msg1]
  )).rows;
  assert.equal(rows.length, 1, 'sender can edit own message');
  await q('select public.delete_message_for_everyone($1)', [msg1]);
  assert.equal((await q('select is_deleted from public.messages where id=$1', [msg1])).rows[0].is_deleted, true);

  // 2. Invites: owner creates, non-owner cannot; invitee accepts; only the
  //    invited user can decline; owner cancels a pending invite.
  await asUser(owner);
  await q(
    `insert into public.chat_invites(id,chat_id,user_id,invited_by,status)
     values ($1,$2,$3,$4,'accepted'),($5,$2,$6,$4,'pending'),($7,$2,$8,$4,'pending'),($9,$2,$10,$4,'pending')`,
    [invite1, chat, invited, owner, invite2, decliner, invite3, outsider, invite4, member2]
  );
  const inviteRows = (await q(
    'select id,status,invited_by from public.chat_invites where id in ($1,$2,$3,$4) order by id',
    [invite1, invite2, invite3, invite4]
  )).rows;
  assert.equal(inviteRows.length, 4);
  for (const row of inviteRows) {
    assert.equal(row.status, 'pending', 'prepare_chat_invite forces every new invite pending');
    assert.equal(row.invited_by, owner);
  }
  const cancel = await q('delete from public.chat_invites where id=$1 returning id', [invite3]);
  assert.equal(cancel.rows.length, 1, 'chat owner can cancel a pending invite');

  await asUser(member);
  await denied(
    `insert into public.chat_invites(id,chat_id,user_id,invited_by)
     values ($1,$2,$3,$4)`,
    [id(35), chat, outsider, member],
    /row-level security/
  );
  rows = (await q('delete from public.chat_invites where id=$1 returning id', [invite2])).rows;
  assert.equal(rows.length, 0, 'non-owner cannot cancel an invite');

  await asUser(invited);
  const accepted = (await q('select public.accept_chat_invite($1) as chat', [invite1])).rows[0].chat;
  assert.equal(accepted, chat, 'invited user can accept their own invite');
  const invite1Row = (await q('select status, consumed_at from public.chat_invites where id=$1', [invite1])).rows[0];
  assert.equal(invite1Row.status, 'accepted');
  assert.ok(invite1Row.consumed_at, 'accepted invite is consumed');
  assert.equal(
    (await q('select 1 from public.chat_members where chat_id=$1 and user_id=$2', [chat, invited])).rows.length,
    1
  );

  // Outsider cannot accept/decline someone else's invite; the invitee can decline.
  await asUser(outsider);
  await denied('select public.accept_chat_invite($1)', [invite2], /no longer available/);
  await denied('select public.decline_chat_invite($1)', [invite2], /no longer available/);
  await asUser(decliner);
  await q('select public.decline_chat_invite($1)', [invite2]);
  assert.equal((await q('select status from public.chat_invites where id=$1', [invite2])).rows[0].status, 'declined');
  await asUser(outsider);
  await denied('select public.accept_chat_invite($1)', [invite2], /no longer available/);

  // A second invited user accepts and then leaves by directly removing their
  // own membership.
  await asUser(member2);
  await q('select public.accept_chat_invite($1)', [invite4]);
  rows = (await q(
    'delete from public.chat_members where chat_id=$1 and user_id=$2 returning user_id',
    [chat, member2]
  )).rows;
  assert.equal(rows.length, 1, 'member can leave by removing own membership');

  // 3. Messages: member sends/edit/delete own; approved non-member cannot
  //    insert/update/delete; non-sender member cannot edit/delete another's.
  await asUser(invited);
  await q(
    `insert into public.messages(id,chat_id,sender_id,content)
     values ($1,$2,$3,'Invited member message')`,
    [msg2, chat, invited]
  );
  rows = (await q(
    `update public.messages set content='Invited edited', is_edited=true
      where id=$1 returning id`,
    [msg2]
  )).rows;
  assert.equal(rows.length, 1, 'message sender can edit own message');

  await asUser(member);
  rows = (await q(
    `update public.messages set content='Member edit' where id=$1 returning id`,
    [msg2]
  )).rows;
  assert.equal(rows.length, 0, 'non-sender member cannot edit another message');
  rows = (await q('delete from public.messages where id=$1 returning id', [msg2])).rows;
  assert.equal(rows.length, 0, 'non-sender member cannot delete another message');

  await asUser(outsider);
  await denied(
    `insert into public.messages(chat_id,sender_id,content) values ($1,$2,'Outsider')`,
    [chat, outsider],
    /row-level security/
  );
  rows = (await q(
    `update public.messages set content='Outsider edit' where id=$1 returning id`,
    [msg2]
  )).rows;
  assert.equal(rows.length, 0, 'approved non-member cannot update another chat message');
  rows = (await q('delete from public.messages where id=$1 returning id', [msg2])).rows;
  assert.equal(rows.length, 0, 'approved non-member cannot delete another chat message');

  // UPDATE paths. The narrowed policies rely on the older row guards to stop
  // the columns that decide access from being rewritten.
  const otherChat = id(23);
  await asPostgres();
  await q(
    `insert into public.chats(id,name,created_by,is_group,group_type) values ($1,'Elsewhere',$2,true,'custom')`,
    [otherChat, outsider]
  );

  await asUser(invited);
  await denied(
    'update public.chat_members set chat_id=$1 where chat_id=$2 and user_id=$3',
    [otherChat, chat, invited],
    /cannot be moved/
  );
  await denied('update public.messages set chat_id=$1 where id=$2', [otherChat, msg2], /limited to editing the text/);
  await denied('update public.messages set sender_id=$1 where id=$2', [owner, msg2], /limited to editing the text/);
  rows = (await q(
    'update public.chat_members set unread_count=0 where chat_id=$1 and user_id=$2 returning user_id',
    [chat, owner]
  )).rows;
  assert.equal(rows.length, 0, "a member cannot update another member's row");
  rows = (await q(
    'update public.chat_members set unread_count=0 where chat_id=$1 and user_id=$2 returning user_id',
    [chat, invited]
  )).rows;
  assert.equal(rows.length, 1, 'a member can update their own row');

  // Taking ownership would get round both the delete rule and the rename guard.
  await asUser(privileged);
  await denied('update public.chats set created_by=$1 where id=$2', [privileged, chat], /Only an admin can change who owns/);

  // Invites are answered through the RPCs only.
  for (const actor of [decliner, owner]) {
    await asUser(actor);
    rows = (await q(`update public.chat_invites set status='accepted' where id=$1 returning id`, [invite2])).rows;
    assert.equal(rows.length, 0, 'no one can update an invite directly');
  }

  // The statement PostgREST sends for invitePeopleToGroup().
  const upsertInvite = `insert into public.chat_invites(chat_id,user_id,invited_by,status,created_at,responded_at)
      values ($1,$2,$3,'pending',now(),null)
    on conflict (chat_id,user_id) do update set chat_id=excluded.chat_id, user_id=excluded.user_id,
      invited_by=excluded.invited_by, status=excluded.status, created_at=excluded.created_at,
      responded_at=excluded.responded_at`;
  await asUser(owner);
  await q(upsertInvite, [chat, outsider, owner]);
  await denied(upsertInvite, [chat, decliner, owner], /row-level security/);
  await asPostgres();
  assert.equal((await q('select status from public.chat_invites where id=$1', [invite2])).rows[0].status, 'declined');

  // 4. Admin and owner member-management paths.
  await asPostgres();
  await q(
    `insert into public.chats(id,name,created_by,is_group,group_type)
     values ($1,'Owner temp',$2,true,'custom'),($3,'Member temp',$4,true,'custom')`,
    [tempOwnerChat, owner, tempAdminChat, member]
  );
  await asUser(owner);
  rows = (await q('delete from public.chats where id=$1 returning id', [tempOwnerChat])).rows;
  assert.equal(rows.length, 1, 'owner can delete own chat');

  const adminClaims = { aal: 'aal2', amr: [{ method: 'totp' }] };
  await asPostgres();
  await q(
    'insert into public.chat_members(chat_id,user_id) values ($1,$2),($3,$2)',
    [tempAdminChat, admin, chat]
  );
  await asUser(admin, adminClaims);
  rows = (await q('delete from public.chats where id=$1 returning id', [tempAdminChat])).rows;
  assert.equal(rows.length, 1, 'admin can delete another chat');

  // Admin can add a member to a group; the owner can remove that member.
  await asUser(owner);
  await denied(
    `insert into public.chat_members(chat_id,user_id) values ($1,$2)`,
    [chat, adminAdded],
    /Only staff can add members|row-level security/
  );
  await asUser(admin, adminClaims);
  await q(
    'insert into public.chat_members(chat_id,user_id) values ($1,$2)',
    [chat, adminAdded]
  );
  await asUser(owner);
  rows = (await q(
    'delete from public.chat_members where chat_id=$1 and user_id=$2 returning user_id',
    [chat, adminAdded]
  )).rows;
  assert.equal(rows.length, 1, 'chat owner can remove another member');

  // Admin can delete another user's message through the direct path used by
  // resolveReportDeleteMessage.
  await asUser(admin, adminClaims);
  rows = (await q('delete from public.messages where id=$1 returning id', [msg2])).rows;
  assert.equal(rows.length, 1, 'admin can delete another user message');

  // 5. Member can leave through leave_custom_chat; non-member/outsider actions
  //    stay closed.
  await asUser(member);
  await q('select public.leave_custom_chat($1)', [chat]);
  assert.equal(
    (await q('select 1 from public.chat_members where chat_id=$1 and user_id=$2', [chat, member])).rows.length,
    0,
    'leave_custom_chat removes the caller membership'
  );

  // 6. Fail closed for unapproved, expired and signed-out sessions.
  await asUser(pending);
  await denied(
    `insert into public.chats(name,created_by,is_group,group_type) values ('Pending group',$1,true,'custom')`,
    [pending],
    /row-level security/
  );
  await denied('select public.decline_chat_invite($1)', [invite2], /Active approved session required/);

  await asUser(expired);
  await denied(
    `insert into public.messages(chat_id,sender_id,content) values ($1,$2,'Expired')`,
    [chat, expired],
    /row-level security/
  );
  rows = (await q(
    `update public.chats set name='Expired rename' where id=$1 returning id`,
    [chat]
  )).rows;
  assert.equal(rows.length, 0, 'expired user cannot rename a chat');

  await db.exec('reset role');
  await q(`select set_config('request.jwt.claims','{}',false)`);
  await db.exec('set role authenticated');
  await denied(
    `insert into public.messages(chat_id,sender_id,content) values ($1,$2,'Signed out')`,
    [chat, owner],
    /row-level security/
  );

  await asPostgres();
  console.log('chat write permission checks passed');
} finally {
  await db.close();
}
