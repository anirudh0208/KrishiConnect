import test from 'node:test';
import assert from 'node:assert/strict';
import { createVoiceInputSession } from '../src/hooks/useVoiceInput.js';

test('createVoiceInputSession delivers onFinal at most once when inactivity timeout triggers stop()', async () => {
  let activeCallbacks = null;
  let finalCalls = [];
  let errorCalls = [];

  const fakeProvider = {
    isSupported: () => true,
    start(cbs) {
      activeCallbacks = cbs;
    },
    stop() {
      // Simulate Web Speech API firing accumulatedFinal inside onEnd -> onFinal after stop()
      activeCallbacks?.onFinal?.('Tomato 40 rupees', []);
      activeCallbacks?.onEnd?.({ settled: true });
    },
    abort() {},
  };

  const session = createVoiceInputSession({
    provider: fakeProvider,
    lang: 'en-IN',
    silenceTimeoutMs: 40,
    isCurrentRun: () => true,
    onListeningChange: () => {},
    onTranscriptChange: () => {},
    onInterimChange: () => {},
    onErrorCode: (code) => errorCalls.push(code),
    onFinal: (text, alts) => finalCalls.push({ text, alts }),
  });

  assert.equal(session.started, true);
  activeCallbacks.onInterim({ preview: 'Tomato 40 rupees', hasFinal: false, finalText: '' });

  await new Promise((r) => setTimeout(r, 90));
  assert.equal(finalCalls.length, 1);
  assert.equal(finalCalls[0].text, 'Tomato 40 rupees');
  assert.deepEqual(errorCalls, []);
});

test('createVoiceInputSession resets inactivity timer while active interim speech arrives', async () => {
  let activeCallbacks = null;
  const finalCalls = [];
  const errorCalls = [];

  const fakeProvider = {
    isSupported: () => true,
    start(cbs) {
      activeCallbacks = cbs;
    },
    stop() {
      activeCallbacks?.onEnd?.({ settled: false });
    },
    abort() {},
  };

  createVoiceInputSession({
    provider: fakeProvider,
    lang: 'en-IN',
    silenceTimeoutMs: 50,
    isCurrentRun: () => true,
    onListeningChange: () => {},
    onTranscriptChange: () => {},
    onInterimChange: () => {},
    onErrorCode: (code) => errorCalls.push(code),
    onFinal: (text) => finalCalls.push(text),
  });

  // Send interim chunks every 25ms up to 75ms (beyond initial 50ms silenceTimeoutMs)
  await new Promise((r) => setTimeout(r, 25));
  activeCallbacks.onInterim({ preview: 'Tomato', hasFinal: false });
  await new Promise((r) => setTimeout(r, 25));
  activeCallbacks.onInterim({ preview: 'Tomato 40 rupees', hasFinal: false });
  await new Promise((r) => setTimeout(r, 25));
  activeCallbacks.onInterim({ preview: 'Tomato 40 rupees 50 kg', hasFinal: false });

  // Deliver real final result at 90ms without premature timeout cutoff
  activeCallbacks.onFinal('Tomato 40 rupees 50 kg', []);
  await new Promise((r) => setTimeout(r, 60));

  assert.deepEqual(finalCalls, ['Tomato 40 rupees 50 kg']);
  assert.deepEqual(errorCalls, []);
});
