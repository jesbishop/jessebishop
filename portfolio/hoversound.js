// A short sound for hovering, played through Web Audio so quick passes can overlap.
// Browsers keep a page silent until the visitor's first click or key press; hovers
// before that make no sound, and are dropped rather than queued up.
export function hoverSound(url, volume = 0.3) {
  let ctx = null, gain = null, buffer = null;
  const data = fetch(url).then((r) => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.arrayBuffer(); });
  data.catch((err) => console.warn('hover sound', err));

  function wake() {
    if (!ctx) {
      if (!window.AudioContext) return;
      ctx = new AudioContext();
      gain = ctx.createGain();
      gain.gain.value = volume;
      gain.connect(ctx.destination);
      data.then((bytes) => ctx.decodeAudioData(bytes)).then((b) => { buffer = b; }).catch(() => {});
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }
  for (const type of ['pointerdown', 'pointerup', 'keydown']) window.addEventListener(type, wake, { passive: true, capture: true });

  return () => {
    if (!ctx || ctx.state !== 'running') wake();
    if (!buffer || ctx.state !== 'running') return;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(gain);
    source.start();
  };
}
