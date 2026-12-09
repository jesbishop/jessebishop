// AI chat stub. The panel UI calls `ask(question)` and shows whatever string comes back.
// Later this becomes a call to a small backend that talks to Claude with the portfolio
// content as context — the UI won't need to change.

export async function ask(question) {
  await new Promise((r) => setTimeout(r, 600));
  return 'I’m not connected to an AI model yet — this chat is coming soon. In the meantime, the Contact button is the fastest way to reach me.';
}
