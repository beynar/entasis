// The fragment shader of a Background, assembled for the textures it wears. Every pixel goes
// through the same stages:
//
// 1. the textures that bend the plane (`ribbed-glass`, `smoke`, `silk`, `liquid-metal`, `pixel`,
//    `mosaic`, `low-poly`) move the point that is looked up, and may leave some light or shade
//    behind;
// 2. the shape says where that point is across the band of colors: 0 on the edge it leads with,
//    1 on the edge it trails; a picture in its place says it by its tones;
// 3. the palette turns that place into a color, blended in OKLab;
// 4. the textures that print decide how two neighbour colors share the space between them (`grain`,
//    `dither`, `halftone`), lay them down as marks on the bare base (`hatching`, `chalk`, `linocut`,
//    `pointillism`, `wireframe`), or draw over the result (`thread`).
//
// Each texture goes over the one before it, and all of them show. So a point is looked up from the
// last bend to the first; a print is itself seen through the bends that come after it; pieces cut
// each other up; marks over marks keep what both cover; and a net over anything else is cast on it
// in the base, as it would leave nothing of it on the bare base.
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
// The bare joint between two stones, and the color of one that comes from elsewhere: 0 for none.
float g_joint = 0.0;
float g_stray = 0.0;
// A texture lies over those before it, and seen through those after it: a print looks up what is
// under it. That is every texture below this place in the list.
int g_below = 99;
// Whether the plane is cut into its pieces: threads run on under them.
bool g_cut = true;
// Where this point is on the liquid metal.
vec2 g_metal = vec2(0.0);
// The point being drawn; how much finer the plane is there than on the screen, where a print is seen
// through something that bends it; and how much ink the last print laid there.
vec2 g_px = vec2(0.0);
float g_soft = 1.0;
float g_ink = 0.0;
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

`;

/** Where a point is across the band of a shape. */
const SHAPE_FIELD = `
// How far a texture may carry what it bends.
const float CARRY = 1.0;
vec4 dyed(vec4 ink) {
  return ink;
}
bool owned() {
  return false;
}

// 0 on the leading edge of the band, 1 on its trailing one, and past them outside of it. \`tail\`
// lets the trailing side run longer than the leading one.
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
`;

/**
 * The same for a picture, that takes the place of the shape: its tones say where the colors go, the
 * base where it is as light or as dark as that, the last color at the other end. As an orb, it is
 * filled. A mark takes the tone, and the color, of all it covers: \`BLUR\` is how wide that is.
 */
const PICTURE_FIELD = `
// Carried as far as the colors of a shape are, a picture could not be told any more.
const float CARRY = 0.35;
uniform sampler2D u_picture;
// Its darkest tone and its lightest, the same for a silhouette; whether the base is a light one;
// and whether it keeps its own colors.
uniform vec4 u_tones;
// Whether it is shown whole instead of covering the box, and whether some of it is cut out.
uniform vec2 u_cut;
// The color of the picture at the last point looked up, and how much of it there is.
vec4 g_own = vec4(0.0);
float g_seen = 0.0;

bool owned() {
  return u_tones.w > 0.5;
}
vec4 dyed(vec4 ink) {
  return owned() ? g_own : ink;
}
vec3 toLab(vec3 c) {
  c = mix(pow((c + 0.055) / 1.055, vec3(2.4)), c / 12.92, step(c, vec3(0.04045)));
  vec3 lms = pow(vec3(
    dot(c, vec3(0.4122214708, 0.5363325363, 0.0514459929)),
    dot(c, vec3(0.2119034982, 0.6806995451, 0.1073969566)),
    dot(c, vec3(0.0883024619, 0.2817188376, 0.6299787005))
  ), vec3(1.0 / 3.0));
  return vec3(
    dot(lms, vec3(0.2104542553, 0.793617785, -0.0040720468)),
    dot(lms, vec3(1.9779984951, -2.428592205, 0.4505937099)),
    dot(lms, vec3(0.0259040371, 0.7827717662, -0.808675766))
  );
}

