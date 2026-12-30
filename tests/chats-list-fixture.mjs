// Shared fixture for the chats-list browser tests: a mutable in-memory
// Supabase double, runtime-flippable so a test can break and heal the backend.
// Not a test file itself.
// regression, draft persistence, mute/pin persistence + row targeting, the unread
// chip arithmetic, delete confirm/cancel, New chat DM and Android back on sheets.
//
// (CHROMIUM_PATH). Run with: npm run test:chats-list
import {createServer as httpServer} from 'node:http';
import {once} from 'node:events';
import {chromium} from 'playwright-core';
import {createServer as viteServer} from 'vite';

const iso = () => new Date().toISOString();
const ago = (min) => new Date(Date.now() - min * 60_000).toISOString();
const isoDay = (min) => ago(min);

const DEPTS = [
  {id: 'd1', name: 'Computer Science', faculty: 'Faculty of Physical Sciences', duration_years: 4},
  {id: 'd2', name: 'Environmental Management', faculty: 'Science', duration_years: 4},
];

const meProfile = (over = {}) => ({
  id: 'u-me', full_name: 'Amina Bello Musa', role: 'student', status: 'approved',
  matric_no: 'UG25/QAT/9101', staff_id: null, faculty: 'Science',
  department: 'Environmental Management', level: '200', photo_url: null, avatar_id: null,
  last_seen: iso(), study_courses: ['ENV 201', 'ENV 203', 'CSC 205'], study_bio: null,
  email: 'amina.musa@gsu.edu.ng', phone: null, blocked_users: [], id_card_path: 'u-me/proof.jpg',
  rejection_reason: null, assigned_reviewer_id: null, is_alumni: false, is_exempt: false,
  verify_deadline: null, alumni_verified_at: null, expires_at: null,
  created_at: iso(), updated_at: iso(), ...over,
});
const other = (id, name, department, level, over = {}) => ({
  ...meProfile({id, full_name: name, department, level, email: `${id}@gsu.edu.ng`, matric_no: 'UG00/TST/0001', id_card_path: null, ...over}),
});
const PROFILES = () => [
  ...(process.env.QA_ROOM_STATE === 'twelve' ? twelveExtraProfiles() : []),
  meProfile(),
  other('u-ibrahim', 'Ibrahim Sani', 'Computer Science', '200', {role: 'class_rep', matric_no: 'UG25/SCI/2210'}),
  other('u-fatima', 'Fatima Abdullahi', 'Law', '300', {matric_no: 'UG24/LAW/1188'}),
  other('u-halima', 'Halima Garba', 'Mass Communication', '100', {matric_no: 'UG25/MCM/3301'}),
  other('u-yusuf', 'Yusuf Adamu', 'Environmental Management', '400', {matric_no: 'UG23/ENV/0814'}),
  other('u-okafor', 'Dr. Emeka Okafor', 'Computer Science', 'Staff', {role: 'lecturer', matric_no: null, staff_id: 'GSU/STF/1042'}),
];

const C1 = '00000000-0000-4000-8000-0000000000c1';
const C2 = '00000000-0000-4000-8000-0000000000c2';
const C3 = '00000000-0000-4000-8000-0000000000c3';
const C4 = '00000000-0000-4000-8000-0000000000c4';
const C5 = '00000000-0000-4000-8000-0000000000c5';

