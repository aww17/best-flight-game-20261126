// World distances in metres, time in seconds. Heading zero points along positive Z.
export const STEP = 1 / 60;
export const RUNWAY = { length: 960, width: 44, elevation: 22 };
export const RING_COURSE = [
  [0, 155, 1000],
  [-210, 255, 1770],
  [-520, 375, 2500],
  [-180, 460, 3150],
  [570, 450, 3100],
  [940, 330, 2250],
  [650, 230, 1280],
  [120, 140, 680],
];
export const RING_NAMES = ['Pine climb', 'Mirror lake', 'River bend', 'High pass', 'East ridge', 'Homeward', 'Valley descent', 'Final turn'];
export const RING = { radius: 60, points: 250 };
export const AIRSPEED = { stall: 28, approach: 40, cruise: 64, max: 96 };
export const STORAGE = { best: 'alpine-courier.best.v1' };
