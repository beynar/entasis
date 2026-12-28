// The fragment shader of a Background, assembled for the textures it wears. Every pixel goes
// through the same stages:
//
// 1. the textures that bend the plane (`ribbed-glass`, `smoke`, `silk`, `liquid-metal`, `pixel`)
//    move the point that is looked up, and may leave some light or shade behind;
// 2. the shape says where that point is across the band of colors: 0 on the edge it leads with,
//    1 on the edge it trails;
// 3. the palette turns that place into a color, blended in OKLab;
// 4. the textures that print (`grain`, `dither`, `halftone`, `thread`) decide how two neighbour
//    colors share the space between them, or draw over the result.
//
// Lengths are CSS pixels, from the top left of the box, so a texture keeps its size on any screen.
// A shader only holds the code of its own textures: each set is compiled once per page.

import type {
	BackgroundEntrance,
	BackgroundEntranceOptions,
	BackgroundShape,
	BackgroundTexture
} from './background.props.js';

/** The shapes in the order the shader numbers them. */
export const SHAPES: BackgroundShape[] = ['wave', 'arch', 'slope', 'ring', 'orb', 'spiral', 'flow'];

/** The ways a shape comes in, and where one that is drawn starts, as the shader numbers them. */
export const ENTRANCES: BackgroundEntrance[] = ['draw', 'grow', 'fade'];
/** The one that suits each shape. */
export const SUITED: Record<BackgroundShape, BackgroundEntrance> = {
	wave: 'draw',
	arch: 'grow',
	slope: 'draw',
	ring: 'draw',
	orb: 'grow',
	spiral: 'draw',
	flow: 'grow'
};
export const ORIGINS: Array<NonNullable<BackgroundEntranceOptions['from']>> = [
	'start',
	'center',
	'end'
];

/** The most colors a palette holds, its two ends (the base) included. */
export const MAX_STOPS = 12;

/**
 * How many times longer than wide the box is that a shape without ends fills as it is: in a longer
 * one it grows, or it would go on and on.
 */
export const LONGEST = 3;

/** Two offsets into the noise that differ for each seed, whatever number it is. */
export const scatter = (seed: number): [number, number] => {
	const part = (k: number) => {
		const value = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453;
		return (value - Math.floor(value)) * 64;
	};
	return [part(1), part(2)];
};

export const VERTEX_SHADER = `#version 300 es
in vec2 a_position;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const HEAD = `#version 300 es
precision highp float;
precision highp int;

uniform vec2 u_size;
uniform float u_ratio;
uniform float u_time;
uniform vec2 u_seed;
uniform int u_shape;
uniform float u_scale;
uniform float u_amplitude;
uniform float u_breadth;
uniform float u_warp;
uniform vec2 u_place;
uniform vec2 u_turn;
uniform float u_softness;
uniform float u_tail;
uniform int u_count;
uniform vec4 u_stops[${MAX_STOPS}];
// What lies under all of it, as a page writes a color: a translucent one shows it.
uniform vec4 u_ground;
// How it comes in: 0 once it is there, or the number of its entrance; how far it is on its way;
// and where one that is drawn starts.
uniform int u_entrance;
uniform float u_entered;
uniform int u_origin;
// What a pointer pulls: where it is, how far around it, and how much; then how far it carries what
// is under it, and how much larger it shows it.
uniform vec4 u_pull;
uniform vec3 u_drag;
out vec4 o_color;

const float TAU = 6.28318530718;

// What the textures leave on the surface, on the colors and on the base around them: a shade that
// darkens it (or brightens it, below 0) and a sheen laid over it.
vec2 g_shade = vec2(0.0);
vec2 g_sheen = vec2(0.0);
// How far the colors fade into the base.
float g_fade = 0.0;
// Where the last point looked up is across the band.
float g_place = 0.0;
// The same, before any reflection: it goes on without a break, for threads to follow.
float g_line = 0.0;
// Past the trailing edge there is the base, as before the leading one, but a print lays it over the
// last color. Where the band starts over this goes from 1 to 0 on the way from one to the other.
float g_end = 1.0;
// How much of that base is there whatever the place says: what is left of it under weak metal.
float g_over = 0.0;
// How far this point is on its way in, and how much of a texture shows on the base there.
float g_here = 1.0;
float g_shown = 1.0;

vec2 hash(vec2 p) {
  uvec2 v = uvec2(ivec2(floor(p)));
  v = v * 1664525u + 1013904223u;
  v.x += v.y * 1664525u;
  v.y += v.x * 1664525u;
  v ^= v >> 16u;
  v.x += v.y * 1664525u;
  v.y += v.x * 1664525u;
  v ^= v >> 16u;
  return vec2(v) / 4294967295.0;
}

// Gradient noise whose gradients turn with \`t\`: it changes in place instead of sliding by.
// About -1 to 1.
float noise(vec2 p, float t) {
  vec2 i = floor(p);
  vec2 f = p - i;
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  vec4 value;
  for (int k = 0; k < 4; k++) {
    vec2 corner = vec2(float(k & 1), float(k >> 1));
    vec2 h = hash(i + corner);
    float angle = h.x * TAU + t * (0.6 + 0.8 * h.y);
    value[k] = dot(f - corner, vec2(cos(angle), sin(angle)));
  }
  return 1.5 * mix(mix(value.x, value.y, u.x), mix(value.z, value.w, u.x), u.y);
}

