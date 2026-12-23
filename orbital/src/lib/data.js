// Everything the page says about the mission lives here.
// Earth and Mars figures are real. Aubade, Kittiwake and ORBITAL are fiction,
// but their numbers are worked out from the same physics (notes beside each).

export const LIGHT = 299792.458; // km/s
export const LIGHT_YEAR = 9.4607e12; // km
export const CLOCK = 120; // the page runs 120 times faster than real time

// Order matters: these are the O in BEYOND, OUR and ORBIT.
export const ORDER = ['aubade', 'earth', 'mars'];

export const WORLDS = {
  earth: {
    id: 'earth',
    name: 'Earth',
    note: 'Home. Every distance on this page is measured from here.',
    radiusKm: 6371,
    gm: 398600.4,
    rel: 1,
    dayHours: 23.934,
    lon: 74,
    lat: 16,
    sunBearing: 280,
    phase: 80,
    craft: { name: 'Assembly dock', alt: 408 },
    orbits: [
      { a: 1.064, inc: 51.6, node: 20, phase: 0.1 },
      { a: 1.2, inc: 97, node: 64, phase: 0.55 },
      { a: 1.62, inc: 24, node: 200, phase: 0.8 },
    ],
    sites: [
      {
        id: 'siracha',
        name: 'Si Racha',
        place: 'Chonburi, Thailand',
        lat: 13.1,
        lon: 100.93,
        role: 'Downlink station',
        text: 'Two dishes on the hill above the bay catch what Kittiwake sends home. The first person to hear from Mars will probably be on the night shift here.',
        facts: [['Dishes', '2 × 13 m'], ['Shifts', '3 a day']],
      },
      {
        id: 'kourou',
        name: 'Kourou',
        place: 'French Guiana',
        lat: 5.24,
        lon: -52.77,
        role: 'Crew departure',
        text: 'Crews leave from here because the ground is already moving. This close to the equator the planet’s own spin gives a rocket 463 metres per second for free.',
        facts: [['Free speed', '463 m/s'], ['To orbit', '9 min']],
      },
      {
        id: 'atacama',
        name: 'San Pedro de Atacama',
        place: 'Chile',
        lat: -22.91,
        lon: -68.2,
        role: 'Surface rehearsal',
        text: 'Six people live in a sealed camp on the desert floor for ninety days. Every message to mission control is held back 13 minutes, so they get used to being alone with a problem.',
        facts: [['Rehearsal', '90 days'], ['Added delay', '13 min']],
      },
      {
        id: 'svalbard',
        name: 'Longyearbyen',
        place: 'Svalbard, Norway',
        lat: 78.23,
        lon: 15.39,
        role: 'Polar relay',
        text: 'A satellite on a polar orbit passes over the top of the world on every lap. One station this far north sees all of them.',
        facts: [['Passes', '14 a day'], ['Polar night', '≈ 110 days']],
      },
    ],
  },

  mars: {
    id: 'mars',
    name: 'Mars',
    note: 'Eight months away by ship. A message home takes 13 minutes.',
    radiusKm: 3390,
    gm: 42828.4,
    rel: 3390 / 6371,
    dayHours: 24.623,
    lon: 292,
    lat: 6,
    sunBearing: 278,
    phase: 66,
    craft: { name: 'Kittiwake, parked', alt: 400 },
    orbits: [
      { a: 1.118, inc: 74, node: 78, phase: 0.2 },
      { a: 1.5, inc: 93, node: 118, phase: 0.62 },
    ],
    sites: [
      {
        id: 'arcadia',
        name: 'Arcadia Planitia',
        place: 'Northern lowlands',
        lat: 40,
        lon: 200,
        role: 'Landing site',
        text: 'Flat, low and sitting on ice. The crew drills about a metre down for water, which also becomes their air and the fuel for the ride up.',
        facts: [['Stay', '510 days'], ['Ice depth', '≈ 1 m']],
      },
      {
        id: 'olympus',
        name: 'Olympus Mons',
        place: 'Tharsis',
        lat: 18.65,
        lon: 226.2,
        role: 'Weather mast',
        text: 'The tallest volcano known, 21.9 kilometres high. A mast on the rim stands above most of the dust and sees storms days before the camp does.',
        facts: [['Height', '21.9 km'], ['Width', '≈ 600 km']],
      },
      {
        id: 'jezero',
        name: 'Jezero crater',
        place: 'Edge of Isidis',
        lat: 18.38,
        lon: 77.58,
        role: 'Core store',
        text: 'A river ran into a lake here about 3.7 billion years ago. The mud it left behind is the best place we know to look for old life.',
        facts: [['Lake age', '3.7 bn yr'], ['Width', '45 km']],
      },
      {
        id: 'hellas',
        name: 'Hellas basin',
        place: 'Southern highlands',
        lat: -42.4,
        lon: 70.5,
        role: 'Low-ground survey',
        text: 'The floor lies seven kilometres below the Martian average, so the air is thickest here. That still means about one percent of what you are breathing.',
        facts: [['Depth', '−7 km'], ['Pressure', '≈ 12 mbar']],
      },
    ],
  },

  aubade: {
    id: 'aubade',
    name: 'Aubade',
    note: 'Fifty-seven years away by sail. A message home takes 11.4 years.',
    radiusKm: 7700, // 1.21 Earth radii
    gm: 398600.4 * 1.6, // 1.6 Earth masses → 10.7 m/s² at the surface
    rel: 7700 / 6371,
    dayHours: Infinity, // tidally locked
    locked: true,
    lon: 62,
    lat: 14,
    sunBearing: 284,
    phase: 66,
    craft: null,
    orbits: [], // nothing orbits here: the probes only fly past
    flybys: [
      { from: [-7, 2.6, -5], to: [6.5, 1.15, 4.6], phase: 0.0 },
      { from: [-7, 1.2, -6], to: [7, 0.2, 5.4], phase: 0.37 },
      { from: [-7, -0.4, -5.4], to: [6.6, -1.5, 4.4], phase: 0.68 },
    ],
    sites: [
      {
        id: 'dawnline',
        name: 'The dawn line',
        place: 'Morning side',
        lat: 14,
        lon: 80,
        role: 'First target',
        text: 'Aubade keeps one face to its star, so the strip between day and night never moves. It has been early morning here for about four billion years.',
        facts: [['Temperature', '4 to 11 °C'], ['Width', '≈ 900 km']],
      },
      {
        id: 'eye',
        name: 'The Eye',
        place: 'Noon ocean',
        lat: 0,
        lon: 0, // longitudes are counted from the point right under the star
        role: 'Storm watch',
        text: 'Open water under a star that is always overhead. The storm above it has nowhere to drift, so it turns in place.',
        facts: [['Temperature', '38 °C'], ['Storm width', '4,100 km']],
      },
      {
        id: 'longnight',
        name: 'Longnight glacier',
        place: 'Far side',
        lat: 22,
        lon: 138,
        role: 'Dark survey',
        text: 'This ice has never been lit by anything but auroras. The probes carry one flash lamp each, and this is where they will use it.',
        facts: [['Temperature', '−71 °C'], ['Ice', '3 km thick']],
      },
    ],
  },
};

