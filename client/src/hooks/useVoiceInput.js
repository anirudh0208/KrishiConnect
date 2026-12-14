import { useCallback, useEffect, useRef, useState } from 'react';

function getSpeechRecognitionCtor() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

/**
 * Default Web Speech API provider implementing the provider contract so it can
 * be swapped for Sarvam AI or Google Cloud STT without changing the UI.
 */
export function createWebSpeechProvider() {
  let recognition = null;
  let sessionCounter = 0;
  let restartTimer = null;

  return {
    name: 'web-speech',
    isSupported() {
      return Boolean(getSpeechRecognitionCtor());
    },
    start({ lang = 'en-IN', onInterim, onFinal, onError, onEnd }) {
      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        onError?.('UNSUPPORTED');
        onEnd?.();
        return;
      }

      sessionCounter += 1;
      const mySession = sessionCounter;

      if (restartTimer) {
        clearTimeout(restartTimer);
        restartTimer = null;
      }

      const hadPrevious = Boolean(recognition);
      if (recognition) {
        try {
          recognition.abort();
        } catch {
          // Ignore abort cleanup error
        } finally {
          recognition = null;
        }
      }

      const beginInstance = () => {
        if (mySession !== sessionCounter) return;

        const instance = new Ctor();
        recognition = instance;
        instance.lang = lang;
        instance.continuous = true;
        instance.interimResults = true;
        instance.maxAlternatives = 3;

        let settled = false;
        let accumulatedFinal = '';
        let accumulatedAlts = [];

        instance.onresult = (event) => {
          if (mySession !== sessionCounter) return;
          let finalText = '';
          const altChunks = [[], []];
          let interim = '';
          for (let i = 0; i < event.results.length; i += 1) {
            const result = event.results[i];
            const text = result[0]?.transcript || '';
            if (result.isFinal) {
              finalText += `${text} `;
              if (result[1]?.transcript) altChunks[0].push(result[1].transcript);
              else altChunks[0].push(text);
              if (result[2]?.transcript) altChunks[1].push(result[2].transcript);
              else altChunks[1].push(text);
            } else {
              interim += `${text} `;
            }
          }
          accumulatedFinal = finalText.trim();
          accumulatedAlts = altChunks
            .map((parts) => parts.join(' ').trim())
            .filter((alt) => alt && alt !== accumulatedFinal);

          const combinedPreview = `${accumulatedFinal} ${interim.trim()}`.trim();
          if (accumulatedFinal || interim.trim()) {
            onInterim?.({
              preview: combinedPreview,
              hasFinal: Boolean(accumulatedFinal),
              finalText: accumulatedFinal,
              alternatives: accumulatedAlts,
            });
          }
        };

        instance.onerror = (event) => {
          if (mySession !== sessionCounter) return;
          const err = event?.error;
          if (err === 'no-speech' && accumulatedFinal) {
            return;
          }
          if (err === 'not-allowed') {
            if (
              typeof document !== 'undefined' &&
              document.featurePolicy?.allowsFeature?.('microphone') === false &&
              typeof navigator !== 'undefined' &&
              navigator.serviceWorker?.getRegistrations
            ) {
              navigator.serviceWorker
                .getRegistrations()
                .then((regs) => Promise.all(regs.map((r) => r.unregister())))
                .catch(() => {});
            }
            onError?.('PERMISSION_DENIED');
          } else if (err === 'service-not-allowed') {
            onError?.('SERVICE_NOT_ALLOWED');
          } else if (err === 'no-speech') {
            onError?.('NO_SPEECH');
          } else if (err === 'audio-capture') {
            onError?.('NO_MICROPHONE');
          } else if (err === 'network') {
            onError?.('NETWORK_ERROR');
          } else if (err !== 'aborted') {
            onError?.('UNKNOWN_ERROR');
          }
        };

        instance.onend = () => {
          if (recognition === instance) {
            recognition = null;
          }
          if (mySession !== sessionCounter) return;
          if (!settled && accumulatedFinal) {
            settled = true;
            onFinal?.(accumulatedFinal, accumulatedAlts);
          }
          onEnd?.({ settled });
        };

        try {
          instance.start();
        } catch {
          if (mySession !== sessionCounter) return;
          onError?.('UNKNOWN_ERROR');
          onEnd?.({ settled: false });
        }
      };

      // Yield briefly after aborting an active recognizer (e.g., EN <-> KN switch) so Android Chrome frees the mic.
      if (hadPrevious) {
        restartTimer = setTimeout(() => {
          restartTimer = null;
          beginInstance();
        }, 80);
      } else {
        beginInstance();
      }
    },
    stop() {
      if (restartTimer) {
        clearTimeout(restartTimer);
        restartTimer = null;
      }
      if (!recognition) return;
      try {
        recognition.stop();
      } catch {
        // Ignore stop errors when already stopped
      }
    },
    abort() {
      sessionCounter += 1;
      if (restartTimer) {
        clearTimeout(restartTimer);
        restartTimer = null;
      }
      if (!recognition) return;
      try {
        recognition.abort();
      } catch {
        // Ignore abort errors
      } finally {
        recognition = null;
      }
    },
  };
}

