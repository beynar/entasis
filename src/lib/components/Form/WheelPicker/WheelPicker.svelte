<script lang="ts" generics="T extends string | number">
	import { onDestroy } from 'svelte';
	import { createBindableValue } from '$lib/utils/state.svelte.js';
	import { createTypeahead } from '$lib/utils/typeahead.js';
	import { hasShortcutModifier } from '$lib/utils/useKeyDown.svelte.js';
	import { useDefaultColor } from '../../Theme/theme.state.svelte.js';
	import { useWheelPickerTheme } from './wheelPicker.theme.js';
	import type { WheelPickerProps } from './wheelPicker.props.js';
	import { projectRow, wheelGeometry } from './wheelPicker.geometry.js';
	import { useWheelMotion } from './wheelPicker.motion.svelte.js';

	let {
		items,
		label,
		value = $bindable(),
		defaultValue,
		onValueChange,
		size = 'normal',
		color,
		variant = 'soft',
		visibleCount = 7,
		loop = false,
		disabled = false,
		readOnly = false,
		theme,
		class: className,
		...attachments
	}: WheelPickerProps<T> = $props();

	const id = $props.id();
	const classes = $derived(useWheelPickerTheme(theme));
	const resolvedColor = $derived(useDefaultColor(color));
	const options = $derived(
		items.map((item) => (typeof item === 'object' ? item : { value: item, label: String(item) }))
	);
	const indices = $derived(new Map(options.map((item, index) => [item.value, index])));
	const selection = createBindableValue(
		() => value,
		(next) => (value = next),
		() => (defaultValue === undefined ? options[0]?.value : defaultValue)
	);
	const selected = $derived(selection.value == null ? undefined : indices.get(selection.value));
	const inactive = $derived(disabled || !options.length);
	const locked = $derived(inactive || readOnly);
	const geometry = $derived(wheelGeometry(visibleCount));
	const count = $derived(2 * geometry.half + 1);
	const wraps = $derived(loop && options.length > count);
	const motion = useWheelMotion({
		get count() {
			return options.length;
		},
		get page() {
			return count;
		},
		get index() {
			return selected ?? 0;
		},
		get loop() {
			return wraps;
		},
		get locked() {
			return locked;
		},
		select(index) {
			if (locked || index === selected) return;
			const next = options[index].value;
			selection.value = next;
			onValueChange?.(next);
		}
	});

	const middle = $derived(Math.round(motion.position));
	const rows = $derived.by(() => {
		const window = [];
		for (let row = middle - geometry.half; row <= middle + geometry.half; row++) {
			if (!wraps && (row < 0 || row >= options.length)) continue;
			const index = motion.indexAt(row);
			window.push({ row, index, item: options[index] });
		}
		return window;
	});
	const typeahead = createTypeahead({
		getItems: () => options,
		getCurrentIndex: () => selected ?? 0,
		getText: (item) => item.label,
		onMatch: (index) => motion.choose(index)
	});
	onDestroy(typeahead.reset);

	function keydown(event: KeyboardEvent) {
		if (event.defaultPrevented || locked || event.isComposing || hasShortcutModifier(event)) return;
		const index = selected ?? 0;
		let target: number;
		switch (event.key) {
			case 'ArrowDown':
				target = index + 1;
				break;
			case 'ArrowUp':
				target = index - 1;
				break;
			case 'PageDown':
				target = index + count;
				break;
			case 'PageUp':
				target = index - count;
				break;
			case 'Home':
				target = 0;
				break;
			case 'End':
				target = options.length - 1;
				break;
			case 'Enter':
			case ' ':
				target = index;
				break;
			default:
				if (typeahead.handleKey(event)) event.preventDefault();
				return;
		}
		event.preventDefault();
		typeahead.reset();
		motion.choose(target);
	}
</script>

<div
	role="listbox"
	aria-label={label}
	aria-activedescendant={options.length ? `${id}-option-${selected ?? 0}` : undefined}
	aria-disabled={inactive || undefined}
	aria-readonly={readOnly || undefined}
	tabindex={inactive ? -1 : 0}
	data-color={resolvedColor}
	data-disabled={inactive || undefined}
	data-readonly={readOnly || undefined}
	data-dragging={motion.dragging || undefined}
	class={classes.root({ size, disabled: inactive, interactive: !locked, className })}
	style:height={`calc(var(--wheel-row-height) * ${geometry.height})`}
	{...attachments}
	{@attach motion.listen}
	onkeydown={keydown}
	onblur={() => {
		typeahead.reset();
		motion.stop();
	}}
	{@attach motion.pointer}
	onclick={(event) => {
		// Assistive technology may activate an option without a pointer sequence.
		if (event.detail || event.defaultPrevented) return;
		const row = (event.target as Element).closest<HTMLElement>('[data-row]');
		if (row) motion.choose(Number(row.dataset.row));
	}}
>
	<div aria-hidden="true" data-slot="wheel-indicator" class={classes.indicator({ variant })}></div>
	{#each rows as { row, index, item } (item.value)}
		{@const active = index === selected}
		{@const projection = projectRow(row - motion.position, geometry)}
		<div
			role="option"
			id={`${id}-option-${index}`}
			aria-selected={active}
			aria-posinset={index + 1}
			aria-setsize={options.length}
			data-row={row}
			data-highlighted={index === (selected ?? 0) || undefined}
			data-selected={active || undefined}
			class={classes.item({ variant, selected: active })}
			style:transform={projection.transform}
			style:opacity={projection.opacity}
		>
			{item.label}
		</div>
	{/each}
</div>
