// Pure, zero-CRDT conversion between Edytor v9's canonical `JsonDoc` (`runs`, `bullet`/`ordered`/
// `todo`, numeric heading `level: 1|2|3`, single-block `code`, `equation.data.tex`, string `link`,
// `textColor`) and the `JSONDoc` shape used by `edytor/export` and `versionDiff` (as well as
// legacy v8 documents passed by consumers).
import {
	nextId,
	type AtomRun,
	type BlockSpec,
	type ContentRun,
	type JsonDoc,
	type Marks,
	type TextRun
} from 'edytor/core';
import type { JSONBlock, JSONDoc, JSONInlineBlock, JSONText } from 'edytor';

type AnyBlock = BlockSpec | JSONBlock | Record<string, unknown>;
type AnyDoc =
	JsonDoc | JSONDoc | { data?: Record<string, unknown>; children?: readonly AnyBlock[] };

const V8_TO_V9_TYPE: Record<string, string> = {
	'bulleted-list-item': 'bullet',
	'numbered-list-item': 'ordered',
	'todo-item': 'todo',
	'toggle-heading': 'toggle'
};

const V9_TO_LEGACY_TYPE: Record<string, string> = {
	bullet: 'bulleted-list-item',
	ordered: 'numbered-list-item',
	todo: 'todo-item'
};

export function headingLevelOf(value: unknown): 1 | 2 | 3 {
	if (value === 2 || value === 'h2') return 2;
	if (value === 3 || value === 'h3') return 3;
	return 1;
}

/** Plain text of a single v9 `BlockSpec` (excluding nested children). */
export function blockText(block: BlockSpec): string {
	let out = '';
	for (const run of block.runs ?? []) {
		if (!('atom' in run)) out += run.text;
	}
	return out;
}

function normalizeV9Marks(raw: unknown): Marks | undefined {
	if (!raw || typeof raw !== 'object') return undefined;
	const out: Record<string, unknown> = {};
	for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
		if (value === undefined || value === null || value === false) continue;
		if (key === 'color') {
			if (!('textColor' in out)) out.textColor = value;
			continue;
		}
		if (key === 'link' && typeof value === 'object' && value !== null && 'href' in value) {
			const href = (value as { href?: unknown }).href;
			if (typeof href === 'string' && href) out.link = href;
			continue;
		}
		out[key] = value;
	}
	return Object.keys(out).length ? out : undefined;
}

function extractV9Runs(raw: Record<string, unknown>): ContentRun[] {
	const list = Array.isArray(raw.runs) ? raw.runs : Array.isArray(raw.content) ? raw.content : [];
	const runs: ContentRun[] = [];
	for (const item of list) {
		if (!item || typeof item !== 'object') continue;
		const rec = item as Record<string, unknown>;
		const isAtom =
			rec.atom === true ||
			rec.kind === 'inline' ||
			(typeof rec.type === 'string' && !('text' in rec));
		if (isAtom) {
			let type = typeof rec.type === 'string' ? rec.type : '';
			const data: Record<string, unknown> =
				rec.data && typeof rec.data === 'object'
					? { ...(rec.data as Record<string, unknown>) }
					: {};
			if (type === 'inlineEquation') type = 'equation';
			if (type === 'equation' && 'expression' in data) {
				if (typeof data.tex !== 'string' && typeof data.expression === 'string') {
					data.tex = data.expression;
				}
				delete data.expression;
			}
			const atom: AtomRun = {
				atom: true,
				id: typeof rec.id === 'string' && rec.id ? rec.id : nextId('a'),
				type,
				...(Object.keys(data).length ? { data } : {})
			};
			runs.push(atom);
		} else if (typeof rec.text === 'string') {
			const marks = normalizeV9Marks(rec.marks);
			const textRun: TextRun = marks ? { text: rec.text, marks } : { text: rec.text };
			runs.push(textRun);
		}
	}
	return runs;
}

