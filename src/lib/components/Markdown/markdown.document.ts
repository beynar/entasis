// What every part of one Markdown document reads, handed down as one object. Each property is a
// getter over the props of `Markdown`, so a part only follows what it reads.
import type { Snippet } from 'svelte';
import type { MdxToken, StreamdownContext } from 'svelte-streamdown/core';
import type { MdxAttributes } from './markdown.mdx.js';
import type { MarkdownSize } from './markdown.props.js';
import type { MarkdownStyles } from './markdown.theme.js';

export type MdxPayload = { token: MdxToken; children: Snippet; props: MdxAttributes };

/** The words Markdown writes itself: the catalog's, under the `translations` of the instance. */
export type MarkdownLabels = {
	taskComplete: string;
	taskIncomplete: string;
	footnote: (label: string) => string;
	alert: Record<'note' | 'tip' | 'important' | 'warning' | 'caution', string>;
	controls: Record<
		| 'table'
		| 'copyTable'
		| 'copiedTable'
		| 'downloadTable'
		| 'tableFormatMarkdown'
		| 'tableFormatHtml'
		| 'tableFormatCsv'
		| 'tableFormatTsv'
		| 'tableFullscreen'
		| 'previousCitation'
		| 'nextCitation'
		| 'blockedUrl'
		| 'linkBlocked'
		| 'imageBlocked'
		| 'imageNoDescription',
		string
	>;
};

export type MarkdownDocument = {
	readonly streamdown: StreamdownContext;
	readonly styles: MarkdownStyles;
	readonly labels: MarkdownLabels;
	readonly size: MarkdownSize;
	/** The app's own snippet for a tag no component claims. */
	readonly mdx: Snippet<[MdxPayload]> | undefined;
};
