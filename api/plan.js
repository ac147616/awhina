// OPTIONAL: real AI planning via Claude.
// Deploying on Vercel picks this up automatically at /api/plan.
// Add ANTHROPIC_API_KEY in Vercel → Project → Settings → Environment Variables.
// The app works fully without this (it uses the built-in planning engine).

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return res.status(200).json({ note: 'No API key set — app is using the built-in planner.' });

  const { tasks, checkin, health } = req.body || {};
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({
      model: 'claude-sonnet-4-6',
      max_tokens: 1200,
      messages: [{
        role: 'user',
        content: `You are Āwhina, an assistant that reduces the mental load of working mothers. Given these tasks: ${JSON.stringify(tasks)}, wellbeing check-in: ${JSON.stringify(checkin)}, and health data: ${JSON.stringify(health)}, return ONLY JSON: {"plan":[{"time":"9:00am","label":"...","kind":"work|home|family|health|wellbeing|personal"}],"carried":["task titles deferred"],"tips":["..."]}. Prioritise deadlines, protect personal time, adapt intensity to energy/cycle phase.`
      }],
    }),
  });
  const data = await r.json();
  res.status(200).json(data);
}
