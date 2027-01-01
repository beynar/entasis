<script lang="ts">
	// Every setting of a Background on one table: pick a shape and a texture, turn the dials, shuffle
	// until something looks right, then take the code or the picture.
	import {
		groundOf,
		isDark,
		readColors,
		themeColors
	} from '$lib/components/Background/background.color.js';
	import { Background } from '$lib/components/Background/index.js';
	import { Button } from '$lib/components/Button/index.js';
	import Code from '$lib/components/Code/Code.svelte';
	import { Select } from '$lib/components/Form/Select/index.js';
	import Slider from '$lib/components/Form/Slider/Slider.svelte';
	import Switch from '$lib/components/Form/Switch/Switch.svelte';
	import { SegmentedControl } from '$lib/components/SegmentedControl/index.js';
	import { prefersReducedMotion } from '$lib/utils/motion.svelte.js';
	import { observeThemeTokens } from '$lib/utils/observeThemeTokens.js';
	import { arrowCounterClockwiseIcon } from 'entasis/icons/arrowCounterClockwise';
	import { downloadSimpleIcon } from 'entasis/icons/downloadSimple';
	import { pauseIcon } from 'entasis/icons/pause';
	import { playIcon } from 'entasis/icons/play';
	import { plusIcon } from 'entasis/icons/plus';
	import { shuffleIcon } from 'entasis/icons/shuffle';
	import BackgroundColors from './BackgroundColors.svelte';
	import {
		ANGLED,
		EASINGS,
		ENTRANCES,
		INITIAL,
		isDrawn,
		limits,
		PICTURES,
		SHAPES,
		shuffle,
		TEXTURES,
		toCode,
		toProps,
		withPicture,
		withShape,
		type BackgroundSettings,
		type EntranceSettings,
		type PictureSettings,
		type PointerSettings,
		type TextureSettings
	} from './backgroundCode.js';

	let {
		paused,
		onPausedChange
	}: {
		/** Holds every background of the page. */
		paused: boolean;
		onPausedChange: (paused: boolean) => void;
	} = $props();

	let settings = $state.raw<BackgroundSettings>(INITIAL);
	/** Which of the two textures the gallery and its dials set. */
	let layer = $state<'0' | '1'>('0');
	let preview = $state<HTMLElement | null>(null);
	const texture = $derived(settings.textures[+layer]);

	const set = (patch: Partial<BackgroundSettings>) => (settings = { ...settings, ...patch });
	const setTexture = (patch: Partial<TextureSettings>) =>
		set({
			textures: settings.textures.map((own, index) =>
				index === +layer ? { ...own, ...patch } : own
			) as BackgroundSettings['textures']
		});
	// Another entrance, or another shape to bring in, plays it: a background comes in only once, so
	// that is another background.
	let plays = $state(0);
	const entrance = $derived(settings.entrance);
	const playing = $derived(
		entrance.type === 'none'
			? 'none'
			: [plays, settings.picture?.src ?? settings.shape, ...Object.values(entrance)].join(' ')
	);
	const setEntrance = (patch: Partial<EntranceSettings>) =>
		set({ entrance: { ...entrance, ...patch } });
	const picture = $derived(settings.picture);
	const setPicture = (patch: Partial<PictureSettings>) =>
		picture && set({ picture: { ...picture, ...patch } });
	/** One of the reader's own, which never leaves their browser. */
	let yours = $state('');
	let chooser: HTMLInputElement;
	const take = (file?: File) => {
		if (!file) return;
		if (yours) URL.revokeObjectURL(yours);
		yours = URL.createObjectURL(file);
		const path = `/${encodeURIComponent(file.name)}`;
		settings = withPicture(settings, { src: yours, path, fit: 'cover', ownColors: false });
	};
	$effect(() => () => {
		if (yours) URL.revokeObjectURL(yours);
	});
	const setPointer = (patch: Partial<PointerSettings>) =>
		set({ pointer: { ...settings.pointer, ...patch } });
	const play = () => {
		onPausedChange(false);
		plays++;
	};
	const reset = () => {
		settings = INITIAL;
		layer = '0';
		onPausedChange(false);
	};

	// Without WebGL 2 a background has only a gradient to show, which is not what the dials set.
	let drawable = $state(true);
	$effect(() => {
		const gl = document.createElement('canvas').getContext('webgl2');
		drawable = !!gl;
		gl?.getExtension('WEBGL_lose_context')?.loseContext();
	});

	// The theme's own colors, shown until one is changed: their order depends on the base.
	let darkPage = $state(false);
	let tokens = $state(0);
	$effect(() => observeThemeTokens(() => tokens++, preview));
	$effect(() => {
		void tokens;
		if (preview) darkPage = isDark(readColors(preview, ['surface'])[0]);
	});
	const shown = $derived.by(() => {
		const ground = groundOf(settings.base);
		return (
			settings.colors ??
			themeColors(
				ground === 'page' ? darkPage : ground === 'inverse' ? !darkPage : ground === 'dark'
			)
		);
	});
	const code = $derived(toCode(settings));
	const thumb = $derived({
		colors: settings.colors ?? undefined,
		base: settings.base,
		speed: 0,
		warp: 0.1
	});

	type Dial<Name extends string = string> = {
		name: Name;
		label: string;
		min: number;
		max: number;
		step: number;
		unit?: string;
	};
	const PICTURE_LABELS: Record<string, string> = { amplitude: 'Contrast', breadth: 'Coverage' };
	const allDials = $derived<Dial[]>([
		{ name: 'scale', label: 'Size', min: 0.25, max: limits(settings.shape).scale, step: 0.05 },
		{ name: 'amplitude', label: 'Amplitude', min: -1, max: 1, step: 0.05 },
		{
			name: 'breadth',
			label: 'Breadth',
			min: 0.05,
			max: limits(settings.shape).breadth,
			step: 0.05
		},
		{ name: 'softness', label: 'Softness', min: 0, max: 1, step: 0.05 },
		{ name: 'tail', label: 'Tail', min: 0, max: 1, step: 0.05 },
		{ name: 'warp', label: 'Warp', min: 0, max: 1, step: 0.05 },
		{ name: 'angle', label: 'Angle', min: -180, max: 180, step: 5, unit: '°' },
		{ name: 'x', label: 'Across', min: 0, max: 1, step: 0.05 },
		{ name: 'y', label: 'Down', min: 0, max: 1, step: 0.05 },
		{ name: 'speed', label: 'Speed', min: 0, max: 4, step: 0.1 },
		{ name: 'seed', label: 'Seed', min: 1, max: 999, step: 1 }
	]);
	const shapeDials = $derived(
		picture
			? allDials
					.filter(({ name }) => name !== 'tail')
					.map((entry) => ({ ...entry, label: PICTURE_LABELS[entry.name] ?? entry.label }))
			: allDials
	);
	const TEXTURE_DIALS: Dial<'scale' | 'strength' | 'angle'>[] = [
		{ name: 'scale', label: 'Pattern size', min: 0.3, max: 4, step: 0.1 },
		{ name: 'strength', label: 'Strength', min: 0, max: 1, step: 0.05 },
		{ name: 'angle', label: 'Pattern angle', min: -90, max: 90, step: 5, unit: '°' }
	];
	const POINTER_DIALS: Dial<'scale' | 'strength'>[] = [
		{ name: 'scale', label: 'Reach', min: 0.3, max: 3, step: 0.1 },
		{ name: 'strength', label: 'Strength', min: 0, max: 1, step: 0.05 }
	];
	const ENTRANCE_DIALS: Dial<'duration' | 'delay'>[] = [
		{ name: 'duration', label: 'Duration', min: 200, max: 4000, step: 100, unit: ' ms' },
		{ name: 'delay', label: 'Delay', min: 0, max: 2000, step: 100, unit: ' ms' }
	];
	const layers = $derived(
		settings.textures.map(({ type }, index) => ({
			value: `${index}` as '0' | '1',
			label: `${index + 1}. ${TEXTURES.find(({ value }) => value === type)?.label}`
		}))
	);
	// Those whose pattern is large enough to be seen in a miniature as it is.
	const BROAD: string[] = ['grain', 'smoke', 'silk', 'liquid-metal'];
	const GALLERY = 'grid grid-cols-[repeat(auto-fill,minmax(4.25rem,1fr))] gap-x-2 gap-y-3';
	const DIALS = 'grid grid-cols-2 gap-x-2 gap-y-3 sm:gap-x-4';
	// On a tall enough screen the picture stays in view, above the dials on a phone and beside them
	// on a desktop: what gets the focus must not go under it, nor out of the bottom with it.
	const STICKY = 'max-lg:[@media(min-height:44rem)]:sticky';
	const BESIDE = 'top-0 lg:[@media(min-height:44rem)]:sticky';
	// A long source scrolls in the room left under the picture.
	const ROOM = 'overflow-y-auto lg:[@media(min-height:44rem)]:max-h-[calc(100svh-35rem)]';
	const UNDER =
		'[--under:1.5rem] max-lg:[@media(min-height:44rem)]:[--under:20rem]' +
		' [&_:is(a,button,input,[role=slider],[tabindex])]:scroll-mt-(--under) [&_:is(a,button,input,[role=slider],[tabindex])]:scroll-mb-16';

	/** Why the last picture was not saved. */
	let refused = $state('');
	const download = () => {
		const canvas = preview?.querySelector('canvas');
		const drawn = !!canvas && preview?.dataset.painted !== undefined;
		if (!drawn) {
			refused = drawable ? 'The picture is still being drawn. Try again in a moment.' : '';
			return;
		}
		canvas.toBlob((blob) => {
			refused = blob ? '' : 'The browser could not make a picture of it.';
			if (!blob) return;
			const link = document.createElement('a');
			link.href = URL.createObjectURL(blob);
			link.download = `background-${picture ? 'image' : settings.shape}-${settings.seed}.png`;
			link.click();
			URL.revokeObjectURL(link.href);
		});
	};
