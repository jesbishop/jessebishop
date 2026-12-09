let cancelActiveVoice;

const fallback = 'Try Chrome or use Windows voice typing (Win + H) in the message field.';
const errors = {
  'not-allowed': 'Microphone or speech access was blocked. Check this site’s microphone permission.',
  'service-not-allowed': `Speech recognition is unavailable in this browser. ${fallback}`,
  'audio-capture': 'No microphone was found. Check your microphone connection and permissions.',
  'no-speech': 'No speech was detected. Tap the microphone to try again.',
  'network': `The browser couldn’t reach its speech service. ${fallback}`,
  'language-not-supported': 'The browser’s speech service doesn’t support your current language.',
};

export function initVoicePill(button, { announce, onChange, onTranscript, onUnavailable }) {
  const icon = button.querySelector('.msr');
  const timer = button.querySelector('.voice-time');
  let session, gesture, ignoreClick = false;

  function render(state = '') {
    button.dataset.voiceState = state;
    button.setAttribute('aria-pressed', String(Boolean(state)));
    const label = state === 'stopping' ? 'Finishing dictation'
      : state === 'starting' ? 'Cancel dictation' : state ? 'End dictation' : 'Dictate message';
    button.setAttribute('aria-label', label);
    button.title = state ? `${label} · Esc to cancel` : label;
    icon.textContent = state ? 'stop' : 'mic';
    onChange();
  }

  function finish(current, error = '', discard = false) {
    if (session !== current) return;
    clearInterval(current.clock);
    clearTimeout(current.deadline);
    session = undefined;
    if (cancelActiveVoice === cancel) cancelActiveVoice = undefined;
    render();
    if (!discard && current.confirmed && current.transcript) {
      onTranscript(current.transcript);
    } else {
      announce(error || (discard ? '' : 'No speech was detected. Tap the microphone to try again.'));
    }
  }

  function cancel(message = '') {
    const current = session;
    if (!current) return;
    finish(current, message, true);
    if (!current.ended) current.recognition.abort();
  }

  function stop() {
    const current = session;
    if (!current || button.dataset.voiceState === 'stopping') return;
    if (button.dataset.voiceState === 'starting') { cancel('Dictation canceled.'); return; }
    current.confirmed = true;
    if (current.ended) { finish(current); return; }
    render('stopping');
    announce('Finishing dictation…');
    current.deadline = setTimeout(() => {
      finish(current, 'Dictation timed out. Tap the microphone to try again.');
      current.recognition.abort();
    }, 5000);
    current.recognition.stop();
  }

  function start() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      announce(`Dictation is unavailable in this browser. ${fallback}`);
      onUnavailable();
      return;
    }
    cancelActiveVoice?.();
    const recognition = new SpeechRecognition();
    const current = { recognition, transcript: '', confirmed: false, ended: false };
    session = current;
    cancelActiveVoice = cancel;
    recognition.lang = navigator.language;
    recognition.continuous = true;
    timer.textContent = '0:00';
    render('starting');
    announce('Starting microphone…');

    recognition.onstart = () => {
      if (session !== current) return;
      const startedAt = Date.now();
      current.clock = setInterval(() => {
        const seconds = Math.floor((Date.now() - startedAt) / 1000);
        timer.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
      }, 250);
      render('listening');
      announce('Listening…');
    };
    recognition.onresult = ({ results }) => {
      if (session !== current) return;
      current.transcript = Array.from(results).filter((entry) => entry.isFinal)
        .map((entry) => entry[0].transcript.trim()).join(' ').trim();
    };
    function onRecognitionEnd(error) {
      if (session !== current || current.ended) return;
      current.ended = true;
      clearInterval(current.clock);
      if (current.confirmed || !current.transcript) {
        finish(current, error);
      } else {
        render('ready');
        announce('Click End to add your dictation.');
      }
    }
    recognition.onerror = ({ error }) => onRecognitionEnd(errors[error] || 'Dictation ended. Tap the microphone to try again.');
    recognition.onend = () => onRecognitionEnd();

    try {
      recognition.start();
    } catch {
      finish(current, 'The microphone couldn’t start. Check its permissions and try again.');
    }
  }

  button.addEventListener('click', () => {
    if (ignoreClick) { ignoreClick = false; return; }
    if (session) stop();
    else start();
  });
  button.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0 || gesture) return;
    ignoreClick = false;
    const press = { id: event.pointerId, x: event.clientX, held: false };
    gesture = press;
    button.setPointerCapture(press.id);
    if (!session) press.timeout = setTimeout(() => {
      press.held = true;
      start();
    }, 300);
  });
  button.addEventListener('pointermove', (event) => {
    if (gesture?.id !== event.pointerId || !session || gesture.x - event.clientX < 64) return;
    gesture.held = true;
    cancel('Dictation canceled.');
  });
  function endGesture(event) {
    if (gesture?.id !== event.pointerId) return;
    const { held, timeout } = gesture;
    gesture = undefined;
    clearTimeout(timeout);
    if (!held) return;
    if (event.type === 'pointerup') {
      ignoreClick = true;
      setTimeout(() => { ignoreClick = false; }, 0);
    } else cancel();
  }
  button.addEventListener('pointerup', endGesture);
  button.addEventListener('pointercancel', endGesture);
  button.addEventListener('lostpointercapture', endGesture);

  return {
    get active() { return Boolean(session); },
    cancel(message) {
      clearTimeout(gesture?.timeout);
      gesture = undefined;
      cancel(message);
    },
  };
}