// ───────────────────────── Say hello: three round trips, in seconds
export const HELLO = [
  { id: 'orbit', name: 'Earth orbit', km: 408 },
  { id: 'mars', name: 'Mars', km: 237.9e6 }, // 1.59 AU, Earth to Mars on arrival after a 260-day transfer
  { id: 'aubade', name: 'Aubade', km: 11.4 * LIGHT_YEAR },
];

// ───────────────────────── Kittiwake, back to front
export const SHIP = {
  length: 99,
  systems: [
    {
      id: 'drive',
      name: 'Drive',
      line: 'Seven argon thrusters push with about the weight of a full suitcase, and never stop pushing.',
      facts: [['Power', '10 MW'], ['Thrust', '250 N'], ['Burn', '8 months']],
    },
    {
      id: 'radiators',
      name: 'Radiators',
      line: 'Space has no air to carry heat away, so the reactor glows it off instead. The panels are cut to stay inside the shadow of the radiation shield.',
      facts: [['Area', '4 × 180 m²'], ['Runs at', '530 °C'], ['Sheds', '30 MW']], // 1,440 m² × 0.9σ(800 K)⁴ = 30 MW
    },
    {
      id: 'tanks',
      name: 'Tanks',
      line: 'Argon, the same gas as in a double-glazed window. It is cheap, it stores cold, and nothing makes it explode.',
      facts: [['Tanks', '8'], ['Argon each', '170 t'], ['Kept at', '−186 °C']],
    },
    {
      id: 'ring',
      name: 'Habitat ring',
      line: 'It turns three and a half times a minute, which presses the crew to the floor as hard as Mars will. They land already used to it.',
      facts: [['Radius', '28 m'], ['Spin', '3.5 rpm'], ['Floor gravity', '0.38 g']], // ω²r = 0.3665² × 28 = 3.76 m/s²
    },
    {
      id: 'antenna',
      name: 'Antenna',
      line: 'Its beam is a tenth of a degree wide. From Mars, Earth is a dot, and the dish has to stay on it while the ship moves.',
      facts: [['Dish', '7 m'], ['Beam', '0.09°'], ['From Mars', '10 Mbit/s']], // 70λ/D, Ka band
    },
  ],
};

