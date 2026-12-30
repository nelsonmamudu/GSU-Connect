// Cron Trigger for the daily proof cleanup.
// The work itself is the Pages Function /api/proof-cleanup (api/proof-cleanup.js),
// which checks the same CRON_SECRET bearer the Vercel cron used to send.
export default {
  async scheduled(event, env, ctx) {
    const res = await fetch('https://gsuconnect.com/api/proof-cleanup', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.CRON_SECRET}` },
    });
    const text = await res.text();
    if (!res.ok) {
      console.error(JSON.stringify({ stage: 'proof-cron', status: res.status, body: text.slice(0, 300) }));
    } else {
      console.log(JSON.stringify({ stage: 'proof-cron', status: res.status, body: text.slice(0, 300) }));
    }
  },
};
