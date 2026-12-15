// How ResourceList appears to AI agents under `<Theme webmcp>`:
// - `read_resource_list`: reads sections, visible items, selection state, and available actions.
// - `select_resource_list_items`: selects, deselects, toggles, replaces, selects all, or clears selection.
// - `activate_resource_list_item`: activates a row or runs one of its row actions.
// - `toggle_resource_list_section`: expands or collapses a collapsible section.
// - `run_resource_list_section_action`: runs a section-level action.
// - `run_resource_list_bulk_action`: runs a bulk action over the currently selected items.
import { tick } from 'svelte';
import { actAsAgent } from '$lib/utils/webmcp/webmcp.agent.js';
import { isAgentOff, readableText } from '$lib/utils/webmcp/webmcp.dom.js';
import { watchWebMCPTool, type WebMCPExpose } from '$lib/utils/webmcp/webmcp.exposure.svelte.js';
import { exposureOf, toolOptions, toolText } from '$lib/utils/webmcp/webmcp.registry.js';
import type { WebMCPToolProp } from '$lib/utils/webmcp/webmcp.types.js';
import type { ResourceListSelectionMode } from './resourceList.props.js';

export type ResourceListToolAction = {
	readonly id: string;
	readonly label: string;
	readonly disabled: boolean;
};

export type ResourceListToolItem = {
	readonly id: string;
	readonly label: string;
	readonly description?: string;
	readonly meta?: string;
	readonly status?: string;
	readonly disabled: boolean;
	readonly selected: boolean;
	readonly active: boolean;
	readonly href?: string;
	readonly actions: readonly ResourceListToolAction[];
};

export type ResourceListToolSection = {
	readonly id: string;
	readonly label: string;
	readonly description?: string;
	readonly hasHeader: boolean;
	readonly collapsible: boolean;
	readonly collapsed: boolean;
	readonly count: number;
	readonly displayCount?: number | string;
	readonly items: readonly ResourceListToolItem[];
	readonly actions: readonly ResourceListToolAction[];
};

export type ResourceListToolSource = {
	readonly tool: WebMCPToolProp | undefined;
	readonly root: HTMLElement | null;
	readonly label: string;
	readonly selectionMode: ResourceListSelectionMode;
	readonly disabled: boolean;
	readonly loading: boolean;
	readonly activeId: string | null;
	readonly selectedIds: readonly string[];
	readonly existingSelectedIds: readonly string[];
	readonly hasCustomItemSnippet: boolean;
	readonly hasCustomSectionHeaderSnippet: boolean;
	readonly hasLeadingSnippet: boolean;
	readonly hasTrailingSnippet: boolean;
	readonly showSectionCounts: boolean;
	readonly sections: readonly ResourceListToolSection[];
	readonly visibleIds: readonly string[];
	readonly bulkActions: readonly ResourceListToolAction[];
	readonly canActivate: boolean;
	readonly getOptionNode: (id: string) => HTMLElement | undefined;
	readonly getSectionHeaderNode: (sectionId: string) => HTMLElement | undefined;
	readonly replaceSelection: (ids: readonly string[]) => boolean;
	readonly addSelection: (ids: readonly string[]) => boolean;
	readonly removeSelection: (ids: readonly string[]) => boolean;
	readonly toggle: (id: string) => boolean;
	readonly selectAll: () => boolean;
	readonly clearSelection: () => boolean;
	readonly toggleSection: (sectionId: string) => boolean;
	readonly activate: (id: string) => boolean;
	readonly runRowAction: (id: string, actionId: string) => boolean;
	readonly runSectionAction: (sectionId: string, actionId: string) => boolean;
	readonly runBulkAction: (actionId: string) => boolean;
};

const MAX_ITEMS = 200;

const visibleEntriesOf = (source: ResourceListToolSource): ResourceListToolItem[] => {
	const out: ResourceListToolItem[] = [];
	for (const section of source.sections) {
		if (section.collapsed) continue;
		for (const item of section.items) {
			const node = source.getOptionNode(item.id);
			if (node && isAgentOff(node)) continue;
			out.push(item);
		}
	}
	return out;
};

