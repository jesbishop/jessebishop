import { generateCard, cleanSvg } from '../cardgen.mjs';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) {
    return res.status(503).json({ error: 'No AI connected' });
  }
  try {
    const prompt = String(req.body?.prompt || '').trim().slice(0, 300);
    if (!prompt) return res.status(400).json({ error: 'Describe the card you want' });
    const card = await generateCard(prompt);
    card.art = cleanSvg(card.art);
    return res.status(200).json(card);
  } catch (e) {
    console.error(e);
    return res.status(e.status === 422 ? 422 : 502).json({
      error: e.status === 422 ? e.message : 'The AI could not make that card right now',
    });
  }
}
