/** What a file is, whatever its extension. It picks the glyph and the colour. */
export type FileFormatKind =
	| 'pdf'
	| 'document'
	| 'text'
	| 'spreadsheet'
	| 'presentation'
	| 'image'
	| 'video'
	| 'audio'
	| 'archive'
	| 'code'
	| 'data'
	| 'design'
	| 'font'
	| 'model'
	| 'book'
	| 'message'
	| 'app'
	| 'other';

/** A `File`, or anything with a name, a MIME type or both. */
export type FileFormatSource = { name?: string; type?: string };

export type FileFormatInfo = {
	/** The extension in lower case, without its dot: `xlsx`. Undefined when nothing tells it. */
	format: string | undefined;
	kind: FileFormatKind;
};

const EXTENSIONS: Record<Exclude<FileFormatKind, 'other'>, string> = {
	pdf: 'pdf',
	document: 'doc docx docm dotx odt rtf pages gdoc',
	text: 'txt text md mdx markdown log rst tex',
	spreadsheet: 'xls xlsx xlsm xlsb xltx csv tsv ods numbers gsheet',
	presentation: 'ppt pptx pptm potx pps ppsx odp key gslides',
	image: 'png apng jpg jpeg jfif gif webp avif heic heif svg bmp tif tiff ico raw dng cr2 nef',
	video: 'mp4 m4v mov webm avi mkv mpg mpeg wmv flv ogv 3gp',
	audio: 'mp3 wav m4a aac ogg oga opus flac aif aiff wma mid midi weba',
	archive: 'zip rar 7z tar gz tgz bz2 xz zst iso',
	code: 'js mjs cjs jsx ts mts cts tsx html htm css scss sass less json jsonc yaml yml toml xml svelte vue astro py ipynb rb php go rs java kt swift c h cpp hpp cs sh bash zsh ps1 lua dart graphql env',
	data: 'sql db sqlite sqlite3 mdb parquet avro arrow jsonl ndjson geojson',
	design: 'fig sketch psd ai eps xd indd',
	font: 'ttf otf woff woff2 eot',
	model: 'glb gltf obj stl fbx usd usdz blend step stp dwg dxf 3ds 3mf ply',
	book: 'epub mobi azw azw3',
	message: 'eml msg mbox',
	app: 'exe msi dmg pkg app deb rpm apk ipa appimage'
};

const KINDS = new Map<string, FileFormatKind>(
	Object.entries(EXTENSIONS).flatMap(([kind, extensions]) =>
		extensions.split(' ').map((extension) => [extension, kind as FileFormatKind] as const)
	)
);

// Only the types whose subtype is not already the extension.
const TYPES = new Map<string, string>([
	['application/msword', 'doc'],
	['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'docx'],
	['application/vnd.oasis.opendocument.text', 'odt'],
	['application/vnd.ms-excel', 'xls'],
	['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'xlsx'],
	['application/vnd.oasis.opendocument.spreadsheet', 'ods'],
	['application/vnd.ms-powerpoint', 'ppt'],
	['application/vnd.openxmlformats-officedocument.presentationml.presentation', 'pptx'],
	['application/vnd.oasis.opendocument.presentation', 'odp'],
	['application/x-zip-compressed', 'zip'],
	['application/gzip', 'gz'],
	['application/x-gzip', 'gz'],
	['application/x-tar', 'tar'],
	['application/vnd.rar', 'rar'],
	['application/x-7z-compressed', '7z'],
	['application/epub+zip', 'epub'],
	['application/javascript', 'js'],
	['application/x-sh', 'sh'],
	['application/vnd.android.package-archive', 'apk'],
	['text/plain', 'txt'],
	['text/markdown', 'md'],
	['text/javascript', 'js'],
	['image/jpeg', 'jpg'],
	['image/svg+xml', 'svg'],
	['image/x-icon', 'ico'],
	['image/vnd.microsoft.icon', 'ico'],
	['video/quicktime', 'mov'],
	['video/x-msvideo', 'avi'],
	['video/x-matroska', 'mkv'],
	['video/3gpp', '3gp'],
	['audio/mpeg', 'mp3'],
	['audio/mp4', 'm4a'],
	['audio/x-m4a', 'm4a'],
	['audio/x-wav', 'wav'],
	['audio/wave', 'wav'],
	['message/rfc822', 'eml']
]);

// The families of MIME types that say what a file is on their own.
const FAMILIES: ReadonlySet<string> = new Set<FileFormatKind>([
	'image',
	'video',
	'audio',
	'font',
	'model',
	'text',
	'message'
]);

const EXTENSION = /^[a-z\d_-]{1,12}$/;

/** The extension of a file name. A version number (`Contract v1.2`) is not one. */
function extensionOf(name: string | undefined): string | undefined {
	const dot = name?.lastIndexOf('.') ?? -1;
	if (!name || dot === -1) return undefined;
	const extension = name.slice(dot + 1).toLowerCase();
	return EXTENSION.test(extension) && /[a-z]/.test(extension) ? extension : undefined;
}

function formatOfType(type: string): string | undefined {
	const known = TYPES.get(type);
	if (known) return known;
	const subtype = type.slice(type.indexOf('/') + 1);
	return KINDS.has(subtype) ? subtype : undefined;
}

/** The format given by hand: `pdf`, `.pdf` and `PDF` are the same. */
export function describeFormat(format: string): FileFormatInfo {
	const extension = format.trim().replace(/^\./, '').toLowerCase();
	return { format: extension || undefined, kind: KINDS.get(extension) ?? 'other' };
}

/**
 * Tells the format of a file from its name, and from its MIME type when the name says nothing or
 * nothing known: `getFileFormat({ name: 'budget.xlsx' })` is
 * `{ format: 'xlsx', kind: 'spreadsheet' }`. A string is a file name.
 */
export function getFileFormat(source: FileFormatSource | string): FileFormatInfo {
	const { name, type } = typeof source === 'string' ? { name: source, type: undefined } : source;
	const extension = extensionOf(name);
	const known = extension && KINDS.get(extension);
	if (known) return { format: extension, kind: known };

	const mime = type?.split(';', 1)[0].trim().toLowerCase() ?? '';
	const format = formatOfType(mime);
	const family = mime.split('/', 1)[0];
	return {
		format: extension ?? format,
		kind:
			(format && KINDS.get(format)) || (FAMILIES.has(family) ? (family as FileFormatKind) : 'other')
	};
}