// ───────────────────────── Destinations table
export const COMPARE = {
  rows: ['Radius', 'Gravity', 'One day', 'Message home', 'Getting there', 'Who goes'],
  earth: {
    title: 'Earth',
    values: ['6,371 km', '9.8 m/s²', '24 hours', '0.001 seconds', '9 minutes to orbit', 'Six people, 90 days'],
  },
  mars: {
    title: 'Mars',
    values: ['3,390 km', '3.7 m/s²', '24 h 40 min', '13 minutes', '8 months', 'Six people, 33 months'],
  },
  aubade: {
    title: 'Aubade',
    values: ['7,700 km', '10.7 m/s²', 'Never ends', '11.4 years', '57 years', '400 sails, no people'],
  },
};
export const LINEUP = ['earth', 'mars', 'aubade'];

// ───────────────────────── Timeline: km is distance from Earth
export const EVENTS = [
  {
    date: 'March 2041',
    title: 'Assembly',
    km: 408,
    text: 'Kittiwake is bolted together in low orbit. Engineers on the ground can talk the builders through every bolt.',
  },
  {
    date: 'September 2042',
    title: 'Moon trial',
    km: 384400,
    text: 'Three weeks around the Moon with everything switched on. Calls home start to have a pause in them.',
  },
  {
    date: 'December 2043',
    title: 'Last live call',
    km: 3.0e6,
    text: 'Two weeks out, a question takes twenty seconds to be answered. After today everyone sends letters.',
  },
  {
    date: 'August 2044',
    title: 'Mars landing',
    km: 237.9e6,
    text: 'The descent takes seven minutes. By the time Earth hears it has started, the crew has been down for six.',
  },
  {
    date: 'May 2047',
    title: 'Asteroid belt',
    km: 433.8e6,
    text: 'The crew has gone home. Kittiwake flies on empty, carrying the sails. The real belt is far emptier than this: a million kilometres between rocks is normal.',
  },
  {
    date: 'January 2052',
    title: 'Sails away',
    km: 748e6,
    text: 'Four hundred sails unfold, each four metres wide and lighter than a coin. Lasers push them to a fifth of the speed of light.',
  },
  {
    date: '2080',
    title: 'Nothing',
    km: 5.6 * LIGHT_YEAR,
    text: 'Nothing is planned between 2052 and 2109. This is what most of space, and most of the mission, is like.',
  },
  {
    date: 'January 2109',
    title: 'Aubade',
    km: 11.4 * LIGHT_YEAR,
    text: 'The sails cross in front of the planet in a quarter of a second. Their pictures reach Earth in 2120. A child born the year we started building will be 79.',
  },
];

// Named marks on the distance ruler
export const RULER = [
  { km: 1e3, label: '1,000 km' },
  { km: 384400, label: 'Moon' },
  { km: 149.6e6, label: 'Sun' },
  { km: 4.5e9, label: 'Neptune' },
  { km: 1.5e12, label: 'Comet cloud', wide: true },
  { km: LIGHT_YEAR * 4.24, label: 'Nearest star' },
];

export const ROLES = ['Pilot', 'Physician', 'Geologist', 'Engineer', 'Botanist', 'Cook'];
