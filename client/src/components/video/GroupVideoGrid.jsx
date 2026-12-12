import { VideoTile } from './VideoTile.jsx';

/** Adaptive grid: 1 = full, 2 = side by side, 3-4 = 2x2. Tiles keep a 16:9 shape so hands are not cropped. */
export function GroupVideoGrid({ tiles }) {
  const cols = tiles.length <= 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2';
  return (
    <div className={`grid flex-1 content-center gap-2 ${cols}`}>
      {tiles.map((t) => <VideoTile key={t.key} {...t.props} className="aspect-video w-full" />)}
    </div>
  );
}
