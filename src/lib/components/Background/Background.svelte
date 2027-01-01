<script lang="ts">
	// A living background: a band of colors that follows a shape, made of one texture or several.
	// The drawing is an engine's, on a canvas; the component owns what the engine cannot know, the
	// theme's colors as they are here and whether the person wants motion.
	import { getContext, untrack } from 'svelte';
	import { BROWSER } from 'esm-env';
	import type { ThemeState } from '$lib/components/Theme/theme.state.svelte.js';
	import { defaultMotionTokens } from '$lib/tailwind/scales.js';
	import { easingFunctions, type Easing } from '$lib/transitions/easingFunctions.js';
	import type { Rgba } from '$lib/utils/cssColor.js';
	import { prefersReducedMotion } from '$lib/utils/motion.svelte.js';
	import { observeThemeTokens } from '$lib/utils/observeThemeTokens.js';
	import {
		byTone,
		cssColor,
		cssGradient,
		groundOf,
		isLightBase,
		MAX_COLORS,
		OWN_COLORS,
		readColors,
		toStops,
		type Stop
	} from './background.color.js';
	import {
		createBackgroundEngine,
		type BackgroundEngine,
		type BackgroundInputs
	} from './background.engine.js';
	import { holdPicture, type BackgroundPicture } from './background.picture.js';
	import type { BackgroundProps } from './background.props.js';
	import { SUITED } from './background.shader.js';
	import { stillPicture } from './background.still.js';
	import { useBackgroundTheme } from './background.theme.js';

	let {
		colors,
		base = 'surface',
		shape = 'wave',
		image,
		scale = 1,
		amplitude = 0.5,
		breadth = 0.6,
		softness = 1,
		tail = 0.5,
		warp = 0.2,
		angle = 0,
		x = 0.5,
		y = 0.5,
		seed = 1,
		texture,
		entrance = true,
		interactive = false,
		speed = 1,
		paused = false,
		children,
		ref = $bindable(null),
		class: className,
		style,
		theme,
		...attributes
	}: BackgroundProps = $props();

	const classes = $derived(useBackgroundTheme(theme));
	const reducedMotion = $derived(prefersReducedMotion());

	const radians = (degrees: number) => (degrees * Math.PI) / 180;
	const layers = $derived(
		(texture ? [texture].flat() : [])
			.map((entry) => {
				const layer = typeof entry === 'string' ? { type: entry } : entry;
				return {
					type: layer.type,
					scale: layer.scale ?? 1,
					strength: Math.min(1, Math.max(0, layer.strength ?? 0.5)),
					angle: radians(layer.angle ?? 0)
				};
			})
			// Without strength it changes nothing, and has nothing to cost.
			.filter(({ strength }) => strength > 0)
	);

	const source = $derived(typeof image === 'string' ? { src: image } : image);
	const own = $derived(!!source?.ownColors);

	const themeState = getContext<ThemeState | undefined>('entasisTheme');
	const comesIn = $derived.by(() => {
		if (!entrance) return null;
		const set = typeof entrance === 'object' ? entrance : {};
		const { duration = 2000, delay = 0, easing = 'enter', from = 'start' } = set;
		const tokens = themeState?.motion ?? defaultMotionTokens;
		const curve = easing in tokens.easing ? tokens.easing[easing as 'enter'] : (easing as Easing);
		return {
			type: set.type ?? (typeof entrance === 'string' ? entrance : source ? 'grow' : SUITED[shape]),
			from,
			duration: Math.max(1, typeof duration === 'number' ? duration : tokens.duration[duration]),
			delay: Math.max(0, delay),
			easing: easingFunctions[curve]
		};
	});

	// The colors as the page shows them: a canvas cannot use a token. Read again when the tokens
	// may have changed.
	let tokens = $state(0);
	$effect(() => observeThemeTokens(() => tokens++, ref));
	const palette = $derived((colors?.length ? colors : OWN_COLORS).slice(0, MAX_COLORS));
	let stops = $state.raw<Stop[]>([]);
	let ground = $state.raw<Rgba>();
	/** Whether the base is lighter than the colors on it. */
	let light = $state(true);
	const clear = $derived(!!ground && ground[3] < 1);
	$effect(() => {
		void [tokens, className, style];
		const node = ref;
		if (!node) return;
		const [under, text, ...read] = readColors(node, [base, 'currentColor', ...palette]);
		const next = toStops([under, ...(source && !colors?.length ? byTone(under, read) : read)]);
		light = isLightBase(under, own ? [] : read, text);
		// Most changes of the page leave these colors as they are.
		if (String([next, under]) !== String(untrack(() => [stops, ground])))
			[stops, ground] = [next, under];
	});

	// The server draws the shape as an SVG, for a page to be whole before its scripts run: the same
	// picture as the first one of the canvas, which takes its place. The browser keeps what was sent
	// and has none of this code.
	const drawing = $derived({
		...{ shape, scale, amplitude, breadth, softness, tail, warp, x, y, seed, base },
		angle: radians(angle),
		colors: palette
	});
	const still = BROWSER
		? ' '
		: untrack(() =>
				source || (comesIn && !paused) ? '' : stillPicture(drawing, themeState?.designTokens)
			);

	let painted = $state(false);
	/** Whether it was asked for a picture and could not give one. */
	let refused = $state(false);
	let picture = $state.raw<BackgroundPicture | null>(null);
	/** The picture as it is stands under the canvas where it cannot be drawn, or was to be there at once. */
	const plain = $derived(!!source && (refused || (own && (!comesIn || paused))));
	/** Whether the canvas has taken the place of what is under it. */
	let covered = $state(false);
	const alone = $derived(painted && (covered || clear));
	/** Whether the server sent a picture, without its textures, and whether it is still there. */
	let served = $state(false);
	let kept = $state(false);
	$effect(() => {
		if (alone) kept = false;
	});
	// It is of the settings it was sent with. Where nothing can be drawn, others have a gradient.
	const asked = $derived(JSON.stringify(drawing));
	const sent = untrack(() => asked);
	let current = $state(true);
	$effect(() => {
		if (asked !== sent) current = false;
	});
	// It fades in over the base only where it moves, and where there is no picture to take over from.
	const instant = $derived(clear || served || speed === 0 || paused || reducedMotion);

	const inputs = (): BackgroundInputs => ({
		...drawing,
		stops,
		ground,
		layers,
		// Over a picture that is there already there is nothing to bring in.
		entrance: served ? null : comesIn,
		rises: served,
		picture:
			source && picture
				? { image: picture, light, own, whole: source.fit === 'contain' }
				: undefined,
		waiting: !!source && !picture,
		speed,
		pointer: interactive
			? { scale: 1, strength: 0.5, ...(typeof interactive === 'object' && interactive) }
			: null,
		still: paused || reducedMotion,
		onPaint: (done) => {
			if (done !== painted) painted = done;
			if (done === refused) refused = !done;
			if (!done || instant) covered = done;
		}
	});

	const failed = () => {
		picture = null;
		[painted, refused, covered] = [false, true, false];
	};
	// The one on the canvas is kept until the next one is there.
	let release: (() => void) | undefined;
	$effect(() => {
		const src = source?.src;
		if (!src) {
			picture = null;
			return;
		}
		const next = holdPicture(src);
		let dropped = false;
		void next.picture.then((loaded) => {
			if (dropped) return next.release();
			release?.();
			release = next.release;
			if (loaded) picture = loaded;
			else failed();
		});
		return () => (dropped = true);
	});
	$effect(() => () => release?.());

	let engine: BackgroundEngine | null = null;
	// The engine reads the inputs itself each frame: creating it must not depend on them.
	const draw = (canvas: HTMLCanvasElement) =>
		untrack(() => {
			served = kept = !!canvas.previousElementSibling?.firstElementChild;
			const created = createBackgroundEngine(canvas, inputs);
			engine = created;
			return () => {
				created.destroy();
				if (engine === created) engine = null;
			};
		});
	// A change of any input shows at once, also while it holds still.
	$effect(() => {
		inputs();
		untrack(() => engine?.sync());
	});
