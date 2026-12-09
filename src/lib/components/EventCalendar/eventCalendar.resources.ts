import { FlatHierarchyError, buildFlatHierarchy } from '$lib/scheduling/flatHierarchy.js';
import { admitBizHours, type AdmittedBizHours } from './eventCalendar.date.js';
import { EventCalendarError, fail } from './eventCalendar.error.js';
import type { DayBucket } from './eventCalendar.items.js';
import type * as C from './eventCalendar.types.js';

export type ResModel<R extends object> = ReturnType<typeof createEventCalendarResourceModel<R>>;

const invRes = (msg: string, details?: Record<string, unknown>) =>
	fail('invalid-resource', msg, details);

type ResNode = {
	id: string;
	parentId?: string;
	depth: number;
	isLeaf: boolean;
	leafStart: number;
	leafSpan: number;
};

export function createEventCalendarResourceModel<R extends object>(
	resources: readonly C.EventCalendarResource<R>[]
) {
	if (!Array.isArray(resources)) invRes('resources must be an array.');
	const admitted = new Map<
		string,
		{ resource: C.EventCalendarResource<R>; bh: readonly AdmittedBizHours[] | null }
	>();
	let structure: { nodes: ResNode[]; leaves: ResNode[]; maxDepth: number } = {
		nodes: [],
		leaves: [],
		maxDepth: 0
	};
	if (resources.length) {
		for (const r of resources) {
			if (
				!r ||
				typeof r !== 'object' ||
				typeof r.id !== 'string' ||
				!r.id ||
				typeof r.title !== 'string'
			)
				invRes('Invalid resource.');
			if (admitted.has(r.id)) invRes(`Duplicate resource id: ${r.id}.`);
			let bh: readonly AdmittedBizHours[] | null = null;
			if (r.businessHours !== undefined) {
				if (!Array.isArray(r.businessHours)) invRes(`Resource ${r.id} has invalid businessHours.`);
				try {
					bh = admitBizHours(r.businessHours, false, false);
				} catch (e) {
					if (!(e instanceof EventCalendarError)) throw e;
					invRes(`Resource ${r.id} has invalid businessHours.`);
				}
			}
			admitted.set(r.id, { resource: r, bh });
		}
		try {
			const h = buildFlatHierarchy(resources);
			const nodes: ResNode[] = h.nodes.map(
				({ id, parentId, depth, isLeaf, leafStart, leafSpan }) => ({
					id,
					...(parentId === null ? {} : { parentId }),
					depth,
					isLeaf,
					leafStart,
					leafSpan
				})
			);
			structure = {
				nodes,
				leaves: h.leaves.map((l) => nodes[l.preorderIndex] ?? invRes('Incomplete hierarchy.')),
				maxDepth: h.maxDepth
			};
		} catch (e) {
			if (!(e instanceof FlatHierarchyError)) throw e;
			invRes(
				e.code === 'cycle' ? 'Resource cycle.' : `Invalid parent for ${e.details.id}.`,
				e.details
			);
		}
	}
	const leafIds = new Set(structure.leaves.map((l) => l.id));
	const resOf = (id?: string) => (id && leafIds.has(id) ? admitted.get(id) : undefined);
	const getRes = (id: string) => admitted.get(id)?.resource ?? null;
	const un = {
		resourceId: undefined as string | undefined,
		resource: null as C.EventCalendarResource<R> | null,
		depth: 0,
		isUnassigned: true
	};
	return {
		structure,
		columns: [
			...structure.leaves.map((l) => ({
				key: `resource:${l.id}`,
				resourceId: l.id as string | undefined,
				resource: getRes(l.id),
				depth: l.depth,
				isUnassigned: false
			})),
			{ key: 'resource:unassigned', ...un }
		],
		headerCells: [
			...structure.nodes.map((n) => ({
				key: `resource-header:${n.id}`,
				resourceId: n.id as string | undefined,
				resource: getRes(n.id),
				depth: n.depth,
				isLeaf: n.isLeaf,
				isUnassigned: false,
				columnStart: n.leafStart,
				columnSpan: n.leafSpan,
				rowSpan: n.isLeaf ? structure.maxDepth - n.depth + 1 : 1
			})),
			{
				key: 'resource-header:unassigned',
				...un,
				isLeaf: true,
				columnStart: structure.leaves.length,
				columnSpan: 1,
				rowSpan: structure.maxDepth + 1
			}
		],
		leafIds,
		resolveLeaf: (id?: string) => resOf(id)?.resource ?? null,
		resolveLeafId: (id?: string) => (id && leafIds.has(id) ? id : undefined),
		resolveItemLeafIds: (item: Pick<C.EventCalendarItem<object>, 'resourceId' | 'resourceIds'>) =>
			leafIds.size ? getResIds(item).filter((id) => leafIds.has(id)) : [],
		getBusinessHours: (id?: string) => resOf(id)?.bh ?? null,
		isReadOnly: (id?: string) => Boolean(resOf(id)?.resource.readOnly)
	};
}

export function filterBucketByRes<T extends object>(
	b: Pick<DayBucket<T>, 'allDay' | 'timed'> | undefined,
	m: ResModel<object>,
	resId?: string
): Pick<DayBucket<T>, 'allDay' | 'timed'> | undefined {
	if (!b) return undefined;
	const keep = (s: DayBucket<T>['all'][number]) => {
		const ids = m.resolveItemLeafIds(s.occurrence.item);
		return resId === undefined ? !ids.length : ids.includes(resId);
	};
	return { allDay: b.allDay.filter(keep), timed: b.timed.filter(keep) };
}

export const getResIds = (it: { resourceId?: string; resourceIds?: readonly string[] }) =>
	it.resourceIds !== undefined
		? [...it.resourceIds]
		: it.resourceId === undefined
			? []
			: [it.resourceId];

export function setResIds<T extends object>(
	item: C.EventCalendarItem<T>,
	ids: readonly string[]
): C.EventCalendarItem<T> {
	const next = { ...item };
	delete next.resourceId;
	delete next.resourceIds;
	if (ids.length === 1) next.resourceId = ids[0];
	else if (ids.length > 1) next.resourceIds = [...ids];
	return next;
}

export function replaceRes<T extends object>(
	item: C.EventCalendarItem<T>,
	fromId?: string,
	toId?: string
) {
	const next = getResIds(item).filter((id) => id !== fromId);
	if (toId !== undefined && !next.includes(toId)) next.push(toId);
	return setResIds(item, next);
}
