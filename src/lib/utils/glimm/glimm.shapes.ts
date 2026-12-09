import type { Direction, Palette, ShaderController } from 'glimm';

/**
 * The form of the band: glimm's straight `line`, a `double` band from both sides that meets in the
 * middle, a `split` band that opens from the middle towards both sides, a corner `glint`, a `ring`,
 * and an `arc` that leaves a control (`source`) and swells over the element.
 */
export type GlimmShape = 'line' | 'double' | 'split' | 'glint' | 'ring' | 'arc';

export type ShapeGeometry = {
	/** The band's position, in field units, at a sweep progress from 0 to 1. */
	position: (progress: number) => number;
	/** `clip-path` of the part the band has passed, where the new content shows. */
	clip: (position: number) => string;
	/** CSS mask of a curtain covering what the band has passed (`covering`) or what it has not. */
	mask: (position: number, covering: boolean) => string;
	/**
	 * CSS mask of a soft halo around the band at `position`, `ahead` and `behind` it in field units,
	 * at `alpha`: where the content blurs as the band crosses it.
	 */
	halo: (position: number, ahead: number, behind: number, alpha: number) => string;
	/**
	 * The field at a point in CSS pixels from the element's top-left, with the band at `position`
	 * (an arc's straight part depends on it): what the shader computes, without its ripple.
	 */
	field: (x: number, y: number, position: number) => number;
	/** A point on the band at `position`, `along` it from 0 to 1, in CSS pixels from the top-left. */
	point: (position: number, along: number) => [number, number];
	/** How far ahead of and behind its position the band shows, in field units. */
	reach: { ahead: number; behind: number };
	/** The arc's frame, for the shader. */
	arc?: ArcFrame;
	/** The part of the element the field spans: its content, in CSS pixels from its top-left. */
	area: SourceRect;
	/** A ring's radius in CSS pixels: the distance to the content's farthest corner. */
	ringRadius?: number;
	/**
	 * A line's position as a share of the element from the side it leaves, for glimm's own shader,
	 * which spans the whole element.
	 */
	travel?: (position: number) => number;
};

type Box = { width: number; height: number };

/** A rectangle in CSS pixels from the element's top-left. */
export type SourceRect = { x: number; y: number; width: number; height: number };

export type ArcFrame = {
	center: [number, number];
	sideways: boolean;
	squash: number;
	start: number;
	spine: number;
	scale: number;
	lead: number;
	tail: number;
};

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const clamp01 = (v: number) => clamp(v, 0, 1);
const r2 = (v: number) => Math.round(v * 100) / 100;
const pct = (v: number) => `${Math.round(v * 10000) / 100}%`;
const px = (v: number) => `${r2(v)}px`;
const reach = (tight: number, k = 2.2) => k / Math.max(0.1, tight);
const veil = (a: number) => `rgba(0, 0, 0, ${Math.round(clamp01(a) * 1000) / 1000})`;

export const smoothstep = (from: number, to: number, v: number) => {
	const t = clamp01((v - from) / (to - from));
	return t * t * (3 - 2 * t);
};

export const glintCorner = (dir: Direction): [number, number] =>
	dir === 'rtl' ? [1, 0] : dir === 'btt' ? [0, 1] : [0, 0];

type CardinalDirection = Exclude<Direction, 'origin'>;

const resolveCardinal = (dir: Direction, box: Box, origin: [number, number]): CardinalDirection => {
	if (dir !== 'origin') return dir;
	const dx = box.width / 2 - origin[0];
	const dy = box.height / 2 - origin[1];
	return Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'ltr' : 'rtl') : dy >= 0 ? 'ttb' : 'btt';
};

const TOWARDS: Record<CardinalDirection, string> = {
	ltr: 'right',
	rtl: 'left',
	ttb: 'bottom',
	btt: 'top'
};
const SIDE_INDEX: Record<CardinalDirection, number> = { ltr: 1, rtl: 3, ttb: 2, btt: 0 };

const maskPair = (covering: boolean) =>
	covering ? (['#000', 'transparent'] as const) : (['transparent', '#000'] as const);

const haloStops = (
	unit: (v: number) => string,
	from: number,
	at: number,
	to: number,
	alpha: number
) => `transparent ${unit(from)}, ${veil(alpha)} ${unit(at)}, transparent ${unit(to)}`;

const linearPos = (m: number) => (p: number) => -m + p * (1 + 2 * m);

export const lineOverscan = (bandTight: number) =>
	Math.max(0.2, Math.sqrt(4.6 / Math.max(0.1, bandTight)));

const ARC_SQUASH = 1.35;

export const sideSource = (dir: Direction, { width, height }: Box): SourceRect =>
	dir === 'ltr' || dir === 'rtl'
		? { x: dir === 'ltr' ? 0 : width, y: height * 0.3, width: 0, height: height * 0.4 }
		: { x: width * 0.3, y: dir === 'ttb' ? 0 : height, width: width * 0.4, height: 0 };

