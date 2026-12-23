import { useEffect, useRef } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { rig } from '../lib/rig.js';
import { useStore } from '../lib/store.js';
import { COMPARE, LINEUP, WORLDS } from '../lib/data.js';
import { goTo } from '../lib/story.js';

const WIDEST = Math.max(...LINEUP.map((id) => WORLDS[id].rel));

export function Destinations() {
  const shelf = useRef(null), heads = useRef([]);
  const webgl = useStore((s) => s.webgl);

  // The scene puts each world over its column, so it needs to know where the columns are.
  useEffect(() => {
    const measure = () => {
      if (!shelf.current) return;
      const box = shelf.current.getBoundingClientRect();
      const cols = heads.current.map((el) => el.getBoundingClientRect());
      const px = Math.min(box.height, cols[2].width) * 0.46 / WIDEST;
      rig.columns = { x: cols.map((c) => c.left + c.width / 2), y: box.top + window.scrollY + box.height / 2, px };
      shelf.current.style.setProperty('--px', `${px.toFixed(1)}px`);
    };
    measure();
    window.addEventListener('orbital:layout', measure);
    ScrollTrigger.addEventListener('refresh', measure);
    return () => {
      window.removeEventListener('orbital:layout', measure);
      ScrollTrigger.removeEventListener('refresh', measure);
    };
  }, []);

  const visit = (id) => {
    useStore.getState().setWorld(id);
    goTo(0);
    document.querySelector(webgl ? '.grab' : ".slot[aria-pressed='true']")?.focus({ preventScroll: true });
  };

  return (
    <section id="destinations" className="dest">
      <h2>Three worlds, drawn to one scale</h2>
      <p className="dest-lede">Mars is about half as wide as Earth. Aubade is a fifth wider.</p>
      <div className="dest-shelf" ref={shelf} aria-hidden="true">
        {LINEUP.map((id) => <span key={id}><i style={{ '--rel': WORLDS[id].rel }} /></span>)}
      </div>
      <table className="compare">
        <thead>
          <tr>
            <td />
            {LINEUP.map((id, i) => <th key={id} scope="col" ref={(el) => { heads.current[i] = el; }}>{COMPARE[id].title}</th>)}
          </tr>
        </thead>
        <tbody>
          {COMPARE.rows.map((row, r) => (
            <tr key={row}>
              <th scope="row">{row}</th>
              {LINEUP.map((id) => <td key={id}>{COMPARE[id].values[r]}</td>)}
            </tr>
          ))}
          <tr className="compare-visit">
            <th scope="row"><span className="sr-only">Look closer</span></th>
            {LINEUP.map((id) => <td key={id}><button type="button" className="link" onClick={() => visit(id)}>{webgl ? 'Turn' : 'Read about'} {COMPARE[id].title}</button></td>)}
          </tr>
        </tbody>
      </table>
    </section>
  );
}
