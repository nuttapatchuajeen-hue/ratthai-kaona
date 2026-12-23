import { useEffect } from 'react';
import { useStore } from './lib/store.js';
import { relayout, startStory } from './lib/story.js';
import { resetWorlds } from './scene/Director.jsx';
import { Scene } from './scene/Scene.jsx';
import { Instruments } from './hud/Instruments.jsx';
import { Nav } from './hud/Nav.jsx';
import { Grab, Hero } from './sections/Hero.jsx';
import { Mission } from './sections/Mission.jsx';
import { Spacecraft } from './sections/Spacecraft.jsx';
import { Destinations } from './sections/Destinations.jsx';
import { Timeline } from './sections/Timeline.jsx';
import { Register } from './sections/Register.jsx';
import { Footer } from './sections/Footer.jsx';

resetWorlds();
relayout(document.documentElement.clientWidth, window.innerHeight);

export function App() {
  const webgl = useStore((s) => s.webgl), attempt = useStore((s) => s.attempt);

  useEffect(startStory, []);
  useEffect(() => { document.documentElement.dataset.view = webgl ? 'space' : 'flat'; }, [webgl]);

  return (
    <>
      <a className="skip" href="#mission">Skip to the mission</a>
      <Nav />
      {webgl && <Scene key={attempt} />}
      {webgl && <Grab />}
      {webgl && <Instruments />}
      <main>
        <Hero />
        <Mission />
        <Spacecraft />
        <Destinations />
        <Timeline />
        <Register />
      </main>
      <Footer />
    </>
  );
}
