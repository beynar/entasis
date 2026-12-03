<script lang="ts">
	import Button from '$lib/components/Button/Button.svelte';
	import Card from '$lib/components/Card/Card.svelte';
	import { arrowUpIcon } from '$lib/components/Icons/arrowUp.js';
	import { atIcon } from '$lib/components/Icons/at.js';
	import { magnifyingGlassIcon } from '$lib/components/Icons/magnifyingGlass.js';
	import { stopIcon } from '$lib/components/Icons/stop.js';
	import Stack from '$lib/components/Stack/Stack.svelte';
	import Stat from '$lib/components/Stat/Stat.svelte';
	import {
		borderBeam,
		type BorderBeamColors,
		type BorderBeamVariant
	} from '$lib/attachments/borderBeam.svelte.js';
	import type { Colors } from '$lib/types/theme.js';
	import ComponentCard from '../../ComponentCard.svelte';
	import DocPage from '../../DocPage.svelte';
	import { createComponentControls } from '../../componentControls.svelte.js';

	const palettes = {
		rainbow: 'rainbow',
		primary: 'primary',
		'primary + info': ['primary', 'info'],
		'success + info': ['success', 'info'],
		'danger + warning': ['danger', 'warning']
	} as const satisfies Record<string, BorderBeamColors>;

	const controls = createComponentControls([
		{
			name: 'variant',
			type: 'segmented',
			label: 'Variant',
			value: 'rotate',
			options: ['rotate', 'line']
		},
		{
			name: 'colors',
			type: 'segmented',
			label: 'Colors',
			value: 'rainbow',
			options: Object.keys(palettes) as (keyof typeof palettes)[]
		},
		{ name: 'speed', type: 'slider', label: 'Speed', value: 1, min: 0, max: 3, step: 0.1 },
		{
			name: 'intensity',
			type: 'slider',
			label: 'Intensity',
			value: 0.5,
			min: 0,
			max: 1,
			step: 0.05
		},
		{ name: 'glow', type: 'slider', label: 'Glow', value: 0.5, min: 0, max: 1, step: 0.05 }
	]);

	const variant = $derived(controls.value.variant as BorderBeamVariant);
	const colors = $derived(palettes[controls.value.colors as keyof typeof palettes]);
	const beam = $derived({
		variant,
		colors,
		speed: controls.value.speed,
		intensity: controls.value.intensity,
		glow: controls.value.glow
	});

	const colorsCode = $derived(
		typeof colors === 'string' ? `'${colors}'` : `[${colors.map((c) => `'${c}'`).join(', ')}]`
	);
	const optionsCode = $derived(
		[
			variant !== 'rotate' && `variant: '${variant}'`,
			colors !== 'rainbow' && `colors: ${colorsCode}`,
			controls.value.speed !== 1 && `speed: ${controls.value.speed}`,
			controls.value.intensity !== 0.5 && `intensity: ${controls.value.intensity}`,
			controls.value.glow !== 0.5 && `glow: ${controls.value.glow}`
		]
			.filter(Boolean)
			.join(', ')
	);

	let thinking = $state(true);
	const roles: Colors[] = ['primary', 'success', 'warning', 'danger'];
</script>

<DocPage
	title="Border beam"
	subtitle="A Svelte attachment that sends a light around an element's border, in a rainbow or in the theme's colours, with a soft glow inside it."
	features={[
		'One attachment on any element or component: no wrapper',
		'Rides the border itself and follows its rounded corners',
		'A rainbow, or semantic colours that follow the theme',
		'A light around the whole border, or one sliding along the bottom edge',
		'Speed, intensity and glow change without restarting the light',
		'Drawn for a dark or a light surface, read from the text colour',
		'Fades in and out with `active`; reduced motion holds it still'
	]}
