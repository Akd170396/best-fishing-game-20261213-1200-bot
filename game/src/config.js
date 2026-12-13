// Last Light at Kala Pier — every table the game balances on: the fourteen species and where
// and when each one bites, the four fishing spots and their palettes, the gear the shop sells,
// and the shape of a day. World logic reads these; nothing here moves.

export const VIEW = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const BEST_KEY = 'kala-pier-best-day';
export const FESTIVAL_GOAL = 1500; // coins across the week to light the festival lantern
export const FESTIVAL_DAYS = 7;
export const DAY_SECONDS = 240; // 06:00 to 22:00 at one game minute a second, before the cooler

/** The four moods of the clock. `from` is the hour each mood takes over. */
export const PHASES = [
  { id: 'dawn', name: 'Dawn', from: 6 },
  { id: 'day', name: 'Midday', from: 10 },
  { id: 'dusk', name: 'Last light', from: 17 },
  { id: 'night', name: 'Night', from: 20 },
];

export function phaseAt(hour) {
  let current = PHASES[0];
  for (const phase of PHASES) if (hour >= phase.from) current = phase;
  return current;
}

/**
 * The spots, west to east along the bay. `unlock` is the coin price of the boat ride, paid once.
 * Each spot owns a silhouette (`shore`) and a palette per mood, so the same hour looks different
 * from every jetty. `richness` multiplies rare-species weight; `deep` shifts casts toward the
 * far zone where the heavy fish hold.
 */
export const SPOTS = [
  {
    id: 'pier', name: 'Kala Pier', unlock: 0, shore: 'pier', richness: 1, deep: 0,
    blurb: 'Old planks, patient water. Sprat and perch all day.',
    sky: { dawn: ['#ffd9a0', '#ff9e7d', '#7fb2d9'], day: ['#bfe8ff', '#7ec8e3', '#4a90c4'], dusk: ['#ffb36b', '#e96a5e', '#4b3a6b'], night: ['#1b2a52', '#24365e', '#0d1830'] },
    water: { dawn: ['#3e7ea6', '#1d4e6b'], day: ['#2e9db8', '#14607e'], dusk: ['#7a4a72', '#2c2a55'], night: ['#16324f', '#081a2e'] },
  },
  {
    id: 'mangrove', name: 'Mangrove Mouth', unlock: 120, shore: 'mangrove', richness: 1.5, deep: 0.08,
    blurb: 'Roots and mud channels. Catfish sulk here; eels wake at dusk.',
    sky: { dawn: ['#ffe3ae', '#a8c686', '#5d8a72'], day: ['#cdeedd', '#8fd0b2', '#4e9271'], dusk: ['#ffb36b', '#c96f4a', '#3f4a3a'], night: ['#14261e', '#1d3a2c', '#0a1a12'] },
    water: { dawn: ['#4a7d5c', '#22473a'], day: ['#3d9979', '#175c48'], dusk: ['#5c5a3d', '#26331f'], night: ['#123528', '#061a12'] },
  },
  {
    id: 'reef', name: 'Ember Reef', unlock: 350, shore: 'reef', richness: 2.2, deep: 0.18,
    blurb: 'Warm rock, bright fish. The reef pays best at last light.',
    sky: { dawn: ['#ffd0c2', '#ff8f6b', '#6b7fc4'], day: ['#aee9ff', '#5fc9d8', '#2e7fb8'], dusk: ['#ffc46b', '#f06a4d', '#51356e'], night: ['#201a4a', '#2c2560', '#0e0c2e'] },
    water: { dawn: ['#2e7fa8', '#174a73'], day: ['#17b8b0', '#0b6e7e'], dusk: ['#8a4a6e', '#33265c'], night: ['#1c2a5e', '#0a1230'] },
  },
  {
    id: 'lagoon', name: 'Moon Lagoon', unlock: 800, shore: 'lagoon', richness: 3.2, deep: 0.28,
    blurb: 'Still, silver, and only half mapped. Something old swims here.',
    sky: { dawn: ['#e8d9ff', '#b49ae0', '#5a6bb0'], day: ['#cfe4ff', '#93b8e8', '#5577b8'], dusk: ['#ffb8d9', '#9a5ea8', '#3a2a63'], night: ['#12123a', '#1e1e52', '#07071f'] },
    water: { dawn: ['#5a6bb0', '#2c3a73'], day: ['#4a8ac4', '#21507e'], dusk: ['#6e4a8a', '#2a1e52'], night: ['#1a1e52', '#080a2e'] },
  },
];

