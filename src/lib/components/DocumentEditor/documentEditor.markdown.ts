// The markdown and HTML converters of DocumentEditor, on edytor's `edytor/export`. They pull in a
// markdown parser, so the editor loads this module only when `format="markdown"` or an export
// asks for it.
import { fromMarkdown, toHTML, toMarkdown } from 'edytor/export';
import type { JsonDoc } from 'edytor/core';
import { toLegacyDoc, toV9Doc } from './documentEditor.json.js';

/** The document as markdown (converts v9 `JsonDoc` to `edytor/export`'s schema). */
export const documentToMarkdown = (doc: JsonDoc): string => toMarkdown(toLegacyDoc(doc));

/** The document as HTML (converts v9 `JsonDoc` to `edytor/export`'s schema). */
export const documentToHTML = (doc: JsonDoc): string => toHTML(toLegacyDoc(doc));

/** Markdown as a canonical v9 `JsonDoc`. */
export const markdownToDocument = (markdown: string): JsonDoc => toV9Doc(fromMarkdown(markdown));
