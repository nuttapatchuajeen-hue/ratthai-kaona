import { useEffect, useRef, useState } from 'react';
import { useStore } from '../lib/store.js';
import { HELLO, LIGHT } from '../lib/data.js';
import { distance } from '../lib/format.js';
import { blip } from '../lib/sound.js';

const YEAR = 365.25 * 24 * 3600;
/** There and back, in seconds. */
const TRIPS = HELLO.map((h) => ({ ...h, wait: (2 * h.km) / LIGHT }));

const clock = (ms) => new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
const day = (ms) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const minSec = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function waitText(s) {
  if (s < 1) return `${s.toFixed(3)} seconds`;
  if (s < 3600) return `${Math.floor(s / 60)} minutes ${Math.floor(s % 60)} seconds`;
  return `${(s / YEAR).toFixed(1)} years`;
}

/** What a row says once the hello is on its way. */
function answerText(trip, sent, now) {
  const left = trip.wait - (now - sent) / 1000;
  if (left <= 0) return `Answered after ${waitText(trip.wait)}`;
  if (trip.wait < 3600) return `Answer in ${minSec(left)}`;
  return `Answer on ${day(sent + trip.wait * 1000)}`;
}

export function Mission() {
  const sent = useStore((s) => s.hello);
  const [now, setNow] = useState(0);
  const [news, setNews] = useState('');
  const pulses = useRef([]);
  const mars = TRIPS.find((t) => t.id === 'mars');
  const home = sent !== null && now - sent > mars.wait * 1000;

  const send = () => {
    const at = Date.now();
    useStore.getState().set({ hello: at });
    setNow(at);
    setNews(`Hello sent at ${clock(at)}. Earth orbit has already answered. Mars will answer at ${clock(at + mars.wait * 1000)}.`);
    blip('send');
  };

  // The clocks are real, so they tick four times a second whether or not this part is on screen.
  useEffect(() => {
    if (sent === null || home) return undefined;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [sent, home]);

  useEffect(() => {
    if (!home) return;
    setNews('Mars has answered.');
    blip('open');
  }, [home]);

  // Each send restarts the dots, including the one that never seems to move.
  useEffect(() => {
    if (sent === null) return undefined;
    const runs = pulses.current.map((el, i) => el?.animate(
      [{ left: '0%' }, { left: '100%' }],
      { duration: Math.max(TRIPS[i].wait * 1000, 1), delay: sent - Date.now(), fill: 'both' },
    ));
    return () => runs.forEach((r) => r?.cancel());
  }, [sent]);

  return (
    <section id="mission" className="mission">
      <div className="mission-intro">
        <h2>Say hello from Mars, then wait 26 minutes</h2>
        <p>
          Radio travels at the speed of light, and nothing is faster. From low orbit that feels like no time at all.
          From Mars it is thirteen minutes out and thirteen minutes back, so a crew with a problem has to start solving it alone.
        </p>
        <p>
          ORBITAL is planned around that wait. In December 2043 six people leave for Mars, stay for 510 days and come home.
          Their ship then carries four hundred sails out past the asteroid belt and sends them on to Aubade, 11.4 light-years away.
        </p>
      </div>

      <div className="hello pane">
        <div className="hello-head">
          <div>
            <h3>Send three hellos at once</h3>
            <p className="soft">The dots move at the speed of light, on a real clock.</p>
          </div>
          <button type="button" className="button" onClick={send}>{sent === null ? 'Say hello' : 'Say hello again'}</button>
        </div>

        <ol className="trips">
          {TRIPS.map((trip, i) => (
            <li key={trip.id} className="trip" data-back={(sent !== null && now - sent >= trip.wait * 1000) || undefined}>
              <p className="trip-name">{trip.name}<span className="data dim">{distance(trip.km)}</span></p>
              <div className="trip-line" aria-hidden="true">
                <span className="trip-end">You</span>
                <span className="trip-track">
                  <i className="trip-there" />
                  {sent !== null && <i className="trip-dot" ref={(el) => { pulses.current[i] = el; }} />}
                </span>
                <span className="trip-end">You</span>
                <span className="trip-turn">{trip.name}</span>
              </div>
              <p className="trip-wait data">{sent === null ? waitText(trip.wait) : answerText(trip, sent, now)}</p>
            </li>
          ))}
        </ol>

        <p className="hello-note">
          {sent === null
            ? 'Times are for the full round trip.'
            : home
              ? `Sent at ${clock(sent)}. Mars answered at ${clock(sent + mars.wait * 1000)}.`
              : `Sent at ${clock(sent)}. Keep this page open and Mars will answer at ${clock(sent + mars.wait * 1000)}.`}
        </p>
        <p className="sr-only" role="status">{news}</p>
      </div>
    </section>
  );
}