/**
 * Fourteen species. `value` is coins per kilo, `kg` the weight range, `might` how hard it
 * fights (tension and stamina), `zones` the cast distances it holds at (near/mid/far),
 * `times` the moods it feeds in, `pattern` and `shape` how render.js draws it, and `colours`
 * are [back, belly, fin]. Rarity is the pick weight before spot richness and lure luck.
 */
export const SPECIES = [
  { id: 'sprat', name: 'Silver Sprat', rarity: 'Common', weight: 22, value: 14, kg: [0.1, 0.5], might: 0.25, zones: ['near', 'mid'], times: ['dawn', 'day', 'dusk'], spots: ['pier', 'mangrove', 'reef', 'lagoon'], pattern: 'plain', shape: 'slim', colours: ['#9fc6d8', '#eef7fa', '#6fa3ba'], note: 'Bait-shop royalty. The pier cats know your name.' },
  { id: 'perch', name: 'Amber Perch', rarity: 'Common', weight: 20, value: 20, kg: [0.3, 1.2], might: 0.4, zones: ['near', 'mid'], times: ['dawn', 'day', 'dusk'], spots: ['pier', 'mangrove'], pattern: 'stripes', shape: 'round', colours: ['#d98a3d', '#f7dcb0', '#a85a24'], note: 'Fights above its weight and knows it.' },
  { id: 'dace', name: 'Copper Dace', rarity: 'Common', weight: 20, value: 24, kg: [0.2, 0.9], might: 0.35, zones: ['mid'], times: ['day', 'dusk'], spots: ['pier', 'reef'], pattern: 'spots', shape: 'slim', colours: ['#b87333', '#f2d5b8', '#7e4a1e'], note: 'Flashes copper when it turns under the bobber.' },
  { id: 'pike', name: 'Reed Pike', rarity: 'Uncommon', weight: 13, value: 36, kg: [0.8, 3.2], might: 0.65, zones: ['mid', 'far'], times: ['dawn', 'dusk'], spots: ['pier', 'mangrove'], pattern: 'spots', shape: 'long', colours: ['#5d7d3a', '#d8e6b0', '#3a5224'], note: 'All teeth and patience. Strike the instant it commits.' },
  { id: 'catfish', name: 'Velvet Catfish', rarity: 'Uncommon', weight: 12, value: 34, kg: [1.0, 4.5], might: 0.7, zones: ['near', 'mid'], times: ['dusk', 'night'], spots: ['mangrove', 'pier'], pattern: 'plain', shape: 'round', colours: ['#4a4a63', '#a8a8c0', '#2e2e42'], note: 'Whiskers first. It tastes the hook before it takes it.' },
  { id: 'mackerel', name: 'Storm Mackerel', rarity: 'Uncommon', weight: 11, value: 40, kg: [0.5, 2.0], might: 0.8, zones: ['far'], times: ['day', 'dusk'], spots: ['reef', 'pier'], pattern: 'stripes', shape: 'slim', colours: ['#2e6b8a', '#d9f2f7', '#174a63'], note: 'Runs in silver bursts. Ease off or lose the line.' },
  { id: 'grouper', name: 'Coral Grouper', rarity: 'Rare', weight: 7, value: 58, kg: [1.5, 6.0], might: 0.95, zones: ['mid', 'far'], times: ['day', 'dusk'], spots: ['reef'], pattern: 'spots', shape: 'round', colours: ['#c4503d', '#f7cdb0', '#8a2e20'], note: 'A reef landlord. It will try to take your line home.' },
  { id: 'lantern', name: 'Blue Lanternfish', rarity: 'Rare', weight: 7, value: 66, kg: [0.2, 0.8], might: 0.45, zones: ['mid', 'far'], times: ['night'], spots: ['reef', 'lagoon', 'pier'], pattern: 'glow', shape: 'round', colours: ['#2e4ad8', '#b0d8ff', '#1a2e8a'], note: 'Carries its own lamp. The bay answers with a hundred more.' },
  { id: 'eel', name: 'Moon Eel', rarity: 'Rare', weight: 6, value: 62, kg: [0.8, 3.0], might: 0.85, zones: ['near', 'mid'], times: ['night', 'dusk'], spots: ['mangrove', 'lagoon'], pattern: 'glow', shape: 'eel', colours: ['#7d8ac4', '#eef0ff', '#4a5596'], note: 'It ties itself in knots around anything it dislikes. Including line.' },
  { id: 'trout', name: 'Prism Trout', rarity: 'Rare', weight: 5, value: 84, kg: [0.6, 2.4], might: 0.9, zones: ['far'], times: ['dawn', 'dusk'], spots: ['lagoon', 'reef'], pattern: 'spots', shape: 'slim', colours: ['#3da88a', '#ffe8f2', '#c4508a'], note: 'Every scale a different hour of the day.' },
  { id: 'sailfish', name: 'Sunset Sailfish', rarity: 'Epic', weight: 3.2, value: 120, kg: [4, 14], might: 1.3, zones: ['far'], times: ['dusk', 'day'], spots: ['reef', 'lagoon'], pattern: 'stripes', shape: 'sail', colours: ['#e96a3d', '#ffd9a0', '#7a2e63'], note: 'Raises its sail and the whole bay watches the fight.' },
  { id: 'ray', name: 'Obsidian Ray', rarity: 'Epic', weight: 2.6, value: 132, kg: [3, 11], might: 1.2, zones: ['mid', 'far'], times: ['night', 'dusk'], spots: ['lagoon', 'mangrove'], pattern: 'spots', shape: 'ray', colours: ['#26263a', '#8a8ab0', '#12121f'], note: 'A shadow with wings. It pulls like the tide itself.' },
  { id: 'arowana', name: 'Gilded Arowana', rarity: 'Epic', weight: 2.0, value: 185, kg: [1, 4], might: 1.1, zones: ['mid'], times: ['dawn'], spots: ['lagoon'], pattern: 'plain', shape: 'long', colours: ['#d8a83d', '#fff2c9', '#a87a1e'], note: 'Old coins, old luck. It only feeds while the mist is on the water.' },
  { id: 'leviathan', name: 'Kala, the Bay Mother', rarity: 'Legendary', weight: 0.7, value: 480, kg: [18, 40], might: 1.7, zones: ['far'], times: ['night', 'dusk'], spots: ['lagoon'], pattern: 'glow', shape: 'sail', colours: ['#3a2a73', '#b49ae0', '#ffd36b'], note: 'The reason the pier has a lantern. Land her, or be a story.' },
];