</script>

<div
	bind:this={ref}
	data-slot="background"
	data-shape={source ? 'image' : shape}
	data-texture={layers.map(({ type }) => type).join(' ') || undefined}
	data-painted={painted || undefined}
	class={classes.root({ ground: groundOf(base), className })}
	{style}
	style:background-color={painted && clear ? 'transparent' : cssColor(base)}
	{...attributes}
>
	{#if !alone}
		<div
			aria-hidden="true"
			class={classes.still()}
			style:--_base={cssColor(base)}
			style:background-image={refused && !source && !(kept && current)
				? cssGradient(palette, { shape, breadth, angle, x, y })
				: null}
		>
			{#if source}
				{#if plain}
					<img
						src={source.src}
						alt=""
						class={classes.image()}
						style:object-fit={source.fit}
						style:object-position={`${x * 100}% ${y * 100}%`}
						style:scale={scale === 1 ? null : scale}
						style:transform-origin={`${x * 100}% ${y * 100}%`}
						style:rotate={angle ? `${angle}deg` : null}
					/>
				{/if}
			{:else if current}
				<!-- Numbers of ours and checked colors. The browser keeps what the server sent. -->
				<!-- svelte-ignore hydration_html_changed -->
				<!-- eslint-disable-next-line svelte/no-at-html-tags -->
				{@html still}
			{/if}
		</div>
	{/if}
	<canvas
		{@attach draw}
		aria-hidden="true"
		class={classes.canvas({ painted, instant })}
		ontransitionend={() => (covered = painted)}
	></canvas>
	{@render children?.()}
</div>
