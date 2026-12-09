<script lang="ts">
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { SegmentedControl } from 'entasis/segmented-control';
	import { TextInput } from 'entasis/text-input';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { checkCircleIcon } from 'entasis/icons/checkCircle';
	import { envelopeSimpleIcon } from 'entasis/icons/envelopeSimple';
	import { useSectionKit } from '../sectionKit.js';
	import { signupCopy } from './copy.js';

	/**
	 * The hero's call to action as a form: a work email and a team size, then the workspace. It
	 * submits in place and says what happens next.
	 */
	const kit = useSectionKit();
	let size = $state(signupCopy.sizes[0]);
	let sent = $state(false);
</script>

<Card elevation={3} class="w-full" title={signupCopy.title} description={signupCopy.body}>
	{#if sent}
		<p class="gap-sm text-success-readable flex items-center text-sm font-medium" role="status">
			{@render checkCircleIcon()}
			{signupCopy.done}
		</p>
	{:else}
		<form
			class="gap-lg flex flex-col"
			onsubmit={(event) => {
				event.preventDefault();
				sent = true;
			}}
		>
			<TextInput
				type="email"
				label={signupCopy.email}
				placeholder="you@company.com"
				prefix={envelopeSimpleIcon}
				size={kit.size}
				required
			/>
			<div class="gap-xs flex flex-col">
				<span class="text-sm font-medium">{signupCopy.team}</span>
				<SegmentedControl
					label={signupCopy.team}
					size={kit.size}
					bind:value={size}
					items={signupCopy.sizes.map((entry) => ({ value: entry, label: entry }))}
					class="w-full *:flex-1"
				/>
			</div>
			<Button
				type="submit"
				size={kit.size}
				{...kit.action()}
				suffix={arrowRightIcon}
				class="w-full"
			>
				{signupCopy.submit}
			</Button>
			<p class="text-neutral/70 text-xs">{signupCopy.note}</p>
		</form>
	{/if}
</Card>