function arcFrame(
	source: SourceRect,
	corners: Array<[number, number]>,
	bandTight: number
): ArcFrame {
	const sideways = source.height > source.width;
	const center: [number, number] = [source.x + source.width / 2, source.y + source.height / 2];
	const thickness = Math.min(source.width, source.height) / 2;
	const spine = Math.max(0, (sideways ? source.height : source.width) / 2 - thickness);
	let farthest = 1;
	for (const [x, y] of corners) {
		const dx = x - center[0];
		const dy = y - center[1];
		farthest = Math.max(
			farthest,
			Math.hypot((sideways ? dy : dx) * ARC_SQUASH, sideways ? dx : dy)
		);
	}
	const tail = farthest * reach(bandTight);
	const lead = tail * 0.4;
	const scale = farthest + tail;
	return {
		center,
		sideways,
		squash: ARC_SQUASH,
		start: thickness / scale,
		spine,
		scale,
		lead: lead / scale,
		tail: tail / scale
	};
}

export const arcSpine = (frame: ArcFrame, position: number) =>
	frame.spine * (1 - smoothstep(frame.start, frame.start + 0.45 * (1 - frame.start), position));

export function shapeGeometry(
	shape: GlimmShape,
	direction: Direction,
	bandTight: number,
	box: Box,
	origin: [number, number],
	source?: SourceRect,
	content?: SourceRect
): ShapeGeometry {
	const { width, height } = box;
	const area = content ?? { x: 0, y: 0, width, height };
	const corners: Array<[number, number]> = [
		[area.x, area.y],
		[area.x + area.width, area.y],
		[area.x, area.y + area.height],
		[area.x + area.width, area.y + area.height]
	];
	const wSafe = Math.max(width, 1e-3);
	const hSafe = Math.max(height, 1e-3);
	const awSafe = Math.max(area.width, 1e-3);
	const ahSafe = Math.max(area.height, 1e-3);
	const xAt = (u: number) => area.x + u * area.width;
	const yAt = (v: number) => area.y + v * area.height;
	const fx = (u: number) => xAt(u) / wSafe;
	const fy = (v: number) => yAt(v) / hSafe;
	const edgeX = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : fx(u));
	const edgeY = (v: number) => (v <= 0 ? 0 : v >= 1 ? 1 : fy(v));

	if (shape === 'arc') {
		const frame = arcFrame(source ?? sideSource(direction, box), corners, bandTight);
		const [cx, cy] = frame.center;
		const extent = (pos: number) => {
			const r = Math.max(0.01, pos * frame.scale);
			const f = arcSpine(frame, pos) / frame.squash;
			return { r, f, along: f + r / frame.squash };
		};
		const ellipse = (pos: number) => {
			const { r, along } = extent(pos);
			const [ex, ey] = frame.sideways ? [r, along] : [along, r];
			return `ellipse ${px(ex)} ${px(ey)} at ${px(cx)} ${px(cy)}`;
		};
		return {
			area,
			arc: frame,
			reach: { ahead: frame.lead, behind: frame.tail },
			position: (p) => frame.start + p * (1 - frame.start),
			clip: (pos) => {
				const { r, f } = extent(pos);
				const a = r / frame.squash;
				const p = frame.sideways
					? `M ${r2(cx + r)} ${r2(cy - f)} L ${r2(cx + r)} ${r2(cy + f)} A ${r2(r)} ${r2(a)} 0 0 1 ${r2(cx - r)} ${r2(cy + f)} L ${r2(cx - r)} ${r2(cy - f)} A ${r2(r)} ${r2(a)} 0 0 1 ${r2(cx + r)} ${r2(cy - f)} Z`
					: `M ${r2(cx - f)} ${r2(cy - r)} L ${r2(cx + f)} ${r2(cy - r)} A ${r2(a)} ${r2(r)} 0 0 1 ${r2(cx + f)} ${r2(cy + r)} L ${r2(cx - f)} ${r2(cy + r)} A ${r2(a)} ${r2(r)} 0 0 1 ${r2(cx - f)} ${r2(cy - r)} Z`;
				return `path('${p}')`;
			},
			mask: (pos, covering) => {
				const soft = Math.min(30, (12 / extent(pos).r) * 100);
				const [b, a] = maskPair(covering);
				return `radial-gradient(${ellipse(pos)}, ${b} ${100 - soft}%, ${a} ${100 + soft}%)`;
			},
			halo: (pos, ahead, behind, alpha) => {
				const at = (v: number) => pct(v / Math.max(pos, 1e-3));
				return `radial-gradient(${ellipse(pos)}, transparent ${at(pos - behind)}, ${veil(alpha)} 100%, transparent ${at(pos + ahead)})`;
			},
			field: (x, y, pos) => {
				const l = frame.sideways ? y - cy : x - cx;
				const c = frame.sideways ? x - cx : y - cy;
				return (
					Math.hypot(Math.max(Math.abs(l) * frame.squash - arcSpine(frame, pos), 0), c) /
					frame.scale
				);
			},
			point: (pos, along) => {
				const { r, f } = extent(pos);
				const ang = along * Math.PI * 2;
				const cos = Math.cos(ang);
				const l = Math.sign(cos) * f + (cos * r) / frame.squash;
				const c = Math.sin(ang) * r;
				return frame.sideways ? [cx + c, cy + l] : [cx + l, cy + c];
			}
		};
	}

	if (shape === 'ring') {
		const [ox, oy] = origin;
		const radius = Math.max(...corners.map(([cx, cy]) => Math.hypot(cx - ox, cy - oy)), 1);
		const m = reach(bandTight);
		return {
			area,
			ringRadius: radius,
			reach: { ahead: m, behind: m },
			position: linearPos(m),
			clip: (pos) => `circle(${Math.max(0, pos * radius)}px at ${ox}px ${oy}px)`,
			mask: (pos, covering) => {
				const at = pos * radius;
				const [b, a] = maskPair(covering);
				return `radial-gradient(circle at ${ox}px ${oy}px, ${b} ${at - 12}px, ${a} ${at + 12}px)`;
			},
			halo: (pos, ahead, behind, alpha) =>
				`radial-gradient(circle at ${ox}px ${oy}px, ${haloStops(px, (pos - behind) * radius, pos * radius, (pos + ahead) * radius, alpha)})`,
			field: (x, y) => Math.hypot(x - ox, y - oy) / radius,
			point: (pos, along) => {
				const ang = along * Math.PI * 2;
				const r = Math.max(0, pos) * radius;
				return [ox + Math.cos(ang) * r, oy + Math.sin(ang) * r];
			}
		};
	}

	if (shape === 'glint') {
		const [cx, cy] = glintCorner(direction);
		const m = reach(bandTight, 3);
		const corner = (u: number, v: number) =>
			`${pct(edgeX(cx ? 1 - u : u))} ${pct(edgeY(cy ? 1 - v : v))}`;
		const kx = (cx ? -1 : 1) / awSafe;
		const ky = (cy ? -1 : 1) / ahSafe;
		const norm = Math.hypot(kx, ky);
		const nx = kx / norm;
		const ny = ky / norm;
		const angle = r2((Math.atan2(nx, -ny) * 180) / Math.PI);
		const len = Math.abs(width * nx) + Math.abs(height * ny);
		const offset =
			(xAt(cx) - (width - nx * len) / 2) * nx + (yAt(cy) - (height - ny * len) / 2) * ny;
		const along = (pos: number) => (2 * pos) / norm + offset;
		return {
			area,
			reach: { ahead: m, behind: m },
			position: linearPos(m),
			clip: (pos) => {
				const k = clamp(pos * 2, 0, 2);
				const pts =
					k <= 1
						? [corner(0, 0), corner(k, 0), corner(k, 0), corner(0, k), corner(0, k)]
						: [corner(0, 0), corner(1, 0), corner(1, k - 1), corner(k - 1, 1), corner(0, 1)];
				return `polygon(${pts.join(', ')})`;
			},
			mask: (pos, covering) => {
				const at = along(pos);
				const [b, a] = maskPair(covering);
				return `linear-gradient(${angle}deg, ${b} ${px(at - 10)}, ${a} ${px(at + 10)})`;
			},
			halo: (pos, ahead, behind, alpha) =>
				`linear-gradient(${angle}deg, ${haloStops(px, along(pos - behind), along(pos), along(pos + ahead), alpha)})`,
			field: (x, y) => {
				const u = (x - area.x) / awSafe;
				const v = (y - area.y) / ahSafe;
				return ((cx ? 1 - u : u) + (cy ? 1 - v : v)) / 2;
			},
			point: (pos, at) => {
				const sum = 2 * pos;
				const lo = Math.max(0, sum - 1);
				const u = lo + at * (Math.min(1, sum) - lo);
				return [xAt(cx ? 1 - u : u), yAt(cy ? 1 - (sum - u) : sum - u)];
			}
		};
	}

	const cardinal = resolveCardinal(direction, box, origin);
	const horiz = cardinal === 'ltr' || cardinal === 'rtl';
	const share = horiz ? fx : fy;
	const edge = horiz ? edgeX : edgeY;
	const axis = horiz ? 'right' : 'bottom';
	const pt = (along: number, across: number): [number, number] =>
		horiz ? [xAt(along), yAt(across)] : [xAt(across), yAt(along)];
	const alongAt = (x: number, y: number) => (horiz ? (x - area.x) / awSafe : (y - area.y) / ahSafe);

	if (shape === 'double' || shape === 'split') {
		const m = reach(bandTight, 3);
		const isDouble = shape === 'double';
		const pairMask = (near: number, far: number, outerCovers: boolean) => {
			const [outer, middle] = maskPair(outerCovers);
			return `linear-gradient(to ${axis}, ${outer} ${near - 3}%, ${middle} ${near + 3}%, ${middle} ${far - 3}%, ${outer} ${far + 3}%)`;
		};
		if (isDouble) {
			const at = (a: number, b: number) => (horiz ? `${pct(a)} ${pct(b)}` : `${pct(b)} ${pct(a)}`);
			return {
				area,
				reach: { ahead: m, behind: m },
				position: (p) => -m + p * (0.5 + 1.5 * m),
				clip: (pos) => {
					const k = clamp(pos, 0, 0.5);
					const near = k > 0 ? edge(k) : 0;
					const far = k > 0 ? edge(1 - k) : 1;
					return `polygon(${[at(0, 0), at(near, 0), at(near, 1), at(0, 1), at(0, 0), at(1, 0), at(1, 1), at(far, 1), at(far, 0), at(0, 0)].join(', ')})`;
				},
				mask: (pos, covering) => pairMask(share(pos) * 100, share(1 - pos) * 100, covering),
				halo: (pos, ahead, behind, alpha) =>
					`linear-gradient(to ${axis}, ${haloStops(pct, share(pos - behind), share(pos), share(pos + ahead), alpha)}, ${haloStops(pct, share(1 - pos - ahead), share(1 - pos), share(1 - pos + behind), alpha)})`,
				field: (x, y) => {
					const a = alongAt(x, y);
					return Math.min(a, 1 - a);
				},
				point: (pos, along) => (along < 0.5 ? pt(pos, along * 2) : pt(1 - pos, along * 2 - 1))
			};
		}
		return {
			area,
			reach: { ahead: m, behind: m },
			position: linearPos(m),
			clip: (pos) => {
				const open = clamp01(pos) / 2;
				const near = pct(edge(0.5 - open));
				const far = pct(1 - edge(0.5 + open));
				return horiz ? `inset(0% ${far} 0% ${near})` : `inset(${near} 0% ${far} 0%)`;
			},
			mask: (pos, covering) =>
				pairMask(share(0.5 - pos / 2) * 100, share(0.5 + pos / 2) * 100, !covering),
			halo: (pos, ahead, behind, alpha) => {
				const n = (v: number) => share(0.5 - v / 2);
				const f = (v: number) => share(0.5 + v / 2);
				return `linear-gradient(to ${axis}, ${haloStops(pct, n(pos + ahead), n(pos), n(pos - behind), alpha)}, ${haloStops(pct, f(pos - behind), f(pos), f(pos + ahead), alpha)})`;
			},
			field: (x, y) => Math.abs(alongAt(x, y) - 0.5) * 2,
			point: (pos, along) =>
				along < 0.5 ? pt(0.5 - pos / 2, along * 2) : pt(0.5 + pos / 2, along * 2 - 1)
		};
	}

	const m = lineOverscan(bandTight);
	const side = SIDE_INDEX[cardinal];
	const flipped = cardinal === 'rtl' || cardinal === 'btt';
	const band = Math.sqrt(1.1 / Math.max(0.1, bandTight));
	const travel = (pos: number) => (flipped ? 1 - share(1 - pos) : share(pos));
	return {
		area,
		travel,
		reach: { ahead: band, behind: band },
		position: linearPos(m),
		clip: (pos) => {
			const insets = [0, 0, 0, 0];
			insets[side] = 1 - clamp01(travel(pos));
			return `inset(${insets.map(pct).join(' ')})`;
		},
		mask: (pos, covering) => {
			const at = travel(pos) * 100;
			const [b, a] = maskPair(covering);
			return `linear-gradient(to ${TOWARDS[cardinal]}, ${b} ${at - 3}%, ${a} ${at + 3}%)`;
		},
		halo: (pos, ahead, behind, alpha) =>
			`linear-gradient(to ${TOWARDS[cardinal]}, ${haloStops(pct, travel(pos - behind), travel(pos), travel(pos + ahead), alpha)})`,
		field: (x, y) => (flipped ? 1 - alongAt(x, y) : alongAt(x, y)),
		point: (pos, along) => pt(flipped ? 1 - pos : pos, along)
	};
}