const findCollapsedSectionForItem = (
	source: ResourceListToolSource,
	id: string
): ResourceListToolSection | undefined =>
	source.sections.find(
		(section) => section.collapsed && section.items.some((item) => item.id === id)
	);

const collapsedSectionHint = (source: ResourceListToolSource): string => {
	const collapsed = source.sections.filter((s) => s.hasHeader && s.collapsible && s.collapsed);
	if (collapsed.length === 0) return '';
	return ` Collapsed sections: ${sampleIds(collapsed.map((s) => s.id))} (use toggle_resource_list_section to expand).`;
};

const sampleIds = (ids: readonly string[], limit = 12): string => {
	if (ids.length === 0) return 'none';
	const shown = ids
		.slice(0, limit)
		.map((id) => `"${id}"`)
		.join(', ');
	return ids.length > limit ? `${shown}, … (${ids.length} total)` : shown;
};

export const expose: WebMCPExpose<ResourceListToolSource> = (source, config) => {
	const opts = () => toolOptions(source.tool);
	const exposure = () => ({
		exposedTo: exposureOf(source.tool, config),
		modal: config.surface
	});
	const title = () => toolText(source.label) || 'Resource list';

	const canExpose = () => Boolean(source.root && !isAgentOff(source.root));

	const stopRead = watchWebMCPTool(() => {
		if (!canExpose()) return null;
		return {
			name: opts().name ?? 'read_resource_list',
			title: opts().title ?? `Read ${title()}`,
			description:
				opts().description ??
				`Read the sections, visible items, selection state, and available actions of "${title()}".`,
			annotations: { readOnlyHint: true, untrustedContentHint: true },
			inputSchema: {
				type: 'object',
				properties: {
					sectionId: {
						type: 'string',
						description: 'Optional section id to narrow the items returned.'
					}
				}
			},
			execute: async (input: Record<string, unknown>) => {
				if (source.loading) {
					return {
						status: 'done',
						loading: true,
						selectionMode: source.selectionMode,
						selectedIds: [...source.existingSelectedIds],
						sections: [],
						items: []
					};
				}

				const sectionFilter = typeof input.sectionId === 'string' ? input.sectionId : undefined;
				if (sectionFilter) {
					const found = source.sections.find((s) => s.hasHeader && s.id === sectionFilter);
					if (!found) {
						const known = source.sections.filter((s) => s.hasHeader).map((s) => s.id);
						return {
							status: 'invalid',
							message: `No section "${sectionFilter}". Available sections: ${sampleIds(known)}.`
						};
					}
				}

				const allVisible: Array<ResourceListToolItem & { sectionId?: string }> = [];
				for (const section of source.sections) {
					if (sectionFilter && section.id !== sectionFilter) continue;
					if (section.collapsed) continue;
					for (const item of section.items) {
						const node = source.getOptionNode(item.id);
						if (node && isAgentOff(node)) continue;
						allVisible.push({
							...item,
							...(section.hasHeader ? { sectionId: section.id } : {})
						});
					}
				}

				const omitted = Math.max(0, allVisible.length - MAX_ITEMS);
				const sliced = allVisible.slice(0, MAX_ITEMS).map((item) => {
					const node = source.getOptionNode(item.id);
					if (source.hasCustomItemSnippet) {
						const shown = node ? readableText(node) : item.label;
						return {
							id: item.id,
							label: shown || item.label,
							...(item.sectionId ? { sectionId: item.sectionId } : {}),
							...(item.selected ? { selected: true } : {}),
							...(item.active ? { active: true } : {}),
							...(item.disabled ? { disabled: true } : {}),
							...(item.href ? { href: item.href } : {}),
							...(item.actions.length
								? {
										actions: item.actions.map((a) => ({
											id: a.id,
											label: a.label,
											...(a.disabled ? { disabled: true } : {})
										}))
									}
								: {})
						};
					}
					const mediaEl =
						source.hasLeadingSnippet && node
							? node.querySelector<HTMLElement>('[data-slot="resource-list-media"]')
							: null;
					const leadingText = mediaEl ? readableText(mediaEl) : '';
					const trailingEl =
						source.hasTrailingSnippet && node
							? node.querySelector<HTMLElement>('[data-slot="resource-list-trailing"]')
							: null;
					const trailingText = trailingEl ? readableText(trailingEl) : '';
					return {
						id: item.id,
						label: item.label,
						...(item.sectionId ? { sectionId: item.sectionId } : {}),
						...(item.description ? { description: item.description } : {}),
						...(item.meta ? { meta: item.meta } : {}),
						...(item.status ? { status: item.status } : {}),
						...(leadingText ? { leading: leadingText } : {}),
						...(trailingText ? { trailing: trailingText } : {}),
						...(item.selected ? { selected: true } : {}),
						...(item.active ? { active: true } : {}),
						...(item.disabled ? { disabled: true } : {}),
						...(item.href ? { href: item.href } : {}),
						...(item.actions.length
							? {
									actions: item.actions.map((a) => ({
										id: a.id,
										label: a.label,
										...(a.disabled ? { disabled: true } : {})
									}))
								}
							: {})
					};
				});

				return {
					status: 'done',
					loading: false,
					disabled: source.disabled,
					selectionMode: source.selectionMode,
					activeId: source.activeId,
					selectedIds: [...source.existingSelectedIds],
					sections: source.sections
						.filter((s) => s.hasHeader)
						.map((s) => {
							const headerNode = source.hasCustomSectionHeaderSnippet
								? source.getSectionHeaderNode(s.id)
								: undefined;
							const rowHeaderEl = headerNode?.querySelector<HTMLElement>('[role="rowheader"]');
							const headerLabel = (rowHeaderEl ? readableText(rowHeaderEl) : '') || s.label;
							return {
								id: s.id,
								label: headerLabel,
								...(s.description && !source.hasCustomSectionHeaderSnippet
									? { description: s.description }
									: {}),
								count: source.showSectionCounts ? (s.displayCount ?? s.count) : s.count,
								collapsible: s.collapsible,
								collapsed: s.collapsed,
								...(s.actions.length
									? {
											actions: s.actions.map((a) => ({
												id: a.id,
												label: a.label,
												...(a.disabled ? { disabled: true } : {})
											}))
										}
									: {})
							};
						}),
					totalVisible: allVisible.length,
					items: sliced,
					...(source.selectionMode === 'multiple' && source.bulkActions.length
						? {
								bulkActions: source.bulkActions.map((a) => ({
									id: a.id,
									label: a.label,
									...(a.disabled ? { disabled: true } : {})
								}))
							}
						: {}),
					...(omitted > 0
						? {
								omitted,
								message: `Showing the first ${MAX_ITEMS} of ${allVisible.length} visible items (${omitted} omitted). Pass sectionId to inspect a specific section.`
							}
						: {})
				};
			}
		};
	}, exposure);

	const stopSelect = watchWebMCPTool(() => {
		if (!canExpose() || source.selectionMode === 'none' || source.disabled || source.loading) {
			return null;
		}
		return {
			name: 'select_resource_list_items',
			title: `Select items in ${title()}`,
			description: `Change the selection of "${title()}" (${source.selectionMode} selection mode).`,
			annotations: {
				...(opts().consequential ? { consequentialHint: true } : {})
			},
			inputSchema: {
				type: 'object',
				properties: {
					action: {
						type: 'string',
						enum:
							source.selectionMode === 'multiple'
								? ['select', 'deselect', 'toggle', 'set', 'select_all', 'clear']
								: ['select', 'deselect', 'toggle', 'set', 'clear']
					},
					ids: {
						type: 'array',
						items: { type: 'string' },
						description: 'Item IDs to act on (required for select, deselect, toggle, set).'
					}
				},
				required: ['action']
			},
			execute: async (input: Record<string, unknown>) => {
				if (source.loading) {
					return { status: 'refused', message: `"${title()}" is currently loading.` };
				}
				if (source.disabled) {
					return { status: 'refused', message: `"${title()}" is disabled.` };
				}
				if (source.selectionMode === 'none') {
					return { status: 'refused', message: `"${title()}" does not support selection.` };
				}
				const action = typeof input.action === 'string' ? input.action : '';
				const validActions =
					source.selectionMode === 'multiple'
						? ['select', 'deselect', 'toggle', 'set', 'select_all', 'clear']
						: ['select', 'deselect', 'toggle', 'set', 'clear'];
				if (!validActions.includes(action)) {
					return {
						status: 'invalid',
						message: `Unknown action "${action}". Accepted actions: ${validActions.join(', ')}.`
					};
				}

				if (action === 'clear') {
					actAsAgent(() => source.clearSelection());
					await tick();
					return { status: 'done', selectedIds: [...source.selectedIds] };
				}
				if (action === 'select_all') {
					actAsAgent(() => source.selectAll());
					await tick();
					return { status: 'done', selectedIds: [...source.selectedIds] };
				}

				const rawIds = Array.isArray(input.ids)
					? input.ids.filter((v): v is string => typeof v === 'string')
					: [];
				const visible = visibleEntriesOf(source);
				const enabledIds = visible.filter((item) => !item.disabled).map((item) => item.id);
				if (rawIds.length === 0 && action !== 'set') {
					return {
						status: 'invalid',
						message: `Provide at least one item id in "ids". Available visible ids: ${sampleIds(enabledIds)}.${collapsedSectionHint(source)}`
					};
				}
				if (source.selectionMode === 'single' && rawIds.length > 1) {
					return {
						status: 'invalid',
						message: `"${title()}" uses single selection; pass at most one id.`
					};
				}

				const byId = new Map(visible.map((item) => [item.id, item]));

				for (const id of rawIds) {
					const found = byId.get(id);
					if (!found) {
						const collapsedSec = findCollapsedSectionForItem(source, id);
						if (collapsedSec) {
							return {
								status: 'refused',
								message: `Item "${id}" is inside collapsed section "${collapsedSec.id}". Expand it first with toggle_resource_list_section.`
							};
						}
						return {
							status: 'invalid',
							message: `No visible item "${id}". Available visible ids: ${sampleIds(enabledIds)}.${collapsedSectionHint(source)}`
						};
					}
					if (found.disabled) {
						return {
							status: 'refused',
							message: `Item "${id}" is disabled and cannot be selected. Selectable ids: ${sampleIds(enabledIds)}.`
						};
					}
				}

				actAsAgent(() => {
					if (action === 'set') {
						source.replaceSelection(rawIds);
					} else if (action === 'select') {
						source.addSelection(rawIds);
					} else if (action === 'deselect') {
						source.removeSelection(rawIds);
					} else if (action === 'toggle') {
						for (const id of rawIds) source.toggle(id);
					}
				});
				await tick();
				return { status: 'done', selectedIds: [...source.selectedIds] };
			}
		};
	}, exposure);

	const stopActivate = watchWebMCPTool(() => {
		if (!canExpose() || !source.canActivate || source.disabled || source.loading) return null;
		return {
			name: 'activate_resource_list_item',
			title: `Act on an item in ${title()}`,
			description: `Activate a visible item in "${title()}" or run one of its row actions by actionId.`,
			annotations: {
				...(opts().consequential ? { consequentialHint: true } : {})
			},
			inputSchema: {
				type: 'object',
				properties: {
					id: { type: 'string', description: 'The item id from read_resource_list.' },
					actionId: {
						type: 'string',
						description: 'Optional row action id to invoke instead of activating the row.'
					}
				},
				required: ['id']
			},
			execute: async (input: Record<string, unknown>) => {
				if (source.loading) {
					return { status: 'refused', message: `"${title()}" is currently loading.` };
				}
				if (source.disabled) {
					return { status: 'refused', message: `"${title()}" is disabled.` };
				}
				const id = typeof input.id === 'string' ? input.id : '';
				const visible = visibleEntriesOf(source);
				const enabledIds = visible.filter((item) => !item.disabled).map((item) => item.id);
				const item = visible.find((candidate) => candidate.id === id);
				if (!item) {
					const collapsedSec = findCollapsedSectionForItem(source, id);
					if (collapsedSec) {
						return {
							status: 'refused',
							message: `Item "${id}" is inside collapsed section "${collapsedSec.id}". Expand it first with toggle_resource_list_section.`
						};
					}
					return {
						status: 'invalid',
						message: `No visible item "${id}". Available visible ids: ${sampleIds(enabledIds)}.${collapsedSectionHint(source)}`
					};
				}
				if (item.disabled) {
					return {
						status: 'refused',
						message: `Item "${id}" is disabled. Available ids: ${sampleIds(enabledIds)}.`
					};
				}

				const actionId = typeof input.actionId === 'string' ? input.actionId : undefined;
				if (actionId) {
					const action = item.actions.find((a) => a.id === actionId);
					if (!action) {
						const names = item.actions.map((a) => a.id);
						return {
							status: 'invalid',
							message: `Item "${id}" has no action "${actionId}". Available actions: ${sampleIds(names)}.`
						};
					}
					if (action.disabled) {
						return {
							status: 'refused',
							message: `Action "${actionId}" on item "${id}" is disabled.`
						};
					}
					const ranAction = actAsAgent(() => source.runRowAction(id, actionId));
					if (!ranAction) {
						return {
							status: 'refused',
							message: `Action "${actionId}" on item "${id}" could not be run.`
						};
					}
					await tick();
					return { status: 'done', id, actionId };
				}

				const ran = actAsAgent(() => source.activate(id));
				if (!ran) {
					const actionNames = item.actions.filter((a) => !a.disabled).map((a) => a.id);
					return {
						status: 'refused',
						message: actionNames.length
							? `Item "${id}" has no row activation handler or link. Pass actionId (${sampleIds(actionNames)}) to run a row action.`
							: `Item "${id}" cannot be activated.`
					};
				}
				await tick();
				return { status: 'done', id };
			}
		};
	}, exposure);

	const stopToggleSection = watchWebMCPTool(() => {
		const hasCollapsible = source.sections.some((s) => s.hasHeader && s.collapsible);
		if (!canExpose() || source.disabled || source.loading || !hasCollapsible) return null;
		return {
			name: 'toggle_resource_list_section',
			title: `Expand or collapse a section in ${title()}`,
			description: `Expand or collapse a collapsible section of "${title()}".`,
			inputSchema: {
				type: 'object',
				properties: {
					sectionId: { type: 'string', description: 'The section id from read_resource_list.' },
					collapsed: {
						type: 'boolean',
						description: 'Optional desired collapsed state; toggles when omitted.'
					}
				},
				required: ['sectionId']
			},
			execute: async (input: Record<string, unknown>) => {
				if (source.loading) {
					return { status: 'refused', message: `"${title()}" is currently loading.` };
				}
				if (source.disabled) {
					return { status: 'refused', message: `"${title()}" is disabled.` };
				}
				const sectionId = typeof input.sectionId === 'string' ? input.sectionId : '';
				const collapsibleIds = source.sections
					.filter((s) => s.hasHeader && s.collapsible)
					.map((s) => s.id);
				const section = source.sections.find((s) => s.hasHeader && s.id === sectionId);
				if (!section) {
					return {
						status: 'invalid',
						message: `No section "${sectionId}". Collapsible sections: ${sampleIds(collapsibleIds)}.`
					};
				}
				if (!section.collapsible) {
					return {
						status: 'refused',
						message: `Section "${sectionId}" is not collapsible. Collapsible sections: ${sampleIds(collapsibleIds)}.`
					};
				}
				const desired = typeof input.collapsed === 'boolean' ? input.collapsed : !section.collapsed;
				if (desired !== section.collapsed) {
					const ran = actAsAgent(() => source.toggleSection(sectionId));
					if (!ran) {
						return {
							status: 'refused',
							message: `Section "${sectionId}" could not be toggled.`
						};
					}
					await tick();
				}
				const updated = source.sections.find((s) => s.id === sectionId);
				return { status: 'done', sectionId, collapsed: updated?.collapsed ?? desired };
			}
		};
	}, exposure);

	const stopSectionAction = watchWebMCPTool(() => {
		const hasSectionActions = source.sections.some((s) => s.hasHeader && s.actions.length > 0);
		if (!canExpose() || source.disabled || source.loading || !hasSectionActions) return null;
		return {
			name: 'run_resource_list_section_action',
			title: `Run a section action in ${title()}`,
			description: `Invoke a section-level action in "${title()}".`,
			annotations: { consequentialHint: true },
			inputSchema: {
				type: 'object',
				properties: {
					sectionId: { type: 'string', description: 'The section id from read_resource_list.' },
					actionId: {
						type: 'string',
						description: 'The section action id from read_resource_list.'
					}
				},
				required: ['sectionId', 'actionId']
			},
			execute: async (input: Record<string, unknown>) => {
				if (source.loading) {
					return { status: 'refused', message: `"${title()}" is currently loading.` };
				}
				if (source.disabled) {
					return { status: 'refused', message: `"${title()}" is disabled.` };
				}
				const sectionId = typeof input.sectionId === 'string' ? input.sectionId : '';
				const actionId = typeof input.actionId === 'string' ? input.actionId : '';
				const sectionsWithActions = source.sections.filter(
					(s) => s.hasHeader && s.actions.length > 0
				);
				const section = sectionsWithActions.find((s) => s.id === sectionId);
				if (!section) {
					return {
						status: 'invalid',
						message: `Section "${sectionId}" has no actions. Sections with actions: ${sampleIds(sectionsWithActions.map((s) => s.id))}.`
					};
				}
				const action = section.actions.find((a) => a.id === actionId);
				if (!action) {
					return {
						status: 'invalid',
						message: `Section "${sectionId}" has no action "${actionId}". Available actions: ${sampleIds(section.actions.map((a) => a.id))}.`
					};
				}
				if (action.disabled) {
					return {
						status: 'refused',
						message: `Action "${actionId}" on section "${sectionId}" is disabled.`
					};
				}
				const ran = actAsAgent(() => source.runSectionAction(sectionId, actionId));
				if (!ran) {
					return {
						status: 'refused',
						message: `Action "${actionId}" on section "${sectionId}" could not be run.`
					};
				}
				await tick();
				return { status: 'done', sectionId, actionId };
			}
		};
	}, exposure);

	const stopBulk = watchWebMCPTool(() => {
		if (
			!canExpose() ||
			source.selectionMode !== 'multiple' ||
			source.disabled ||
			source.loading ||
			source.bulkActions.length === 0
		)
			return null;
		return {
			name: 'run_resource_list_bulk_action',
			title: `Run bulk action in ${title()}`,
			description: `Run a bulk action over the currently selected items of "${title()}".`,
			annotations: { consequentialHint: true },
			inputSchema: {
				type: 'object',
				properties: {
					actionId: {
						type: 'string',
						description: 'The bulk action id from read_resource_list.'
					}
				},
				required: ['actionId']
			},
			execute: async (input: Record<string, unknown>) => {
				if (source.loading) {
					return { status: 'refused', message: `"${title()}" is currently loading.` };
				}
				if (source.disabled) {
					return { status: 'refused', message: `"${title()}" is disabled.` };
				}
				if (source.existingSelectedIds.length === 0) {
					return {
						status: 'refused',
						message:
							'No items are currently selected. Select items first with select_resource_list_items.'
					};
				}
				const actionId = typeof input.actionId === 'string' ? input.actionId : '';
				const action = source.bulkActions.find((a) => a.id === actionId);
				if (!action) {
					return {
						status: 'invalid',
						message: `No bulk action "${actionId}". Available bulk actions: ${sampleIds(source.bulkActions.map((a) => a.id))}.`
					};
				}
				if (action.disabled) {
					return { status: 'refused', message: `Bulk action "${actionId}" is disabled.` };
				}
				const ids = [...source.existingSelectedIds];
				const ran = actAsAgent(() => source.runBulkAction(actionId));
				if (!ran) {
					return {
						status: 'refused',
						message: `Bulk action "${actionId}" could not be run.`
					};
				}
				await tick();
				return { status: 'done', actionId, ids };
			}
		};
	}, exposure);

	return () => {
		stopRead();
		stopSelect();
		stopActivate();
		stopToggleSection();
		stopSectionAction();
		stopBulk();
	};
};