float fbm(vec2 p, float t) {
  float sum = 0.0;
  float weight = 0.56;
  for (int octave = 0; octave < 4; octave++) {
    sum += weight * noise(p, t);
    p = mat2(0.8, 0.6, -0.6, 0.8) * p * 2.03 + 17.3;
    weight *= 0.42;
    t *= 1.25;
  }
  return sum;
}

vec2 pulled(vec2 px) {
  if (u_pull.w <= 0.0) return px;
  vec2 from = px - u_pull.xy;
  float near = u_pull.w * exp(-dot(from, from) / (u_pull.z * u_pull.z));
  return px - near * (u_drag.xy + u_drag.z * from);
}

// The textures that bend the plane are part of the composition: they grow with the box. Those that
// print keep their size, as a screen or a grain does.
float room() {
  return clamp(sqrt(u_size.x * u_size.y) / 585.0, 0.4, 4.0);
}

// What the shapes that are not laid along the box are measured by: its shorter side.
float measure() {
  float side = min(u_size.x, u_size.y);
  return u_shape < 5 ? side : max(side, max(u_size.x, u_size.y) / ${LONGEST.toFixed(1)});
}

vec2 rotate(vec2 p, vec2 turn) {
  return vec2(p.x * turn.x + p.y * turn.y, p.y * turn.x - p.x * turn.y);
}

// The place across a band whose leading edge follows a curve, both measured from the box. The band
// is thickened where it climbs, or it would look pinched there.
float lay(float b, float curve, float slope) {
  // One steepness for every box, a little taller than wide: \`background.still.ts\` makes the same
  // picture without the size of its own.
  float climb = slope * 1.5;
  climb *= climb;
  return (b - curve + 0.5 * u_breadth) / (u_breadth * sqrt(1.0 + 0.3 * climb / (1.0 + climb / 6.0)));
}

// The arms of a spiral touch at a breadth of 1, but for a thin line of the base.
float armBreadth() {
  return clamp(u_breadth, 0.05, 1.0) * 0.96;
}

// Where a point is on the way a shape is drawn: 0 where it starts, 1 where it ends. \`along\` goes
// from one to the other in the direction of the shape. From its middle, both ways at once; the
// two ends of a loop are one point, so there it is that one.
float drawn(float along, bool loop_) {
  float way = u_origin == 0 ? along : u_origin == 2 ? 1.0 - along : abs(2.0 * along - 1.0);
  if (loop_ && u_origin == 1) way = 1.0 - way;
  // What comes in is spread over half of the way, so it has a thin end instead of an edge.
  // A texture may look a point up outside of the box: that is no farther than its edge.
  float here = smoothstep(0.0, 1.0, (u_entered * 1.5 - clamp(way, 0.0, 1.0)) / 0.5);
  if (!loop_ || u_origin == 1) return here;
  // A loop starts as thin as it ends, for one to run into the other.
  float end = smoothstep(0.0, 1.0, (u_entered * 1.5 - 1.0) / 0.5);
  return min(here, mix(end, 1.0, smoothstep(0.0, 0.3, way)));
}
// A band comes in as a stroke does: a line that opens.
float opened(float s) {
  return 0.5 + (s - 0.5) / max(g_here, 0.001);
}

