export const markdownDescription = `
# Markdown Component

Renders Markdown as themed HTML, built for streaming LLM output. entasis draws every part of the page with its own elements and components, in its design tokens, so the text matches the rest of the app and adapts to light and dark automatically. [svelte-streamdown](https://github.com/beynar/svelte-streamdown) only reads the text (\\\`svelte-streamdown/core\\\`). Incomplete/streaming Markdown (an unterminated code fence, a half-written table) is handled gracefully — nothing crashes or flashes as chunks arrive.

Fenced code blocks render through entasis's own Code component (syntax highlighting + copy button), and \\\`mermaid\\\` fences render through entasis's Mermaid component (pan/zoom, brand theming, and errorForgiving so a diagram being streamed in doesn't flash errors between chunks).

Card, Stat, Stack, Grid, and GridSpan are also available as built-in MDX components. They can be used directly inside the Markdown source without passing an MDX component map.

## Basic Usage

\\\`\\\`\\\`svelte
<Markdown content={"# Hello\\n\\nSome **bold** and _italic_ text."} />
<Markdown content={message} size="small" />
<Markdown content={doc} size="large" />
\\\`\\\`\\\`

## Props

### Core Props
- **content**: string (required) - The Markdown source. Re-renders reactively as it changes; incomplete/streaming Markdown is handled gracefully (safe to bind to a growing string from a token stream).
- **size**: 'small' | 'normal' | 'large' (default: 'normal') - Type and spacing scale.
  - **small**: compact — smaller headings, tighter block margins, \\\`text-sm\\\` body. Best for chat messages and dense UI.
  - **normal**: the default reading scale (\\\`text-base\\\` body, shadcn-equivalent heading sizes).
  - **large**: long-form — larger headings, roomier margins, \\\`text-lg\\\` body. Best for documents and articles.

### Advanced Props
- **class**: string - Additional CSS classes on the root wrapper.
- **theme**: MarkdownThemeProps - Overrides for the root wrapper part (size variants live here).
- **mdxComponents**: StreamdownProps['mdxComponents'] - Custom MDX components. Matching names override the built-in entasis components.
- **inline**: boolean (default: false) - One line of inline Markdown (links, bold, italic, code) in a \\\`<span>\\\` with no paragraph and no type scale of its own, so it takes the type of what holds it: a title, a button, a table cell. \\\`# x\\\` and \\\`- x\\\` stay literal text; \\\`size\\\` does not apply. The \\\`root\\\` theme part still does (the \\\`<Theme components>\\\` registry, \\\`setMarkdownTheme\\\` and the instance \\\`theme\\\`), so a link colour set there, such as \\\`[&_a]:text-link\\\`, reaches an inline line as it reaches a block; only the size scale and the block width drop. Links use theme tokens only (\\\`text-primary-readable\\\`, \\\`hover:text-primary-readable/70\\\`), no palette colour.
- **blockedLink**: 'badge' | 'label' (default: 'badge') - How a link the prefix lists refuse is drawn: its label with a blocked badge, or its label alone. A path on the page's own site (\\\`/docs\\\`) is always a link; \\\`//host\\\` and its look-alikes are judged as the https address they open.
- **sources**, **inlineCitationsMode**: what a bracket such as \\\`[a]\\\` names, by key (\\\`{ a: { title, url, content } }\\\`), and how its bubble shows several of them: 'carousel' (default) or 'list'. A bracket that names no source stays text.
- **controls**: \\\`{ table: false }\\\` removes the actions above a table, \\\`{ table: { copy, download, fullscreen } }\\\` picks among them, and \\\`download: { filename }\\\` names the file. All are there by default.
- **animation**: \\\`{ enabled: true, type: 'fade' | 'blur' | 'slideUp' | 'slideDown', duration, tokenize: 'word' | 'char' }\\\` plays on what a stream adds. Nothing moves for someone who asked for less motion.
- **translations**: words for one text, over those of \\\`<I18n>\\\`: \\\`{ alert: { tip: 'Good to know' }, controls: { copyTable: 'Copy' } }\\\`.
- **components**: \\\`{ math: Math }\\\` with \\\`Math\\\` from \\\`svelte-streamdown/math\\\` draws formulas with KaTeX. Without it a formula shows as written.
- **Snippets**: \\\`heading\\\`, \\\`paragraph\\\`, \\\`strong\\\`, \\\`em\\\`, \\\`del\\\`, \\\`codespan\\\`, \\\`sub\\\`, \\\`sup\\\`, \\\`blockquote\\\`, \\\`ul\\\`, \\\`ol\\\`, \\\`li\\\`, \\\`table\\\`, \\\`thead\\\`, \\\`tbody\\\`, \\\`tfoot\\\`, \\\`tr\\\`, \\\`th\\\`, \\\`td\\\`, \\\`image\\\`, \\\`link\\\`, \\\`hr\\\`, \\\`math\\\`, \\\`alert\\\`, \\\`footnoteRef\\\`, \\\`inlineCitation\\\` and the description list parts replace what entasis draws for that part, and receive \\\`{ token, children }\\\`. \\\`footnotePopover\\\`, \\\`inlineCitationPopover\\\`, \\\`inlineCitationPreview\\\` and \\\`inlineCitationContent\\\` replace the inside of a bubble only. \\\`link\\\` and \\\`image\\\` get an address already checked against the prefix lists.
- **data-*** attributes and attachments go on the root element.
- Every other svelte-streamdown prop works as it documents it (\\\`static\\\`, \\\`parseIncompleteMarkdown\\\`, \\\`allowedLinkPrefixes\\\`, \\\`allowedImagePrefixes\\\`, \\\`defaultOrigin\\\`, \\\`renderHtml\\\`, \\\`extensions\\\`, \\\`mdx\\\`, \\\`tableMaxHeight\\\`, \\\`icons\\\`…). The ones entasis decides are not props here: \\\`theme\\\` is the root part above, and \\\`baseTheme\\\`, \\\`mergeTheme\\\`, \\\`code\\\`, \\\`mermaid\\\`, \\\`children\\\`, \\\`streamdown\\\` and \\\`element\\\` do not exist.

## Rendering

- **Block elements**: headings (h1–h6), paragraphs, lists (ordered, unordered, task lists), blockquotes, horizontal rules, tables, images and links are all styled from entasis tokens.
- **GitHub alerts**: \\\`> [!NOTE]\\\`, \\\`> [!TIP]\\\`, \\\`> [!IMPORTANT]\\\`, \\\`> [!WARNING]\\\` and \\\`> [!CAUTION]\\\` render as colored callouts mapped to entasis info/success/primary/warning/danger muted pairings.
- **Inline code** (\\\`codespan\\\`): a muted neutral chip at 0.9em of the surrounding text, readable on any surface.
- **Lists** hang-indent: markers sit outside the text, so a wrapped line starts under the first word. **Tables** read at the surrounding text size, size their columns to content, and scroll with an edge fade when wider than their container. Above one sit its actions: download or copy it as Markdown, HTML, CSV or TSV (a PopupMenu each), and read it full screen (a Dialog).
- **Footnotes** (\\\`[^1]\\\`) and **citations** (\\\`[a]\\\` with \\\`sources\\\`) are marks in the line that open a Popover: the note, or the sources with their title, address and content.
- **Code fences**: rendered by entasis's Code component — syntax highlighting and a copy button. The code block sizing follows \\\`size\\\`.
- **Mermaid fences**: a fence tagged \\\`mermaid\\\` renders through entasis's Mermaid component with \\\`errorForgiving\\\` enabled, so a diagram that is still streaming in holds its last valid frame instead of flashing parse errors. Once the fence is whole, or under \\\`static\\\`, one that still cannot draw shows its source in a code block. Diagram size maps from the Markdown \\\`size\\\`, and \\\`peleOptions={{ images: false }}\\\` stops a node's \\\`img\\\` metadata loading.

## Built-in MDX components

The built-in tags are **Card**, **Stat**, **Stack**, **Grid**, and **GridSpan**:

An override in \`mdxComponents\` receives the attributes as written, so it can start from the same rules: \`getMdxProps(tag, attributes)\` from \`entasis/markdown\` returns what the built-in component would keep. These rules bound what a value can be, not how large it is: \`<Stack width="9999999px">\` is a valid length.

A tag in the text reaches its component only through a fixed list of that component's props, because Markdown often draws text the app did not write. Anything else is dropped, whatever its case: \`href\`, \`src\`, \`on*\`, \`style\`, \`class\`, \`id\`, \`data-*\`. \`as\` on Stack takes only containers that hold content (\`div\`, \`span\`, \`section\`, \`article\`, \`aside\`, \`main\`, \`nav\`, \`header\`, \`footer\`), never a link, a frame or a form. A value has to be one its prop can take, or it is dropped too: \`width\`, \`height\`, \`maxWidth\` and \`minHeight\` take a number or one CSS length or percentage (so no \`calc()\`, \`var()\` or \`auto\`), and props taking names take only those names. Your own \`mdxComponents\` and \`mdx\` snippet receive the attributes as written: treat them as untrusted when the text is.


~~~svelte
const content = [
  '<Grid columns={2} gap="lg">',
  '<GridSpan columns="full">',
  '<Card title="Release readiness" variant="outline">',
  '<Stack gap="md">Everything is **ready**.</Stack>',
  '</Card>',
  '</GridSpan>',
  '<Stat label="Coverage" value="94%" trend="+3.2%" trendDirection="up" />',
  '<Stat label="Issues" value="3" trend="-8" trendDirection="down" />',
  '</Grid>'
].join('\\n');

<Markdown {content} />
~~~

MDX attributes support string, number, and boolean values. Imperative event handlers and root styling or link props are not forwarded from Markdown content. Caller-provided mdxComponents take priority, and the custom mdx snippet remains the fallback for unknown tags.

## Theming

The full theme is derived from entasis design tokens (translated from the shadcn preset): borders use \\\`border-neutral-muted\\\`, muted surfaces use \\\`bg-neutral-muted\\\`, secondary text uses \\\`text-neutral/70\\\`, and so on. Because it is token-based, the rendered Markdown adapts to light and dark automatically and stays visually consistent with the rest of the app. Per-instance tweaks to the root go through the \\\`theme\\\` prop, and a snippet replaces any part of the text. \\\`buildMarkdownStreamdownTheme(size)\\\` gives the same look to an app that draws with svelte-streamdown's own \\\`<Streamdown theme={...}>\\\`.

## Examples

### Chat message (small)
\\\`\\\`\\\`svelte
<Markdown content={assistantMessage} size="small" />
\\\`\\\`\\\`

### Long-form document (large)
\\\`\\\`\\\`svelte
<Markdown content={articleBody} size="large" />
\\\`\\\`\\\`

### Streaming from an LLM
\\\`\\\`\\\`svelte
<script>
	let content = $state('');
	// append tokens as they arrive
	for await (const chunk of stream) content += chunk;
</script>
<Markdown {content} size="small" />
\\\`\\\`\\\`

## Accessibility

- Output is semantic HTML (real headings, lists, tables, \\\`<a>\\\`, \\\`<code>\\\`), so the document outline and screen-reader navigation work as expected.
- A note or a citation opens with Enter or Space, its trigger says whether it is open, and Escape closes it and gives focus back. The labels of every control follow \\\`<I18n>\\\`.
- Code blocks inherit the Code component's accessible copy button (aria-labelled, keyboard operable) and Mermaid inherits its \\\`role="img"\\\` + aria-label and keyboard-accessible controls.
- Color is never the only signal for GitHub alerts — each keeps its label/heading text.
- Task-list checkboxes are disabled and have no text of their own, so each carries an accessible name from the catalog (\`taskComplete\` / \`taskIncomplete\`).

## Notes

- Renders reactively: it is safe to bind \\\`content\\\` to a string that grows over time (token streaming). Partial Markdown between chunks won't throw.
- Nothing of svelte-streamdown's interface is loaded: no second class merger, no second positioning engine, no second theme.
- The elements carry no \\\`data-streamdown-*\\\` attribute. Style the text from the root (\\\`[&_a]:…\\\`) or with a snippet.
`;
