<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = {
		applyLink: en.applyLink,
		cancelLinkEdit: en.cancelLinkEdit,
		linkUrl: en.linkUrl,
		pasteLink: en.pasteLink,
		removeLink: en.removeLink
	};
</script>

<script lang="ts">
	import type { Attachment } from 'svelte/attachments';
	import { checkIcon } from '../Icons/check.js';
	import { linkBreakIcon } from '../Icons/linkBreak.js';
	import { xIcon } from '../Icons/x.js';
	import type { Sizes } from '$lib/types/theme.js';
	import { isCompositionKey } from '$lib/utils/keyboard.js';
	import type { RichTextInputThemeProps } from './richTextInput.theme.js';
	import { useRichTextInputTheme } from './richTextInput.theme.js';
	import RichTextInputToolbarButton from './RichTextInputToolbarButton.svelte';

	type Props = {
		size: Sizes;
		theme?: RichTextInputThemeProps;
		linkUrl: string;
		onApply: (url: string) => void;
		onRemove: () => void;
		onCancel: () => void;
	};

	let { size, theme, linkUrl, onApply, onRemove, onCancel }: Props = $props();

	let draftLink = $derived(linkUrl);

	const classes = $derived(useRichTextInputTheme(theme));
	const t = $derived(useScopedI18n(I18N));
	const canRemoveLink = $derived(linkUrl.trim().length > 0);
	const autofocusLinkInput: Attachment<HTMLInputElement> = (node) => {
		const focusTimeout = setTimeout(() => {
			node.focus({ preventScroll: true });
		}, 0);
		return () => clearTimeout(focusTimeout);
	};

	function handleKeydown(event: KeyboardEvent) {
		if (isCompositionKey(event)) return;
		if (event.key !== 'Escape' && event.key !== 'Enter') return;
		event.preventDefault();
		if (event.key === 'Enter') onApply(draftLink);
		else onCancel();
	}
</script>

<!-- Not a form: it can sit inside the one the text belongs to. -->
<div class={classes.linkForm({ size })}>
	<input
		{@attach autofocusLinkInput}
		bind:value={draftLink}
		aria-label={t.linkUrl}
		placeholder={t.pasteLink}
		class={classes.linkInput({ size })}
		onkeydown={handleKeydown}
	/>
	{#if canRemoveLink}
		<RichTextInputToolbarButton
			{size}
			{theme}
			label={t.removeLink}
			icon={linkBreakIcon}
			active={false}
			onSelect={onRemove}
		/>
	{/if}
	<RichTextInputToolbarButton
		{size}
		{theme}
		label={t.applyLink}
		icon={checkIcon}
		active={false}
		onSelect={() => onApply(draftLink)}
	/>
	<RichTextInputToolbarButton
		{size}
		{theme}
		label={t.cancelLinkEdit}
		icon={xIcon}
		active={false}
		onSelect={onCancel}
	/>
</div>
