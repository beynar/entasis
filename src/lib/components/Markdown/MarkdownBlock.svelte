<script lang="ts" module>
	import type { Snippet } from 'svelte';
	import type { Snippets, StreamdownToken } from 'svelte-streamdown/core';

	// The tokens that are an element around their children and nothing more. A `block` plays the
	// streaming animation as one; a mark leaves it to its words.
	const ELEMENTS: Partial<Record<string, { tag: string; block?: true }>> = {
		paragraph: { tag: 'p', block: true },
		strong: { tag: 'strong' },
		em: { tag: 'em' },
		codespan: { tag: 'code' },
		del: { tag: 'del' },
		sub: { tag: 'sub' },
		sup: { tag: 'sup' },
		blockquote: { tag: 'blockquote', block: true },
		thead: { tag: 'thead', block: true },
		tbody: { tag: 'tbody', block: true },
		tfoot: { tag: 'tfoot', block: true },
		tr: { tag: 'tr', block: true },
		descriptionList: { tag: 'dl', block: true },
		descriptionTerm: { tag: 'dt', block: true },
		descriptionDetail: { tag: 'dd', block: true }
	};

	// The snippets an app may pass, by the token they replace. A list so that a token type an
	// extension invents never reads another prop under its name.
	const OVERRIDES: Partial<Record<string, keyof Snippets>> = {
		heading: 'heading',
		list_item: 'li',
		table: 'table',
		td: 'td',
		th: 'th',
		image: 'image',
		link: 'link',
		hr: 'hr',
		math: 'math',
		alert: 'alert',
		footnoteRef: 'footnoteRef',
		'inline-citations': 'inlineCitation',
		description: 'description'
	};
	for (const type of Object.keys(ELEMENTS)) OVERRIDES[type] = type as keyof Snippets;

	// `left` is not one of them: it is the start of the line, which a cell follows on its own.
	const ALIGNED = new Set(['center', 'right', 'justify', 'char']);

	type Cell = Extract<StreamdownToken, { type: 'td' | 'th' }>;
	type AnySnippet = Snippet<[Record<string, unknown>]>;
</script>

<script lang="ts">
	// One block of a document, and everything inside it: a snippet that calls itself, so a word in
	// bold costs its element and not a component. Parts with a state of their own are components.
	import {
		isPathRelativeUrl,
		readBlock,
		transformUrl,
		type FootnoteRef
	} from 'svelte-streamdown/core';
	import { prefersReducedMotion } from '$lib/utils/motion.svelte.js';
	import Card from '../Card/Card.svelte';
	import Code from '../Code/Code.svelte';
	import { Grid, GridSpan } from '../Grid/index.js';
	import { chatCenteredTextIcon } from '../Icons/chatCenteredText.js';
	import { infoIcon } from '../Icons/info.js';
	import { lightbulbIcon } from '../Icons/lightbulb.js';
	import { warningIcon } from '../Icons/warning.js';
	import { warningCircleIcon } from '../Icons/warningCircle.js';
	import { Stack } from '../Stack/index.js';
	import Stat from '../Stat/Stat.svelte';
	import type { MarkdownDocument, MdxPayload } from './markdown.document.js';
	import { getMdxProps, type MarkdownMdxTag } from './markdown.mdx.js';
	import { markdownCodeSizes, markdownMermaidSizes } from './markdown.theme.js';
	import MarkdownBlockSelf from './MarkdownBlock.svelte';
	import MarkdownCitation from './MarkdownCitation.svelte';
	import MarkdownMermaid from './MarkdownMermaid.svelte';
	import MarkdownNote from './MarkdownNote.svelte';
	import MarkdownTable from './MarkdownTable.svelte';
	import MarkdownWords from './MarkdownWords.svelte';

	let {
		doc,
		source,
		static: finished = false,
		inline = false,
		live = false,
		incomplete = false,
		quiet = false
	}: {
		doc: MarkdownDocument;
		source: string;
		static?: boolean;
		inline?: boolean;
		/** The block still being streamed into. */
		live?: boolean;
		/** It stops inside a code fence that is still being written. */
		incomplete?: boolean;
		/** Inside a bubble: what it says is there at once, whatever the streaming animation. */
		quiet?: boolean;
	} = $props();

	// A document keeps its state for as long as it is mounted.
	// svelte-ignore state_referenced_locally
	const { streamdown } = doc;
	const view = readBlock(streamdown, {
		get source() {
			return source;
		},
		get static() {
			return finished;
		},
		get inline() {
			return inline;
		},
		get live() {
			return live;
		}
	});

	const styles = $derived(doc.styles);
	const labels = $derived(doc.labels);
	const snippets = $derived(streamdown.snippets);
	const animated = $derived(
		streamdown.animation.enabled && view.animate && !quiet && !prefersReducedMotion()
	);

	const builtIn = { Card, Grid, GridSpan, Stack, Stat } as const;
	const alertIcons = {
		note: infoIcon,
		tip: lightbulbIcon,
		important: chatCenteredTextIcon,
		warning: warningIcon,
		caution: warningCircleIcon
	};

	// Not derived: an element keeps the animation it arrived with.
	const arrival = () =>
		animated && streamdown.isMounted ? streamdown.animationBlockStyle : undefined;
	const childrenOf = (token: StreamdownToken) =>
		('tokens' in token && (token.tokens as StreamdownToken[] | undefined)) || [];
	const overrideOf = (token: StreamdownToken) => {
		const name =
			token.type === 'list' ? (token.ordered ? 'ol' : 'ul') : OVERRIDES[token.type as string];
		return name && (snippets[name] as AnySnippet | undefined);
	};
	const linkTo = (href: string) =>
		transformUrl(href, streamdown.allowedLinkPrefixes, streamdown.defaultOrigin);
	const imageAt = (href: string) =>
		transformUrl(href, streamdown.allowedImagePrefixes, streamdown.defaultOrigin);
	// A path stays in this tab, an address that leaves the site opens a new one.
	const leaves = (href: string | null) =>
		isPathRelativeUrl(href) ? {} : { target: '_blank', rel: 'noopener noreferrer' };
	const cell = ({ colspan, rowspan, align }: Cell) => ({
		colspan: colspan > 1 ? colspan : undefined,
		rowspan: rowspan > 1 ? rowspan : undefined,
		align: (align && ALIGNED.has(align) ? align : undefined) as 'center' | undefined
	});
