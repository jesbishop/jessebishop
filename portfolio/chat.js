// The "Ask my AI" chat: sends the conversation to /api/chat, which answers from about-me.md.

export async function ask(question, history = []) {
  const messages = [...history, { role: 'user', text: question }];
  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.reply) return data.reply;
    if (res.status === 503) return 'I’m not connected right now. The Contact button is the fastest way to reach Jesse.';
  } catch { /* offline */ }
  return 'Sorry, I couldn’t answer that just now. Try again in a moment, or use the Contact button to reach Jesse.';
}
