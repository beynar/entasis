export const fileFormatDescription = `
# FileFormat Component

Import from \`entasis/file-format\`. A sheet of paper with a folded corner that says what a file is: its colour and glyph tell the kind (a spreadsheet, an image, an archive), and its extension is printed on it once there is room to read it. One SVG drawing, rendered whole by the server.

Use it beside a file name: an attachment, a row of a document list, a download card. AIFilePreview and FileInput already draw it for each file.

## Basic Usage

\`\`\`svelte
<script>
	import { FileFormat } from 'entasis/file-format';

	let { file } = $props();
</script>

<FileFormat {file} decorative />
{file.name}
\`\`\`

## Props

- **file**: a \`File\`, or any object with a \`name\`, a MIME \`type\` or both. The extension decides the format; the type does when the name has no extension, or one that is not known.
- **name**: string. A file name, when there is no \`file\` object. It wins over the name of \`file\`.
- **format**: string. The format itself (\`pdf\`, \`.pdf\` and \`PDF\` are the same). It wins over \`file\` and \`name\`.
- **variant**: 'solid' | 'soft' | 'outline' (default: 'solid'). A filled page, a tinted one, or a sheet with a border.
- **color**: 'primary' | 'secondary' | 'danger' | 'success' | 'warning' | 'info' | 'neutral'. A role in place of the format's own colour. \`neutral\` with \`variant="soft"\` keeps a long list quiet. Left out, a PDF stays red and a spreadsheet green whatever the theme's default colour.
- **size**: 'small' | 'normal' | 'large' (default: 'normal'): 24, 40 or 64 pixels. A class sets any other size (\`class="size-12"\`).
- **icon**: Snippet. A glyph in place of the format's own, such as an icon from \`entasis/icons/<name>\`.
- **label**: string. The accessible name. Defaults to the format in the page's language ("PDF file", « Fichier PDF »).
- **decorative**: boolean (default: false). Hides it from assistive technology. Set it when the file name is written beside it.
- **ref** (bindable, the root), **class**, **theme** (parts: \`root\`, \`page\`, \`fold\`, \`glyph\`, \`format\`).

## Kinds

| Kind | Such as |
| --- | --- |
| \`pdf\` | pdf |
| \`document\` | docx, odt, rtf, pages |
| \`text\` | txt, md, log |
| \`spreadsheet\` | xlsx, csv, ods, numbers |
| \`presentation\` | pptx, odp, key |
| \`image\` | png, jpg, webp, heic, svg |
| \`video\` | mp4, mov, webm |
| \`audio\` | mp3, wav, m4a |
| \`archive\` | zip, rar, 7z, gz |
| \`code\` | js, ts, html, css, json, svelte, py |
| \`data\` | sql, sqlite, parquet, jsonl |
| \`design\` | fig, sketch, psd, ai |
| \`font\` | ttf, otf, woff2 |
| \`model\` | glb, obj, stl, dwg |
| \`book\` | epub, mobi |
| \`message\` | eml, msg |
| \`app\` | exe, dmg, apk |
| \`other\` | anything else: a grey page with plain lines, and the extension when there is one |

\`getFileFormat(source)\` gives the same answer without drawing anything, to group, filter or name files:

\`\`\`ts
import { getFileFormat } from 'entasis/file-format';

getFileFormat('budget.xlsx'); // { format: 'xlsx', kind: 'spreadsheet' }
getFileFormat({ name: 'scan', type: 'application/pdf' }); // { format: 'pdf', kind: 'pdf' }
getFileFormat('Contract v1.2'); // { format: undefined, kind: 'other' }
\`\`\`

## Sizes

The drawing follows the width of its root. From 36 pixels up the format is printed under the glyph; below, or for an extension longer than six letters, the glyph stands alone in the middle of the page. Nothing to set: \`class="size-5"\` in a chip and \`class="size-20"\` on a card both read well.

## Colours

Set these on the root with a class (\`class="[--file-format-color:#7c3aed]"\`):

| Variable | What it paints |
| --- | --- |
| \`--file-format-color\` | the page; the tint of a \`soft\` one |
| \`--file-format-on-color\` | the glyph and the format on a \`solid\` page |
| \`--file-format-ink\` | the same on a \`soft\` or \`outline\` page |

## Accessibility

- The root is an image named after the format. With \`decorative\` it is hidden: beside a file name that ends in ".pdf", "PDF file" would only repeat it.
- The kind is never told by colour alone: the glyph and the printed format say it too.
- White is readable on every format's own colour (4.5:1 at least).

## Styling hooks

The root carries \`data-slot="file-format"\`, \`data-kind\` and \`data-format\` (the extension in lower case, when there is one).

## Examples

\`\`\`svelte
<script>
	import { FileFormat } from 'entasis/file-format';
	import { cubeIconFill } from 'entasis/icons/cube';
</script>

<!-- From a name -->
<FileFormat name="budget.xlsx" />

<!-- A quiet row -->
<FileFormat name="notes.md" size="small" variant="soft" color="neutral" decorative />

<!-- A format of your own: its colour, its glyph, its letters -->
<FileFormat format="acme" icon={cubeIconFill} class="[--file-format-color:#7c3aed]" />
\`\`\`
`;