</script>

{#snippet draw(tokens: StreamdownToken[])}
	<!-- eslint-disable-next-line svelte/require-each-key -- a token has no identity: its place is what an element keeps while the text grows -->
	{#each tokens as token}{@const override = overrideOf(token)}{#if override}{@render overridden(
				token,
				override
			)}{:else}{@render element(token)}{/if}{/each}
{/snippet}

{#snippet within(token: StreamdownToken)}
	{@const tokens = childrenOf(token)}
	{#if tokens.length}{@render draw(
			tokens
		)}{:else if 'text' in token && token.text}{#if animated && !finished}<MarkdownWords
				{streamdown}
				text={token.text}
			/>{:else}{token.text}{/if}{/if}
{/snippet}

{#snippet overridden(token: StreamdownToken, override: AnySnippet)}
	{#snippet children()}{@render within(token)}{/snippet}
	{#if token.type === 'link'}
		{@const href = linkTo(token.href)}
		{#if href || token.href === 'streamdown:incomplete-link'}
			{@render override({ token, children, href, title: token.title, ...leaves(href) })}
		{:else}{@render element(token)}{/if}
	{:else if token.type === 'image'}
		{@const src = imageAt(token.href)}
		{#if src}{@render override({ token, children, src, alt: token.text })}{:else}{@render element(
				token
			)}{/if}
	{:else if (token.type !== 'td' && token.type !== 'th') || token.rowspan > 0}
		{@render override({ token, children })}
	{/if}
{/snippet}

{#snippet nothing()}{/snippet}

{#snippet footnote(token: FootnoteRef)}
	{#if token.label !== 'streamdown:footnote'}
		{@const label = token.label.replace('^', '')}
		<MarkdownNote label={labels.footnote(label)} class={styles.footnoteRef.base} style={arrival()}>
			{#snippet mark()}{label}{/snippet}
			{#snippet children(popover)}
				{#if snippets.footnotePopover}
					{@render snippets.footnotePopover({
						token,
						isOpen: popover.isOpen,
						children: nothing
					})}
				{:else}
					{#each token.content.lines as line, index (index)}<MarkdownBlockSelf
							{doc}
							source={line}
							quiet
						/>{/each}
				{/if}
			{/snippet}
		</MarkdownNote>
	{/if}
{/snippet}

{#snippet tag(payload: MdxPayload)}
	{@const name = payload.token.tagName}
	{@const Own = streamdown.mdxComponents?.[name]}
	{#if Own}
		<Own token={payload.token} props={payload.props} children={payload.children} />
	{:else if Object.hasOwn(builtIn, name)}
		{@const BuiltIn = builtIn[name as MarkdownMdxTag]}
		<BuiltIn {...getMdxProps(name as MarkdownMdxTag, payload.props)}>
			{@render payload.children()}
		</BuiltIn>
	{:else if doc.mdx}{@render doc.mdx(payload)}{:else}{@render payload.children()}{/if}
{/snippet}

{#snippet element(token: StreamdownToken)}
	{@const plain = ELEMENTS[token.type as string]}
	{#if token.type === 'text' || token.type === 'escape' || token.type === 'description'}
		{@render within(token)}
	{:else if plain}
		<svelte:element
			this={plain.tag}
			style={plain.block && arrival()}
			class={(styles[token.type as 'paragraph'] as { base: string }).base}
		>
			{@render within(token)}
		</svelte:element>
	{:else if token.type === 'link'}
		{@const href = linkTo(token.href)}
		{#if href || token.href === 'streamdown:incomplete-link'}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the addresses are the text's own, not routes of the app -->
			<a class={styles.link.base} title={token.title} {href} {...leaves(href)}>
				{@render within(token)}
			</a>
		{:else if streamdown.blockedLink === 'label'}<span>{@render within(token)}</span>
		{:else}
			<span class={styles.link.blocked} title="{labels.controls.blockedUrl}: {token.href}">
				{@render within(token)} [{labels.controls.linkBlocked}]
			</span>
		{/if}
	{:else if token.type === 'list_item'}
		<li
			style={arrival()}
			style:list-style-type={token.task ? 'none' : undefined}
			value={token.task ? undefined : token.value || undefined}
			class={styles.li.base}
		>
			{#if token.task}
				<!-- Disabled and with no text of its own: unnamed, it would say nothing of the task. -->
				<input
					disabled
					type="checkbox"
					checked={token.checked}
					class={styles.li.checkbox}
					aria-label={token.checked ? labels.taskComplete : labels.taskIncomplete}
				/>
			{/if}
			{@render within(token)}
		</li>
	{:else if token.type === 'list'}
		<svelte:element
			this={token.ordered ? 'ol' : 'ul'}
			style:list-style-type={token.ordered ? token.listType : undefined}
			class={token.ordered ? styles.ol.base : styles.ul.base}
		>
			{@render within(token)}
		</svelte:element>
	{:else if token.type === 'heading'}
		<svelte:element
			this={`h${token.depth}`}
			style={arrival()}
			class={styles[`h${token.depth}` as 'h1'].base}
		>
			{@render within(token)}
		</svelte:element>
	{:else if token.type === 'td'}
		{#if token.rowspan > 0}
			<td style={arrival()} class={styles.td.base} {...cell(token)}>{@render within(token)}</td>
		{/if}
	{:else if token.type === 'th'}
		{#if token.rowspan > 0}
			<th style={arrival()} class={styles.th.base} {...cell(token)}>{@render within(token)}</th>
		{/if}
	{:else if token.type === 'code' && token.lang === 'mermaid'}
		<MarkdownMermaid
			chart={token.text}
			{incomplete}
			images={streamdown.peleOptions?.images}
			mermaidSize={markdownMermaidSizes[doc.size]}
			codeClass={markdownCodeSizes[doc.size]}
			frameClass={markdownCodeSizes[doc.size].split(' ')[0]}
		/>
	{:else if token.type === 'code'}
		<Code code={token.text} language={token.lang || 'text'} class={markdownCodeSizes[doc.size]} />
	{:else if token.type === 'table'}
		<MarkdownTable {doc} {token} style={arrival()}>{@render within(token)}</MarkdownTable>
	{:else if token.type === 'image'}
		{@const src = imageAt(token.href)}
		{#if src}
			<span style={arrival()} class={styles.image.base}>
				<img class={styles.image.image} {src} alt={token.text} />
			</span>
		{:else if token.href !== 'streamdown:incomplete-image'}
			<span class={styles.image.blocked} title="{labels.controls.blockedUrl}: {token.href}">
				[{labels.controls.imageBlocked}: {token.text || labels.controls.imageNoDescription}]
			</span>
		{/if}
	{:else if token.type === 'hr'}
		<hr style={arrival()} class={styles.hr.base} />
	{:else if token.type === 'br'}<br />
	{:else if token.type === 'alert'}
		<div style={arrival()} class="{styles.alert.base} {styles.alert[token.variant]}">
			<div data-alert-title class={styles.alert.title}>
				{#if streamdown.icons?.[token.variant]}{@render streamdown.icons[token.variant]!()}
				{:else}{@render alertIcons[token.variant]({ size: 20 })}{/if}
				{labels.alert[token.variant]}
			</div>
			{@render within(token)}
		</div>
	{:else if token.type === 'inline-citations'}
		<MarkdownCitation {doc} {token} style={arrival()} />
	{:else if token.type === 'footnoteRef'}
		{@render footnote(token)}
	{:else if token.type === 'math'}
		<!-- A formula reads from left to right in any language. -->
		{@const MathComponent = streamdown.components?.math}
		{#if MathComponent}
			<MathComponent {token} id="" />
		{:else if token.isInline}
			<span dir="ltr" style={arrival()} class={styles.math.inline}><code>{token.text}</code></span>
		{:else}
			<div dir="ltr" style={arrival()} class="overflow-x-auto">
				<pre class={styles.math.block}><code>{token.text}</code></pre>
			</div>
		{/if}
	{:else if token.type === 'html'}
		{#if streamdown.renderHtml}
			<!-- eslint-disable-next-line svelte/no-at-html-tags -- only where the app asked for it with `renderHtml`, whose function form is its own sanitizer -->
			{@html typeof streamdown.renderHtml === 'function' ? streamdown.renderHtml(token) : token.raw}
		{:else}{@render within(token)}{/if}
	{:else if token.type === 'mdx'}
		{#snippet children()}{@render within(token)}{/snippet}
		{@render tag({ token, children, props: token.attributes })}
	{/if}
{/snippet}

{@render draw(view.tokens)}