function plainTextOfRaw(raw: Record<string, unknown>): string {
	const list = Array.isArray(raw.runs) ? raw.runs : Array.isArray(raw.content) ? raw.content : [];
	let out = '';
	for (const item of list) {
		if (item && typeof item === 'object' && typeof (item as { text?: unknown }).text === 'string') {
			out += (item as { text: string }).text;
		}
	}
	return out;
}

/** Convert a v8 `JSONBlock` or v9 `BlockSpec` into canonical v9 `BlockSpec`. */
export function toV9Block(input: AnyBlock): BlockSpec {
	const raw = (input ?? {}) as Record<string, unknown>;
	const id = typeof raw.id === 'string' && raw.id ? raw.id : undefined;
	const rawType = typeof raw.type === 'string' && raw.type ? raw.type : 'paragraph';
	let type = V8_TO_V9_TYPE[rawType] ?? rawType;
	if (type === 'codeLine') type = 'paragraph';

	const data: Record<string, unknown> =
		raw.data && typeof raw.data === 'object' ? { ...(raw.data as Record<string, unknown>) } : {};

	if (rawType === 'toggle-heading') {
		data.open = Boolean(data.open);
		delete data.level;
	}
	if (type === 'heading') {
		data.level = headingLevelOf(data.level);
	}
	if (type === 'equation' && 'expression' in data) {
		if (typeof data.tex !== 'string' && typeof data.expression === 'string') {
			data.tex = data.expression;
		}
		delete data.expression;
	}

	const rawChildren = Array.isArray(raw.children) ? (raw.children as AnyBlock[]) : [];

	// Flatten v8 `code` -> `codeLine[]` into a single v9 `code` island block.
	if (type === 'code' && rawChildren.some((c) => (c as { type?: unknown })?.type === 'codeLine')) {
		const parts: string[] = [];
		const ownText = plainTextOfRaw(raw);
		if (ownText) parts.push(ownText);
		const otherChildren: BlockSpec[] = [];
		for (const child of rawChildren) {
			if ((child as { type?: unknown })?.type === 'codeLine') {
				parts.push(plainTextOfRaw(child as Record<string, unknown>));
			} else {
				otherChildren.push(toV9Block(child));
			}
		}
		const joined = parts.join('\n');
		return {
			...(id ? { id } : {}),
			type: 'code',
			...(Object.keys(data).length ? { data } : {}),
			...(joined ? { runs: [{ text: joined }] } : {}),
			...(otherChildren.length ? { children: otherChildren } : {})
		};
	}

	// Normalize v8 `table` with object column descriptors `{ id, width }[]`.
	if (
		type === 'table' &&
		Array.isArray(data.columns) &&
		data.columns.some((col) => col !== null && typeof col === 'object')
	) {
		const widths: number[] = [];
		let hasWidth = false;
		for (const col of data.columns as Record<string, unknown>[]) {
			const w = col && typeof col === 'object' ? Number(col.width) : NaN;
			if (Number.isFinite(w) && w > 0) {
				hasWidth = true;
				widths.push(Math.max(60, Math.round(w)));
			} else {
				widths.push(120);
			}
		}
		if (hasWidth) data.columns = widths;
		else delete data.columns;
	}

	if (type === 'columns' && rawChildren.length > 0 && data.count !== rawChildren.length) {
		data.count = rawChildren.length;
	}
	if (type === 'column' && 'weight' in data) {
		const w = Number(data.weight);
		if (data.width === undefined && Number.isFinite(w) && w > 0) data.width = w;
		delete data.weight;
	}

	const runs = extractV9Runs(raw);
	const children = rawChildren.map((child) => {
		const converted = toV9Block(child);
		if (converted.type === 'tableCell' && converted.data && 'column' in converted.data) {
			const nextData = { ...converted.data };
			delete nextData.column;
			const rest: Record<string, unknown> = { ...converted };
			delete rest.data;
			return (Object.keys(nextData).length ? { ...rest, data: nextData } : rest) as BlockSpec;
		}
		return converted;
	});

	return {
		...(id ? { id } : {}),
		type,
		...(Object.keys(data).length ? { data } : {}),
		...(runs.length ? { runs } : {}),
		...(children.length ? { children } : {})
	};
}

