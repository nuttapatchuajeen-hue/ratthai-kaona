import { useEffect, useRef } from 'react';
import { rig } from '../lib/rig.js';

const GLYPHS = 'ABCDEFGHJKLMNPRSTUVXYZ0123456789°+-/';

/** Technical text that resolves character by character. Screen readers only ever get the finished text. */
export function Decode({ text, as: Tag = 'span', className, speed = 1, inView = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (rig.reduced) { el.textContent = text; return undefined; }
    let frame = 0, start = 0, io;
    const total = Math.min(260 + text.length * 16, 900) / speed;
    const run = (now) => {
      start ||= now;
      const done = ((now - start) / total) * (text.length + 5);
      let out = '';
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (i < done - 5 || ch === ' ') out += ch;
        else if (i < done) out += GLYPHS[(Math.floor(now / 38) * 7 + i * 13) % GLYPHS.length];
        else out += '\u00a0';
      }
      el.textContent = out;
      if (done < text.length + 5) frame = requestAnimationFrame(run);
      else el.textContent = text;
    };
    if (inView) {
      el.textContent = '\u00a0';
      io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); frame = requestAnimationFrame(run); } }, { rootMargin: '0px 0px -12% 0px' });
      io.observe(el);
    } else frame = requestAnimationFrame(run);
    return () => { cancelAnimationFrame(frame); io?.disconnect(); el.textContent = text; };
  }, [text, speed, inView]);
  return (
    <Tag className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" ref={ref}>{text}</span>
    </Tag>
  );
}
