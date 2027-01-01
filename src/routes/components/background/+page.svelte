<script lang="ts">
	import { Background, type BackgroundTexture } from '$lib/components/Background/index.js';
	import Button from '$lib/components/Button/Button.svelte';
	import Card from '$lib/components/Card/Card.svelte';
	import Heading from '$lib/components/Heading/Heading.svelte';
	import Stack from '$lib/components/Stack/Stack.svelte';
	import ComponentCard from '../../ComponentCard.svelte';
	import DocPage from '../../DocPage.svelte';
	import { createComponentControls } from '../../componentControls.svelte.js';
	import BackgroundFromServer from './BackgroundFromServer.svelte';
	import BackgroundGenerator from './BackgroundGenerator.svelte';
	import { PHOTOS, SHAPES, TEXTURES } from './backgroundCode.js';

	const controls = createComponentControls([
		{ name: 'shape', type: 'segmented', label: 'Shape', value: 'wave', options: SHAPES },
		{
			name: 'texture',
			type: 'select',
			label: 'Texture',
			value: 'silk',
			options: TEXTURES
		},
		{
			name: 'amplitude',
			type: 'slider',
			label: 'Amplitude',
			value: 0.5,
			min: -1,
			max: 1,
			step: 0.1
		},
		{
			name: 'breadth',
			type: 'slider',
			label: 'Breadth',
			value: 0.6,
			min: 0.1,
			max: 1,
			step: 0.1
		},
		{ name: 'interactive', type: 'switch', label: 'Follow the pointer', value: true },
		// Everything on this page moves: one switch holds it all.
		{ name: 'paused', type: 'switch', label: 'Pause', value: false }
	]);
	const fromServer = createComponentControls([
		{ name: 'shape', type: 'segmented', label: 'Shape', value: 'wave', options: SHAPES },
		{ name: 'texture', type: 'select', label: 'Texture', value: 'none', options: TEXTURES }
	]);
	const paused = $derived(controls.value.paused);
	const textureOf = (value: string) =>
		value === 'none' ? undefined : (value as BackgroundTexture);
	/** How many times the entrances were played again. */
	let plays = $state(0);
	const texture = $derived(textureOf(controls.value.texture));
	const usage = $derived(
		[
			controls.value.shape !== 'wave' && `shape="${controls.value.shape}"`,
			texture && `texture="${texture}"`,
			controls.value.amplitude !== 0.5 && `amplitude={${controls.value.amplitude}}`,
			controls.value.breadth !== 0.6 && `breadth={${controls.value.breadth}}`,
			controls.value.interactive && 'interactive',
			paused && 'paused',
			'class="h-80 w-full rounded-xl"'
		]
			.filter(Boolean)
			.join(' ')
	);
</script>

<DocPage
	title="Background"
	subtitle="A living background in the colors of your theme: a shape or a picture, and the texture it is made of."
	component="Background"
	features={[
		'Seven shapes, with their size, amplitude, breadth, angle and place',
		'Sixteen textures that stack: grain, halftone, silk, liquid metal, linocut, chalk, mosaic and more',
		'A photo, a cut-out or a logo in place of the shape, printed by the textures',
		'The theme’s colors by default, or any of yours',
		'An entrance made for each shape, with its duration, its easing and where it starts',
		'Follows the pointer, or the finger, if you ask for it',
		'The same settings always draw the same background',
		'Holds still under reduced motion and stops drawing off screen',
		'Without an entrance the server sends the same shape and colors, so it is there at once'
	]}