export function createVoiceInputSession({
  provider,
  lang,
  silenceTimeoutMs = 12000,
  isCurrentRun,
  onListeningChange,
  onTranscriptChange,
  onInterimChange,
  onErrorCode,
  onFinal,
}) {
  let gotFinal = false;
  let latestInterim = '';
  let timeoutId = null;
  let settleTimerId = null;

  const clearTimers = () => {
    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
    if (settleTimerId) {
      clearTimeout(settleTimerId);
      settleTimerId = null;
    }
  };

  if (!provider.isSupported()) {
    onErrorCode?.('UNSUPPORTED');
    onListeningChange?.(false);
    return { started: false, clearTimers };
  }

  onListeningChange?.(true);

  const armSilenceTimer = (delayMs) => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    timeoutId = setTimeout(() => {
      timeoutId = null;
      if (!isCurrentRun()) return;
      if (!gotFinal) {
        gotFinal = true;
        provider.stop();
        onListeningChange?.(false);
        if (latestInterim) {
          onTranscriptChange?.(latestInterim);
          onInterimChange?.('');
          onFinal?.(latestInterim, []);
        } else {
          onErrorCode?.('NO_SPEECH');
        }
      }
    }, delayMs);
  };

  armSilenceTimer(silenceTimeoutMs);

  provider.start({
    lang,
    onInterim: (payload) => {
      if (!isCurrentRun() || gotFinal) return;
      const preview = typeof payload === 'string' ? payload : payload?.preview || '';
      const hasFinal = typeof payload === 'object' ? Boolean(payload?.hasFinal) : false;
      const finalText = typeof payload === 'object' ? payload?.finalText || '' : '';

      latestInterim = preview;
      onInterimChange?.(preview);
      if (finalText) {
        onTranscriptChange?.(finalText);
      }

      // Reset inactivity timer while speech is actively arriving so speakers are not cut off mid-phrase.
      if (preview) {
        armSilenceTimer(Math.min(silenceTimeoutMs, 6000));
      }

      if (settleTimerId) {
        clearTimeout(settleTimerId);
        settleTimerId = null;
      }

      // After a finalized phrase, allow brief pause for remaining words (e.g. qty/unit) before finalizing.
      if (hasFinal) {
        settleTimerId = setTimeout(() => {
          settleTimerId = null;
          if (!isCurrentRun() || gotFinal) return;
          provider.stop();
        }, 1300);
      }
    },
    onFinal: (text, alternatives = []) => {
      if (!isCurrentRun() || gotFinal) return;
      gotFinal = true;
      clearTimers();
      onTranscriptChange?.(text);
      onInterimChange?.('');
      onListeningChange?.(false);
      onFinal?.(text, alternatives);
    },
    onError: (code) => {
      if (!isCurrentRun()) return;
      clearTimers();
      onErrorCode?.(code);
      onListeningChange?.(false);
    },
    onEnd: () => {
      if (!isCurrentRun()) return;
      clearTimers();
      onListeningChange?.(false);
      if (!gotFinal && latestInterim) {
        gotFinal = true;
        onTranscriptChange?.(latestInterim);
        onInterimChange?.('');
        onFinal?.(latestInterim, []);
      }
    },
  });

  return { started: true, clearTimers };
}

/**
 * Provider-agnostic speech recognition hook supporting `en-IN` and `kn-IN`.
 */
export function useVoiceInput({
  appLang = 'en',
  provider: customProvider = null,
  silenceTimeoutMs = 12000,
  onFinalTranscript,
} = {}) {
  const providerRef = useRef(customProvider || createWebSpeechProvider());
  const onFinalRef = useRef(onFinalTranscript);
  const clearSessionTimersRef = useRef(null);
  const activeRunRef = useRef(0);

  onFinalRef.current = onFinalTranscript;

  const [speechLang, setSpeechLang] = useState(() => (appLang === 'kn' ? 'kn-IN' : 'en-IN'));
  const speechLangRef = useRef(speechLang);
  speechLangRef.current = speechLang;
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [errorCode, setErrorCode] = useState('');

  const isSupported = providerRef.current.isSupported();

  const clearSilenceTimer = useCallback(() => {
    clearSessionTimersRef.current?.();
    clearSessionTimersRef.current = null;
  }, []);

  useEffect(() => {
    setSpeechLang(appLang === 'kn' ? 'kn-IN' : 'en-IN');
  }, [appLang]);

  const stopListening = useCallback(() => {
    clearSilenceTimer();
    providerRef.current.stop();
    setIsListening(false);
  }, [clearSilenceTimer]);

  const abortListening = useCallback(() => {
    activeRunRef.current += 1;
    clearSilenceTimer();
    providerRef.current.abort?.();
    setIsListening(false);
  }, [clearSilenceTimer]);

  const reset = useCallback(() => {
    abortListening();
    setTranscript('');
    setInterimTranscript('');
    setErrorCode('');
  }, [abortListening]);

  const startListening = useCallback(
    (overrideLang) => {
      const targetLang = overrideLang || speechLangRef.current;
      activeRunRef.current += 1;
      const runId = activeRunRef.current;
      clearSilenceTimer();
      setErrorCode('');
      setTranscript('');
      setInterimTranscript('');

      const session = createVoiceInputSession({
        provider: providerRef.current,
        lang: targetLang,
        silenceTimeoutMs,
        isCurrentRun: () => runId === activeRunRef.current,
        onListeningChange: setIsListening,
        onTranscriptChange: setTranscript,
        onInterimChange: setInterimTranscript,
        onErrorCode: setErrorCode,
        onFinal: (text, alternatives) => {
          onFinalRef.current?.(text, alternatives);
        },
      });
      clearSessionTimersRef.current = session.clearTimers;

      return session.started;
    },
    [clearSilenceTimer, silenceTimeoutMs]
  );

  useEffect(() => () => abortListening(), [abortListening]);

  return {
    isSupported,
    isListening,
    transcript,
    interimTranscript,
    errorCode,
    speechLang,
    setSpeechLang,
    startListening,
    stopListening,
    abortListening,
    reset,
  };
}
