<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = { taskComplete: en.taskComplete, taskIncomplete: en.taskIncomplete };
</script>

<script lang="ts">
	import { Streamdown, type StreamdownToken } from 'svelte-streamdown';
	import type { Snippet } from 'svelte';
	import Card from '../Card/Card.svelte';
	import Code from '../Code/Code.svelte';
	import { Grid, GridSpan } from '../Grid/index.js';
	import Stat from '../Stat/Stat.svelte';
	import { Stack } from '../Stack/index.js';
	import MarkdownMermaid from './MarkdownMermaid.svelte';
	import { getMdxProps, type MarkdownMdxTag, type MdxAttributes } from './markdown.mdx.js';
	import type { MarkdownProps } from './markdown.props.js';
	import {
		buildMarkdownStreamdownTheme,
		markdownCodeSizes,
		markdownMermaidSizes,
		useMarkdownTheme
	} from './markdown.theme.js';

	// `MarkdownProps` is `WithAttachments`, so attachments also arrive in `...rest`.
	// Spreading `rest` onto `<Streamdown>` forwards both extra Streamdown props and
	// those attachments through in one go, which is acceptable here.
	let {
		content,
		size = 'normal',
		class: className,
		theme,
		mdxComponents,
		mdx: customMdx,
		...rest
	}: MarkdownProps = $props();

	const classes = $derived(useMarkdownTheme(theme));
	const streamdownTheme = $derived(buildMarkdownStreamdownTheme(size));
	const t = $derived(useScopedI18n(I18N));

	// The `token` carried by the code/mermaid override snippets is a marked
	// `Tokens.Code`; we only need its raw source and language string here.
	type CodePayload = { token: { text: string; lang?: string }; incomplete?: boolean };
	type MdxToken = Extract<StreamdownToken, { type: 'mdx' }>;
	type ListItemToken = Extract<StreamdownToken, { type: 'list_item' }>;
	type ListItemPayload = { token: ListItemToken; children: Snippet };
	type MdxPayload = {
		token: MdxToken;
		children: Snippet;
		props: MdxAttributes;
	};

	const builtInMdxComponents = { Card, Grid, GridSpan, Stack, Stat } as const;
	const getMdxComponent = (tagName: string) =>
		Object.hasOwn(builtInMdxComponents, tagName)
			? builtInMdxComponents[tagName as MarkdownMdxTag]
			: undefined;
</script>

{#snippet renderMdx(payload: MdxPayload)}
	{@const Component = getMdxComponent(payload.token.tagName)}
	{#if Component}
		<Component {...getMdxProps(payload.token.tagName as MarkdownMdxTag, payload.props)}>
			{@render payload.children()}
		</Component>
	{:else if customMdx}
		{@render customMdx(payload)}
	{:else}
		{@render payload.children()}
	{/if}
{/snippet}

<!-- `inline` draws one line in the type of what holds it: a span, its root theme kept, no scale. -->
<svelte:element
	this={rest.inline ? 'span' : 'div'}
	class={classes.root({ size, inline: Boolean(rest.inline), className })}
>
	<Streamdown {content} theme={streamdownTheme} {mdxComponents} mdx={renderMdx} {...rest}>
		<!-- Streamdown routes ```mermaid fences through the `code` snippet too (its
		     mermaid branch consults snippets.code), so the mermaid case must be
		     handled here rather than relying solely on a `mermaid` snippet. -->
		{#snippet code(payload: CodePayload)}
			{#if payload.token.lang === 'mermaid'}
				<MarkdownMermaid
					chart={payload.token.text}
					incomplete={payload.incomplete}
					images={rest.peleOptions?.images}
					mermaidSize={markdownMermaidSizes[size]}
					codeClass={markdownCodeSizes[size]}
					frameClass={markdownCodeSizes[size].split(' ')[0]}
				/>
			{:else}
				<Code
					code={payload.token.text}
					language={payload.token.lang || 'text'}
					class={markdownCodeSizes[size]}
				/>
			{/if}
		{/snippet}
		<!-- Task-list items own their checkbox, so the default `li` is replaced to name it:
		     the input is disabled and has no text of its own, and an unnamed checkbox is a
		     WCAG label failure. Everything else about the row matches Streamdown's default. -->
		{#snippet li(payload: ListItemPayload)}
			<li
				class={streamdownTheme?.li?.base}
				style:list-style-type={payload.token.task ? 'none' : undefined}
				{...payload.token.value && !payload.token.task ? { value: payload.token.value } : {}}
			>
				{#if payload.token.task}
					<input
						disabled
						type="checkbox"
						checked={payload.token.checked}
						class={streamdownTheme?.li?.checkbox}
						aria-label={payload.token.checked ? t.taskComplete : t.taskIncomplete}
					/>
				{/if}
				{@render payload.children()}
			</li>
		{/snippet}
	</Streamdown>
</svelte:element>
