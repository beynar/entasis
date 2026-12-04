// The markdown and HTML converters of DocumentEditor, on edytor's `edytor/export`. They pull in a
// markdown parser, so the editor loads this module only when `format="markdown"` or an export
// asks for it.
import { fromMarkdown, toHTML, toMarkdown } from 'edytor/export';
import type { EdytorInstance, JSONDoc } from 'edytor';

/** The document as markdown, by the view's own kinds when there is one. */
export const documentToMarkdown = (doc: JSONDoc, edytor?: EdytorInstance) =>
	toMarkdown(doc, edytor ? { kinds: edytor } : undefined);

/** The document as HTML, by the view's own kinds when there is one. */
export const documentToHTML = (doc: JSONDoc, edytor?: EdytorInstance) =>
	toHTML(doc, edytor ? { kinds: edytor } : undefined);

/** Markdown as a document. */
export const markdownToDocument = (markdown: string): JSONDoc => fromMarkdown(markdown);
