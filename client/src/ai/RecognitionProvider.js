/**
 * Boundary between SignBridge and the (separate) Indian Sign Language recognition model.
 *
 * A provider receives the LOCAL camera stream and emits RecognitionResult objects:
 *   { text, confidence?, status: 'idle'|'processing'|'result'|'error',
 *     timestamp (ms), sessionId (callId), participantId }
 *
 * Frames should be processed in the browser (WASM/WebGL/WebGPU) when the model allows it,
 * so video is not streamed to the backend. Nothing in SignBridge depends on a provider being present.
 * See docs/ai-integration.md for the full contract.
 */
export class RecognitionProvider {
  /** @param {{ stream: MediaStream, sessionId: string, participantId: string, onResult: (r: object) => void }} ctx */
  // eslint-disable-next-line no-unused-vars
  async start(ctx) {}
  async stop() {}
}

/** Default: does nothing. There is deliberately no fake recognition output. */
export class NoopRecognitionProvider extends RecognitionProvider {}

let provider = new NoopRecognitionProvider();
export const setRecognitionProvider = (p) => { provider = p; };
export const getRecognitionProvider = () => provider;