</script>

{#snippet dial(
	{ label, min, max, step, unit = '' }: Dial,
	value: number,
	change: (value: number) => void
)}
	<div class="relative min-w-0">
		<Slider
			{label}
			size="small"
			{min}
			{max}
			{step}
			formatValue={(value) => `${value}${unit}`}
			{value}
			onValueChange={(value) => {
				if (typeof value === 'number') change(value);
			}}
		/>
		<span
			class="text-neutral/70 pointer-events-none absolute top-0 right-0 text-xs tabular-nums"
			aria-hidden="true"
		>
			{value}{unit}
		</span>
	</div>
{/snippet}

{#snippet choice(label: string, active: boolean, select: () => void, look: Record<string, unknown>)}
	<button
		type="button"
		aria-pressed={active}
		onclick={select}
		class="group focus-visible:ring-focus/50 grid cursor-pointer gap-1.5 rounded-md text-left outline-none focus-visible:ring-2"
	>
		<Background
			{...thumb}
			{...look}
			entrance={false}
			class="ring-neutral-muted group-aria-pressed:ring-neutral h-14 rounded-md ring-1 group-aria-pressed:ring-2"
		/>
		<span
			class="text-neutral/70 group-aria-pressed:text-neutral truncate text-xs group-aria-pressed:font-medium"
		>
			{label}
		</span>
	</button>
{/snippet}

{#snippet source()}
	<Code {code} language="svelte" showHeader={false} class="rounded-lg border-none" />
	<p class="text-neutral/70 px-2 pb-1 text-xs">
		The code starts from the first frame of these settings and moves on from there. The PNG is the
		picture as it is now.
	</p>
{/snippet}

<section class="grid gap-3" aria-labelledby="background-generator">
	<div class="flex flex-wrap items-end justify-between gap-3">
		<div>
			<h2 id="background-generator" class="text-neutral text-xl font-semibold">Generator</h2>
			<p class="text-neutral/70 mt-1 text-sm">
				Pick a shape or a picture, dress it in a texture, turn the dials, then copy the code.
			</p>
		</div>
		<div class="flex flex-wrap gap-2">
			<Button
				prefix={shuffleIcon}
				onclick={() => {
					settings = shuffle(settings);
					layer = '0';
					plays++;
				}}
			>
				Shuffle
			</Button>
			<Button
				variant="outline"
				squared
				prefix={paused ? playIcon : pauseIcon}
				label={paused ? 'Play' : 'Pause every background of the page'}
				onclick={() => onPausedChange(!paused)}
			/>
			<Button
				variant="outline"
				squared
				prefix={arrowCounterClockwiseIcon}
				label="Reset"
				onclick={reset}
			/>
			<Button
				variant="outline"
				squared
				prefix={downloadSimpleIcon}
				label="Download as PNG"
				disabled={!drawable}
				onclick={download}
			/>
		</div>
		<p role="status" class="text-neutral/70 w-full text-sm empty:-mt-3">
			{#if drawable}{refused}{:else}
				This browser does not offer WebGL 2 here, which draws the shapes and the textures: below are
				only the colors, about where they go. The code is right all the same.
			{/if}
		</p>
	</div>

	<div
		class="border-neutral-muted bg-surface grid overflow-clip rounded-xl border lg:grid-cols-[minmax(0,1fr)_24rem] {UNDER}"
	>
		<!-- The picture stays in view while the dials scroll by. -->
		<div
			class="bg-surface border-neutral-muted top-0 z-40 border-b lg:border-r lg:border-b-0 {STICKY}"
		>
			<div class={BESIDE}>
				{#key playing}
					<Background
						bind:ref={preview}
						{...toProps(settings)}
						{paused}
						class="h-56 sm:h-72 lg:h-[30rem]"
					/>
				{/key}
				<div class="border-neutral-muted hidden border-t p-2 lg:block {ROOM}">
					{@render source()}
				</div>
			</div>
		</div>
		<div class="grid content-start gap-6 p-3 sm:p-5">
			<div class="grid gap-3" role="group" aria-labelledby="background-colors">
				<h3 id="background-colors" class="text-neutral text-sm font-medium">Colors</h3>
				<BackgroundColors
					colors={shown}
					base={settings.base}
					custom={settings.colors !== null}
					onColorsChange={(colors) => set({ colors })}
					onBaseChange={(base) => set({ base })}
				/>
			</div>
			<div class="grid gap-3" role="group" aria-labelledby="background-shape">
				<h3 id="background-shape" class="text-neutral text-sm font-medium">Shape</h3>
				<div class={GALLERY}>
					{#each SHAPES as shape (shape)}
						{@render choice(
							shape[0].toUpperCase() + shape.slice(1),
							!picture && settings.shape === shape,
							() => (settings = withShape(settings, shape)),
							{ shape }
						)}
					{/each}
				</div>
				<h4 class="text-neutral/70 -mb-1 text-xs font-medium">Or a picture in its place</h4>
				<div class={GALLERY}>
					{#each PICTURES as { label, src, fit } (src)}
						{@render choice(
							label,
							picture?.src === src,
							() =>
								(settings = withPicture(settings, {
									src,
									path: src.startsWith('/') ? src : `/${label.toLowerCase()}.jpg`,
									fit,
									ownColors: false
								})),
							{ image: { src, fit } }
						)}
					{/each}
					<button
						type="button"
						aria-pressed={!!yours && picture?.src === yours}
						onclick={() => chooser.click()}
						class="group focus-visible:ring-focus/50 grid cursor-pointer gap-1.5 rounded-md text-left outline-none focus-visible:ring-2"
					>
						<span
							class="border-neutral-muted text-neutral/70 group-hover:text-neutral group-aria-pressed:border-neutral grid h-14 place-items-center rounded-md border border-dashed"
						>
							{@render plusIcon()}
						</span>
						<span
							class="text-neutral/70 group-aria-pressed:text-neutral truncate text-xs group-aria-pressed:font-medium"
						>
							Yours
						</span>
					</button>
					<input
						bind:this={chooser}
						type="file"
						accept="image/*"
						class="hidden"
						onchange={(event) => {
							take(event.currentTarget.files?.[0]);
							event.currentTarget.value = '';
						}}
					/>
				</div>
				{#if picture}
					<div class="flex flex-wrap items-center justify-between gap-3">
						<SegmentedControl
							items={[
								{ value: 'cover', label: 'Cover' },
								{ value: 'contain', label: 'Contain' }
							]}
							bind:value={() => picture.fit, (fit) => setPicture({ fit })}
							size="small"
							label="How it fits"
							class="w-fit"
						/>
						<Switch
							label="Its own colors"
							size="small"
							value={picture.ownColors}
							onValueChange={(ownColors) => setPicture({ ownColors: !!ownColors })}
						/>
					</div>
				{/if}
				<div class={DIALS}>
					{#each shapeDials as entry (entry.name)}
						{@const name = entry.name as 'scale'}
						{@render dial(entry, settings[name], (value) => set({ [name]: value }))}
					{/each}
				</div>
			</div>
			<div class="grid gap-3" role="group" aria-labelledby="background-texture">
				<div class="grid gap-2">
					<h3 id="background-texture" class="text-neutral text-sm font-medium">Texture</h3>
					<!-- The second one goes over the first, with a size and a strength of its own. -->
					<SegmentedControl
						items={layers}
						bind:value={layer}
						size="small"
						label="Texture to set"
						class="w-fit max-w-full"
					/>
				</div>
				<div class={GALLERY}>
					{#each TEXTURES as { value, label } (value)}
						{@render choice(label, texture.type === value, () => setTexture({ type: value }), {
							shape: 'slope',
							amplitude: 0.35,
							texture:
								value === 'none'
									? undefined
									: { type: value, scale: BROAD.includes(value) ? 1 : 0.6 }
						})}
					{/each}
				</div>
				{#if texture.type !== 'none'}
					<div class={DIALS}>
						{#each TEXTURE_DIALS as entry (entry.name)}
							{#if entry.name !== 'angle' || ANGLED.includes(texture.type)}
								{@render dial(entry, texture[entry.name], (value) =>
									setTexture({ [entry.name]: value })
								)}
							{/if}
						{/each}
					</div>
				{/if}
			</div>
			<div class="grid gap-3" role="group" aria-labelledby="background-entrance">
				<div class="flex items-end justify-between gap-2">
					<h3 id="background-entrance" class="text-neutral text-sm font-medium">Entrance</h3>
					{#if entrance.type !== 'none'}
						<Button variant="outline" size="small" prefix={playIcon} onclick={play}>
							Play again
						</Button>
					{/if}
				</div>
				<SegmentedControl
					items={ENTRANCES}
					bind:value={() => entrance.type, (type) => setEntrance({ type })}
					size="small"
					label="How it comes in"
					class="w-full"
				/>
				{#if entrance.type !== 'none'}
					<div class={DIALS}>
						{#each ENTRANCE_DIALS as entry (entry.name)}
							{@render dial(entry, entrance[entry.name], (value) =>
								setEntrance({ [entry.name]: value })
							)}
						{/each}
						<Select
							label="Easing"
							size="small"
							items={EASINGS}
							bind:value={() => entrance.easing, (easing) => easing && setEntrance({ easing })}
						/>
						{#if isDrawn(settings)}
							<div class="grid content-start gap-1.5">
								<span class="text-neutral text-xs" aria-hidden="true">Starts from</span>
								<SegmentedControl
									items={[
										{ value: 'start', label: 'Start' },
										{ value: 'center', label: 'Center' },
										{ value: 'end', label: 'End' }
									]}
									bind:value={() => entrance.from, (from) => setEntrance({ from })}
									size="small"
									label="Where it starts from"
								/>
							</div>
						{/if}
					</div>
					{#if prefersReducedMotion()}
						<p class="text-neutral/70 text-xs">
							You asked your system for less motion, so it is there at once.
						</p>
					{/if}
				{/if}
			</div>
			<div class="grid gap-3" role="group" aria-labelledby="background-pointer">
				<h3 id="background-pointer" class="text-neutral text-sm font-medium">Pointer</h3>
				<Switch
					label="Follow the pointer or the finger"
					size="small"
					bind:value={() => settings.pointer.on, (on) => setPointer({ on })}
				/>
				{#if settings.pointer.on}
					<div class={DIALS}>
						{#each POINTER_DIALS as entry (entry.name)}
							{@render dial(entry, settings.pointer[entry.name], (value) =>
								setPointer({ [entry.name]: value })
							)}
						{/each}
					</div>
				{/if}
			</div>
		</div>
		<div class="border-neutral-muted border-t p-2 lg:hidden">{@render source()}</div>
	</div>
</section>
