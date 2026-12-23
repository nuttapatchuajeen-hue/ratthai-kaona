// Only in the copy that lives inside the main website (npm run build:site, see vite.config.js).
// There js/mourning.js lays a message across the top of every page until the visitor closes it.
import { setBanner } from './lib/story.js';

export function makeRoomForBanner() {
  const size = new ResizeObserver(([{ target }]) => setBanner(target.offsetHeight)); // 0 once it is closed
  const arrival = new MutationObserver(() => {
    const banner = document.getElementById('md-mourn-bar');
    if (!banner) return;
    arrival.disconnect();
    size.observe(banner);
  });
  arrival.observe(document.body, { childList: true }); // the script waits for the page, so this is always first
}
