import { useRef } from 'react';
import { useStore } from '../lib/store.js';
import { SHIP } from '../lib/data.js';
import { blip } from '../lib/sound.js';
import { dom } from '../hud/Instruments.jsx';
import { Decode } from '../hud/Decode.jsx';

export function Spacecraft() {
  const system = useStore((s) => s.system), setSystem = useStore((s) => s.setSystem);
  const tabs = useRef({});
  const list = SHIP.systems;
  const part = list.find((p) => p.id === system);

  const pick = (id) => { setSystem(id); blip(); };
  const onKeyDown = (e) => {
    const i = list.indexOf(part);
    const to = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: list.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const { id } = list[(to + list.length) % list.length];
    pick(id);
    tabs.current[id]?.focus();
  };

  return (
    <section id="spacecraft" className="craft">
      <div className="craft-hold">
        <div className="craft-text">
          <h2>Kittiwake</h2>
          <p className="craft-intro">
            The ship is {SHIP.length} metres long, was put together in orbit and never lands.
            It is named after a small gull that spends its winters far out at sea.
          </p>
          <div className="parts" role="tablist" aria-label="Parts of the ship" onKeyDown={onKeyDown}>
            {list.map((p) => (
              <button
                key={p.id} id={`tab-${p.id}`} type="button" role="tab" className="part"
                aria-selected={p.id === system} aria-controls="part-panel" tabIndex={p.id === system ? 0 : -1}
                ref={(el) => { tabs.current[p.id] = el; if (el && p.id === system) dom('partAnchor')(el); }}
                onClick={() => pick(p.id)}
              >
                {p.name}
              </button>
            ))}
          </div>
          <div id="part-panel" className="part-panel" role="tabpanel" aria-labelledby={`tab-${system}`}>
            <p key={part.id} className="part-line">{part.line}</p>
            <dl className="facts">
              {part.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd><Decode text={v} /></dd></div>)}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
