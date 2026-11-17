export const QUALITY_PRESETS = {
  clarity: { label: 'Sign clarity (720p, 30 fps)', width: 1280, height: 720, frameRate: 30 },
  balanced: { label: 'Balanced (480p, 30 fps)', width: 854, height: 480, frameRate: 30 },
  saver: { label: 'Data saver (360p, 24 fps)', width: 640, height: 360, frameRate: 24 },
};
export const CALL_ERRORS = {
  NotAllowedError: 'Camera or microphone permission was blocked. Allow access in your browser’s address bar, then try again.',
  PermissionDeniedError: 'Camera or microphone permission was blocked. Allow access in your browser’s address bar, then try again.',
  NotFoundError: 'No camera or microphone was found. Connect one and try again.',
  NotReadableError: 'Your camera or microphone is being used by another app. Close it and try again.',
  OverconstrainedError: 'This camera does not support the selected quality. Choose a lower quality.',
};
