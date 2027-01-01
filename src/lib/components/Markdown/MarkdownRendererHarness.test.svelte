<script lang="ts">
	// Test-only: Markdown with what an app may hand it beside its text.
	import type { Snippet } from 'svelte';
	import { createAttachmentKey } from 'svelte/attachments';
	import OwnMath from 'svelte-streamdown/math';
	import { I18n } from '$lib/i18n/index.js';
	import Theme from '../Theme/Theme.svelte';
	import Markdown from './Markdown.svelte';
	import type { MarkdownProps } from './markdown.props.js';

	let {
		content,
		options = {},
		french = false,
		math = false,
		own = [],
		onroot
	}: {
		content: string;
		options?: Partial<MarkdownProps>;
		french?: boolean;
		math?: boolean;
		/** The parts of the page this app draws itself. */
		own?: ('li' | 'link' | 'footnotePopover' | 'inlineCitationPreview' | 'inlineCitationContent')[];
		onroot?: (element: HTMLElement) => void;
	} = $props();

	type Part = Snippet<[{ children: Snippet; source?: { title?: string } }]>;
	const parts = $derived({
		li,
		link,
		footnotePopover,
		inlineCitationPreview,
		inlineCitationContent
	});
	const snippets = $derived(Object.fromEntries(own.map((name) => [name, parts[name]])));
	const components = $derived(math ? { components: { math: OwnMath } } : {});
	const attachments = $derived(onroot ? { [createAttachmentKey()]: onroot } : {});
</script>

{#snippet li({ children }: Parameters<Part>[0])}<li data-own="li">
		{@render children()}
	</li>{/snippet}
{#snippet link({ children }: Parameters<Part>[0])}<b data-own="link">
		{@render children()}
	</b>{/snippet}
{#snippet footnotePopover()}<i data-own="note">mine</i>{/snippet}
{#snippet inlineCitationPreview()}<i data-own="preview">ref</i>{/snippet}
{#snippet inlineCitationContent({ source }: Parameters<Part>[0])}<i data-own="source">
		{source?.title}
	</i>{/snippet}

<Theme>
	<I18n locale={french ? 'fr' : 'en'}>
		<div data-testid="host">
			<Markdown
				{content}
				{...options}
				{...components}
				{...snippets as unknown as Partial<MarkdownProps>}
				{...attachments}
			/>
		</div>
	</I18n>
</Theme>
