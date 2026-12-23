import { Icon } from '../hud/Icon.jsx';

export function Footer() {
  return (
    <footer className="foot">
      <div>
        <p className="foot-lead">ORBITAL is a work of fiction.</p>
        <p>
          There is no programme, no ship called Kittiwake and no planet called Aubade.
          Earth and Mars are real, and so are the distances and the time light takes to cross them.
        </p>
      </div>
      <div>
        <p>
          Maps of Earth, Mars and the Moon: <a href="https://www.solarsystemscope.com/textures/">Solar System Scope</a>,
          made from <a href="https://www.nasa.gov/">NASA</a> and <a href="https://www.usgs.gov/">USGS</a> data,
          used under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> with changes to colour, size and format.
        </p>
        <p>Set in Jost and B612. B612 was drawn for the cockpit screens of Airbus aircraft.</p>
      </div>
      <a className="foot-top" href="#top"><Icon name="up" />Back to Earth</a>
    </footer>
  );
}
