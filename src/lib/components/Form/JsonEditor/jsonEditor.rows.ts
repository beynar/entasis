import {
	canAddProperty,
	schemaObject,
	type JsonSchema,
	type JsonValue
} from './jsonEditor.schema.js';

/** A line of the tree: a value, a value with a description under it, a button that adds one. */
type JsonRow = 'value' | 'described' | 'add';

/**
 * The lines a value takes in the tree when it first shows, to hold its place before the editor is
 * there. Close rather than exact: a description may wrap, and `$ref` is not followed.
 */
export const jsonRowsOf = (
	value: JsonValue | null | undefined,
	schema: JsonSchema | undefined,
	{ expandDepth, locked }: { expandDepth: number; locked: boolean }
): JsonRow[] => {
	const rows: JsonRow[] = [];
	const visit = (at: JsonValue | undefined, its: JsonSchema | undefined, depth: number) => {
		const flat = schemaObject(its);
		const isRoot = depth < 0;
		if (!isRoot) rows.push(flat.description ? 'described' : 'value');
		if (!isRoot && depth >= expandDepth) return;
		if (Array.isArray(at)) {
			const items = Array.isArray(flat.items) ? undefined : (flat.items as JsonSchema | undefined);
			// The rows of a list at the root leave room for their grip, one level in.
			for (const item of at) visit(item, items, isRoot ? 1 : depth + 1);
			if (!locked) rows.push('add');
		} else if ((at && typeof at === 'object') || (isRoot && (flat.properties || !its))) {
			const properties = flat.properties ?? {};
			const object = (at ?? {}) as Record<string, JsonValue>;
			for (const key of new Set([...Object.keys(properties), ...Object.keys(object)])) {
				visit(object[key], properties[key], depth + 1);
			}
			if (isRoot && !locked && canAddProperty(flat, object, !its)) rows.push('add');
		} else if (isRoot) rows.push('value');
	};
	visit(value ?? undefined, schema, -1);
	return rows;
};
