<script lang="ts" module>
	import type { Messages } from '$lib/i18n/en.js';
	import * as en from '$lib/i18n/en.messages.js';

	/** The English words shown here; the owner, which resolves `t`, spreads them into its own. */
	export const TAG_TOOLBAR_I18N = { remove: en.remove, tags: en.tags };

	type TagToolbarMessages = Pick<Messages, keyof typeof TAG_TOOLBAR_I18N>;
</script>

<script lang="ts">
	import { useNavigation } from '$lib/utils/useNavigation.svelte.js';
	import { tick } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { on } from 'svelte/events';
	import { flip } from 'svelte/animate';
	import { scale } from 'svelte/transition';
	import { prefersReducedMotion } from '$lib/utils/motion.svelte.js';
	import { xIcon } from '../../Icons/x.js';
	import type { Sizes } from '$lib/types/theme.js';
	import Chip from '../../Chip/Chip.svelte';
	import type { useTagsInputTheme } from './tagsInput.theme.js';
	let {
		tags,
		removable,
		labelFor,
		removeTag,
		size,
		classes,
		t,
		input,
		direction
	}: {
		tags: readonly string[];
		removable: boolean;
		labelFor: (value: string) => string;
		removeTag: (value: string) => void;
		size: Sizes;
		classes: ReturnType<typeof useTagsInputTheme>;
		t: TagToolbarMessages;
		input: HTMLElement | null | undefined;
		direction: () => string;
	} = $props();
	let toolbar = $state<HTMLElement | null>(null);

	// A removed tag stays in the DOM until its exit transition ends: only live tags count.
	const chipButtons = () =>
		Array.from(toolbar?.querySelectorAll<HTMLButtonElement>('button[data-tag]') ?? []).filter(
			(button) => tags.includes(button.dataset.tag ?? '')
		);

	// Remove the tag of a focused remove button and hand focus to its neighbour (the next tag,
	// else the previous one, else the input), so the focused button leaving the DOM never drops
	// focus to the body.
	const removeFocusedTag = (button: HTMLButtonElement) => {
		const tag = button.dataset.tag;
		if (tag === undefined) return;
		const index = chipButtons().indexOf(button);
		const hadFocus = button.ownerDocument.activeElement === button;
		removeTag(tag);
		if (!hadFocus) return;
		void tick().then(() => {
			const remaining = chipButtons();
			(remaining[index] ?? remaining[index - 1] ?? input)?.focus();
		});
	};

	// The remove buttons are one roving tab stop: arrows move between them, the others are out of
	// the tab order.
	const navigation = useNavigation({
		enabled: () => removable,
		orientation: 'horizontal',
		loop: false,
		focusableContainer: false,
		// The remove buttons as the list renders them, so `tabIndexAt` puts the one Tab stop on the
		// first of them in the server markup.
		renderedItems: () => ({ count: removable ? tags.length : 0 })
	});

	// Backspace and Delete remove the focused tag and hand focus to its neighbour (the next
	// tag, else the previous one, else the input); the arrow past the last tag returns to the input.
	const toolbarKeys: Attachment<HTMLElement> = (node) =>
		on(
			node,
			'keydown',
			(event) => {
				const button = (event.target as Element | null)?.closest<HTMLButtonElement>(
					'button[data-tag]'
				);
				if (!button || event.defaultPrevented || !removable) return;
				const buttons = chipButtons();
				const index = buttons.indexOf(button);
				const towardInput = direction() === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
				if (event.key === 'Backspace' || event.key === 'Delete') {
					event.preventDefault();
					event.stopPropagation();
					removeFocusedTag(button);
				} else if (event.key === towardInput && index === buttons.length - 1) {
					event.preventDefault();
					event.stopPropagation();
					input?.focus();
				}
			},
			{ capture: true }
		);

	export function focusLast() {
		chipButtons().at(-1)?.focus();
	}
</script>

<!-- Removable tags form a toolbar (one tab stop, arrows between the remove buttons); tags that
	     cannot be removed are a plain list. -->
<div
	bind:this={toolbar}
	role={tags.length === 0 ? undefined : removable ? 'toolbar' : 'list'}
	aria-label={tags.length === 0 ? undefined : t.tags}
	aria-orientation={tags.length > 0 && removable ? 'horizontal' : undefined}
	class="contents"
	{@attach navigation.containerReference}
	{@attach toolbarKeys}
>
	{#each tags as tag, index (tag)}
		<span
			role={removable ? undefined : 'listitem'}
			class={classes.tag({ size })}
			animate:flip={{ duration: prefersReducedMotion() ? 0 : 200 }}
			transition:scale={{ duration: prefersReducedMotion() ? 0 : 150, start: 0.8 }}
		>
			{#if removable}
				<Chip {size}>
					{labelFor(tag)}
					{#snippet suffix()}
						<button
							type="button"
							data-tag={tag}
							aria-label={t.remove(labelFor(tag))}
							tabindex={navigation.tabIndexAt(index)}
							onclick={(event) => removeFocusedTag(event.currentTarget)}
							onmousedown={(e) => {
								e.stopPropagation();
								e.preventDefault();
							}}
							class="focus-visible:ring-focus/50 flex items-center justify-center rounded-full opacity-70 transition-opacity outline-none hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2"
							{@attach navigation.itemReference}
						>
							{@render xIcon({ size: 14 })}
						</button>
					{/snippet}
				</Chip>
			{:else}
				<Chip {size}>{labelFor(tag)}</Chip>
			{/if}
		</span>
	{/each}
</div>