// Where a point is across the band: 0 on its leading edge, 1 on its trailing one, and past them
// outside of it. \`tail\` lets the trailing side run longer than the leading one.
float field(vec2 px) {
  vec2 v = px - u_place * u_size;
  float side = measure();
  // The box as the band sees it: its extent along the band and across it. A shape made for a
  // tall card keeps its composition in a wide hero.
  vec2 extent = vec2(
    abs(u_turn.x) * u_size.x + abs(u_turn.y) * u_size.y,
    abs(u_turn.y) * u_size.x + abs(u_turn.x) * u_size.y
  );
  bool draws = u_entrance == 1;
  bool grows = u_entrance == 2;
  // A ring and an orb grow out of their center, a band out of a straight line.
  float grown = grows ? max(u_entered, 0.001) : 1.0;
  if (u_shape == 3 || u_shape == 4) v /= grown;
  float swing = u_amplitude * (u_shape < 3 ? grown : 1.0);
  g_here = grows ? grown : 1.0;
  vec2 q = rotate(v, u_turn);
  float a = q.x / extent.x;
  float b = q.y / extent.y;
  float t = u_time;
  float s = 0.0;
  if (draws && u_shape != 5) {
    bool loop_ = u_shape == 3 || u_shape == 4;
    // From one side of the box to the other, wherever the shape is; or round from the top, clockwise.
    vec2 first = min(-u_place * u_size * u_turn, (1.0 - u_place) * u_size * u_turn);
    float along = a - (first.x + first.y) / extent.x;
    g_here = drawn(loop_ ? fract(atan(v.y, v.x) / TAU + 0.25) : along, loop_);
  }

  if (u_warp > 0.0) {
    // A band bends along the box, whatever its size.
    vec2 w = (u_shape < 3 ? vec2(1.5 * a, 0.9 * b) : v / (side * 1.1)) / u_scale + u_seed;
    float bend = noise(w, t * 0.5) + 0.2 * noise(w * 2.1 + 9.2, t * 0.7);
    b += bend * u_warp * 0.3 * (u_shape < 3 ? grown : 1.0);
    q += vec2(bend, noise(w + 31.7, t * 0.5)) * u_warp * 0.3 * side;
  }

  if (u_shape == 0) {
    float x = a / u_scale + u_seed.x + t * 0.02;
    float second = TAU * 1.27 * x + u_seed.y + t * 0.11;
    float curve = sin(TAU * 0.62 * x) + 0.22 * sin(second);
    float slope = TAU * (0.62 * cos(TAU * 0.62 * x) + 0.28 * cos(second)) / u_scale;
    s = lay(b, curve * swing * 0.42, slope * swing * 0.42);
  } else if (u_shape == 1) {
    // Round at the top, and its sides level off instead of running away. A small one stays a
    // hill: it never gets as thin as a spike.
    float width = 0.35 + 0.65 * u_scale;
    float x = (a + 0.02 * sin(t * 0.23)) * 2.0 / width;
    float side_ = 1.0 + 0.16 * x * x * x * x;
    float drop = 0.7 * x * x / sqrt(side_);
    float slope = 2.8 * x / (side_ * sqrt(side_)) / width;
    s = lay(b, swing * (drop - 0.36), swing * slope);
  } else if (u_shape == 2) {
    float k = 1.3 / u_scale;
    float bend = tanh(k * (a + 0.015 * sin(t * 0.21)));
    float full = 0.5 / tanh(k * 0.5);
    s = lay(b, bend * full * swing, k * (1.0 - bend * bend) * full * swing);
  } else if (u_shape == 5) {
    float r = length(q) / side;
    float turns = atan(q.y, q.x) / TAU - r * 1.6 / u_scale + t * 0.02;
    float lobes = 0.25 * u_amplitude * noise(q / side * 1.4 + u_seed, t * 0.4);
    // It winds as it grows.
    float turn = fract(turns + lobes + (grows ? 0.6 * (1.0 - grown) : 0.0));
    if (draws) {
      // Along the arm, from its heart to the corner that is farthest.
      float far = length(max(u_place, 1.0 - u_place) * u_size) / side * 1.6 / u_scale + 0.5;
      g_here = drawn(pow(max(r * 1.6 / u_scale + turn - 0.5, 0.0) / far, 0.75), false);
    }
    s = 0.5 + (turn - 0.5) / armBreadth();
    g_end = 1.0 - smoothstep(0.5 + 0.5 * armBreadth(), 1.0, turn);
    // It comes out of the base, or every color would meet in one point.
    g_fade = max(g_fade, 1.0 - smoothstep(0.0, 0.09, r));
  } else if (u_shape == 6) {
    vec2 w = q / (side * u_scale) * 1.15 + u_seed;
    w += 0.45 * vec2(noise(w * 0.8 + 3.1, t * 0.3), noise(w * 0.8 + 8.4, t * 0.3));
    // Below 0 it is turned inside out, as a hill is into a valley. At 0 only the small forms stay.
    s = 0.5 + (1.4 * u_amplitude * noise(w, t * 0.35) + 0.4 * noise(w * 1.7 + 4.7, t * 0.5)) / u_breadth;
    // They swell out of the base, the highest first.
    s -= (1.0 - g_here) * (0.5 + (0.7 * abs(u_amplitude) + 0.15) / u_breadth);
  } else {
    // Rounded at its center, where every direction meets.
    float r = sqrt(dot(q, q) / (side * side) + 0.0016);
    float turn = atan(q.y, q.x) + (u_shape == 4 ? 2.1 : 0.0);
    float lobes = 0.5 * sin(2.0 * turn + u_seed.x + t * 0.21)
      + 0.32 * sin(3.0 * turn + u_seed.y - t * 0.17)
      + 0.14 * sin(5.0 * turn + u_seed.x * 1.7 + t * 0.13);
    lobes *= u_amplitude * smoothstep(0.03, 0.24, r);
    // Whatever its breadth, every color has room before the center.
    if (u_shape == 3) {
      float edge = 0.32 * u_scale * (1.0 + 0.55 * lobes);
      float reach = u_breadth * 0.35;
      s = 0.5 + 0.5 * (edge - r) / (r < edge ? min(reach, max(edge - 0.04, 0.01)) : reach);
    } else {
      float edge = 0.44 * u_scale * (1.0 + 0.4 * lobes) * max(1.0, sqrt(u_breadth / 0.6));
      if (draws) edge *= g_here;
      s = (edge - r) / (max(edge - 0.04, 0.01) * min(u_breadth / 0.6, 1.0));
    }
  }
  g_line = s;
  if (u_entrance > 0) {
    if (draws ? u_shape != 4 && u_shape != 6 : u_shape < 3 || u_shape == 5) s = opened(s);
    if (u_entrance == 3) g_fade = max(g_fade, 1.0 - clamp(u_entered, 0.0, 1.0));
    g_here = min(g_here, 1.0);
    g_fade = max(g_fade, 1.0 - smoothstep(0.0, 0.25, g_here));
    g_shown = draws ? g_here : smoothstep(0.0, 0.6, u_entered);
  }
  return s;
}

