<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = { copied: en.copied, copy: en.copy, copyFailed: en.copyFailed };
</script>

<script lang="ts">
	import type { CodeProps } from './code.props.js';
	import { useCodeTheme } from './code.theme.js';
	import { codeToHtml } from './code.highlighter.js';
	import { resolveLanguage, getLanguageLabel } from './highlighter/code-languages.js';
	import Slot from '../Slot/Slot.svelte';
	import IconSwap from '$lib/transitions/IconSwap.svelte';
	import CodeTheme from './CodeTheme.svelte';
	import Button from '../Button/Button.svelte';
	import ScrollArea from '../ScrollArea/ScrollArea.svelte';
	import { copyIcon } from '../Icons/copy.js';
	import { warningCircleIcon } from '../Icons/warningCircle.js';
	import { checkIcon } from '../Icons/check.js';
	import { useClipboard } from '$lib/utils/useClipboard.svelte.js';

	let {
		code,
		language = 'text',
		title,
		showLineNumbers = false,
		showHeader = true,
		copyable = true,
		wrap = false,
		maxHeight,
		tabSize = 2,
		header,
		footer,
		class: className,
		theme,
		...attachments
	}: CodeProps = $props();
	const t = $derived(useScopedI18n(I18N));

	const classes = $derived(useCodeTheme(theme));

	const resolvedLanguage = $derived(resolveLanguage(language));
	const label = $derived(title ?? getLanguageLabel(language));

	const highlightedHtml = $derived(
		codeToHtml(code, { language, lineNumbers: showLineNumbers, wrap })
	);

	const maxHeightCss = $derived(typeof maxHeight === 'number' ? `${maxHeight}px` : maxHeight);
	// A floating copy button covers the "code only" case (no header row) where copy would
	// otherwise be unreachable.

	const clipboard = useClipboard();
	const feedback = $derived(clipboard.failed ? t.copyFailed : clipboard.copied ? t.copied : '');
	const copy = () => clipboard.copy(code);

	// Clear the "copied" feedback whenever the displayed block changes.
	$effect(() => {
		void [code, language, showLineNumbers];
		clipboard.reset();
	});
</script>

<CodeTheme />

{#snippet copyButton()}
	<!-- The icon says how the copy went, and a second press copies again: nothing to wait for. -->
	<Button
		type="button"
		tool={false}
		loading={false}
		variant="ghost"
		color={clipboard.failed ? 'danger' : 'neutral'}
		size="small"
		squared
		onclick={copy}
		label={feedback || t.copy}
	>
		<IconSwap swapped={clipboard.copied || clipboard.failed} pulse>
			{#snippet from()}{@render copyIcon({ size: 14 })}{/snippet}
			{#snippet to()}
				{#if clipboard.failed}{@render warningCircleIcon({ size: 14 })}
				{:else}{@render checkIcon({ size: 14 })}{/if}
			{/snippet}
		</IconSwap>
	</Button>
{/snippet}

{#snippet codeBody()}
	<div class={classes.container()}>
		<!-- eslint-disable-next-line svelte/no-at-html-tags -- `codeToHtml` builds this markup itself and escapes every token's text; rendering highlighted code is the component's entire contract. -->
		{@html highlightedHtml}
	</div>
{/snippet}

<div
	data-slot="code"
	class={classes.root({ className })}
	style:--code-tab-size={tabSize}
	style:--code-max-height={maxHeightCss}
	{...attachments}
>
	<span class="sr-only" role="status" aria-live="polite">{feedback}</span>
	{#if header}
		<Slot
			render={header}
			class={classes.header()}
			payload={{
				language: resolvedLanguage,
				label,
				copied: clipboard.copied,
				copyFailed: clipboard.failed,
				copy
			}}
		/>
	{:else if showHeader}
		<div class={classes.header()}>
			<span class={classes.title()}>{label}</span>
			{#if copyable}
				{@render copyButton()}
			{/if}
		</div>
	{/if}

	{#if copyable && !header && !showHeader}
		<div class={classes.floatingCopy()}>
			{@render copyButton()}
		</div>
	{/if}

	<!-- ScrollArea owns both axes: horizontal (long lines) natively, vertical when maxHeight caps
	     the height or a height-bound flex column (a Dialog body) shrinks the block: `min-h-0` lets
	     it shrink below its content, so it scrolls under the kept header instead of the root
	     clipping its last lines. Its viewport is the focusable native scroll region. -->
	<ScrollArea
		type="hover"
		class="flex max-h-[var(--code-max-height)] min-h-0 flex-col rounded-b-lg"
	>
		{@render codeBody()}
	</ScrollArea>

	{#if footer}
		<Slot
			render={footer}
			class={classes.footer()}
			payload={{
				language: resolvedLanguage,
				label,
				copied: clipboard.copied,
				copyFailed: clipboard.failed,
				copy
			}}
		/>
	{/if}
</div>
