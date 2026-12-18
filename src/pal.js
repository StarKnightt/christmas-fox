// One hand-tuned palette for the whole game. Cool dusk blues and violets, one warm
// accent family (window gold), a red for the scarf and ribbons, pine greens.
// There is no pure black anywhere: the darkest value is a deep indigo ink.
export const P = {
  ink: '#251f4a',
  ink2: '#352c63',
  ink3: '#463a7a',

  // sky, top to horizon
  sky0: '#2e2c6a',
  sky1: '#3a3782',
  sky2: '#4b4396',
  sky3: '#6351a5',
  sky4: '#8463ad',
  sky5: '#a875ad',
  sky6: '#cb88a5',
  sky7: '#e89f97',
  sky8: '#f6be92',
  sky9: '#fcdaa6',

  // snow ramp, lit to deep shade
  snow0: '#fbfdff',
  snow1: '#e6eeff',
  snow2: '#c9d7f8',
  snow3: '#a9b9ec',
  snow4: '#8898da',
  snow5: '#6c79c0',
  snow6: '#555fa3',
  snowWarm: '#ffe9d6',
  snowPink: '#f3d3e4',

  // distant layers (hazy, low contrast)
  mtnFar: '#9c8cc2',
  mtnFarLit: '#dcaec2',
  mtnFarSh: '#8a7ab6',
  mtnNear: '#7a6cb2',
  mtnNearLit: '#b596c4',
  mtnNearSh: '#695ca4',
  forestFar: '#5c5fa3',
  forestFar2: '#505396',
  hillSnow: '#b9b9e6',
  hillSnowLit: '#d4d2f3',
  hillSnowSh: '#9a9bd3',
  backPine: '#40578a',
  backPine2: '#354a7c',
  backPine3: '#2c3d6d',
  backSnow: '#bfc9ef',

  // play-layer pines
  pine0: '#1b4a55',
  pine1: '#22605f',
  pine2: '#2e7d6c',
  pine3: '#439c78',
  pine4: '#6cc08c',
  trunk: '#6b4352',
  trunkD: '#4f3046',

  // wood
  wood0: '#b98a66',
  wood1: '#9b6a57',
  wood2: '#7d5049',
  wood3: '#5f3a43',
  wood4: '#47293c',

  // plaster
  cream0: '#fbe9cf',
  cream1: '#efd6ba',
  cream2: '#d6b7a6',
  cream3: '#b4969a',
  cream4: '#8f7690',

  // rose plaster
  rose0: '#fde0d8',
  rose1: '#f0c3c6',
  rose2: '#d6a3b5',
  rose3: '#ae84a3',

  // brick
  // brick: a dusty rose that falls to plum. It used to be orange-red, and the fox vanished on it.
  brick0: '#c98287',
  brick1: '#a96372',
  brick2: '#894b65',
  brick3: '#673757',
  // painted planks
  wallBlue0: '#a5b4e4',
  wallBlue1: '#8696cf',
  wallBlue2: '#6878b4',
  wallBlue3: '#505e97',
  navy0: '#8a9add',
  navy1: '#6373bd',
  navy2: '#4a579c',
  navy3: '#37417b',
  mortar: '#d9b8a8',

  // stone
  stone0: '#b3b7d9',
  stone1: '#9396bd',
  stone2: '#7375a1',
  stone3: '#585a85',

  // roof and wall accents
  red0: '#ff7d70',
  red1: '#e3444c',
  red2: '#b22f48',
  red3: '#842543',
  teal0: '#6fb3bd',
  teal1: '#4a8a9c',
  teal2: '#386b84',
  teal3: '#2b5270',
  plum0: '#a67fbd',
  plum1: '#8660a3',
  plum2: '#6b4888',
  plum3: '#523670',
  sage0: '#8fc0a0',
  sage1: '#62a088',
  sage2: '#478070',
  sage3: '#35625e',
  must0: '#f6cf7a',
  must1: '#e0a955',
  must2: '#bd8248',
  must3: '#935f42',

  // windows
  glass0: '#7a8cc8',
  glass1: '#5c6dab',
  glass2: '#48578f',
  glass3: '#3a4678',
  lit0: '#fffbe0',
  lit1: '#fff0a8',
  lit2: '#ffd96a',
  lit3: '#ffb84a',
  lit4: '#f58f3c',
  lit5: '#d9693a',

  gold0: '#fff3b0',
  gold1: '#ffd85e',
  gold2: '#ffb53b',
  gold3: '#e5852f',

  // fox
  foxL: '#ffbb6b',
  fox: '#f38d3e',
  foxD: '#d2653a',
  foxB: '#8b3b42',
  foxBB: '#6a2c3d',
  foxW: '#fff6e6',
  foxC: '#f0d0b8',
  eye: '#2e2147',

  // greens for wreaths and garlands
  leaf0: '#7fd08e',
  leaf1: '#4cae78',
  leaf2: '#2f8a62',
  leaf3: '#1f6753',

  // presents and lights
  blue0: '#9ad8ff',
  blue1: '#56a8ec',
  blue2: '#3b7bcc',
  purple0: '#c9a2f2',
  purple1: '#a47adc',
  purple2: '#7f58b8',
  pink0: '#ffc2ec',
  pink1: '#ff96d6',
  green0: '#a6f7ae',
  green1: '#5fd98a',
  bulbOff: '#5d629c',
  bulbOff2: '#474b82',

  // foreground silhouettes
  fg0: '#2b2a60',
  fg1: '#343474',
  fg2: '#40438a',
  fgSnow: '#8f9bd8',
  fgSnow2: '#aab5e8',
  fgSnow3: '#7783c7',

  // ui
  ui: '#fff6e6',
  uiShade: '#2a2350',
  uiDim: '#b9b2e0',
};

const cache = new Map();
/** '#rrggbb' -> little-endian 0xAABBGGRR for Uint32 pixel buffers. */
export function u32(hex, a = 255) {
  const key = hex + a;
  let v = cache.get(key);
  if (v === undefined) {
    const n = parseInt(hex.slice(1), 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    v = ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
    cache.set(key, v);
  }
  return v;
}

export function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function mix(a, b, t) {
  const A = rgb(a), B = rgb(b);
  const c = (i) => Math.round(A[i] + (B[i] - A[i]) * t).toString(16).padStart(2, '0');
  return '#' + c(0) + c(1) + c(2);
}

export function rgba(hex, a) {
  const [r, g, b] = rgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}