/** Convert a v8 `JSONDoc` or v9 `JsonDoc` into canonical v9 `JsonDoc`. */
export function toV9Doc(input: AnyDoc | null | undefined): JsonDoc {
	if (!input || typeof input !== 'object') return { children: [] };
	const children = Array.isArray(input.children) ? input.children.map(toV9Block) : [];
	const data =
		'data' in input && input.data && typeof input.data === 'object'
			? { ...(input.data as Record<string, unknown>) }
			: undefined;
	return {
		...(data && Object.keys(data).length ? { data } : {}),
		children
	};
}

function toLegacyMarks(marks: Marks | undefined): JSONText['marks'] | undefined {
	if (!marks) return undefined;
	const out: Record<string, unknown> = {};
	for (const [key, value] of Object.entries(marks)) {
		if (value === undefined || value === null || value === false) continue;
		if (key === 'textColor') {
			out.color = value;
		} else if (key === 'link' && typeof value === 'string') {
			out.link = { href: value };
		} else {
			out[key] = value;
		}
	}
	return Object.keys(out).length ? (out as JSONText['marks']) : undefined;
}

/** Convert a canonical v9 `BlockSpec` into the `JSONBlock` shape expected by `edytor/export` and `versionDiff`. */
export function toLegacyBlock(spec: BlockSpec): JSONBlock {
	const type = V9_TO_LEGACY_TYPE[spec.type] ?? spec.type;
	const data: Record<string, unknown> = spec.data ? { ...spec.data } : {};

	if (type === 'heading') {
		data.level = `h${headingLevelOf(data.level)}`;
	}
	if (type === 'equation' && typeof data.tex === 'string') {
		data.expression = data.tex;
		delete data.tex;
	}
	if (type === 'code') {
		const rawText = blockText(spec);
		const lines = rawText.split('\n');
		return {
			...(spec.id ? { id: spec.id } : {}),
			type: 'code',
			...(Object.keys(data).length ? { data: data as JSONBlock['data'] } : {}),
			children: lines.map((line) => ({
				type: 'codeLine',
				content: line ? [{ text: line }] : []
			}))
		};
	}

	const content: (JSONText | JSONInlineBlock)[] | undefined = spec.runs?.length
		? spec.runs.map((run): JSONText | JSONInlineBlock => {
				if ('atom' in run) {
					const atomType = run.type === 'equation' ? 'inlineEquation' : run.type;
					const atomData: Record<string, unknown> = run.data ? { ...run.data } : {};
					if (atomType === 'inlineEquation' && typeof atomData.tex === 'string') {
						atomData.expression = atomData.tex;
						delete atomData.tex;
					}
					return {
						id: run.id,
						type: atomType,
						...(Object.keys(atomData).length ? { data: atomData as JSONInlineBlock['data'] } : {})
					};
				}
				const marks = toLegacyMarks(run.marks);
				return marks ? { text: run.text, marks } : { text: run.text };
			})
		: undefined;

	return {
		...(spec.id ? { id: spec.id } : {}),
		type,
		...(Object.keys(data).length ? { data: data as JSONBlock['data'] } : {}),
		...(content ? { content } : {}),
		...(spec.children?.length ? { children: spec.children.map(toLegacyBlock) } : {})
	};
}

/** Convert a canonical v9 `JsonDoc` into the `JSONDoc` shape expected by `edytor/export` and `versionDiff`. */
export function toLegacyDoc(doc: JsonDoc): JSONDoc {
	return {
		...(doc.data ? { data: doc.data as JSONDoc['data'] } : {}),
		children: doc.children.map(toLegacyBlock)
	};
}
