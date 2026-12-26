import { launch, Phone } from './lib.mjs'; import { reset, photo, fileRoutes } from './seed.mjs';
const b = await launch(); await reset();
const TOPICS = { trending_topics: [{ term: 'CSC 205', post_count: 14 }, { term: 'Registration', post_count: 9 }, { term: 'Jollof', post_count: 6 }, { term: 'Library', post_count: 5 }] };
const f = new Phone(b, 'Pulse, posts and moments', 'C'); const go = (o) => f.signIn({ routes: fileRoutes, rpc: TOPICS, ...o });
const tab = (n) => f.tabRole(n);
await f.step('feed', async () => {
  await go(); const s = await f.shot('Pulse · For you', 'Moments, pinned notice, whispers and posts in one feed.', { group: 'Feed' });
  await f.scrollShots('For you', '', 4); await f.top(); f.at(s);
  await f.tap(tab(/My dept/)); const d = await f.shot('Pulse · My dept'); await f.scrollShots('My dept', '', 2); await f.top(); f.at(d);
  await f.tap(tab(/Whispers/)); await f.shot('Pulse · Whispers', 'Anonymous to students, traceable by moderators.'); await f.scrollShots('Whispers', '', 1);
});
await f.step('refresh', async () => { await go(); const s = await f.shot('Before pull to refresh', '', { group: 'Feed' }); f.items.pop(); f.n--; f.last = null; await f.drag(f.p.getByRole('heading', { name: 'Pulse' }).first(), 0, 150, { hold: true, label: 'the feed' }); await f.shot('Pull to refresh', '', { wait: 50 }); await f._release(); await f.wait(900); });
await f.step('post actions', async () => {
  await go(); await f.p.getByRole('button', { name: /Open post by Ibrahim/ }).first().scrollIntoViewIfNeeded(); await f.scrollBy(0.22); f.pending = null;
  const s = await f.shot('Post card', 'Reply, reshare, like, save and share under each post.', { group: 'Post actions' });
  const card = f.p.locator('article,[data-post-id]').filter({ has: f.p.getByRole('button', { name: /Open post by Ibrahim/ }) }).first();
  await f.each(s, [
    [card.getByRole('button', { name: /^Like post/ }), 'Liked', { undo: 'none' }],
    [card.getByRole('button', { name: /^Save post/ }), 'Saved', { undo: 'none' }],
    [card.getByRole('button', { name: /resharing/ }), 'Marked for resharing', { undo: 'none' }],
    [card.getByRole('button', { name: /^Share post/ }), 'Share sheet', { then: async () => { const q = f.last; await f.tap(f.btn(/Send to Ibrahim/), { wait: 900 }); await f.shot('Sent to a chat'); f.at(q); const c = f.btn('Copy link', true); if (await c.isVisible().catch(() => false)) { await f.tap(c, { wait: 700 }); await f.shot('Link copied'); } } }],
  ]);
  const o = card.getByRole('button', { name: /Options for this post/ }); await f.reveal(o); f.at(await f.shot('Post card · before options')); await f.tap(o); const m = await f.shot('Post options');
  await f.tap('Not interested'); await f.shot('Post hidden', 'Undo shows at the top of the feed for 5 seconds, out of view from here.'); f.last = null; await f.tap('Undo');
  await f.reveal(o); f.last = null; await f.tap(o); f.at(m); await f.tap('Report post'); const r = await f.shot('Report · choose a reason'); await f.tap('Harassment or bullying'); await f.shot('Report · confirm'); await f.tap('Send report', { wait: 1200 }); await f.shot('Report sent');
});
await f.step('detail', async () => {
  await go(); const o = f.btn(/Open post by Ibrahim/); await f.reveal(o); f.last = null; await f.tap(o, { wait: 1200, label: 'the post' }); const s = await f.shot('Post and replies', '', { group: 'Post detail' }); await f.scrollShots('Post', '', 1); await f.top(); f.at(s);
  await f.tap(f.btn(/More post actions/)); await f.shot('Post menu'); await f.btn(/More post actions/).click(); await f.wait();
  f.at(s); await f.tap(f.btn(/View attached photo/)); await f.shot('Photo viewer'); await f.tap('Close viewer'); f.at(s);
  const like = f.btn(/^Like reply/); if (await like.count()) { await f.tap(like); await f.shot('Reply liked'); f.at(s); }
  await f.tap(f.btn('Reply', true)); await f.shot('Replying to a person'); const i = f.p.locator('textarea:visible, input[aria-label*="eply"]:visible, input[placeholder*="eply"]:visible').last(); await f.type(i, 'Please share chapter 4 too.'); await f.shot('Reply typed'); f.last = null; await f.tap(f.btn(/Send reply|Post reply/), { wait: 1300, label: 'Send' }); await f.shot('Reply posted');
});
await f.step('poll', async () => {
  await go(); const v = f.btn(/Vote for LT2/); await f.reveal(v); f.at(await f.shot('Poll · not voted', '', { group: 'Polls and events in the feed' })); await f.tap(v); await f.shot('Poll · voted'); 
  const r = f.btn(/^RSVP|^Going/); await f.reveal(r); f.at(await f.shot('Event card')); await f.tap(r); await f.shot('Event · going'); await f.tap(f.btn(/Open calendar: CSC 205/), { wait: 1100 }); await f.shot('Event opens in Calendar');
});
await f.step('whisper', async () => {
  await go(); const h = f.btn(/^Add heat|^Remove heat/); await f.reveal(h); f.at(await f.shot('Whisper card', '', { group: 'Whispers' })); await f.tap(h); await f.shot('Heat added'); const o = f.btn(/^Open whisper|Open.*whisper/i); if (await o.count()) { await f.tap(o, { wait: 1100 }); } else { f.last = null; await f.tap(f.btn(/Options for this post/)); await f.tap('Open full post', { wait: 1100 }); } await f.shot('Whisper detail', 'Replies on whispers are paused in this release.');
});
await f.step('composer', async () => {
  await go(); f.at(await f.shot('Pulse · composer entry', '', { group: 'Write a post' })); await f.tap(f.btn(/What's happening on campus/)); const s = await f.shot('New post'); f.at(s);
  await f.tap(f.btn('My dept', true).last()); await f.shot('Audience · My dept'); f.at(s); const cl = f.p.getByRole('dialog').getByRole('button', { name: 'My class', exact: true }); await f.tap(cl); await f.shot('Audience · My class'); f.last = null; await f.tap(f.p.getByRole('dialog').getByRole('button', { name: 'Everyone', exact: true }));
  const t = f.p.getByRole('dialog').locator('textarea').first(); await f.type(t, 'Study group for CSC 205 meets at 7pm in the Main Library. Bring past questions.'); await f.shot('Text typed');
  const ch = f.p.getByRole('dialog').getByRole('button', { name: /Campus Gist/ }); await f.tap(ch); await f.shot('Topic changed'); f.last = null;
  const inp = f.p.getByRole('dialog').locator('input[type=file]').first(); await inp.setInputFiles(photo); await f.wait(1500); f.pending = { from: s.id, how: 'Pick', name: 'a photo', rect: null }; const w = await f.shot('Photo attached'); await f.tap(f.p.getByRole('dialog').getByRole('button', { name: 'Post', exact: true }), { wait: 2600 }); await f.shot('Posted'); f.last = null; const c = f.btn(/Close New post/); if (await c.isVisible().catch(() => false)) { console.log('composer still open'); await f.close(); }
});
await f.step('poll composer', async () => {
  await go(); await f.tap(f.btn(/What's happening on campus/)); f.last = null; await f.tap(f.btn(/Add a live poll/)); const s = await f.shot('New poll', '', { group: 'Write a post' }); await f.tap(f.btn(/Add option/)); await f.shot('Third option added');
  const D = f.p.getByRole('dialog'); await D.getByLabel('Poll question').fill('Best place to revise this week?'); for (const [i, v] of ['Main Library', 'LT2 reading room', 'Hostel common room'].entries()) await D.getByRole('textbox', { name: `Poll option ${i + 1}` }).fill(v); await f.wait(); await f.shot('Poll filled'); await f.tap('Post poll', { wait: 2400 }); await f.shot('Poll posted');
});
await f.step('whisper composer', async () => {
  await go(); await f.tap(f.btn(/What's happening on campus/)); await f.shot('New post', '', { group: 'Write a post' }); f.items.pop(); f.n--; f.last = null; await f.tap(f.btn(/Switch to anonymous/)); await f.shot('New whisper', 'Name hidden from students.'); await f.type(f.p.getByRole('dialog').locator('textarea').first(), 'Whoever fixed the LT2 fans, thank you.'); await f.shot('Whisper typed'); await f.tap(f.p.getByRole('dialog').getByRole('button', { name: /^Post( whisper)?$/ }), { wait: 2400 }); await f.shot('Whisper sent');
});
await f.step('my posts', async () => { await go(); const x = f.btn('See my posts', true); await f.reveal(x); f.last = null; await f.tap(x); await f.shot('My posts · empty', '', { group: 'Feed' }); });
await f.step('moments', async () => {
  await go(); const s = await f.shot('Moments row', '', { group: 'Moments' }); await f.tap(f.btn(/^IS Ibrahim|^Ibrahim/), { wait: 1200, label: 'Ibrahim’s moment' }); const v = await f.shot('Moment viewer'); await f.tap(f.btn(/Turn sound on/), { wait: 300 }); await f.shot('Sound on'); f.last = null; await f.tap(f.btn(/Appreciate/), { wait: 400 }); await f.shot('Appreciated');
  await f.tap(f.p.getByRole('textbox', { name: /Reply to Ibrahim/ }), { wait: 500 }); await f.shot('Paused while replying'); await f.type(f.p.getByRole('textbox', { name: /Reply to Ibrahim/ }), 'I will be there!'); await f.shot('Moment reply typed'); const sd = f.btn(/^Send/); if (await sd.count()) { await f.tap(sd, { wait: 900 }); await f.shot('Moment reply sent'); }
  await go(); f.at(s); await f.tap(f.btn(/^Add a moment/), { wait: 1300 }); await f.shot('Moment camera', 'The green picture is the test camera.'); await f.tap(f.btn(/Start recording/), { wait: 2200 }); await f.shot('Recording'); await f.tap(f.btn(/Stop recording/), { wait: 1600 }); await f.shot('Review the clip', 'The clip preview is black because the test camera has no playable video.'); await f.tap('Share to Moments', { wait: 3000 }); await f.shot('After sharing');
  await go({ permissions: [], init: () => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('Permission denied', 'NotAllowedError'); }; } }); f.last = null; await f.tap(f.btn(/^Add a moment/), { wait: 1500 }); await f.shot('Camera blocked');
});
await f.step('upload off', async () => { await go({ routes: (c) => fileRoutes(c, { uploads: false }) }); await f.tap(f.btn(/What's happening on campus/)); f.last = null; const D = f.p.getByRole('dialog'); await D.locator('textarea').first().fill('Photo from the field trip.'); await D.locator('input[type=file]').first().setInputFiles(photo); await f.wait(1500); await f.shot('Photo ready to post', '', { group: 'Write a post' }); await f.tap(D.getByRole('button', { name: 'Post', exact: true }), { wait: 2600 }); await f.scrollBy(1); f.pending = { from: f.last.id, how: 'Result of', name: 'a failed photo upload', rect: null }; await f.shot('Photo upload failed'); });
await f.save(); await b.close();
