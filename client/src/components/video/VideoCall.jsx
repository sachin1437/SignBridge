import { VideoTile } from './VideoTile.jsx';

/** One-to-one stage. The remote signer gets the large tile; your preview sits beside it, never on top of it. */
export function VideoCall({ remote, local }) {
  return (
    <div className="grid flex-1 content-center gap-3 lg:grid-cols-[minmax(0,3fr)_minmax(0,1fr)] lg:items-start">
      <VideoTile {...remote} className="aspect-video max-h-[70vh] w-full" />
      <VideoTile {...local} className="aspect-video w-full max-w-sm justify-self-center lg:max-w-none" />
    </div>
  );
}