// An orb is filled: it stops at its last color instead of going back to the base.
float topLevel() {
  return float(u_count - (u_shape == 4 ? 2 : 1));
}
float across(float s) {
  return s <= 0.0 ? s : s >= 1.0 ? s : 1.0 - pow(1.0 - s, 1.0 + 1.6 * u_tail);
}

// The palette is a line of stops, its base at both ends: a level of 1.4 is between the second
// stop and the third. \`softness\` is how far each change of color reaches; at its most they
// overlap, or every color would show as a stripe.
vec4 stop_(float index) {
  return u_stops[int(clamp(index, 0.0, float(u_count - 1)))];
}
// \`fine\` is what a pixel covers of the line: a change of color is never thinner than that.
vec4 palette(float level, float fine) {
  float reach = max(u_softness * 0.74, min(fine, 1.0) * 0.75 + 0.002);
  float last = topLevel();
  vec4 color = u_stops[0];
  for (int k = 1; k <= int(last); k++) {
    float middle = float(k) - 0.5;
    // Never past the ends of the band: the base stays the base.
    float from = max(middle - reach, 0.0);
    float to = min(middle + reach, last);
    color += (u_stops[k] - u_stops[k - 1]) * smoothstep(from, to, level);
  }
  return color;
}

`;

/** Textures that move the point looked up. \`layer\` is scale, strength and the turn's cos and sin. */
const BENDS: Partial<Record<BackgroundTexture, string>> = {
	'ribbed-glass': `
vec2 ribbedGlass(vec2 px, vec4 layer) {
  float width = 34.0 * layer.x;
  vec2 q = rotate(px, layer.zw);
  float u = fract(q.x / width);
  // A rib is a lens: what is behind it slides along it from one side to the other, and starts
  // over at the seam.
  float throw = min(width * 8.0, 0.9 * min(u_size.x, u_size.y));
  float slide = (u - 0.5 + 0.12 * sin(TAU * u)) * layer.y * throw;
  // The glass is in front of the base too.
  g_sheen += layer.y * 0.75 * exp(-u * width * 0.6);
  g_shade += layer.y * (0.95 * pow(u, 9.0) + 0.12 * u) * vec2(1.0, 0.42);
  return px - vec2(-layer.w, layer.z) * slide;
}
`,
	pixel: `
vec2 pixel(vec2 px, vec4 layer) {
  float cell = max(round(18.0 * layer.x * u_ratio), 1.0) / u_ratio;
  vec2 index = floor(px / cell);
  vec2 center = clamp((index + 0.5) * cell, vec2(0.0), u_size);
  // Up to half of its strength the cells flatten; past it, they are scattered.
  float throw = min(cell * 5.0, 0.3 * min(u_size.x, u_size.y));
  center += (hash(index + 7.0) - 0.5) * throw * max(layer.y - 0.5, 0.0);
  return mix(px, center, min(layer.y * 2.0, 1.0));
}
`,
	smoke: `
vec2 smoke(vec2 px, vec4 layer) {
  float unit = 340.0 * room() * layer.x;
  float t = u_time * 0.35;
  vec2 p = px / unit * vec2(1.0, 1.15) + u_seed + vec2(0.0, t * 0.16);
  vec2 first = vec2(fbm(p, t), fbm(p + 5.2, t));
  vec2 q = p * 1.4 + 1.1 * first;
  vec2 second = vec2(fbm(q + 1.7, t), fbm(q + 9.2, t));
  // Thick smoke keeps some dark in its folds, and each wisp casts a little on the next one.
  float thick = fbm(q * 1.05 + 0.5 * second + 21.0, t);
  float wisp = second.x - first.y;
  g_shade.x += layer.y * (2.7 * smoothstep(-0.2, 0.6, thick) + 0.9 * smoothstep(-0.05, 0.6, wisp) - 0.6 * second.y);
  // However large the clouds, they never carry the band out of the box.
  float carry = min(unit, 1.2 * min(u_size.x, u_size.y));
  return px + (second * 1.3 + first * 0.6) * layer.y * carry * 1.25;
}
`,
	silk: `