export const MAX_SPARKS = 32;

const VERTEX = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.0,1.0);}';

const FRAGMENT = `precision highp float;
#define MAX_SPARKS ${MAX_SPARKS}
uniform vec2 uRes,uCorner,uOrigin,uArcCenter;
uniform vec4 uArea;
uniform vec3 uPalA,uPalB,uPalC,uPalD,uSparks[MAX_SPARKS];
uniform float uDpr,uShape,uTime,uPos,uBreath,uProgress,uAlpha,uTight,uBrightness,uRipple,uSpeed,uFeather,uAxis,uFlip,uRadius,uHold,uArcSideways,uArcSquash,uArcStart,uArcSpine,uArcScale,uLead,uTail,uEdges,uCurve,uWave,uSpan,uSwell,uEdgeWidth,uRound,uSparkSize,uHue;
vec3 palette(float t){return uPalA+uPalB*cos(6.28318*(uPalC*t+uPalD));}
float dither(vec2 p){return fract(52.9829189*fract(dot(p,vec2(0.06711056,0.00583715))))-0.5;}
void main(){
vec2 css=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uDpr,size=uRes/uDpr;
vec2 uv=(css-uArea.xy)/max(uArea.zw,vec2(1.0));
float time=uTime*uSpeed,f,across;
int shape=int(uShape+0.5);
if(shape==5){
vec2 q=css-uArcCenter;
float l=uArcSideways>0.5?q.y:q.x,cr=uArcSideways>0.5?q.x:q.y;
float sp=uArcSpine*(1.0-smoothstep(uArcStart,uArcStart+0.45*(1.0-uArcStart),uPos));
vec2 v=vec2(max(abs(l)*uArcSquash-sp,0.0),cr);
f=length(v)/uArcScale;
float ang=atan(cr,sign(l)*v.x);
across=0.3*sin(ang)+0.15*cos(2.0*ang);
}else if(shape==3){
vec2 off=css-uOrigin;
f=length(off)/uRadius;
float ang=atan(off.y,off.x);
across=0.3*sin(ang)+0.15*cos(2.0*ang);
}else if(shape==2){
vec2 c=abs(uv-uCorner);
f=(c.x+c.y)*0.5;across=(c.x-c.y)*0.5;
}else{
float al=uAxis<0.5?uv.x:uv.y;
f=shape==4?abs(al-0.5)*2.0:shape==1?min(al,1.0-al):uFlip>0.5?1.0-al:al;
across=uAxis<0.5?uv.y:uv.x;
}
if(shape!=0)f+=uRipple*0.012*sin(across*23.0+time*2.4)*sin(across*7.0-time*1.3);
float d=f-(uPos+uBreath),band=0.0,alpha;
vec3 color,rgb;
float fade=mix(0.3,1.0,smoothstep(0.0,0.12,uProgress)*(1.0-smoothstep(0.88,1.0,uProgress)));
float palAt=across*0.75+time*0.05+uHue;
if(shape==0){
float al=uAxis<0.5?uv.x:uv.y;
float wx=sin(across*4.2+time*0.08+0.3)*0.004*uWave;
float spAt=(across-0.5)/max(0.5*uSpan,0.001),spC=clamp(spAt,-1.0,1.0);
float spM=uSpan>=1.0?1.0:1.0-smoothstep(0.45,1.0,abs(spAt));
d=d-wx+uCurve*spC*spC;
float ex=exp(-d*d*uTight);
band=ex*spM;
float sl=-2.0*d*uTight*ex*(uFlip>0.5?-1.0:1.0);
vec3 n=normalize(uAxis<0.5?vec3(-sl*0.18,0.0,1.0):vec3(0.0,sl*0.18,1.0));
float bh=max(-d,0.0),wk=smoothstep(0.0,0.08,bh)*(1.0-smoothstep(0.12,0.65,bh))*0.10;
float mid=4.0*uProgress*(1.0-uProgress);
float inten=clamp(max(band,wk*spM)+exp(-d*d*2.5)*0.05*mid*(1.0-band),0.0,1.0);
float rip=sin(across*12.0+al*3.0+time*0.40)*0.015*uRipple;
float t=n.x*0.12+n.y*0.08+al*0.90+across*0.16+rip+uHue+uTime*0.04;
color=palette(t)*0.5+palette(t-0.18)*0.25+palette(t+0.18)*0.25;
vec3 lit=color*uBrightness,h=normalize(normalize(vec3(0.35,0.55,0.9))+vec3(0.0,0.0,1.0));
float fr=pow(1.0-clamp(n.z,0.0,1.0),3.0),sp=pow(clamp(dot(n,h),0.0,1.0),80.0);
fade=mix(0.2,1.0,mid);
float bA=inten*uAlpha*fade,hM=band*uAlpha*fade*uSwell;
rgb=lit*bA+(lit*fr*0.55+vec3(sp)*1.1)*hM;
alpha=min(bA+(fr*0.4+sp*0.9)*hM,1.0);
}else{
if(shape==5){
float lob=0.5+0.5*sin(across*9.0+time*1.4)*cos(across*4.0-time*0.7+1.2);
if(d>=0.0){float k=clamp(1.0-d/uLead,0.0,1.0);band=k*k*k*(k*(k*6.0-15.0)+10.0);}
else band=pow(1.0-clamp(-d/(uTail*mix(0.6,1.3,lob)),0.0,1.0),2.3);
}else if(shape==1||shape==2||shape==4){
band=exp(-pow(abs(d*uTight),1.4));
if(shape==2)band*=(1.0-smoothstep(0.12,0.5,abs(across)))*smoothstep(-0.05,0.25,uPos)*(1.0-smoothstep(0.75,1.05,uPos));
else if(shape==1)band*=1.0-smoothstep(0.34,0.56,uPos);
else band*=smoothstep(-0.1,0.25,uPos);
}else band=exp(-pow(d*uTight,2.0));
if(shape==5&&uArcStart>0.0)band*=smoothstep(uArcStart*0.9,uArcStart*1.25+0.005,f);
if(uHold>0.0)band*=smoothstep(uHold*0.9,uHold*1.8,length(css-uOrigin));
color=palette(palAt+d*(shape==5?3.0:1.6));
float white=shape==5?exp(-pow((d+uLead*0.15)/max(uLead*0.45,1e-3),2.0))*0.4:pow(band,7.0)*(0.12+0.24*uSwell);
color=mix(color,vec3(1.0),white);
alpha=clamp(band*uAlpha*fade,0.0,1.0);
rgb=color*uBrightness*alpha;
}
float touching=shape==5?exp(-pow((d+uLead*0.2)/max(uLead*0.9,1e-3),2.0)):band;
if(uFeather>0.0){
float e=smoothstep(0.0,uFeather,min(min(css.x,css.y),min(size.x-css.x,size.y-css.y)));
rgb*=e;alpha*=e;
}
if(uEdges>0.0&&touching>0.001){
vec2 c=css-size*0.5;
float r=min(uRound,min(size.x,size.y)*0.5);
vec2 qq=abs(c)-(size*0.5-r);
float ins=max(-(length(max(qq,0.0))+min(max(qq.x,qq.y),0.0)-r),0.0);
if(ins<uEdgeWidth*4.0){
float ar=atan(c.y/size.y,c.x/size.x);
float th=max(1.0+0.4*sin(3.0*ar+time*1.3)*sin(5.0*ar-time*0.9+1.7),0.3);
float hk=ins/(uEdgeWidth*th),tc=pow(touching,shape==0?0.9:0.7)*clamp(uAlpha*fade,0.0,1.0)*uEdges;
float sh=0.5+0.5*sin(time*3.4-ar*2.0);
float rA=exp(-hk*hk)*tc*mix(0.75,1.0,sh),hA=(1.0-smoothstep(0.5,1.25,ins))*tc*(0.4+0.3*sh);
rgb=rgb*(1.0-rA)+mix(color,vec3(1.0),0.12)*uBrightness*rA;alpha+=rA*(1.0-alpha);
rgb=rgb*(1.0-hA)+mix(color,vec3(1.0),0.7)*hA;alpha+=hA*(1.0-alpha);
}
}
float sA=0.0;
for(int i=0;i<MAX_SPARKS;i++){
vec3 sp=uSparks[i];
if(sp.z<=0.0)continue;
float dist=length(css-sp.xy);
sA=max(sA,max(clamp(uSparkSize*0.5-dist+0.5,0.0,1.0),exp(-dist*dist/(uSparkSize*uSparkSize*2.5))*0.35)*sp.z);
}
if(sA>0.0){rgb=rgb*(1.0-sA)+mix(palette(palAt+0.3),vec3(1.0),0.75)*sA;alpha+=sA*(1.0-alpha);}
if(alpha>0.002)rgb+=dither(gl_FragCoord.xy)*1.5/255.0;
gl_FragColor=vec4(clamp(rgb,0.0,1.0),clamp(alpha,0.0,1.0));
}`;