float field(vec2 px) {
  vec2 of = vec2(textureSize(u_picture, 0));
  // The box as the picture sees it once turned.
  vec2 box = vec2(
    abs(u_turn.x) * u_size.x + abs(u_turn.y) * u_size.y,
    abs(u_turn.y) * u_size.x + abs(u_turn.x) * u_size.y
  );
  vec2 ways = box / of;
  float fit = (u_cut.x > 0.5 ? min(ways.x, ways.y) : max(ways.x, ways.y)) * u_scale;
  vec2 v = rotate(px - 0.5 * u_size, u_turn);
  if (u_warp > 0.0) {
    float side = min(u_size.x, u_size.y);
    vec2 w = v / (side * 0.55) + u_seed;
    v += u_warp * 0.07 * side * vec2(noise(w, u_time * 0.5), noise(w + 31.7, u_time * 0.5));
  }
  // Placed as \`object-position\` does.
  vec2 left = box - of * fit;
  vec2 at = v + 0.5 * box - left * u_place;
  vec2 uv = at / (of * fit);
  float detail = log2(max(BLUR / fit, 1.0));
  vec4 c = textureLod(u_picture, uv, detail);
  float solid = c.a;
  c.rgb /= max(c.a, 0.001);
  // A side it does not reach shows the base past its end.
  vec2 inside = clamp(min(at, of * fit - at) * u_ratio + 0.5, 0.0, 1.0);
  if (left.x > 0.5) solid *= inside.x;
  if (left.y > 0.5) solid *= inside.y;
  g_own = vec4(toLab(clamp(c.rgb, 0.0, 1.0)), 1.0);

  float tone = 1.0;
  float span = u_tones.y - u_tones.x;
  if (span > 0.0) {
    tone = clamp((g_own.x - u_tones.x) / span, 0.0, 1.0);
    if (u_tones.z > 0.5) tone = 1.0 - tone;
    // \`amplitude\` is its contrast, and below 0 its negative.
    tone = pow(clamp(0.5 + (tone - 0.5) * 2.0 * u_amplitude, 0.0, 1.0), 0.6 / u_breadth);
    // What is cut out shows even where it is as pale as the base.
    tone = mix(0.14 * u_cut.y, 1.0, tone);
  }
  tone *= solid;

  g_here = 1.0;
  if (u_entrance == 1) g_here = drawn(0.5 + v.x / box.x, false);
  if (u_entrance == 2) g_here = clamp(u_entered, 0.0, 1.0);
  g_seen = solid * clamp(tone + 2.0 * g_here - 1.0, 0.0, 1.0);
  // Around one that is cut out there is less and less to mark.
  float near = u_cut.y > 0.5 ? textureLod(u_picture, uv, detail + 3.0).a : 1.0;
  g_line = near < 0.98 && solid < 0.5 ? 2.0 * (near - 1.0) : tone;
  if (u_entrance > 0) {
    if (u_entrance == 3) g_fade = max(g_fade, 1.0 - clamp(u_entered, 0.0, 1.0));
    g_fade = max(g_fade, 1.0 - smoothstep(0.0, 0.25, g_here));
    g_shown = u_entrance == 1 ? g_here : smoothstep(0.0, 0.6, u_entered);
  }
  // It comes in as a print develops, its strongest tones first.
  return tone - (1.0 - g_here);
}
`;

const PALETTE = `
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

/** A plane of triangles whose corners float up and down: `low-poly` lights it, `wireframe` nets it. */
const MESH = `
vec3 corner(vec2 id, float salt) {
  vec2 h = hash(id + 71.0 + salt);
  vec2 at = id * vec2(1.0, 0.866) + vec2(0.5 * mod(id.y, 2.0), 0.0) + (h - 0.5) * 0.5;
  float t = u_time * 0.12;
  float height = 0.27 * (sin(1.25 * at.x + 0.6 * at.y + u_seed.x + salt + t) + sin(1.15 * at.y - 0.8 * at.x + u_seed.y * 2.0 - t * 0.8))
    + 0.2 * (hash(id + salt + 5.0).x - 0.5);
  // Seen from a little above: what stands high is seen higher up.
  return vec3(at - vec2(0.0, 0.32 * height), height);
}
// The triangle a point is in, and how far that point is from its nearest side.
float facet(vec2 q, float salt, out vec2 corners[3], out vec3 heights) {
  vec2 from = vec2(0.0, floor(q.y / 0.866));
  from.x = floor(q.x - 0.5 * mod(from.y, 2.0));
  vec3 at[16];
  for (int k = 0; k < 16; k++) at[k] = corner(from + vec2(float(k % 4) - 1.0, float(k / 4) - 1.0), salt);
  float best = -9.0;
  for (int k = 0; k < 18; k++) {
    int c = (k / 2) % 3 + (k / 6) * 4;
    // Every other row is half a step ahead, so its triangles lean the other way.
    bool ahead = mod(from.y + float(k / 6) - 1.0, 2.0) > 0.5;
    ivec3 v = (k & 1) == 0
      ? ivec3(c, c + 1, ahead ? c + 5 : c + 4)
      : ivec3(ahead ? c : c + 1, c + 5, c + 4);
    vec2 a = at[v.x].xy, b = at[v.y].xy, d = at[v.z].xy;
    vec2 ab = b - a, bd = d - b, da = a - d;
    float inside = min(min(
      (ab.x * (q.y - a.y) - ab.y * (q.x - a.x)) / length(ab),
      (bd.x * (q.y - b.y) - bd.y * (q.x - b.x)) / length(bd)),
      (da.x * (q.y - d.y) - da.y * (q.x - d.x)) / length(da));
    if (inside <= best) continue;
    best = inside;
    corners[0] = a; corners[1] = b; corners[2] = d;
    heights = vec3(at[v.x].z, at[v.y].z, at[v.z].z);
  }
  return best;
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
  float throw = min(width * 8.0, 0.9 * min(u_size.x, u_size.y)) * CARRY;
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
	mosaic: `