vec2 silk(vec2 px, vec4 layer) {
  // The thinner the band, the finer the cloth: it needs a few folds across to look like one.
  float span = u_shape < 3 ? abs(u_turn.x) * u_size.y + abs(u_turn.y) * u_size.x : min(u_size.x, u_size.y);
  float fine = clamp(sqrt(u_breadth * span / (826.0 * room())), 0.62, 1.0);
  float unit = 170.0 * room() * fine * layer.x;
  float t = u_time * 0.35;
  // Folds fall across the box a little, whatever the texture's own angle.
  vec2 turn = rotate(vec2(0.891, -0.454), vec2(layer.z, -layer.w));
  vec2 p = rotate(px, turn) / unit;
  // Everything runs along x: a slow bend gathers the cloth, and folds stack up across it.
  float bend = noise(p * vec2(0.3, 0.4) + u_seed, t);
  float drape = p.y + 1.5 * bend + 0.25 * noise(p * vec2(0.45, 0.9) + 13.1, t * 1.2);
  float broad = drape * 2.3 + 1.6 * noise(p * vec2(0.42, 0.5) + 27.0, t);
  // A fold is lit on the way up to its edge, then falls into its own shadow. The finer ones come
  // in bundles that open and close along the cloth, thin as a hair where they are tightest.
  float bundle = noise(p * vec2(0.34, 0.6) + 61.0, t * 0.8);
  float tight = smoothstep(-0.25, 0.3, bundle);
  float fold = fract(drape * 1.15 + 0.4 * bundle);
  float small = fract(drape * 3.4 + 2.2 * bundle + 0.5 * noise(p * vec2(0.5, 0.4) + 43.0, t));
  float edge = (1.1 * pow(fold, 9.0) + 0.3 * pow(fold, 3.0)) * (1.0 - smoothstep(0.95, 1.0, fold)) * (1.0 - 0.45 * tight)
    + (1.5 * pow(small, 9.0) + 0.22 * small * small) * (1.0 - smoothstep(0.9, 1.0, small)) * tight;
  // On the dark cloth folds are only light; on the colors, that much would draw wires.
  g_shade += layer.y * (0.5 - 1.1 * cos(broad)) * vec2(1.0, 0.1);
  g_sheen += layer.y * (1.7 * edge + 0.3 * smoothstep(0.45, 1.0, cos(broad))) * vec2(0.4, 1.0);
  // The colors are dyed in, so they turn over with the cloth.
  float turned = sin(broad) + 0.6 * sin(broad * 1.9 + 3.0 * bend + 1.0);
  vec2 pull = vec2(0.5 * bend, turned * mix(0.45, 0.8, (fine - 0.62) / 0.38) + bend * 0.4);
  return px + rotate(pull, vec2(turn.x, -turn.y)) * layer.y * unit;
}
`,
	'liquid-metal': `
vec2 liquid(vec2 px, vec4 layer) {
  float unit = 190.0 * room() * layer.x;
  float t = u_time * 0.3;
  vec2 p = px / unit + u_seed;
  vec2 from = p;
  for (int i = 1; i < 5; i++) {
    float k = float(i);
    p.x += 0.45 / k * sin(k * 1.2 * p.y + t + k * 1.7 + u_seed.y);
    p.y += 0.7 / k * cos(k * 1.35 * p.x - t * 0.8 + k * 2.3);
  }
  return px + (p - from) * layer.y * min(unit * 1.5, min(u_size.x, u_size.y));
}
`
};

/** Textures that change the place across the band once the shape has given it. */
const FOLDS: Partial<Record<BackgroundTexture, string>> = {
	'liquid-metal': `
// Metal reflects its surroundings again and again: past its edges, the band comes back.
float mirror(float s, vec2 px, vec4 layer) {
  // While it comes in there is less to reflect.
  layer.y *= g_here * g_here;
  float present = smoothstep(0.0, 0.4, layer.y);
  float grown = mix(1.0, 1.5, present);
  vec2 p = px / (240.0 * room() * layer.x) + u_seed;
  // It changes faster along the band than across it, so the reflections stay long.
  float n = noise(p * vec2(1.0, 0.45), u_time * 0.12) + 0.3 * noise(p * vec2(2.1, 0.8) + 5.0, u_time * 0.16);
  // An orb has a color at its heart, not the base: its reflections turn back from there.
  bool heart = u_shape == 4;
  float seam = 1.0;
  if (u_shape == 5) {
    // Two arms of a spiral meet on the base, before either is reflected.
    seam = 0.5 - abs(s - 0.5) * armBreadth();
    n *= smoothstep(0.0, 0.2, seam);
    g_fade = max(g_fade, smoothstep(0.0, 0.15, layer.y) * (1.0 - smoothstep(0.02, 0.2, seam)));
  }
  g_line += n * 1.35 * layer.y / grown;
  float beyond = heart ? max(s - 1.0 - 8.0 * present, 0.0) : 0.0;
  s -= beyond;
  float v = s * grown + n * 1.35 * layer.y + 0.25;
  // Elsewhere the band starts over from its leading edge.
  float period = heart ? 2.6 : 1.6;
  float again = mod(v, period);
  if (heart) again = 1.3 - abs(again - 1.3);
  again -= 0.25;
  // The brighter the metal, the sharper the edge that leads.
  if (again > 0.0 && again < 1.0) again = 1.0 - pow(1.0 - again, 1.0 + 0.5 * present);
  // The weaker the metal, the fainter what is not the band itself.
  bool copy = v < 0.0 || v >= period;
  if (copy) g_fade = max(g_fade, 1.0 - present);
  // Some of them are far away.
  float far = noise(p * 0.7 + 20.0, u_time * 0.1);
  g_fade = max(g_fade, min(layer.y * 1.7, 0.85) * smoothstep(0.05, 0.75, far));
  if (heart) return again + beyond * (1.0 - present);
  // And in the dark between two of them there is a thin one of both, here and there.
  float faint = 1.0 - present * 0.85 * (1.0 - smoothstep(-0.35, 0.15, far)) * smoothstep(0.02, 0.2, seam);
  g_fade = max(g_fade, faint * smoothstep(1.0, 1.06, again) * (1.0 - smoothstep(1.3, 1.35, again)));
  g_over = g_end * (1.0 - present) * smoothstep(1.0, 1.06, v - 0.25);
  g_end *= 1.0 - (again < 1.06 ? smoothstep(1.0, 1.06, again) : smoothstep(1.3, 1.35, again));
  if (copy || again > 1.06) g_end *= present;
  return again > 1.06 && again < 1.3 ? (again - 1.06) / 0.24 : again;
}
// Two metals bend the band twice, and reflect it once.
vec4 alloy(vec4 a, vec4 b) {
  return vec4((a.x * a.y + b.x * b.y) / max(a.y + b.y, 0.001), max(a.y, b.y), a.zw);
}
`
};

/** Textures that print: how two neighbour colors share the space between them. */
const COVERAGE = `
// How much of the way between two colors a pattern covers. Never all of it and more: ink on a pure
// color, or on the base, would be a stain.
float coverage(float strength) {
  return max(pow(strength, 0.45) * mix(0.1, 1.0, u_softness), 0.02);
}
`;
const PRINTS: Partial<Record<BackgroundTexture, string>> = {
	dither: `