const seedChats = () => ([
  {id: C1, name: '200L Environmental Management', department: 'Environmental Management', level: '200', group_type: 'class', is_group: true, last_message: 'Ibrahim: The lab report template is in the materials tab.', last_message_at: ago(6), created_by: 'u-ibrahim', created_at: ago(60 * 24 * 30)},
  {id: C2, name: 'Science Faculty', department: 'Science', group_type: 'faculty', is_group: true, last_message: 'Dr. Okafor: CSC 205 moves to Lecture Hall B from Monday.', last_message_at: ago(42), created_by: 'u-okafor', created_at: ago(60 * 24 * 90)},
  {id: C3, name: null, group_type: 'dm', is_group: false, last_message: 'See you at the library at 6.', last_message_at: ago(12), created_at: ago(60 * 24 * 10)},
  {id: C4, name: null, group_type: 'dm', is_group: false, last_message: 'Thanks! I will send the notes tonight.', last_message_at: ago(150), created_at: ago(60 * 24 * 4)},
  {id: C5, name: 'CSC 205 Study Group', group_type: 'custom', is_group: true, last_message: 'Halima: Who has the past questions?', last_message_at: ago(60 * 5), created_by: 'u-me', created_at: ago(60 * 24 * 7)},
]);
/* Optional heavier member list for the Chat info state shots. Off by default,
   so the existing chat tests see exactly the members they did before. */
const twelveExtraProfiles = () => Array.from({ length: 9 }, (_, i) => {
  const names = [
    'Abdulrahman Muhammad Sani Bello',
    'Ngozi Chidinma Okonkwo-Eze',
    'Musa Ali', 'Grace Peter', 'Blessing Ochanya Adejo',
    'Tijani Yakubu', 'Rukayat Ajoke Olorunfemi',
    'Sunday Emmanuel', 'Hauwa Bello',
  ];
  return other(`u-extra-${i + 1}`, names[i], 'Environmental Management', '200');
});

const seedMembers = () => ([
  {user_id: 'u-me', chat_id: C1, is_pinned: true, unread_count: 3, joined_at: ago(60 * 24 * 30)},
  {user_id: 'u-me', chat_id: C2, is_pinned: false, unread_count: 1, joined_at: ago(60 * 24 * 90)},
  {user_id: 'u-me', chat_id: C3, is_pinned: false, unread_count: 2, joined_at: ago(60 * 24 * 10)},
  {user_id: 'u-me', chat_id: C4, is_pinned: false, unread_count: 0, joined_at: ago(60 * 24 * 4)},
  {user_id: 'u-me', chat_id: C5, is_pinned: false, unread_count: 0, joined_at: ago(60 * 24 * 7)},
  {user_id: 'u-ibrahim', chat_id: C1, joined_at: ago(60 * 24 * 30)},
  {user_id: 'u-yusuf', chat_id: C1, joined_at: ago(60 * 24 * 30)},
  {user_id: 'u-ibrahim', chat_id: C3, joined_at: ago(60 * 24 * 10)},
  {user_id: 'u-fatima', chat_id: C4, joined_at: ago(60 * 24 * 4)},
  {user_id: 'u-ibrahim', chat_id: C5, joined_at: ago(60 * 24 * 7)},
  {user_id: 'u-halima', chat_id: C5, joined_at: ago(60 * 24 * 7)},
  {user_id: 'u-okafor', chat_id: C2, joined_at: ago(60 * 24 * 90)},
  ...(process.env.QA_ROOM_STATE === 'twelve'
    ? twelveExtraProfiles().map((p) => ({ user_id: p.id, chat_id: C1, joined_at: ago(60 * 24 	* 20) }))
    : []),
]);
const seedMessages = () => (process.env.QA_ROOM_STATE === 'empty' ? [] : [
  {id: 'm1', chat_id: C1, sender_id: 'u-ibrahim', content: 'The lab report template is in the materials tab.', created_at: ago(6)},
  {id: 'm2', chat_id: C2, sender_id: 'u-okafor', content: 'CSC 205 moves to Lecture Hall B from Monday.', created_at: ago(42)},
  {id: 'm3', chat_id: C3, sender_id: 'u-ibrahim', content: 'Are you coming to the library tonight?', created_at: ago(20)},
  {id: 'm4', chat_id: C3, sender_id: 'u-me', sender_name: 'Amina Bello Musa', content: 'Yes, around 6.', created_at: ago(16)},
  {id: 'm5', chat_id: C3, sender_id: 'u-ibrahim', content: 'See you at the library at 6.', created_at: ago(12)},
  {id: 'm6', chat_id: C4, sender_id: 'u-fatima', content: 'Do you have the environmental law notes?', created_at: ago(170)},
  {id: 'm7', chat_id: C5, sender_id: 'u-halima', content: 'Who has the past questions?', created_at: ago(60 * 5)},
]);

