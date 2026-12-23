<script lang="ts">
	import { fade } from 'svelte/transition';
	import { transitionSize, type TransitionSizeAxis } from '$lib/attachments/transitionSize.js';
	import Button from '$lib/components/Button/Button.svelte';
	import Card from '$lib/components/Card/Card.svelte';
	import TextInput from '$lib/components/Form/TextInput/TextInput.svelte';
	import { checkIcon } from '$lib/components/Icons/check.js';
	import { cloudArrowUpIcon } from '$lib/components/Icons/cloudArrowUp.js';
	import SegmentedControl from '$lib/components/SegmentedControl/SegmentedControl.svelte';
	import Stack from '$lib/components/Stack/Stack.svelte';
	import ComponentCard from '../../ComponentCard.svelte';
	import DocPage from '../../DocPage.svelte';
	import { createComponentControls } from '../../componentControls.svelte.js';

	const durations = ['fast', 'normal', 'slow', 'slower'] as const;
	const controls = createComponentControls([
		{
			name: 'axis',
			type: 'segmented',
			label: 'Axis',
			value: 'height',
			options: ['height', 'width', 'both']
		},
		{
			name: 'duration',
			type: 'segmented',
			label: 'Duration',
			value: 'normal',
			options: durations
		}
	]);
	const axis = $derived(controls.value.axis as TransitionSizeAxis);
	const duration = $derived(controls.value.duration as (typeof durations)[number]);
	const optionsCode = $derived(
		[axis !== 'height' && `axis: '${axis}'`, duration !== 'normal' && `duration: '${duration}'`]
			.filter(Boolean)
			.join(', ')
	);

	const plans = {
		free: ['1 project'],
		team: ['Unlimited projects', 'Shared workspaces', 'Priority support by email'],
		company: [
			'Everything in Team',
			'Single sign-on and directory sync',
			'Audit log kept for a year',
			'A named contact, on the phone',
			'Invoices in your currency'
		]
	};
	let plan = $state<keyof typeof plans>('free');

	let step = $state<'email' | 'code' | 'done'>('email');
	const labels = ['Save', 'Saving your changes…', 'Saved'];
	let label = $state(0);
	let details = $state(false);
</script>

<DocPage
	title="Transition size"
	subtitle="A Svelte attachment that makes a box travel to its new size when its content changes, instead of jumping to it."
	features={[
		'One attachment on the element you already have: no wrapper',
		'Height, width or both',
		'Starts before the change is painted: no flash at the final size',
		'A change on the way starts from the size on screen',
		'No height is pinned at rest: the box still follows its container',
		'Duration and easing come from the theme; reduced motion is respected'
	]}
>
	<ComponentCard
		{controls}
		description="Attach `transitionSize()` to the element that holds the content. When the content changes, the element animates to its new size and everything after it follows."
		code={`<script lang="ts">
	import { transitionSize } from 'entasis/transition-size';
${'</' + 'script>'}

<div class="w-fit rounded-md border" {@attach transitionSize(${optionsCode ? `{ ${optionsCode} }` : ''})}>
	<ul class="p-4">
		{#each plans[plan] as line (line)}<li>{line}</li>{/each}
	</ul>
</div>`}
	>
		<Stack gap="md" align="center" class="min-h-72 w-full">
			<SegmentedControl
				label="Plan"
				items={[
					{ value: 'free', label: 'Free' },
					{ value: 'team', label: 'Team' },
					{ value: 'company', label: 'Company' }
				]}
				bind:value={plan}
			/>
			<div
				class="border-neutral-muted bg-surface w-fit rounded-md border text-sm"
				{@attach transitionSize({ axis, duration })}
			>
				<ul class="grid gap-2 p-4">
					{#each plans[plan] as line (line)}<li>{line}</li>{/each}
				</ul>
			</div>
			<p class="text-neutral/60 text-sm">What comes after follows along.</p>
		</Stack>
	</ComponentCard>

	{#snippet examples()}
		<ComponentCard
			title="Steps that cross-fade"
			description="The attachment moves the box; the content keeps its own transition. Stack the leaving and the entering step in one grid cell so they do not pile up, and keep the exit short. To slide from one step to the next instead, use Stepper, which animates its own height."
			code={`<Card>
	<div class="grid *:[grid-area:1/1]" {@attach transitionSize({ duration: 'slow' })}>
		{#key step}
			<div in:fade={{ duration: 200, delay: 80 }} out:fade={{ duration: 80 }}>…</div>
		{/key}
	</div>
</Card>`}
		>
			<div class="flex min-h-96 w-full items-start justify-center">
				<Card class="w-full max-w-sm">
					<div class="grid *:[grid-area:1/1]" {@attach transitionSize({ duration: 'slow' })}>
						{#key step}
							<div in:fade={{ duration: 200, delay: 80 }} out:fade={{ duration: 80 }}>
								<Stack gap="md">
									{#if step === 'email'}
										<strong>Sign in</strong>
										<TextInput label="Email" type="email" placeholder="ada@example.com" />
										<Button onclick={() => (step = 'code')}>Continue</Button>
									{:else if step === 'code'}
										<strong>Check your inbox</strong>
										<p class="text-neutral/70 text-sm">
											We sent a six-digit code to ada@example.com. It works for ten minutes. If it
											does not arrive, look in your spam folder.
										</p>
										<TextInput label="Code" placeholder="000000" />
										<Button onclick={() => (step = 'done')}>Sign in</Button>
										<Button variant="ghost" onclick={() => (step = 'email')}>
											Use another email
										</Button>
									{:else}
										<strong>Welcome back</strong>
										<Button variant="outline" onclick={() => (step = 'email')}>Start again</Button>
									{/if}
								</Stack>
							</div>
						{/key}
					</div>
				</Card>
			</div>
		</ComponentCard>

		<ComponentCard
			title="A label that changes"
			description="With `axis: 'width'` a control takes the width of its new label. The content is held at its final width on the way, so the text never wraps."
			code={`<Button {@attach transitionSize({ axis: 'width' })} onclick={next}>{label}</Button>`}
		>
			<Button
				prefix={label === 2 ? checkIcon : cloudArrowUpIcon}
				{@attach transitionSize({ axis: 'width' })}
				onclick={() => (label = (label + 1) % labels.length)}
			>
				{labels[label]}
			</Button>
		</ComponentCard>

		<ComponentCard
			title="A form that grows"
			description="Fields that come and go push what follows smoothly. A change made while the box is still moving starts from the size on screen: press the button several times."
			code={`<div {@attach transitionSize()}>
	<TextInput label="Name" />
	{#if details}…{/if}
</div>
<Button>Save</Button>`}
		>
			<div class="flex min-h-80 w-full items-start justify-center">
				<Card class="w-full max-w-sm">
					<Stack gap="md">
						<div {@attach transitionSize()}>
							<Stack gap="md">
								<TextInput label="Company" />
								{#if details}
									<TextInput label="VAT number" />
									<TextInput label="Billing address" />
								{/if}
							</Stack>
						</div>
						<Stack orientation="horizontal" gap="sm">
							<Button>Save</Button>
							<Button variant="outline" onclick={() => (details = !details)}>
								{details ? 'Fewer details' : 'More details'}
							</Button>
						</Stack>
					</Stack>
				</Card>
			</div>
		</ComponentCard>
	{/snippet}
</DocPage>