float bayer(vec2 cell) {
  ivec2 p = ivec2(mod(cell, 4.0));
  int order = 0;
  for (int bit = 0; bit < 2; bit++) {
    int x = (p.x >> bit) & 1;
    int y = (p.y >> bit) & 1;
    order += ((x ^ y) * 2 + y) << (2 * (1 - bit));
  }
  return (float(order) + 0.5) / 16.0;
}
vec4 dither(vec2 px, vec4 layer) {
  float size = max(round(5.0 * layer.x * u_ratio), 1.0) / u_ratio;
  vec2 cell = floor(px / size);
  float at = levelAt((cell + 0.5) * size);
  float index = floor(at);
  float share = at - index;
  float spread = coverage(layer.y);
  float ink = clamp((share - 0.5) / spread + 0.5, 0.0, 1.0);
  float order = bayer(cell);
  // What fades into the base is printed too: squares of the base, more and more of them.
  if (g_fade > 1.0 - order) return u_stops[0];
  return mix(stop_(index), stop_(index + 1.0), step(order, ink));
}
`,
	halftone: `
vec4 halftone(vec2 px, vec4 layer) {
  float pitch = 11.0 * layer.x;
  // A screen is set at an angle, or the eye sees its rows.
  vec2 turn = rotate(vec2(0.951, 0.309), vec2(layer.z, -layer.w));
  vec2 q = rotate(px, turn) / pitch;
  vec2 base = floor(q - 0.5) + 0.5;
  float levels[4];
  float reach[4];
  float fades[4];
  float ends[4];
  float overs[4];
  float last = topLevel();
  float high = 0.0;
  for (int k = 0; k < 4; k++) {
    vec2 center = base + vec2(float(k & 1), float(k >> 1));
    levels[k] = levelAt(rotate(center * pitch, vec2(turn.x, -turn.y)));
    reach[k] = length(q - center);
    fades[k] = g_fade;
    ends[k] = g_end;
    overs[k] = g_over;
    high = max(high, g_over > 0.0 ? last : floor(levels[k]));
  }
  float edge = 0.6 / (pitch * u_ratio);
  float spread = coverage(layer.y);
  vec4 color = u_stops[0];
  // Each color is printed over the one before, in dots that grow until they close.
  for (float ink = 0.0; ink <= min(high, last - 1.0); ink++) {
    float cover = 0.0;
    for (int k = 0; k < 4; k++) {
      float share = clamp((levels[k] - ink - 0.5) / spread + 0.5, 0.0, 1.0);
      // One that is all under the next color is left out, or its outline would show round it.
      float next = ink + 1.0 < last ? (levels[k] - ink - 1.5) / spread + 0.5 : 0.0;
      // The last color is the base: its dot closes where the band is about to start over. Of the
      // others there is less where they fade.
      share = ink + 1.0 >= last && u_shape != 4
        ? min(share * ends[k] + overs[k], 1.0)
        : share * (1.0 - clamp(fades[k], 0.0, 1.0));
      float radius = share <= 0.0 ? -1.0 : 0.74 * sqrt(share);
      cover = max(cover, (1.0 - smoothstep(radius - edge, radius + edge, reach[k])) * (1.0 - smoothstep(0.9, 1.0, next)));
    }
    color = mix(color, stop_(ink + 1.0), cover);
  }
  return color;
}
`
};

/** Textures drawn over the colors. */
const DRAWS: Partial<Record<BackgroundTexture, string>> = {
	thread: `