// Stones laid in rows and pushed about, each cut to fit its neighbours.
vec2 stone(vec2 id) {
  return id + vec2(0.5 * mod(id.y, 2.0), 0.0) + (hash(id + 3.0) - 0.5) * vec2(0.42, 0.36);
}
vec2 mosaic(vec2 px, vec4 layer) {
  vec2 size = 21.0 * layer.x * vec2(1.0, 0.9);
  vec2 q = px / size;
  vec2 own = vec2(0.0);
  vec2 center = vec2(0.0);
  float near = 9.0;
  vec2 from = floor(q);
  for (int k = 0; k < 15; k++) {
    vec2 id = from + vec2(float(k % 5) - 2.0, float(k / 5) - 1.0);
    vec2 at = stone(id);
    float d = dot(at - q, at - q);
    if (d < near) { near = d; own = id; center = at; }
  }
  // How far its edge is, its corners worn round.
  float sum = 0.0;
  for (int k = 0; k < 15; k++) {
    vec2 id = own + vec2(float(k % 5) - 2.0, float(k / 5) - 1.0);
    if (id == own) continue;
    vec2 at = stone(id);
    sum += exp(-26.0 * dot(0.5 * (at + center) - q, normalize(at - center)));
  }
  float edge = -log(sum) / 26.0 * size.y;
  float gap = size.y * mix(0.02, 0.1, layer.y);
  g_joint = max(g_joint, (1.0 - smoothstep(gap - 0.5, gap + 0.5, edge)) * smoothstep(0.0, 0.15, layer.y));
  // No two stones are quite the same, and one here and there comes from another heap.
  vec2 h = hash(own + 19.0);
  g_shade.x += (h.x - 0.45) * 0.9 * layer.y;
  if (h.y < 0.16 * layer.y) g_stray = 1.0 + floor(hash(own + 41.0).x * 0.999 * float(u_count - 2));
  return mix(px, center * size, min(layer.y * 4.0, 1.0));
}
`,
	'low-poly': `
