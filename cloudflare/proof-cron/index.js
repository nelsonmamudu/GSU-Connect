// Cron Trigger for the daily proof cleanup and the GSU Plus renewal reminders.
// The work itself is the Pages Functions /api/proof-cleanup and /api/plus/remind,
// which check the same CRON_SECRET bearer the Vercel cron used to send.
async function callStage(env, stage, path) {
  const res = await fetch(`https://gsuconnect.com${path}`, {
    method: 'POST',
    headers: { authorization: `Bearer ${env.CRON_SECRET}` },
  });
  const text = await res.text();
  if (!res.ok) {
    console.error(JSON.stringify({ stage, status: res.status, body: text.slice(0, 300) }));
  } else {
    console.log(JSON.stringify({ stage, status: res.status, body: text.slice(0, 300) }));
  }
}

export default {
  async scheduled(event, env, ctx) {
    await callStage(env, 'proof-cron', '/api/proof-cleanup');
    await callStage(env, 'plus-remind', '/api/plus/remind');
  },
};