vec4 thread(vec4 color, vec2 px, vec4 layer) {
  float pitch = 6.5 * layer.x;
  // The threads run along the band: their number is the distance across it, shaken a little.
  vec2 p = px / (42.0 * layer.x);
  float shake = noise(p * 0.5 + u_seed, u_time * 0.5) + 0.4 * noise(p * 1.3, u_time * 0.6);
  float s = g_place;
  float side = measure();
  float reach = u_shape < 3 ? length(vec2(u_turn.y * u_size.x, u_turn.x * u_size.y)) : side;
  // A whole number from one arm of a spiral to the next, for the threads to join.
  float count = u_shape == 5 ? armBreadth() * max(round(side / pitch), 1.0) : u_breadth * reach / pitch;
  float n = g_line * count + shake * 0.95;
  float slope = max(length(vec2(dFdx(n), dFdy(n))) * u_ratio * pitch, 0.35);
  // Where the band narrows they would close up into a flat color: one in two fades out, then one
  // in two of those that are left.
  float crowd = log2(max(slope / 1.35, 1.0));
  float every = exp2(min(floor(crowd), 12.0));
  float index = round(n / every);
  float left = mod(index, 2.0) > 0.5 ? 1.0 - smoothstep(0.0, 1.0, fract(crowd)) : 1.0;
  float distance_ = abs(n - index * every) * pitch / slope;
  float width = pitch * mix(0.08, 0.26, layer.y);
  float line = left * (1.0 - smoothstep(width - 0.55, width + 0.55, distance_));
  // Base-colored on the band; on the base itself, a faint thread of the first color.
  float within = smoothstep(-0.02, 0.16, s) * (u_shape == 4 ? 1.0 : 1.0 - smoothstep(0.8, 1.02, s));
  within *= 1.0 - clamp(g_fade, 0.0, 1.0);
  vec4 base = u_stops[0];
  // It thins out as it goes away from the band.
  float away = max(-g_line, g_line - 1.0) * u_breadth;
  float ink = 0.32 * mix(1.0, 0.25, smoothstep(0.05, 0.45, away));
  vec4 faint = mix(base, mix(stop_(1.0), stop_(2.0), 0.35), ink);
  float present = smoothstep(0.0, 0.15, layer.y) * mix(0.6, 1.0, layer.y) * mix(0.9, 0.82, within);
  return mix(color, mix(faint, base, within), line * present);
}
`
};

const TAILS = `
vec3 toLinear(vec3 lab) {
  float l = lab.x + 0.3963377774 * lab.y + 0.2158037573 * lab.z;
  float m = lab.x - 0.1055613458 * lab.y - 0.0638541728 * lab.z;
  float s = lab.x - 0.0894841775 * lab.y - 1.291485548 * lab.z;
  l = l * l * l;
  m = m * m * m;
  s = s * s * s;
  return vec3(
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
  );
}
vec3 toDisplay(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, 12.92 * c, step(c, vec3(0.0031308)));
}
vec3 fromDisplay(vec3 c) {
  return mix(pow((c + 0.055) / 1.055, vec3(2.4)), c / 12.92, step(c, vec3(0.04045)));
}
`;

/** One texture as the engine gives it to the shader. */
export interface ShaderLayer {
	type: BackgroundTexture;
	scale: number;
	strength: number;
	/** The angle, in radians. */
	angle: number;
}

/** What tells two shaders apart: their textures, in order. */
export const shaderKey = (layers: ShaderLayer[]) => layers.map(({ type }) => type).join('+');

const CALLS: Record<string, string> = {
	'ribbed-glass': 'ribbedGlass',
	pixel: 'pixel',
	smoke: 'smoke',
	silk: 'silk',
	'liquid-metal': 'liquid'
};

/** The fragment shader for a set of textures. */
export function fragmentShader(layers: ShaderLayer[]): string {
	const types = layers.map(({ type }) => type);
	const unique = [...new Set(types)];
	const code = (from: Partial<Record<BackgroundTexture, string>>) =>
		unique.map((type) => from[type] ?? '').join('');
	const each = (
		of: BackgroundTexture[],
		line: (index: number, type: BackgroundTexture) => string
	) => types.map((type, index) => (of.includes(type) ? line(index, type) : '')).join('');
	const bends = Object.keys(BENDS) as BackgroundTexture[];
	const at = (is: (type: BackgroundTexture) => boolean) =>
		types.flatMap((type, index) => (is(type) ? [index] : []));
	const grains = at((type) => type === 'grain');
	const prints = at((type) => type in PRINTS);
	// Glass and squares keep their form: a pointer only pulls what is behind the last of them.
	const rigid = at((type) => type === 'ribbed-glass' || type === 'pixel').at(-1) ?? -1;
	const metal = at((type) => type === 'liquid-metal')
		.map((index) => `u_layers[${index}]`)
		.reduce((all, layer) => (all ? `alloy(${all}, ${layer})` : layer), '');
	const present = (index: number) => `smoothstep(0.0, 0.3, u_layers[${index}].y)`;

	return [
		HEAD,
		layers.length ? `uniform vec4 u_layers[${layers.length}];\n` : '',
		code(BENDS),
		code(FOLDS),
		`