/**
 * Mutable double, runtime-flippable so a test can break and heal the backend
 * without a restart (the gates-browser pattern). Faults:
 *   state.failChats   — GET /rest/v1/chats answers 500 (error + retry path)
 *   state.chatDelayMs — GET /rest/v1/chats answers after N ms (loading skeleton)
 *   state.empty       — zero chats/members/messages (first-open empty state)
 */
function chatsDouble() {
  const state = {
    notificationRows: [], notificationError: false, notificationDelayMs: 0,
    notificationReadError: false, notificationReadDelayMs: 0, notificationWrites: [],
    noticeAckError: null,
    noticeStateError: false,
    noticeAckDelayMs: 0,
    noticeAcks: new Set(),
    noticeAckRequests: 0,
    failChats: false,
    failMembers: false,
    membersDelayMs: 0,
    preferencesError: null,
    preferencesDelayMs: 0,
    messageError: null,
    messageDelayMs: 0,
    editDelayMs: 0,
    dmError: null,
    dmDelayMs: 0,
    groupCreateDelayMs: 0,
    safetyRequests: [], safetyError: null, safetyDelayMs: 0, safetyMissing: false,
    blockError: null, blockNoRows: false,
    chatInvites: [],
    chatDelayMs: 0,
    empty: false,
    chats: seedChats(),
    chatMembers: seedMembers(),
    messages: seedMessages(),
    signOuts: 0,
  };

  const match = (rows, url) => {
    let out = [...rows];
    for (const [key, raw] of url.searchParams.entries()) {
      if (['select', 'order', 'limit', 'offset', 'apikey', 'on_conflict'].includes(key)) continue;
      if (raw.startsWith('eq.')) out = out.filter((r) => String(r[key] ?? '') === raw.slice(3));
      else if (raw.startsWith('neq.')) out = out.filter((r) => String(r[key] ?? '') !== raw.slice(4));
      else if (raw.startsWith('in.')) {
        const list = raw.slice(4, -1).split(',').map((v) => v.replace(/^"|"$/g, ''));
        out = out.filter((r) => list.includes(String(r[key] ?? '')));
      } else if (raw.startsWith('cs.')) {
        const wanted = raw.slice(4, -1).split(',').map(v => v.replace(/^"|"$/g, ''));
        out = out.filter(r => Array.isArray(r[key]) && wanted.every(v => r[key].includes(v)));
      } else if (raw.startsWith('ilike.')) {
        const needle = raw.slice(6).replace(/^\*|\*$/g, '').toLowerCase();
        out = out.filter((r) => String(r[key] ?? '').toLowerCase().includes(needle));
      } else if (raw === 'is.null') out = out.filter((r) => r[key] === null || r[key] === undefined);
      else if (raw === 'is.true') out = out.filter((r) => r[key] === true);
    }
    return out;
  };

  const handler = async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', req.headers['access-control-request-headers'] || '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Expose-Headers', '*');
    if (req.method === 'OPTIONS') return res.writeHead(204).end();
    res.setHeader('Content-Type', 'application/json');
    const url = new URL(req.url, 'http://127.0.0.1');
    const rawBody = req.method === 'POST' || req.method === 'PATCH'
      ? await (async () => { let b = ''; for await (const part of req) b += part; return b; })()
      : '';
    let body = null;
    try { body = rawBody ? JSON.parse(rawBody) : null; } catch { body = null; }
    const single = (req.headers.accept || '').includes('vnd.pgrst.object');
    const path = url.pathname;
    const send = (status, payload) => res.writeHead(status).end(JSON.stringify(payload));

    /* ---- Auth ---- */
    if (path === '/auth/v1/token') {
      if (body?.password && body.password !== 'Campus123') {
        return send(400, {code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials'});
      }
      return send(200, {
        access_token: 'local-access-token', token_type: 'bearer', expires_in: 3600,
        expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'local-refresh-token',
        user: {id: 'u-me', aud: 'authenticated', role: 'authenticated', email: body?.email || 'amina.musa@gsu.edu.ng',
               email_confirmed_at: iso(), app_metadata: {provider: 'email'}, user_metadata: {},
               identities: [], created_at: iso(), updated_at: iso()},
      });
    }
    if (path === '/auth/v1/user') {
      return send(200, {id: 'u-me', aud: 'authenticated', role: 'authenticated', email: 'amina.musa@gsu.edu.ng',
                        confirmed_at: iso(), app_metadata: {provider: 'email'}, user_metadata: {},
                        created_at: iso(), updated_at: iso()});
    }
    if (path.startsWith('/auth/v1/logout')) { state.signOuts += 1; return res.writeHead(204).end(); }
    if (path.startsWith('/auth/v1/')) return send(200, {});

    /* ---- RPC ---- */
    if (path.startsWith('/rest/v1/rpc/')) {
      const name = path.slice('/rest/v1/rpc/'.length);
      switch (name) {
        case 'submit_chat_safety_report':
        case 'leave_custom_chat': {
          state.safetyRequests.push({name, ...body});
          if (state.safetyDelayMs) await new Promise(resolve=>setTimeout(resolve,state.safetyDelayMs));
          if (state.safetyMissing) return send(404,{code:'PGRST202',message:'Function not found'});
          if (state.safetyError) return send(400,{message:state.safetyError});
          if (name === 'submit_chat_safety_report') return send(200,'report-confirmed');
          state.chatMembers=state.chatMembers.filter(m=>!(m.chat_id===body.p_chat && m.user_id==='u-me'));
          return send(200,true);
        }
        case 'feature_flags_public': return send(200, state.featureFlags ?? {});
        case 'resolve_login': return send(200, body?.identifier === 'UG25/QAT/9101' ? 'amina.musa@gsu.edu.ng' : null);
        case 'active_app_session': return send(200, true);
        case 'get_my_account_status': return send(200, {status: 'active', is_alumni: false, is_exempt: false, verify_deadline: null});
        case 'active_app_session': return send(200, true);
        case 'check_own_entry': return send(200, meProfile());
        case 'list_departments': return send(200, DEPTS);
        case 'has_accepted_current_policy': return send(200, true);
        case 'session_end_year': return send(200, '2027');
        case 'entry_config': return send(200, {graduationClassYear: 2026, sessionEndYear: 2027, sessionLabel: '2026/2027'});
        // Suppress the recovery-email nudge so row geometry is stable for long-press tests.
        case 'my_recovery_status': return send(200, {verified: true, masked_email: 'a•••@gsu.edu.ng'});
        case 'my_chat_invites': return send(200, []);
        case 'notifications_unread_count': return send(200, state.notificationRows.filter(n => !n.read_at).length);
        case 'notifications_page': {
          const rows = structuredClone(state.notificationRows).slice(0, body?.p_limit || 30);
          if(state.notificationDelayMs) await new Promise(r => setTimeout(r,state.notificationDelayMs));
          return state.notificationError ? send(400,{message:'Inbox unavailable'}) : send(200,rows);
        }
        case 'mark_notifications_read': {
          state.notificationWrites.push(body);
          const rows = state.notificationRows.filter(n => !n.read_at && (!body?.p_ids || body.p_ids.includes(n.id)));
          if(state.notificationReadDelayMs) await new Promise(r => setTimeout(r,state.notificationReadDelayMs));
          if(state.notificationReadError) return send(400,{message:'Read rejected'});
          rows.forEach(n => n.read_at = iso());
          return send(200, rows.length);
        }
        case 'my_notification_preferences': return send(200, {push_enabled: false, notices: true, chats: true, moderation: true, quiet_hours_start: null, quiet_hours_end: null});
        case 'search_people': {
          const q = String(body?.q || '').trim().toLowerCase();
          // Mirror the real RPC's minimal approved name-search contract.
          const clean=q.replaceAll('%','').replaceAll('_','');
          if (q.length < 2) return send(200, []);
          const rows = (state.profiles || PROFILES())
            .filter(p=>p.id!=='u-me' && p.status==='approved' && p.full_name.toLowerCase().includes(clean))
            .sort((a,b)=>a.full_name.localeCompare(b.full_name)).slice(0,20)
            .map(({id,full_name,department,level,role,photo_url})=>({id,full_name,department,level,role,photo_url}));
          return send(200, rows);
        }
        case 'notice_ack_state':
          if (state.noticeStateError) return send(400, {message:'Status unavailable'});
          return send(200, (body.p_notices || []).map(id=>({notice_id:id,acknowledged_count:state.noticeAcks.has(id)?1:0,acknowledged_by_me:state.noticeAcks.has(id)})));
        case 'acknowledge_notice':
          state.noticeAckRequests += 1;
          if (state.noticeAckDelayMs) await new Promise(resolve=>setTimeout(resolve,state.noticeAckDelayMs));
          if (state.noticeAckError) return send(400,{message:state.noticeAckError});
          state.noticeAcks.add(body.p_notice);
          return send(200,1);
        case 'notice_acknowledgers':
          return send(200, [{user_id:'u-reader',full_name:'Synthetic Reader',role:'student',department:'Environmental Management',acknowledged_at:iso()}]);
        case 'elevated_workspace_access': return send(200, false);
        case 'founder_account': return send(200, null);
        case 'toggle_message_reaction': {
          const row = state.messages.find(m => m.id === body?.p_message_id);
          if (row) {
            row.reactions = {...(row.reactions || {})};
            if (row.reactions['u-me'] === body.p_emoji) delete row.reactions['u-me'];
            else row.reactions['u-me'] = body.p_emoji;
          }
          return send(200, null);
        }
        case 'toggle_message_star': {
          const row = state.messages.find(m => m.id === body?.p_message_id);
          if (row) row.starred_by = (row.starred_by || []).includes('u-me')
            ? row.starred_by.filter(id => id !== 'u-me') : [...(row.starred_by || []), 'u-me'];
          return send(200, null);
        }
        case 'delete_message_for_everyone': {
          const row = state.messages.find(m => m.id === body?.p_message_id);
          if (row) { row.is_deleted = true; row.content = ''; }
          return send(200, null);
        }
        case 'start_dm':
          if (state.dmDelayMs > 0) await new Promise((resolve) => setTimeout(resolve, state.dmDelayMs));
          return state.dmError ? send(400, {message: state.dmError}) : send(200, C3);
        default: return send(200, null);
      }
    }

    /* ---- app_settings ---- */
    if (path === '/rest/v1/app_settings') {
      if (url.search.includes('policy_version')) return send(200, [{value: '2026-11'}]);
      return send(200, [{key: 'allowed_email_domain', value: 'gsu.edu.ng'}]);
    }

    /* ---- REST tables ---- */
    if (path.startsWith('/rest/v1/')) {
      const table = path.slice('/rest/v1/'.length).split('?')[0];
      const storeFor = {
        profiles: state.profiles || PROFILES(),
        public_profiles: state.profiles || PROFILES(),
        chats: state.empty ? [] : state.chats,
        chat_members: state.empty ? [] : state.chatMembers,
        messages: state.empty ? [] : state.messages,
        chat_invites: state.chatInvites,
      };
      if ((req.method === 'GET' || req.method === 'HEAD') && state.tableRows?.[table]) return send(200, match(state.tableRows[table], url));
      if (['announcements', 'events', 'resources', 'marketplace_listings', 'rides_errands', 'confessions', 'message_reports', 'notifications', 'statuses', 'moments', 'role_grants', 'account_recovery', 'gpa_states', 'poll_votes', 'confession_upvotes', 'departments'].includes(table)) {
        return send(200, table === 'departments' ? DEPTS : []);
      }

      if (req.method === 'GET' || req.method === 'HEAD') {
        if (table === 'chat_members' && url.searchParams.has('chat_id') && !url.searchParams.has('user_id')) {
          if (state.membersDelayMs) await new Promise(resolve => setTimeout(resolve, state.membersDelayMs));
          if (state.failMembers) return send(400, {message: 'Could not load room members. Try again.'});
        }
        if (table === 'chats') {
          if (state.failChats) return send(500, {message: 'injected chat load failure'});
          if (state.chatDelayMs > 0) await new Promise((r) => setTimeout(r, state.chatDelayMs));
        }
        const source = storeFor[table];
        if (!source) return send(200, []);
        const rows = match(source, url);
        if (single) return rows.length === 1 ? send(200, rows[0]) : send(406, {message: 'JSON object requested, multiple (or no) rows returned'});
        return send(200, rows);
      }

      if (req.method === 'POST') {
        if (table === 'chats') {
          if (state.groupCreateDelayMs > 0) await new Promise((resolve) => setTimeout(resolve, state.groupCreateDelayMs));
          const row = {created_at: iso(), ...(body || {})};
          state.chats.push(row);
          return send(201, [row]);
        }
        if (table === 'chat_members') {
          const rows = Array.isArray(body) ? body : [body || {}];
          for (const row of rows) {
            const existing = state.chatMembers.find((m) => m.user_id === row.user_id && m.chat_id === row.chat_id);
            if (existing) Object.assign(existing, row);
            else state.chatMembers.push({joined_at: iso(), unread_count: 0, is_pinned: false, ...row});
          }
          return send(201, rows);
        }
        if (table === 'chat_invites') {
          const rows = Array.isArray(body) ? body : [body || {}];
          for (const row of rows) {
            const existing = state.chatInvites.find(i => i.chat_id === row.chat_id && i.user_id === row.user_id);
            if (!existing) state.chatInvites.push(row);
            else if (!(req.headers.prefer || '').includes('resolution=ignore-duplicates')) Object.assign(existing, row);
          }
          return send(201, rows);
        }
        if (table === 'messages') {
          if (state.messageDelayMs > 0) await new Promise(resolve => setTimeout(resolve, state.messageDelayMs));
          if (state.messageError) return send(400, {message: state.messageError});
          const row = {id: `m-${Date.now()}`, created_at: iso(), ...(body || {})};
          state.messages.push(row);
          return send(201, [row]);
        }
        return send(201, 'null');
      }

      if (req.method === 'PATCH') {
        if (table === 'messages') {
          if (state.editDelayMs > 0) await new Promise(resolve => setTimeout(resolve, state.editDelayMs));
          const rows = match(state.messages, url);
          for (const row of rows) Object.assign(row, body || {});
          return send(200, rows);
        }
        if (table === 'chat_members') {
          if (state.preferencesDelayMs) await new Promise(resolve => setTimeout(resolve, state.preferencesDelayMs));
          if (state.preferencesError) return send(400, {message: state.preferencesError});
          const rows = match(state.chatMembers, url);
          for (const row of rows) Object.assign(row, body || {});
          return send(200, rows);
        }
        if (table === 'profiles') {
          if (state.blockError) return send(400,{message:state.blockError});
          if (state.blockNoRows) return send(200,[]);
          const rows=match(state.profiles || PROFILES(),url);
          for (const row of rows) Object.assign(row,body || {});
          state.profiles=state.profiles || PROFILES();
          for (const row of state.profiles) if (rows.some(r=>r.id===row.id)) Object.assign(row,body || {});
          return send(200,rows);
        }
        return send(200, []);
      }

      return send(200, []);
    }

    return send(404, {message: `mock: no route for ${req.method} ${path}`});
  };
  return {state, handler};
}


export {chatsDouble, seedChats, seedMembers, seedMessages, DEPTS, PROFILES, C1, C2, C3, C4, C5, ago, iso};