>
	<ComponentCard
		{controls}
		description="Choose a shape and a texture. The colors are the theme’s."
		code={`<Background ${usage} />`}
	>
		<Background
			shape={controls.value.shape}
			{texture}
			amplitude={controls.value.amplitude}
			breadth={controls.value.breadth}
			interactive={controls.value.interactive}
			{paused}
			class="h-80 w-full rounded-xl"
		/>
	</ComponentCard>

	<BackgroundGenerator {paused} onPausedChange={(value) => controls.setValue('paused', value)} />

	{#snippet examples()}
		<ComponentCard
			title="Behind content"
			description="What you put inside sits on the background and gives it its size. Keep the band away from the words: here it starts below them."
			code={`<Background shape="wave" texture="grain" y={0.85} breadth={0.7} class="rounded-xl p-10 pb-40">
	<Heading>Ship on Friday</Heading>
	<p>Everything your team needs to release without holding its breath.</p>
	<Button>Start now</Button>
</Background>`}
		>
			<Background
				shape="wave"
				texture="grain"
				y={0.85}
				breadth={0.7}
				{paused}
				class="w-full rounded-xl p-10 pb-40"
			>
				<Stack gap="md" align="start">
					<Heading>Ship on Friday</Heading>
					<p class="text-neutral/80 max-w-sm">
						Everything your team needs to release without holding its breath.
					</p>
					<Button>Start now</Button>
				</Stack>
			</Background>
		</ComponentCard>
		<ComponentCard
			title="A picture in place of the shape"
			description="Its light and dark tones say where the colors go, and the texture prints it. A photo covers the box, a cut-out or a logo sits on the base with contain."
			code={`<Background image="/hills.jpg" texture="halftone" class="h-64 rounded-xl" />
<Background image="/lake.jpg" colors={['primary']} texture="linocut" class="h-64 rounded-xl" />
<Background image="/hills.jpg" base="#0a0a0a" texture="chalk" class="h-64 rounded-xl" />
<Background image={{ src: '/stone.webp', fit: 'contain' }} scale={0.9} colors={['danger']} texture="hatching" class="h-64 rounded-xl" />
<Background image={{ src: '/stone.webp', fit: 'contain' }} scale={0.9} texture="pointillism" class="h-64 rounded-xl" />
<Background image={{ src: '/stone.webp', fit: 'contain' }} scale={0.9} colors={['primary']} texture="mosaic" class="h-64 rounded-xl" />`}
		>
			<div class="grid w-full gap-4 md:grid-cols-3">
				<Background image={PHOTOS.hills} texture="halftone" {paused} class="h-64 rounded-xl" />
				<Background
					image={PHOTOS.lake}
					colors={['primary']}
					texture="linocut"
					{paused}
					class="h-64 rounded-xl"
				/>
				<Background
					image={PHOTOS.hills}
					base="#0a0a0a"
					texture="chalk"
					{paused}
					class="h-64 rounded-xl"
				/>
				<Background
					image={{ src: PHOTOS.stone, fit: 'contain' }}
					scale={0.9}
					colors={['danger']}
					texture="hatching"
					{paused}
					class="h-64 rounded-xl"
				/>
				<Background
					image={{ src: PHOTOS.stone, fit: 'contain' }}
					scale={0.9}
					texture="pointillism"
					{paused}
					class="h-64 rounded-xl"
				/>
				<Background
					image={{ src: PHOTOS.stone, fit: 'contain' }}
					scale={0.9}
					colors={['primary']}
					texture="mosaic"
					{paused}
					class="h-64 rounded-xl"
				/>
			</div>
		</ComponentCard>
		<ComponentCard
			title="A picture in its own colors"
			description="With ownColors only the texture changes: the picture keeps its colors, and the base shows between the marks."
			code={`<Background image={{ src: '/lake.jpg', ownColors: true }} texture="mosaic" class="h-64 rounded-xl" />
<Background image={{ src: '/hills.jpg', ownColors: true }} texture={{ type: 'low-poly', scale: 0.6 }} class="h-64 rounded-xl" />
<Background image={{ src: '/lake.jpg', ownColors: true }} texture="ribbed-glass" class="h-64 rounded-xl" />`}
		>
			<div class="grid w-full gap-4 md:grid-cols-3">
				<Background
					image={{ src: PHOTOS.lake, ownColors: true }}
					texture="mosaic"
					{paused}
					class="h-64 rounded-xl"
				/>
				<Background
					image={{ src: PHOTOS.hills, ownColors: true }}
					texture={{ type: 'low-poly', scale: 0.6 }}
					{paused}
					class="h-64 rounded-xl"
				/>
				<Background
					image={{ src: PHOTOS.lake, ownColors: true }}
					texture="ribbed-glass"
					{paused}
					class="h-64 rounded-xl"
				/>
			</div>
		</ComponentCard>
		<ComponentCard
			title="Made by hand"
			description="Hatching, chalk, linocut and pointillism leave the base bare between their marks: one strong color is enough. Mosaic and low poly cut the colors into pieces."
			code={`<Background shape="orb" colors={['danger']} texture="linocut" class="h-64 rounded-xl" />
<Background shape="orb" colors={['primary']} texture="chalk" class="h-64 rounded-xl" />
<Background shape="wave" breadth={0.9} texture="mosaic" class="h-64 rounded-xl" />`}
		>
			<div class="grid w-full gap-4 md:grid-cols-3">
				<Background
					shape="orb"
					colors={['danger']}
					texture="linocut"
					{paused}
					class="h-64 rounded-xl"
				/>
				<Background
					shape="orb"
					colors={['primary']}
					texture="chalk"
					{paused}
					class="h-64 rounded-xl"
				/>
				<Background shape="wave" breadth={0.9} texture="mosaic" {paused} class="h-64 rounded-xl" />
			</div>
		</ComponentCard>
		<ComponentCard
			title="Several textures"
			description="Each one goes over the one before it, and both show: a net over pixels, silk that creases a halftone, chalk over strokes. Swap them and the picture changes."
			code={`<Background shape="slope" texture={['silk', { type: 'grain', strength: 0.4 }]} class="h-64 rounded-xl" />
<Background shape="orb" texture={['ribbed-glass', 'dither']} class="h-64 rounded-xl" />
<Background shape="flow" texture={['liquid-metal', { type: 'halftone', scale: 0.6 }]} class="h-64 rounded-xl" />
<Background shape="wave" texture={['pixel', 'wireframe']} class="h-64 rounded-xl" />
<Background shape="slope" texture={['halftone', 'silk']} class="h-64 rounded-xl" />
<Background shape="wave" texture={['hatching', 'wireframe']} class="h-64 rounded-xl" />`}
		>
			<div class="grid w-full gap-4 md:grid-cols-3">
				<Background
					shape="slope"
					texture={['silk', { type: 'grain', strength: 0.4 }]}
					{paused}
					class="h-64 rounded-xl"
				/>
				<Background
					shape="orb"
					texture={['ribbed-glass', 'dither']}
					{paused}
					class="h-64 rounded-xl"
				/>
				<Background
					shape="flow"
					texture={['liquid-metal', { type: 'halftone', scale: 0.6 }]}
					{paused}
					class="h-64 rounded-xl"
				/>
				<Background
					shape="wave"
					texture={['pixel', 'wireframe']}
					{paused}
					class="h-64 rounded-xl"
				/>
				<Background shape="slope" texture={['halftone', 'silk']} {paused} class="h-64 rounded-xl" />
				<Background
					shape="wave"
					texture={['hatching', 'wireframe']}
					{paused}
					class="h-64 rounded-xl"
				/>
			</div>
		</ComponentCard>
		<ComponentCard
			title="Its entrance"
			description="Each shape has its own. It comes in once, when it is first in view: a wave unrolls, a hill rises, a ring closes, a spiral winds out, and a printed one grows dot by dot. Wrap it in a key block to play it again."
			code={`<Background shape="wave" texture="silk" class="h-64 rounded-xl" />
<Background shape="ring" texture="halftone" entrance={{ from: 'center', duration: 3000 }} class="h-64 rounded-xl" />
<Background shape="spiral" texture="grain" entrance={{ delay: 300, easing: 'sineInOut' }} class="h-64 rounded-xl" />`}
		>
			<Stack gap="md" class="w-full">
				{#key plays}
					<div class="grid w-full gap-4 md:grid-cols-3">
						<Background shape="wave" texture="silk" {paused} class="h-64 rounded-xl" />
						<Background
							shape="ring"
							texture="halftone"
							entrance={{ from: 'center', duration: 3000 }}
							{paused}
							class="h-64 rounded-xl"
						/>
						<Background
							shape="spiral"
							texture="grain"
							entrance={{ delay: 300, easing: 'sineInOut' }}
							{paused}
							class="h-64 rounded-xl"
						/>
					</div>
				{/key}
				<Button
					variant="outline"
					class="self-start"
					onclick={() => {
						controls.setValue('paused', false);
						plays++;
					}}
				>
					Play again
				</Button>
			</Stack>
		</ComponentCard>
		<ComponentCard
			title="There at once"
			description="Without an entrance the page arrives with a picture of the background, sent by the server without its texture. Once scripts run, the browser draws the same one in its place, brings the texture up from it, and it starts to move."
			controls={fromServer}
			code={`<Background${fromServer.value.shape === 'wave' ? '' : ` shape="${fromServer.value.shape}"`}${
				fromServer.value.texture === 'none' ? '' : ` texture="${fromServer.value.texture}"`
			} entrance={false} class="h-64 rounded-xl" />`}
		>
			<BackgroundFromServer
				shape={fromServer.value.shape}
				texture={textureOf(fromServer.value.texture)}
				{paused}
			/>
		</ComponentCard>
		<ComponentCard
			title="Your own colors"
			description="Roles of the theme, CSS colors or custom properties, from the leading edge of the band to its trailing one. base is what surrounds it."
			code={`<Background
	shape="arch"
	texture="dither"
	base="#07080F"
	colors={['#1F4BFF', '#FFF0DC', '#FF8F2B', '#E8382C']}
	class="h-72 rounded-xl"
/>`}
		>
			<Background
				shape="arch"
				texture="dither"
				base="#07080F"
				colors={['#1F4BFF', '#FFF0DC', '#FF8F2B', '#E8382C']}
				{paused}
				class="h-72 w-full rounded-xl"
			/>
		</ComponentCard>
		<ComponentCard
			title="In a card"
			description="The header of a card, held still with speed={0}: once it is in, it costs nothing."
			code={`<Card title="Quarterly report">
	<Background shape="flow" texture="thread" speed={0} class="h-32 rounded-md" />
</Card>`}
		>
			<div class="w-full max-w-sm">
				<Card title="Quarterly report" description="Figures for the last three months.">
					<Background shape="flow" texture="thread" speed={0} class="h-32 rounded-md" />
				</Card>
			</div>
		</ComponentCard>
	{/snippet}
</DocPage>