float placeAt(vec2 px) {
  g_shade = g_sheen = vec2(0.0);
  g_fade = 0.0;
  g_end = 1.0;
  g_over = 0.0;
  vec2 at = px;
${rigid < 0 ? '  at = pulled(at);\n' : ''}
${each(
	bends,
	(index, type) =>
		`  at = ${CALLS[type]}(at, u_layers[${index}]);\n${index === rigid ? '  at = pulled(at);\n' : ''}`
)}
  float s = field(at);
${metal ? `  s = mirror(s, px, ${metal});\n` : ''}
  g_place = s;
  return s;
}
float levelAt(vec2 px) {
  return clamp(across(placeAt(px)), 0.0, 1.0) * topLevel();
}
// A grain is round, with no edge of its own. About -1 to 1, most of them near 0.
float speck(vec2 px, float size, float salt) {
  // Turned, or a large grain would show its rows.
  vec2 p = mat2(0.819, 0.574, -0.574, 0.819) * px / max(size * 1.35, 1.0 / u_ratio) + salt;
  vec2 i = floor(p);
  vec2 f = p - i;
  f = f * f * (3.0 - 2.0 * f);
  vec4 value;
  for (int k = 0; k < 4; k++) {
    vec2 h = hash(i + vec2(float(k & 1), float(k >> 1)));
    value[k] = h.x - h.y;
  }
  return 1.35 * mix(mix(value.x, value.y, f.x), mix(value.z, value.w, f.x), f.y);
}
`,
		prints.length ? COVERAGE + code(PRINTS) : '',
		code(DRAWS),
		TAILS,
		`
void main() {
  vec2 px = vec2(gl_FragCoord.x, u_size.y * u_ratio - gl_FragCoord.y) / u_ratio;
  float level = levelAt(px);
  float fine = fwidth(level)${at((type) => type === 'pixel')
		.map((index) => ` * max(1.0 - 2.0 * u_layers[${index}].y, 0.0)`)
		.join('')};
  float place = g_place;
  float line = g_line;
  float fade = g_fade;
  float shown = g_shown;
  vec2 shade = g_shade * shown;
  vec2 sheen = g_sheen * shown;
  level = across(place) * topLevel();
${grains
	.map(
		(index) => `  level += speck(px, u_layers[${index}].x, 11.0) * u_layers[${index}].y * 0.5;\n`
	)
	.join('')}  vec4 color = palette(clamp(level, 0.0, topLevel()), fine);
  color = mix(color, u_stops[0], clamp(g_fade, 0.0, 1.0));
${prints
	.map((index, order) => {
		// Two prints cannot share one point: the last one wins, unless it is barely there.
		const seen = prints.slice(order + 1).map((later) => ` && ${present(later)} < 1.0`);
		return `  if (${present(index)} > 0.0${seen.join('')}) color = mix(color, ${types[index]}(px, u_layers[${index}]), ${present(index)});\n`;
	})
	.join('')}  g_place = place;
  g_line = line;
  g_fade = fade;
  // On the base itself a texture is only a hint: a white page must not look stained.
  float within = smoothstep(0.02, 0.3, distance(color, u_stops[0]));
  // In the shade a dye gets deeper and a pale color dirty, so it takes less of it.
  float dye = smoothstep(0.02, 0.15, length(color.yz) / max(color.a, 0.01));
  float dark = mix(shade.y, shade.x * mix(0.35, 1.0, dye), within);
  float shine = mix(sheen.y, sheen.x, within);
${each(['thread'], (index) => `  color = mix(color, thread(color, px, u_layers[${index}]), shown);\n`)}
  float alpha = color.a;
  vec3 rgb = toLinear(alpha > 0.0 ? color.rgb / alpha : vec3(0.0));
  // Laid on the ground as a page lays one color over another.
  float under = u_ground.a * (1.0 - alpha);
  if (under > 0.001) {
    rgb = (toDisplay(rgb) * alpha + u_ground.rgb * under) / (alpha + under);
    rgb = fromDisplay(rgb);
    alpha += under;
  }
  rgb *= exp(-dark);
  // Satin shines paler than what it is dyed with, and barely on a color already pale.
  rgb += (rgb * 0.8 + vec3(0.035, 0.037, 0.05)) * shine * shine * (1.0 - smoothstep(0.2, 0.9, rgb.g) * 0.6);
  rgb = toDisplay(rgb);
${grains
	.map(
		(index) =>
			`  rgb += speck(px, u_layers[${index}].x, 53.0) * 0.075 * u_layers[${index}].y * shown;\n`
	)
	.join('')}
  // Half a step of noise against banding.
  rgb += (hash(gl_FragCoord.xy).x - 0.5) / 255.0;
  o_color = vec4(clamp(rgb, 0.0, 1.0) * alpha, alpha);
}
`
	].join('');
}
