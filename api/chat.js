import { chatReply } from '../chatgen.mjs';

// POST /api/chat {messages: [{role: 'user' | 'assistant', text}]}: the portfolio's "Ask my AI" chat
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) {
    return res.status(503).json({ error: 'No AI connected' });
  }
  try {
    const reply = await chatReply(req.body?.messages);
    return res.status(200).json({ reply });
  } catch (e) {
    console.error(e);
    return res.status(e.status === 400 ? 400 : 502).json({ error: e.status === 400 ? e.message : 'The AI could not answer right now' });
  }
}