const SHAPE_INDEX: Record<GlimmShape, number> = {
	line: 0,
	double: 1,
	glint: 2,
	ring: 3,
	split: 4,
	arc: 5
};

export type ShapeAccents = {
	sparks?: number;
	edges?: number;
	corner?: number;
	blurLayer?: HTMLElement;
	sweepMs?: number;
	hold?: number;
};

export type ShapeShaderOptions = ShapeAccents & {
	canvas: HTMLCanvasElement;
	shape: GlimmShape;
	geometry: ShapeGeometry;
	palette: Palette;
	direction: Direction;
	bandTight: number;
	origin: [number, number];
	feather?: number | 'auto';
	curve?: number;
	span?: number;
};

export type ShapeController = ShaderController & {
	gather: (ms: number) => Promise<void>;
	launch: (edges: boolean) => void;
	settled: () => Promise<void>;
};

type Spark = {
	along: number;
	pace: number;
	life: number;
	sway: number;
	swayRate: number;
	twinkle: number;
	phase: number;
	brightness: number;
	hop: number;
};

const scatter = (i: number, step: number) => (i * step) % 1;

const makeSparks = (count: number, sweepMs: number): Spark[] =>
	Array.from({ length: clamp(Math.round(count), 0, MAX_SPARKS) }, (_, k) => {
		const i = k + 1;
		return {
			along: scatter(i, 0.7548776662),
			pace: 0.35 + 0.72 * Math.sqrt(scatter(i, 0.8191725134)),
			life: sweepMs * (0.35 + 0.5 * scatter(i, 0.6457513111)),
			sway: 2 + 7 * scatter(i, 0.4142135624),
			swayRate: 2.5 + 3.5 * scatter(i, 0.7320508076),
			twinkle: 8 + 12 * scatter(i, 0.2360679775),
			phase: scatter(i, 0.6180339887) * Math.PI * 2,
			brightness: 0.35 + 0.65 * scatter(i, 0.6055512755),
			hop: scatter(i, 0.472135955)
		};
	});

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

