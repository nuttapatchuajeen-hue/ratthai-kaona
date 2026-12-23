import { useEffect, useRef, useState } from 'react';
import { rig } from '../lib/rig.js';
import { ROLES } from '../lib/data.js';
import { int } from '../lib/format.js';
import { blip } from '../lib/sound.js';

const LIMIT = 500; // grams
const EMPTY = { name: '', role: '', thing: '', grams: '' };

/** One message per field, each saying what is wrong and what would be right. */
function check({ name, role, thing, grams }) {
  const wrong = {};
  const n = name.trim(), t = thing.trim(), g = grams.trim().replace(',', '.');
  if (!n) wrong.name = 'Enter your name, the way you want it on your seat.';
  else if (n.length < 2) wrong.name = 'That is one letter. Enter your full name.';
  if (!role) wrong.role = 'Choose a role. There are no passengers on this ship.';
  if (!t) wrong.thing = 'Name the object you would bring.';
  const weight = Number(g);
  if (!g) wrong.grams = 'Enter its weight in grams, for example 120.';
  else if (!Number.isFinite(weight)) wrong.grams = 'Use numbers only, for example 120.';
  else if (weight <= 0) wrong.grams = 'The weight has to be more than 0 g.';
  else if (weight > LIMIT) wrong.grams = `That is ${int(Math.ceil(weight - LIMIT))} g too heavy. The limit is ${LIMIT} g.`;
  return wrong;
}

function Field({ id, label, hint, error, children }) {
  return (
    <div className="field" data-wrong={error ? '' : undefined}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? <p id={`${id}-note`} className="field-error">{error}</p> : hint && <p id={`${id}-note`} className="field-hint">{hint}</p>}
    </div>
  );
}

export function Register() {
  const [form, setForm] = useState(EMPTY);
  const [wrong, setWrong] = useState({});
  const [done, setDone] = useState(false);
  const box = useRef(null), card = useRef(null), returning = useRef(false), text = useRef(null);

  // Home shines next to this text, so the scene needs to know where the text is.
  useEffect(() => {
    const section = text.current.parentElement;
    const measure = () => {
      const t = text.current.getBoundingClientRect();
      rig.join = { left: t.left, top: t.top - section.getBoundingClientRect().top };
    };
    const seen = new ResizeObserver(measure);
    seen.observe(section); seen.observe(text.current);
    window.addEventListener('orbital:layout', measure);
    return () => { seen.disconnect(); window.removeEventListener('orbital:layout', measure); };
  }, []);

  const change = (key) => (e) => {
    const next = { ...form, [key]: e.target.value };
    setForm(next);
    if (wrong[key]) setWrong({ ...wrong, [key]: check(next)[key] }); // a message goes away as soon as it is dealt with
  };

  const submit = (e) => {
    e.preventDefault();
    const found = check(form);
    setWrong(found);
    const first = ['name', 'role', 'thing', 'grams'].find((k) => found[k]);
    if (first) { box.current.querySelector(`[name="${first}"]`)?.focus(); return; }
    setDone(true);
    blip('send');
  };

  // The card is shorter than the form. In a low window its top would end up behind the bar, so both come back into view.
  useEffect(() => {
    if (done || returning.current) {
      const pane = done ? card.current : box.current;
      (done ? pane : pane.querySelector('[name="name"]')).focus({ preventScroll: true });
      const clear = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
      if (pane.getBoundingClientRect().top < clear) pane.scrollIntoView();
    }
    returning.current = done;
  }, [done]);

  const input = (key) => ({
    id: `f-${key}`, name: key, value: form[key], onChange: change(key),
    'aria-invalid': wrong[key] ? true : undefined,
    'aria-describedby': wrong[key] || key === 'grams' ? `f-${key}-note` : undefined,
  });
  const grams = Number(form.grams.replace(',', '.'));

  return (
    <section id="register" className="join">
      <div className="join-text" ref={text}>
        <h2>Bring one thing from home</h2>
        <p>
          Everyone on the Mars crew may take one personal object, up to {LIMIT} grams.
          Say who you are, what you would do on board and what you would pack.
        </p>

        {done ? (
          <article className="card pane" ref={card} tabIndex={-1} aria-labelledby="card-title">
            <p id="card-title" className="card-title">You have a seat</p>
            <p className="card-name">{form.name.trim()}</p>
            <dl className="facts">
              <div><dt>Role</dt><dd>{form.role}</dd></div>
              <div><dt>Leaves</dt><dd>December 2043</dd></div>
              <div><dt>Messages home</dt><dd>13 minutes</dd></div>
            </dl>
            <p className="card-thing">
              Packed: {form.thing.trim()}, {int(grams)} g.{' '}
              {grams < LIMIT ? `${int(LIMIT - grams)} g to spare.` : 'Exactly on the limit.'}
            </p>
            <p className="soft">This card exists only on this page. Nothing was sent, and closing the tab deletes it.</p>
            <div className="row">
              <button type="button" className="button quiet" onClick={() => setDone(false)}>Change something</button>
            </div>
          </article>
        ) : (
          <form className="form pane" ref={box} onSubmit={submit} noValidate>
            <Field id="f-name" label="Full name" error={wrong.name}>
              <input {...input('name')} type="text" autoComplete="off" maxLength={60} />
            </Field>
            <Field id="f-role" label="Role on board" error={wrong.role}>
              <select {...input('role')} data-empty={!form.role || undefined}>
                <option value="" disabled>Choose a role</option>
                {ROLES.map((r) => <option key={r}>{r}</option>)}
              </select>
            </Field>
            <div className="field-pair">
              <Field id="f-thing" label="Your object" error={wrong.thing}>
                <input {...input('thing')} type="text" autoComplete="off" maxLength={60} />
              </Field>
              <Field id="f-grams" label="Weight in grams" hint={`Up to ${LIMIT}`} error={wrong.grams}>
                <input {...input('grams')} type="text" inputMode="decimal" autoComplete="off" maxLength={8} />
              </Field>
            </div>
            <div className="row form-end">
              <button type="submit" className="button">Register</button>
              <p className="soft">The programme is made up. Nothing you type is sent or stored.</p>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
