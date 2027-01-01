<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = { formStep: en.formStep, progress: en.progress };
</script>

<script lang="ts">
	import { useNavigation } from '$lib/utils/useNavigation.svelte.js';
	import type { Colors } from '$lib/types/theme.js';
	import { checkIconBold } from '../../Icons/check.js';
	import { useMultiStepFormTheme, type MultiStepFormThemeProps } from './multiStepForm.theme.js';

	let {
		id,
		steps,
		active,
		color,
		busy,
		previousDisabled,
		nextDisabled,
		onNavigate,
		theme
	}: {
		id: string;
		steps: readonly { title?: string }[];
		active: number;
		color: Colors;
		busy: boolean;
		previousDisabled: boolean;
		nextDisabled: boolean;
		onNavigate: (request: {
			index: number;
			event: MouseEvent & { currentTarget: HTMLButtonElement };
		}) => void;
		theme?: MultiStepFormThemeProps;
	} = $props();

	const t = $derived(useScopedI18n(I18N));
	const classes = $derived(useMultiStepFormTheme(theme));
	const locked = (index: number) =>
		index > active + 1 ||
		(index === active + 1 && nextDisabled) ||
		(index < active && previousDisabled);

	// Arrows only move focus. A press goes through the owning form, including
	// async validation, prevented actions and onBeforeChange.
	const navigation = useNavigation({
		orientation: 'horizontal',
		loop: false,
		enableHoverFocus: false,
		preventKeyboardDefault: false,
		disabledItemsFocusable: true,
		defaultFocusedIndex: () => active,
		renderedItems: () => ({ count: steps.length, isUnfocusable: locked })
	});
</script>

<div
	role="group"
	data-slot="multi-step-form-steps"
	aria-label={t.progress}
	aria-busy={busy || undefined}
	class={classes.steps()}
	{@attach navigation.containerReference}
>
	{#each steps as step, index (step)}
		{@const state = index < active ? 'complete' : index === active ? 'current' : 'upcoming'}
		{@const title = step.title?.trim()}
		{@const stepName = t.formStep(index + 1)}
		<button
			type="button"
			id={`${id}-step-${index}`}
			data-color={color}
			data-state={state}
			aria-current={index === active ? 'step' : undefined}
			aria-controls={`${id}-panel-${index}`}
			aria-label={title ? `${stepName} ${title}` : stepName}
			aria-disabled={busy || undefined}
			disabled={locked(index)}
			tabindex={navigation.tabIndexAt(index)}
			class={classes.step({ state })}
			onclick={(event) => {
				if (busy || locked(index) || index === active || event.defaultPrevented) return;
				onNavigate({ index, event });
			}}
			{@attach navigation.itemReference}
		>
			{#if title || index < active}
				<span class={classes.stepMarker({ state })} aria-hidden="true">
					{#if index < active}
						{@render checkIconBold({ size: 13 })}
					{:else}
						{index + 1}
					{/if}
				</span>
			{/if}
			<span class="max-w-full truncate">{title || stepName}</span>
		</button>
	{/each}
</div>
