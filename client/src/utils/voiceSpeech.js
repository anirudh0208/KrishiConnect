let activeUtterance = null;
let pendingSpeakTimer = null;

export function isSpeechSynthesisSupported() {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

// Pre-warm browser voice list so voices like Google ಕನ್ನಡ / en-IN are ready on first readback.
if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis.getVoices) {
  try {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', () => {
      window.speechSynthesis?.getVoices?.();
    });
  } catch {
    // Ignore pre-warm errors in restricted environments
  }
}

export function stopSpeaking() {
  if (pendingSpeakTimer) {
    clearTimeout(pendingSpeakTimer);
    pendingSpeakTimer = null;
  }
  activeUtterance = null;
  if (!isSpeechSynthesisSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore browser speechSynthesis errors
  }
}

function pickBestVoice(voices, lang) {
  if (!Array.isArray(voices) || voices.length === 0) return null;
  const target = String(lang || 'en-IN').toLowerCase();
  const prefix = target.split('-')[0];

  const exactMatches = voices.filter((v) => String(v.lang).toLowerCase() === target);
  if (exactMatches.length > 0) {
    return exactMatches.find((v) => /google|natural/i.test(v.name)) || exactMatches[0];
  }

  const prefixMatches = voices.filter((v) => String(v.lang).toLowerCase().startsWith(`${prefix}-`) || String(v.lang).toLowerCase() === prefix);
  if (prefixMatches.length > 0) {
    return prefixMatches.find((v) => /google|natural/i.test(v.name)) || prefixMatches[0];
  }

  return null;
}

export function speakText(text, { lang = 'en-IN', muted = false, rate = 0.95, onEnd, onError } = {}) {
  if (muted || !text || !isSpeechSynthesisSupported()) {
    onEnd?.();
    return false;
  }

  try {
    const synth = window.speechSynthesis;
    if (pendingSpeakTimer) {
      clearTimeout(pendingSpeakTimer);
      pendingSpeakTimer = null;
    }

    const utterance = new SpeechSynthesisUtterance(String(text));
    utterance.lang = lang;
    utterance.rate = rate;

    const voices = synth.getVoices ? synth.getVoices() : [];
    const matchedVoice = pickBestVoice(voices, lang);
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }

    utterance.onend = () => {
      if (activeUtterance === utterance) activeUtterance = null;
      onEnd?.();
    };
    utterance.onerror = (err) => {
      if (activeUtterance === utterance) activeUtterance = null;
      onError?.(err);
    };

    activeUtterance = utterance;

    const startSpeech = () => {
      try {
        synth.resume?.();
        synth.speak(utterance);
      } catch (err) {
        if (activeUtterance === utterance) activeUtterance = null;
        onError?.(err);
      }
    };

    // Chrome often drops an utterance when cancel() and speak() are called in the same tick.
    if (synth.speaking || synth.pending) {
      synth.cancel();
      pendingSpeakTimer = setTimeout(() => {
        pendingSpeakTimer = null;
        startSpeech();
      }, 60);
    } else {
      startSpeech();
    }

    return true;
  } catch (err) {
    activeUtterance = null;
    onError?.(err);
    return false;
  }
}
