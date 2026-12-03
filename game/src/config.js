// Grand Prix Puncak Neon: every number the game shares, in one place.
// The world is a night mountain circuit; the canvas is 1280 by 720 and the
// follow camera shows it at ZOOM, so a car reads large and speed reads fast.
export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;
export const CAMERA_ZOOM = 2.0;
export const RACE_LAPS = 3;
export const CAR_COUNT = 5;

// The track is a closed loop of world units; a lap takes about half a minute.
export const TRACK_WIDTH = 112;
export const SAMPLE_STEP = 8;

// How hard a car may steer, how fast it may go and how it slows off the road.
export const MAX_STEER = 2.6;
export const OFF_TRACK_DRAG = 1.6;
export const OFF_TRACK_MAX_SPEED = 80;
export const RESPAWN_OFFSET = 150;

// Drift fills the boost meter; a full meter buys one burst of speed.
export const BOOST_FILL_RATE = 0.55;
export const BOOST_DRAIN_RATE = 0.7;
export const BOOST_ACCEL = 160;
export const BOOST_TIME = 1.6;

// The countdown lights, one second apart, then the green light.
export const COUNTDOWN_SECONDS = 3;

// Screenshots stage a scene from a seed, so the same seed always frames the same race.
export const DEFAULT_SEED = 7;

// Colours of the night: deep sky, neon edges, warm tunnel lamps.
export const COLOR_SKY_TOP = '#04040f';
export const COLOR_SKY_BOTTOM = '#0c1233';
export const COLOR_ASPHALT = '#232636';
export const COLOR_ASPHALT_DARK = '#1b1e2c';
export const COLOR_EDGE_LEFT = '#22e6ff';
export const COLOR_EDGE_RIGHT = '#ff3df0';
export const COLOR_CENTER_DASH = '#3a3f5c';
export const COLOR_BRIDGE_DECK = '#2e3247';
export const COLOR_TUNNEL_ROCK = '#141726';
export const COLOR_LAMP = '#ffd27a';
