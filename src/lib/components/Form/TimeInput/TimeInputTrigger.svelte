<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = { choose: en.choose, time: en.time };
</script>

<script lang="ts">
	import { clockIcon } from '../../Icons/clock.js';
	import FieldActionButton from '../Field/FieldActionButton.svelte';
	import type { Sizes } from '$lib/types/theme.js';

	type TimeInputTriggerProps = {
		open: boolean;
		disabled?: boolean;
		controls: string;
		size?: Sizes;
		onToggle: () => void;
	};

	let { open, disabled, controls, size, onToggle }: TimeInputTriggerProps = $props();
	const t = $derived(useScopedI18n(I18N));
</script>

<FieldActionButton
	active={open}
	{size}
	label={`${t.choose} ${t.time}`}
	haspopup="dialog"
	expanded={open}
	controls={open ? controls : undefined}
	{disabled}
	prefix={clockIcon}
	onclick={onToggle}
/>