export function createShapeShader(options: ShapeShaderOptions): ShapeController | null {
	const { canvas, geometry } = options;
	const gl = canvas.getContext('webgl', {
		premultipliedAlpha: true,
		alpha: true,
		antialias: false
	});
	if (!gl) return null;

	const compile = (type: number, source: string) => {
		const shader = gl.createShader(type)!;
		gl.shaderSource(shader, source);
		gl.compileShader(shader);
		if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
			console.error('[entasis/glimm]', gl.getShaderInfoLog(shader));
		}
		return shader;
	};
	const vertex = compile(gl.VERTEX_SHADER, VERTEX);
	const fragment = compile(gl.FRAGMENT_SHADER, FRAGMENT);
	const program = gl.createProgram()!;
	gl.attachShader(program, vertex);
	gl.attachShader(program, fragment);
	gl.linkProgram(program);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
	gl.useProgram(program);

	const buffer = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
	const attr = gl.getAttribLocation(program, 'a');
	gl.enableVertexAttribArray(attr);
	gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0);
	gl.enable(gl.BLEND);
	gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

	const locs = new Map<string, WebGLUniformLocation | null>();
	const loc = (name: string) => {
		let l = locs.get(name);
		if (l === undefined) {
			l = gl.getUniformLocation(program, name);
			locs.set(name, l);
		}
		return l;
	};
	const u1 = (n: string, v: number) => gl.uniform1f(loc(n), v);
	const u2 = (n: string, a: number, b: number) => gl.uniform2f(loc(n), a, b);

	const state = {
		progress: 0,
		alpha: 0,
		palette: options.palette,
		bandTight: options.bandTight,
		direction: options.direction,
		ripple: 1,
		speed: 1,
		brightness: 1,
		wave: 1,
		swell: 0.55
	};
	const sweepMs = Math.max(1, options.sweepMs ?? 1000);
	const sparks = makeSparks(options.sparks ?? 0, sweepMs);
	const sparkData = new Float32Array(MAX_SPARKS * 3);
	const edges = clamp01(options.edges ?? 0);
	const { blurLayer } = options;
	const { area, arc } = geometry;
	const start = performance.now();

	// Upload static uniforms once.
	u1('uShape', SHAPE_INDEX[options.shape]);
	u2('uOrigin', options.origin[0], options.origin[1]);
	u1('uRadius', geometry.ringRadius ?? 1);
	gl.uniform4f(loc('uArea'), area.x, area.y, area.width, area.height);
	u1('uHold', options.hold ?? 0);
	u2('uArcCenter', arc?.center[0] ?? 0, arc?.center[1] ?? 0);
	u1('uArcSideways', arc?.sideways ? 1 : 0);
	u1('uArcSquash', arc?.squash ?? 1);
	u1('uArcStart', arc?.start ?? 0);
	u1('uArcSpine', arc?.spine ?? 0);
	u1('uArcScale', arc?.scale ?? 1);
	u1('uLead', geometry.reach.ahead);
	u1('uTail', geometry.reach.behind);
	u1('uCurve', options.curve ?? 0);
	u1('uSpan', clamp01(options.span ?? 1));
	u1('uRound', options.corner ?? 0);
	u1('uHue', Math.random() * 0.4);

	let breath = 0;
	let gathering = false;
	let launchedAt: number | null = null;
	let edgesOn = false;
	const inhale = clamp(geometry.reach.ahead * 0.9 + 0.04, 0.06, 0.16);
	const startPosition = geometry.position(0);
	const settledWaiters: Array<() => void> = [];

	const resize = () => {
		const dpr = Math.min(window.devicePixelRatio || 1, 2);
		const box = canvas.getBoundingClientRect();
		const width = Math.max(1, Math.round(box.width * dpr));
		const height = Math.max(1, Math.round(box.height * dpr));
		if (canvas.width !== width || canvas.height !== height) {
			canvas.width = width;
			canvas.height = height;
			gl.viewport(0, 0, width, height);
		}
		const minSide = Math.min(box.width, box.height);
		u2('uRes', width, height);
		u1('uDpr', dpr);
		u1(
			'uFeather',
			options.feather === 'auto' ? Math.min(24, 0.15 * minSide) : Math.max(0, options.feather ?? 0)
		);
		u1('uEdgeWidth', clamp(0.03 * minSide, 4, 10));
		u1('uSparkSize', clamp(0.006 * minSide + 1, 1.6, 2.6));
	};
	resize();
	const observer = new ResizeObserver(resize);
	observer.observe(canvas);

	const sparksDone = (now: number) =>
		!sparks.length || (launchedAt === null ? !gathering : now - launchedAt > sweepMs * 0.9);

	const placeSparks = (now: number, position: number) => {
		sparkData.fill(0);
		if (!sparks.length) return;
		const seconds = (now - start) / 1000;
		for (let i = 0; i < sparks.length; i++) {
			const s = sparks[i];
			const glint =
				s.brightness * (0.65 + 0.35 * (0.5 + 0.5 * Math.sin(seconds * s.twinkle + s.phase)));
			let at: number;
			let alpha: number;
			let sway = 0;
			if (launchedAt === null) {
				const h = (seconds / 0.22 + s.hop) % 1;
				const hopping = smoothstep(0, 0.25, h) * (1 - smoothstep(0.55, 1, h));
				at = startPosition + inhale * (0.4 + 1.6 * s.hop) * (1 - h * h) + breath * inhale;
				alpha = gathering ? (1 - breath) * hopping * glint * 0.8 : 0;
			} else {
				const flying = now - launchedAt;
				at = startPosition + (position - startPosition) * s.pace;
				alpha = (1 - smoothstep(s.life * 0.55, s.life, flying)) * glint * smoothstep(0, 60, flying);
				sway = s.sway * Math.sin((s.swayRate * flying) / 1000 + s.phase);
			}
			const [x, y] = geometry.point(at, s.along);
			sparkData[i * 3] = x + Math.cos(s.phase) * sway;
			sparkData[i * 3 + 1] = y + Math.sin(s.phase) * sway;
			sparkData[i * 3 + 2] = Math.max(0, alpha);
		}
	};

	const soft = Math.min(12, area.width / 4, area.height / 4);
	const axisMask = (to: string, from: number, size: number) =>
		`linear-gradient(to ${to}, transparent ${px(from)}, #000 ${px(from + soft)}, #000 ${px(from + size - soft)}, transparent ${px(from + size)})`;
	const contentMask = `${axisMask('right', area.x, area.width)}, ${axisMask('bottom', area.y, area.height)}`;
	if (blurLayer) {
		blurLayer.style.maskComposite = 'intersect';
		blurLayer.style.setProperty('-webkit-mask-composite', 'source-in');
	}

	const placeBlur = (position: number, alpha: number) => {
		if (!blurLayer) return;
		if (alpha <= 0.001) {
			blurLayer.style.visibility = 'hidden';
			return;
		}
		const masks = `${geometry.halo(position, geometry.reach.ahead * 1.2, geometry.reach.behind * 1.4, alpha)}, ${contentMask}`;
		blurLayer.style.visibility = 'visible';
		blurLayer.style.maskImage = masks;
		blurLayer.style.setProperty('-webkit-mask-image', masks);
	};

	let frame = 0;
	let destroyed = false;
	const busy = (now: number) => state.alpha > 0 || gathering || !sparksDone(now);

	const draw = () => {
		frame = 0;
		if (destroyed) return;
		const now = performance.now();
		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT);
		if (!busy(now)) {
			placeBlur(0, 0);
			for (const resolve of settledWaiters.splice(0)) resolve();
			return;
		}
		const dir = resolveCardinal(state.direction, area, options.origin);
		const corner = glintCorner(dir);
		const position = geometry.position(state.progress);
		const enter = smoothstep(0, 0.12, state.progress) * (1 - smoothstep(0.88, 1, state.progress));
		placeSparks(now, position);
		placeBlur(position, gathering ? 0 : state.alpha * (0.3 + 0.7 * enter));
		u1('uTime', (now - start) / 1000);
		u1('uPos', position);
		u1('uBreath', gathering ? breath * inhale : 0);
		u1('uProgress', state.progress);
		u1('uAlpha', gathering ? (1 - breath) * 0.3 : state.alpha);
		u1('uTight', state.bandTight);
		u1('uBrightness', state.brightness);
		u1('uRipple', state.ripple);
		u1('uSpeed', state.speed);
		u1('uAxis', dir === 'ttb' || dir === 'btt' ? 1 : 0);
		u1('uFlip', dir === 'rtl' || dir === 'btt' ? 1 : 0);
		u2('uCorner', corner[0], corner[1]);
		u1('uEdges', edgesOn ? edges : 0);
		u1('uWave', state.wave);
		u1('uSwell', state.swell);
		gl.uniform3fv(loc('uSparks'), sparkData);
		gl.uniform3fv(loc('uPalA'), state.palette.a);
		gl.uniform3fv(loc('uPalB'), state.palette.b);
		gl.uniform3fv(loc('uPalC'), state.palette.c);
		gl.uniform3fv(loc('uPalD'), state.palette.d);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		frame = requestAnimationFrame(draw);
	};
	const wake = () => {
		if (!frame && !destroyed) frame = requestAnimationFrame(draw);
	};

	return {
		canvas,
		setProgress: (progress) => {
			state.progress = progress;
			wake();
		},
		setAlpha: (alpha) => {
			state.alpha = Math.max(0, alpha);
			wake();
		},
		setPalette: (palette) => (state.palette = palette),
		setBandTight: (v) => (state.bandTight = Math.max(0.1, v)),
		setDirection: (direction) => (state.direction = direction),
		setWaveAmount: (v) => (state.wave = clamp(v, 0, 2)),
		setRippleAmount: (v) => (state.ripple = clamp(v, 0, 2)),
		setWaveSpeed: (v) => (state.speed = clamp(v, 0, 3)),
		setBrightness: (v) => (state.brightness = clamp(v, 0, 1.5)),
		setSwellAmount: (v) => (state.swell = clamp01(v)),
		getProgress: () => state.progress,
		getAlpha: () => state.alpha,
		gather: (ms) =>
			new Promise<void>((resolve) => {
				if (ms <= 0 || destroyed) return resolve();
				gathering = true;
				breath = 1;
				const began = performance.now();
				const step = () => {
					if (destroyed) return resolve();
					const t = Math.min(1, (performance.now() - began) / ms);
					breath = 1 - easeInOut(t);
					if (t < 1) requestAnimationFrame(step);
					else {
						gathering = false;
						breath = 0;
						resolve();
					}
				};
				wake();
				requestAnimationFrame(step);
			}),
		launch: (withEdges) => {
			launchedAt = performance.now();
			edgesOn = withEdges;
			wake();
		},
		settled: () =>
			new Promise<void>((resolve) => {
				if (destroyed || !busy(performance.now())) return resolve();
				settledWaiters.push(resolve);
				wake();
			}),
		destroy: () => {
			if (destroyed) return;
			destroyed = true;
			cancelAnimationFrame(frame);
			observer.disconnect();
			placeBlur(0, 0);
			for (const resolve of settledWaiters.splice(0)) resolve();
			gl.deleteProgram(program);
			gl.deleteBuffer(buffer);
			gl.deleteShader(vertex);
			gl.deleteShader(fragment);
		}
	};
}
