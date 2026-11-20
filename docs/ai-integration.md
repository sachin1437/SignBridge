# AI sign-language integration contract

SignBridge works fully without the AI module. Nothing in the product returns fake recognition output.

## Where it plugs in
`client/src/ai/RecognitionProvider.js` defines the interface. `CallContext` calls `getRecognitionProvider().start(ctx)` once a call is connected and `stop()` when media is released. The default provider is a no-op.

```js
class MyIslProvider extends RecognitionProvider {
  async start({ stream, sessionId, participantId, onResult }) { /* attach model to the local stream */ }
  async stop() { /* free model resources */ }
}
setRecognitionProvider(new MyIslProvider()); // e.g. in main.jsx
```

## RecognitionResult (emitted through `onResult`)
```json
{ "text": "string", "confidence": 0.0, "status": "idle | processing | result | error",
  "timestamp": 1760000000000, "sessionId": "<callId>", "participantId": "<userId>" }
```
`confidence` is optional. Only the signer's own device recognises the signer's video.

## Deployment options (decide with the AI team)
1. **In the browser** (TFJS / ONNX Runtime Web / MediaPipe + WebGPU/WASM): preferred. Video frames never leave the device. Read frames from `stream` (via `MediaStreamTrackProcessor` or a hidden `<video>` + canvas).
2. **Server inference**: send landmarks (not video) over a new authenticated Socket.IO namespace, e.g. `ai:landmarks` → `ai:result`. Do not stream raw frames unless unavoidable; if needed, send small keypoint arrays at a reduced rate.

## Showing results (not part of v1)
To display or share text, add a caption component fed by `onResult`, and optionally relay results to other participants with a new `ai:caption` event authorised by call membership (same check `relay()` uses). Live captions are intentionally not built yet.