vec2 lowPoly(vec2 px, vec4 layer) {
  vec2 corners[3];
  vec3 heights;
  float unit = 84.0 * room() * layer.x;
  facet(px / unit, 0.0, corners, heights);
  // Each one is lit by the way it leans.
  vec3 up = normalize(cross(
    vec3(corners[1] - corners[0], heights.y - heights.x),
    vec3(corners[2] - corners[0], heights.z - heights.x)
  ));
  float light = dot(up, vec3(-0.46, -0.6, 0.65)) - 0.65;
  g_shade += layer.y * max(-light, 0.0) * vec2(3.6, 0.4);
  g_sheen += layer.y * max(light, 0.0) * vec2(2.2, 0.2);
  return mix(px, (corners[0] + corners[1] + corners[2]) / 3.0 * unit, min(layer.y * 4.0, 1.0));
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
  return px + (second * 1.3 + first * 0.6) * layer.y * carry * 1.25 * CARRY;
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
  return px + (p - from) * layer.y * min(unit * 1.5, min(u_size.x, u_size.y)) * CARRY;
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
/** What the textures made of strokes and dots share. */
const INK = `
// Ink is laid down or it is not: a mark never thins it, there are fewer or finer ones. So a place
// across the band has an ink of its own, never mixed with the base, and a tone: how much of the
// paper the marks cover. \`melt\` is how far the inks run into each other.
vec4 inkOf(float level, float melt) {
  float last = topLevel() - (u_shape == 4 ? 0.0 : 1.0);
  float reach = max(u_softness * melt, 0.03);
  vec4 ink = u_stops[1];
  for (int k = 2; k <= int(last); k++) {
    float middle = float(k) - 0.5;
    ink += (u_stops[k] - u_stops[k - 1]) * smoothstep(max(middle - reach, 1.0), min(middle + reach, last), level);
  }
  return dyed(ink);
}
float toneOf(float level) {
  float laid = u_shape == 4 ? level : min(level, topLevel() - level);
  laid = clamp((min(laid, 1.0) - 0.5) / mix(0.15, 1.0, u_softness) + 0.5, 0.0, 1.0);
  // The tones of a picture say it all.
  if (owned()) return laid * (1.0 - clamp(g_fade, 0.0, 1.0));
  // An ink close to the paper reads as a light tone.
  float most = 0.001;
  for (int k = 1; k < u_count - 1; k++) most = max(most, distance(u_stops[k], u_stops[0]));
  return laid * mix(0.45, 1.0, distance(inkOf(level, 0.74), u_stops[0]) / most) * (1.0 - clamp(g_fade, 0.0, 1.0));
}
// The light falls unevenly, or every tone would be a flat one.
float relief(vec2 px) {
  return noise(px / (120.0 * room()) + u_seed + 3.0, u_time * 0.2);
}
// How close the last point looked up is to the band: what is left around it goes no farther.
float beside(float reach) {
  return (1.0 - smoothstep(0.0, reach, max(-g_line, g_line - 1.0) * u_breadth)) * g_shown;
}
`;
/** The prints made of marks on the bare base; the others color all of the band. */
const INKED = new Set<BackgroundTexture>([
	'hatching',
	'chalk',
	'linocut',
	'pointillism',
	'wireframe'
]);
const PRINTS: Partial<Record<BackgroundTexture, string>> = {
	hatching: `
vec4 hatching(vec2 px, vec4 layer) {
  float level = sprayed(levelAt(px), 0.7);
  float tone = toneOf(level) * (0.86 + 0.42 * relief(px));
  float around = beside(0.3);
  float pitch = 7.0 * layer.x;
  float edge = 0.6 * g_soft / (pitch * u_ratio);
  vec4 color = u_stops[0];
  g_ink = 0.0;
  // One set of strokes for the light tones, crossed by another each time it gets darker.
  for (int k = 0; k < 4; k++) {
    float set = float(k);
    float turn = k == 0 ? -0.62 : k == 1 ? 0.45 : k == 2 ? -1.5 : -0.1;
    vec2 q = rotate(px, rotate(vec2(cos(turn), sin(turn)), vec2(layer.z, -layer.w))) / pitch;
    // The hand follows the form a little.
    q.y += 1.6 * noise(q * 0.035 + set * 7.0, 0.0);
    float index = floor(q.y);
    vec2 own = hash(vec2(index, set * 57.0)) - 0.5;
    // It presses harder in the dark, and lifts the pen where the tone ends, never at the same place.
    float lift = 0.13 * own.x + 0.1 * noise(vec2(q.x * 0.11, index * 1.7 + set * 31.0), 0.0);
    float press = tone + lift * around - 0.03 - 0.22 * set;
    float width = smoothstep(0.0, 0.5, press) * mix(0.07, 0.33, layer.y);
    float line = 1.0 - smoothstep(width - edge, width + edge, abs(q.y - index - 0.5));
    // Where two inks meet, strokes of one go in between those of the other.
    line *= smoothstep(0.0, 0.03, press);
    color = mix(color, inkOf(level + own.y * 0.9, 0.35), line);
    g_ink = max(g_ink, line);
  }
  return color;
}
`,
	chalk: `
vec4 chalk(vec2 px, vec4 layer) {
  float level = sprayed(levelAt(px), 0.7);
  float tone = toneOf(level) * (0.9 + 0.35 * relief(px));
  vec2 turn = rotate(vec2(0.848, 0.53), vec2(layer.z, -layer.w));
  vec2 q = rotate(px, turn) / layer.x;
  // The tooth of the paper, dragged along the stroke, and the strokes themselves.
  float tooth = 0.75 * noise(q / vec2(7.5, 3.4), 0.0) + 0.5 * noise(q / vec2(3.4, 2.0) + 9.0, 0.0);
  float stroke = noise(q / vec2(90.0, 5.5) + 4.0, 0.0) + 0.6 * noise(q / vec2(46.0, 11.0) + 31.0, 0.0);
  float height = 0.5 + 0.52 * tooth + 0.26 * stroke;
  float press = mix(0.04, 0.94, min(tone, 1.0)) * mix(0.74, 1.16, layer.y);
  float edge = 0.09 * g_soft / u_ratio + 0.02;
  float cover = smoothstep(height - edge, height + edge, press) * smoothstep(0.0, 0.08, tone);
  // What does not catch keeps its dust, and what does is a little worn.
  float worn = 0.2 * smoothstep(0.12, 0.5, noise(q / vec2(15.0, 2.6) + 57.0, 0.0));
  // One chalk goes over another in strokes, not in a blend.
  vec4 ink = inkOf(level + 0.55 * stroke + 0.35 * tooth, 0.3);
  g_ink = max(cover * (0.98 - worn), 0.16 * tone * tone);
  return mix(u_stops[0], ink, g_ink);
}
`,
	linocut: `
vec4 linocut(vec2 px, vec4 layer) {
  // The block is turned under the gouge: each face of the form is cut in a direction of its own.
  float size = 150.0 * room() * layer.x;
  vec2 q = px / size + 0.12 * vec2(noise(px / size * 1.6, 0.0), noise(px / size * 1.6 + 7.0, 0.0));
  vec2 from = floor(q);
  vec2 face = vec2(0.0);
  float near = 9.0;
  for (int k = 0; k < 9; k++) {
    vec2 id = from + vec2(float(k % 3) - 1.0, float(k / 3) - 1.0);
    vec2 at = id + 0.5 + (hash(id + 13.0) - 0.5) * 0.8;
    float d = dot(at - q, at - q);
    if (d < near) { near = d; face = id; }
  }
  float angle = (hash(face + 29.0).x - 0.5) * 2.6 + 0.3;
  vec2 turn = rotate(vec2(cos(angle), sin(angle)), vec2(layer.z, -layer.w));
  float pitch = 8.0 * layer.x;
  vec2 p = rotate(px, turn) / pitch;
  // No hand goes quite straight.
  p.y += 1.3 * noise(p * vec2(0.09, 0.05) + face, 0.0) + 0.14 * noise(p * vec2(0.3, 0.9), 0.0);
  float row = floor(p.y);
  vec2 own = hash(vec2(row, 7.0) + face * 13.0);
  // Cuts follow one another along a row, each as long as a push of the hand.
  float along = p.x / mix(8.0, 17.0, own.x) + own.y;
  float cut = floor(along);
  vec2 h = hash(vec2(cut, row) + face * 31.0) - 0.5;
  float level = sprayed(levelAt(px), 0.7);
  float laid = toneOf(level);
  float tone = laid * (0.9 + 0.5 * relief(px)) + h.x * 0.26 * smoothstep(0.0, 0.2, laid);
  float edge = 0.6 * g_soft / (pitch * u_ratio);
  // Thin where the blade goes in and comes out, and wider the lighter the tone, until what is left
  // between two cuts is gone.
  float v = 2.0 * (along - cut) - 1.0 + h.y * 0.5;
  float blade = pow(max(1.0 - v * v, 0.0), 0.55);
  float light = clamp((0.9 - tone) / 0.78, 0.0, 1.2);
  float deep = (0.56 * light * mix(0.65, 1.25, layer.y) + 0.8 * smoothstep(0.8, 1.1, light)) * blade + 1.2 * smoothstep(0.95, 1.12, light);
  float side = abs(p.y - row - 0.5);
  float cover = light <= 0.0 ? 1.0 : smoothstep(deep - edge, deep + edge, side);
  // Around the form all is cut away, but for a few ridges the gouge jumped over.
  float jumped = 0.17 * smoothstep(0.24, 0.5, noise(px / (56.0 * layer.x) + 17.0, 0.0)) * beside(0.9);
  float ridge = smoothstep(0.01, 0.04, jumped) * smoothstep(0.5 - jumped - edge, 0.5 - jumped + edge, side - 0.04 * blade);
  // The roller misses a spot here and there.
  float missed = smoothstep(0.62, 0.78, noise(px / (2.6 * layer.x), 0.0) + 0.25 * noise(px / 19.0 + 3.0, 0.0));
  vec4 ink = inkOf(level + 0.75 * noise(p * vec2(0.09, 0.8) + 41.0, 0.0), 0.1);
  g_ink = max(cover, ridge) * (1.0 - 0.55 * missed);
  return mix(u_stops[0], ink, g_ink);
}
`,
	pointillism: `
vec4 pointillism(vec2 px, vec4 layer) {
  float pitch = 6.2 * layer.x;
  float edge = 0.6 * g_soft / (pitch * u_ratio);
  vec4 color = u_stops[0];
  g_ink = 0.0;
  // Two coats of dots, each laid over what is there.
  for (int k = 0; k < 18; k++) {
    bool second = k > 8;
    vec2 turn = second ? vec2(0.809, -0.588) : vec2(0.951, 0.309);
    vec2 q = rotate(px, turn) / pitch;
    vec2 id = floor(q) + vec2(float(k % 3) - 1.0, float(k / 3 % 3) - 1.0);
    vec2 salt = id + (second ? 211.0 : 23.0);
    vec2 at = id + 0.5 + (hash(salt) - 0.5) * 0.9;
    vec2 h = hash(salt + 57.0);
    float radius = mix(0.4, 0.62, h.x);
    float away = length(q - at);
    if (away > radius) continue;
    vec2 g = hash(salt + 91.0) - 0.5;
    float level = sprayed(levelAt(rotate(at * pitch, vec2(turn.x, -turn.y))), 0.7);
    // Fewer and smaller ones where the color ends.
    radius *= smoothstep(0.0, 0.22, toneOf(level) * 1.25 - h.y * 0.95);
    if (radius < edge) continue;
    // Pure colors side by side, for the eye to mix: each dot is a little off its place.
    vec4 ink = inkOf(level + g.x * 2.4 * layer.y, 0.5);
    float hue = g.y * 1.8 * layer.y;
    ink.yz = mat2(cos(hue), sin(hue), -sin(hue), cos(hue)) * ink.yz;
    ink.x += (hash(salt + 131.0).x - 0.5) * 0.16 * layer.y * ink.a;
    float dot_ = 1.0 - smoothstep(radius - edge, radius + edge, away);
    color = mix(color, ink, dot_);
    g_ink = max(g_ink, dot_);
  }
  return color;
}
`,
	wireframe: `
// How much of a net there is at a point, and behind it, fainter, the far side of what it is cast
// over. \`more\` widens its lines, in pixels.
float net(vec2 px, vec4 layer, float more) {
  float unit = 84.0 * room() * layer.x;
  float half_ = 0.5 * g_soft;
  float cover = 0.0;
  for (int k = 0; k < 2; k++) {
    vec2 corners[3];
    vec3 heights;
    vec2 q = px / unit + float(k) * 0.37;
    float side = facet(q, float(k) * 101.0, corners, heights) * unit;
    float width = mix(0.4, 1.15, layer.y) * (k == 0 ? 1.0 : 0.6) + more;
    float line = 1.0 - smoothstep(width - half_, width + half_, side);
    if (k == 0) for (int c = 0; c < 3; c++) {
      float knot = length(q - corners[c]) * unit;
      float size = mix(1.8, 3.8, layer.y) + more;
      line = max(line, 1.0 - smoothstep(size - half_, size + half_, knot));
    }
    cover = max(cover, line * (k == 0 ? 1.0 : 0.25));
  }
  return cover;
}
vec4 wireframe(vec2 px, vec4 layer) {
  float level = sprayed(levelAt(px), 0.7);
  g_ink = net(px, layer, 0.0) * smoothstep(0.0, 0.5, toneOf(level));
  return mix(u_stops[0], inkOf(level, 0.74), g_ink);
}
// Cast over the colors it is a line of the base, as a thread is. It ends with the shape.
vec4 laced(vec4 color, vec2 px, vec4 layer) {
  float within = smoothstep(0.0, 0.25, toneOf(levelAt(px)));
  return mix(color, u_stops[0], net(px, layer, 0.3) * mix(0.75, 1.0, layer.y) * within);
}
// Over marks that leave the base bare it is of ink, in a thin line of the base to tell it from them.
vec4 inlay(vec4 color, vec2 px, vec4 layer) {
  float level = levelAt(px);
  float tone = toneOf(level);
  color = mix(color, u_stops[0], net(px, layer, 1.6) * smoothstep(0.0, 0.25, tone));
  return mix(color, inkOf(level, 0.74), net(px, layer, 0.2) * smoothstep(0.0, 0.5, tone));
}
`,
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
  float at = sprayed(levelAt((cell + 0.5) * size), 0.7);
  float index = floor(at);
  float share = at - index;
  float spread = coverage(layer.y);
  float ink = clamp((share - 0.5) / spread + 0.5, 0.0, 1.0);
  float order = bayer(cell);
  // What fades into the base is printed too: squares of the base, more and more of them.
  if (g_fade > 1.0 - order) return u_stops[0];
  if (owned()) return mix(u_stops[0], dyed(vec4(0.0)), step(order, clamp((at - 0.5) / spread + 0.5, 0.0, 1.0)));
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
  vec4 inks[4];
  float last = topLevel();
  float high = 0.0;
  for (int k = 0; k < 4; k++) {
    vec2 center = base + vec2(float(k & 1), float(k >> 1));
    levels[k] = sprayed(levelAt(rotate(center * pitch, vec2(turn.x, -turn.y))), 0.25);
    reach[k] = length(q - center);
    fades[k] = g_fade;
    ends[k] = g_end;
    overs[k] = g_over;
    inks[k] = dyed(vec4(0.0));
    high = max(high, g_over > 0.0 ? last : floor(levels[k]));
  }
  float edge = 0.6 * g_soft / (pitch * u_ratio);
  float spread = coverage(layer.y);
  vec4 color = u_stops[0];
  // Each color is printed over the one before, in dots that grow until they close.
  for (float ink = 0.0; ink <= min(high, last - 1.0); ink++) {
    float cover = 0.0;
    float nearest = 9.0;
    vec4 tint = stop_(ink + 1.0);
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
      // Where the dots of a picture meet, each keeps its own side.
      if (owned() && radius > 0.0 && reach[k] - radius < nearest) {
        nearest = reach[k] - radius;
        tint = inks[k];
      }
    }
    color = mix(color, tint, cover);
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
  // Lines of the base, which end with the shape: on the bare background there is nothing to weave.
  float within = smoothstep(-0.02, 0.16, s) * (u_shape == 4 ? 1.0 : 1.0 - smoothstep(0.8, 1.02, s));
  within *= 1.0 - clamp(g_fade, 0.0, 1.0);
  float present = smoothstep(0.0, 0.15, layer.y) * mix(0.6, 1.0, layer.y) * mix(0.9, 0.82, within);
  return mix(color, u_stops[0], line * present * within);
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

/** What tells two shaders apart: their textures, in order, and what they lie over. */
export const shaderKey = (layers: ShaderLayer[], picture = false) =>
	(picture ? '@' : '') + layers.map(({ type }) => type).join('+');

const CALLS: Record<string, string> = {
	'ribbed-glass': 'ribbedGlass',
	pixel: 'pixel',
	mosaic: 'mosaic',
	'low-poly': 'lowPoly',
	smoke: 'smoke',
	silk: 'silk',
	'liquid-metal': 'liquid'
};

/** Those that cut the plane into pieces of one color each. */
const PIECES = new Set<BackgroundTexture>(['pixel', 'mosaic', 'low-poly']);

/** How wide a mark of each texture is, in pixels at its natural size: a picture is blurred as much. */
const MARKS: Partial<Record<BackgroundTexture, string>> = {
	dither: '4.0',
	halftone: '8.0',
	thread: '18.0',
	pixel: '13.0',
	hatching: '5.0',
	chalk: '3.0',
	linocut: '5.0',
	pointillism: '5.0',
	mosaic: '14.0',
	'low-poly': '38.0 * room()',
	wireframe: '22.0 * room()'
};

/** The fragment shader for a set of textures, over a shape or over a picture. */
export function fragmentShader(layers: ShaderLayer[], picture = false): string {
	const types = layers.map(({ type }) => type);
	const unique = [...new Set(types)];
	const code = (from: Partial<Record<BackgroundTexture, string>>) =>
		unique.map((type) => from[type] ?? '').join('');
	const at = (is: (type: BackgroundTexture) => boolean) =>
		types.flatMap((type, index) => (is(type) ? [index] : []));
	const bends = at((type) => type in BENDS);
	const pieces = at((type) => PIECES.has(type));
	const grains = at((type) => type === 'grain');
	const nets = at((type) => type === 'wireframe');
	const prints = at((type) => type in PRINTS && type !== 'wireframe');
	// Glass and pieces keep their form: a pointer only pulls what is behind the last of them.
	const rigid = at((type) => type === 'ribbed-glass' || PIECES.has(type))[0] ?? -1;
	const metal = at((type) => type === 'liquid-metal')
		.map((index) => `u_layers[${index}]`)
		.reduce((all, layer) => (all ? `alloy(${all}, ${layer})` : layer), '');
	// All of it is there from the first notch: half a print over the colors it is made of is a haze.
	const present = (index: number) => `smoothstep(0.0, 0.05, u_layers[${index}].y)`;
	const bend = (index: number) =>
		`${types[index] === 'liquid-metal' ? 'g_metal = at; ' : ''}at = ${CALLS[types[index]]}(at, u_layers[${index}]);`;
	/** What bends the plane, from the top down; pieces cut over pieces go together. */
	const bent = bends.toReversed().reduce<number[][]>((runs, index) => {
		const run = runs.at(-1);
		if (run && [index, run[0]].every((one) => pieces.includes(one))) run.push(index);
		else runs.push([index]);
		return runs;
	}, []);
	const looked = (run: number[]) => {
		const [index] = run;
		const pull = run.includes(rigid) ? ' at = pulled(at);' : '';
		if (!pieces.includes(index)) return `  if (g_below > ${index}) { ${bend(index)}${pull} }\n`;
		// Where two cuts cross, what is between them is a piece too.
		const cuts = run.map((one) => `${CALLS[types[one]]}(at, u_layers[${one}])`);
		return `  if (g_cut) at = (${cuts.join(' + ')}) / ${run.length}.0;\n${pull}\n`;
	};
	/** Where a print is looked up: seen through what bends the plane over it. */
	const through = (index: number) => {
		// Pieces are cut to one color each: a print goes on them, or some would be bare.
		const over = bends.filter((other) => other > index && !pieces.includes(other)).reverse();
		return [
			`  g_below = ${index};\n  at = px;\n`,
			over.map((other) => `  ${bend(other)}\n`).join(''),
			over.length
				? '  g_soft = clamp(max(length(dFdx(at)), length(dFdy(at))) * u_ratio, 1.0, 4.0);\n'
				: '  g_soft = 1.0;\n'
		].join('');
	};
	/** Each print over the last: where one leaves the base bare, the other has nothing to go on. */
	const printed = prints.map((index, order) => {
		const before = prints.slice(0, order).map((other) => types[other]);
		const marks = INKED.has(types[index]);
		const filled = before.some((type) => !INKED.has(type));
		const print = !before.length
			? 'ink'
			: !filled
				? 'mix(u_stops[0], ink, mask)'
				: marks
					? 'mix(u_stops[0], color, g_ink)'
					: 'mix(color, ink, 0.5)';
		return [
			through(index),
			`  ink = ${types[index]}(at, u_layers[${index}]);\n`,
			`  color = mix(color, ${print}, ${present(index)});\n`,
			marks ? `  mask *= mix(1.0, g_ink, ${present(index)});\n` : ''
		].join('');
	});
	/** A net is cast over what is there; with nothing else than itself, it is drawn on the base. */
	const netted = nets.map((index, order) => {
		const others = types.some((type) => type !== 'wireframe');
		const bare = types.some((type) => INKED.has(type) && type !== 'wireframe') || order > 0;
		const call = bare ? 'inlay' : others ? 'laced' : '';
		const net = call
			? `${call}(color, at, u_layers[${index}])`
			: `wireframe(at, u_layers[${index}])`;
		return `${through(index)}  color = mix(color, ${net}, ${present(index)}${call ? ' * shown' : ''});\n`;
	});
	const blur = types.reduce((widest, type, index) => {
		const mark = MARKS[type];
		return mark ? `max(${widest}, ${mark} * u_layers[${index}].x * ${present(index)})` : widest;
	}, '1.0 / u_ratio');

	return [
		HEAD,
		layers.length ? `uniform vec4 u_layers[${layers.length}];\n` : '',
		picture ? PICTURE_FIELD.replace('BLUR', blur) : SHAPE_FIELD,
		PALETTE,
		types.includes('low-poly') || types.includes('wireframe') ? MESH : '',
		code(BENDS),
		code(FOLDS),
		`
float placeAt(vec2 px) {
  g_shade = g_sheen = vec2(0.0);
  g_fade = 0.0;
  g_end = 1.0;
  g_over = 0.0;
  g_joint = g_stray = 0.0;
  vec2 at = px;
${rigid < 0 ? '  at = pulled(at);\n' : pieces.includes(rigid) ? '' : `  if (g_below <= ${rigid}) at = pulled(at);\n`}${bent.map(looked).join('')}  float s = field(at);
${metal ? `  s = mirror(s, g_metal, ${metal});\n` : ''}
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
		`
// Grain is sprayed on what a print is made of, and thins out with it: \`much\` is how far it
// can go before it eats the marks.
float sprayed(float level, float much) {
${
	grains.length
		? `  float laid = u_shape == 4 ? level : min(level, topLevel() - level);
  float near = smoothstep(0.0, 0.3, laid);
${grains.map((index) => `  level += speck(g_px, u_layers[${index}].x, 11.0) * u_layers[${index}].y * much * near;\n`).join('')}`
		: ''
}  return level;
}
`,
		prints.length ? COVERAGE : '',
		types.some((type) => INKED.has(type)) ? INK : '',
		code(PRINTS),
		code(DRAWS),
		TAILS,
		`
void main() {
  vec2 px = vec2(gl_FragCoord.x, u_size.y * u_ratio - gl_FragCoord.y) / u_ratio;
  g_px = px;
  float level = levelAt(px);
  float fine = fwidth(level)${pieces
		.map((index) => ` * max(1.0 - 2.0 * u_layers[${index}].y, 0.0)`)
		.join('')};
  float place = g_place;
  float line = g_line;
  float fade = g_fade;
  float shown = g_shown;
  vec2 shade = g_shade * shown;
  vec2 sheen = g_sheen * shown;
  float joint = g_joint;
  float stray = g_stray;
  level = across(place) * topLevel();
${grains
	.map(
		(index) => `  level += speck(px, u_layers[${index}].x, 11.0) * u_layers[${index}].y * 0.5;\n`
	)
	.join(
		''
	)}  vec4 color = ${picture ? 'owned() ? mix(u_stops[0], g_own, g_seen) : ' : ''}palette(clamp(level, 0.0, topLevel()), fine);
  if (stray > 0.0) color = mix(color, dyed(stop_(stray)), smoothstep(0.35, 0.95, u_shape == 4 ? level : min(level, topLevel() - level)));
  color = mix(color, u_stops[0], clamp(g_fade, 0.0, 1.0));
${prints.length || nets.length ? '  vec4 ink;\n  vec2 at;\n  float mask = 1.0;\n' : ''}${printed.join('')}${nets.length ? netted.join('') : ''}  g_place = place;
  g_line = line;
  g_fade = fade;
  color = mix(color, u_stops[0], joint);
  shade *= 1.0 - joint;
  // On the base itself a texture is only a hint: a white page must not look stained.
  float within = smoothstep(0.02, 0.3, distance(color, u_stops[0]));
  // In the shade a dye gets deeper and a pale color dirty, so it takes less of it.
  float dye = smoothstep(0.02, 0.15, length(color.yz) / max(color.a, 0.01));
  float dark = mix(shade.y, shade.x * mix(0.35, 1.0, dye), within);
  float shine = mix(sheen.y, sheen.x, within);
${at((type) => type === 'thread')
	.map((index, order) =>
		[
			// Threads run on under the pieces.
			pieces.length && !order ? '  g_below = 99;\n  g_cut = false;\n  placeAt(px);\n' : '',
			`  color = mix(color, thread(color, px, u_layers[${index}]), shown);\n`
		].join('')
	)
	.join('')}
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
