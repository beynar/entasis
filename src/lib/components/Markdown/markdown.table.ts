// A table of the page as a file or as text to paste. Read from the drawn table, so what an app's own
// cell snippets show is what leaves, except for Markdown, where the source is exact.
import {
	extractTableData,
	tableDataToCSV,
	tableDataToTSV,
	type CsvSeparator,
	type TableToken
} from 'svelte-streamdown/core';

export type MarkdownTableFormat = 'markdown' | 'html' | 'csv' | 'tsv';

export const TABLE_FILES: Record<MarkdownTableFormat, { extension: string; type: string }> = {
	markdown: { extension: 'md', type: 'text/markdown' },
	html: { extension: 'html', type: 'text/html' },
	csv: { extension: 'csv', type: 'text/csv' },
	tsv: { extension: 'tsv', type: 'text/tab-separated-values' }
};

/** What an attribute says about the content; classes, styles and hooks are this page's business. */
const KEPT = new Set(['href', 'src', 'alt', 'title', 'colspan', 'rowspan', 'align']);

const tableHtml = (table: HTMLTableElement) => {
	const copy = table.cloneNode(true) as HTMLTableElement;
	for (const element of [copy, ...copy.querySelectorAll('*')]) {
		for (const { name } of [...element.attributes]) {
			if (!KEPT.has(name)) element.removeAttribute(name);
		}
	}
	// The comments are the anchors Svelte leaves between elements.
	return copy.outerHTML.replace(/<!--[\s\S]*?-->/g, '');
};

export const tableAs = (
	format: MarkdownTableFormat,
	token: TableToken,
	table: HTMLTableElement,
	separator: CsvSeparator
): string => {
	if (format === 'markdown') return token.raw;
	if (format === 'html') return tableHtml(table);
	const data = extractTableData(table);
	return format === 'csv' ? tableDataToCSV(data, separator) : tableDataToTSV(data);
};

export const saveFile = (name: string, content: string, type: string) => {
	// Excel on Windows assumes the system codepage without a BOM, so accented and CJK text in a
	// downloaded CSV opens as mojibake.
	const body = type === 'text/csv' ? '\uFEFF' + content : content;
	const url = URL.createObjectURL(new Blob([body], { type }));
	const link = document.createElement('a');
	link.href = url;
	link.download = name;
	document.body.append(link);
	link.click();
	link.remove();
	URL.revokeObjectURL(url);
};