export const RARITY_COLOURS = {
  Common: '#b8c9d4', Uncommon: '#7dd87d', Rare: '#5ec8e8', Epic: '#c48ae8', Legendary: '#ffd36b',
};

/**
 * The shop's five tracks. `levels` names each tier; the price of the next tier is
 * `base * (level + 1)^1.6`, rounded to fives. Effects are read in world.js:
 * rod = reel speed and cast reach, line = tension ceiling, lure = bite window and rare luck,
 * cooler = minutes in the day, lantern = night bite speed and glow.
 */
export const GEAR = [
  { id: 'rod', name: 'Rod', icon: '🎣', base: 60, levels: ['Bamboo Cane', 'Split-Cane Rod', 'Glassfibre Rod', 'Carbon Longcast', 'Kala Master Rod'], blurb: 'Reels faster, casts farther.' },
  { id: 'line', name: 'Line', icon: '🧵', base: 45, levels: ['Twine', 'Braided Line', 'Fluoro Line', 'Titanium Leader', 'Moon-Silk Line'], blurb: 'Holds more tension before it sings, then snaps.' },
  { id: 'lure', name: 'Lure & Bait', icon: '🪱', base: 40, levels: ['Garden Worm', 'Shrimp Paste', 'Glass Minnow Lure', 'Prism Spoon', 'Lantern Moth'], blurb: 'Longer bite window, rarer fish take notice.' },
  { id: 'cooler', name: 'Cooler & Clock', icon: '🧊', base: 50, levels: ['Tin Bucket', 'Foam Cooler', 'Ice Chest', 'Harbour Freezer', 'Festival Cold-Store'], blurb: 'A longer day: +35 minutes a tier.' },
  { id: 'lantern', name: 'Pier Lantern', icon: '🏮', base: 35, levels: ['Candle Jar', 'Oil Lantern', 'Storm Lantern', 'Harbour Beacon', 'Festival Sun'], blurb: 'Night fish bite sooner and glow brighter.' },
];

export function gearPrice(track, level) {
  if (level >= track.levels.length - 1) return null;
  return Math.round((track.base * Math.pow(level + 1, 1.6)) / 5) * 5;
}

/** Cast zones by landing x: where the bobber falls decides who is underneath it. */
export const ZONES = [
  { id: 'near', name: 'the shallows', to: 620 },
  { id: 'mid', name: 'the channel', to: 920 },
  { id: 'far', name: 'the deep', to: Infinity },
];

export function zoneAt(x) {
  for (const zone of ZONES) if (x < zone.to) return zone;
  return ZONES[ZONES.length - 1];
}