>
	<ComponentCard
		{controls}
		description="Attach `borderBeam()` to the element whose border it should run along."
		code={`<script lang="ts">
	import { borderBeam } from 'entasis/border-beam';
	import { Card } from 'entasis/card';
${'</' + 'script>'}

<Card {@attach borderBeam(${optionsCode ? `{ ${optionsCode} }` : ''})}>…</Card>`}
	>
		<Card class="w-full max-w-md" {@attach borderBeam(beam)}>
			<Stack gap="lg">
				<Stack gap="sm">
					<span class="text-neutral/60">{@render atIcon()}</span>
					<p class="text-neutral/60">Build anything…</p>
				</Stack>
				<Stack orientation="horizontal" gap="sm" align="center">
					<Button size="small" variant="outline" color="neutral">Agent</Button>
					<Button size="small" variant="outline" color="neutral">Auto</Button>
					<Button
						class="ms-auto"
						size="small"
						variant="soft"
						color="neutral"
						squared
						prefix={arrowUpIcon}
						label="Send"
					/>
				</Stack>
			</Stack>
		</Card>
	</ComponentCard>

	{#snippet examples()}
		<ComponentCard
			title="Buttons and search fields"
			description="On an element under 48px tall, such as a button, the light is drawn at its scale. `variant: 'line'` slides it along the bottom edge instead, for a search field. Attach the beam to the element that draws the border."
			code={`<Button squared prefix={stopIcon} label="Stop" {@attach borderBeam()} />
<label class="flex h-control-lg items-center gap-sm rounded-full border px-md" {@attach borderBeam({ variant: 'line' })}>
	…
	<input placeholder="Search" />
</label>`}
		>
			<Stack orientation="horizontal" gap="xl" align="center" class="w-full max-w-lg">
				<Button
					class="rounded-full"
					variant="outline"
					color="neutral"
					squared
					prefix={stopIcon}
					label="Stop"
					{@attach borderBeam()}
				/>
				<label
					class="border-neutral/15 bg-neutral/5 h-control-lg gap-sm px-md text-neutral/60 flex min-w-0 flex-1 items-center rounded-full border"
					{@attach borderBeam({ variant: 'line' })}
				>
					{@render magnifyingGlassIcon()}
					<input
						class="placeholder:text-neutral/50 text-neutral min-w-0 flex-1 bg-transparent outline-none"
						placeholder="Search"
						aria-label="Search"
					/>
				</label>
			</Stack>
		</ComponentCard>

		<ComponentCard
			title="While something works"
			description="Bind `active` to a state: the beam fades in while it is true and fades out, then leaves, when it turns false."
			code={`<Card {@attach borderBeam({ active: thinking })}>…</Card>`}
		>
			<Stack gap="md" class="w-full max-w-sm">
				<Card
					title={thinking ? 'Thinking…' : 'Done'}
					description="Summary of the last 30 days"
					{@attach borderBeam({ active: thinking })}
				>
					<p class="text-sm">Revenue grew 12%, driven by annual plans.</p>
				</Card>
				<Button variant="outline" onclick={() => (thinking = !thinking)}>
					{thinking ? 'Stop' : 'Start'}
				</Button>
			</Stack>
		</ComponentCard>

		<ComponentCard
			title="Theme colours"
			description="One semantic role, or several taken in turn around the border. They follow the theme, in light and dark mode."
			code={`<Stat {@attach borderBeam({ colors: 'success' })} … />
<Card {@attach borderBeam({ colors: ['primary', 'info'] })}>…</Card>`}
		>
			<div class="grid w-full max-w-md grid-cols-2 gap-4">
				{#each roles as role (role)}
					<Stat
						label={role}
						value={1280}
						variant="outline"
						{@attach borderBeam({ colors: role, glow: 0.7 })}
					/>
				{/each}
			</div>
		</ComponentCard>

		<ComponentCard
			title="Speed, intensity and glow"
			description="`speed` is laps per lap time (1.96 s); `intensity` runs from a faint light (0.25) to a vivid one (1); `glow` sets how much it lights the inside of the border, 0 keeping it to the border."
			code={`<Card {@attach borderBeam({ speed: 0.5, intensity: 0.2, glow: 0 })}>…</Card>
<Card {@attach borderBeam({ speed: 2, intensity: 1, glow: 1 })}>…</Card>`}
		>
			<div class="grid w-full max-w-lg grid-cols-1 gap-6 sm:grid-cols-2">
				<Card
					title="Calm"
					description="Slow, dim, on the border only"
					{@attach borderBeam({ speed: 0.5, intensity: 0.2, glow: 0 })}
				/>
				<Card
					title="Loud"
					description="Fast, vivid, full glow"
					{@attach borderBeam({ speed: 2, intensity: 1, glow: 1 })}
				/>
			</div>
		</ComponentCard>
	{/snippet}
</DocPage>
