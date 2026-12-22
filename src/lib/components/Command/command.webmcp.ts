// How a Command appears to AI agents: its items, as options of `run_command`. A palette needs no
// opening; while a person has it open, only its items stay on offer.

import type { WebMCPChoice } from '$lib/utils/webmcp/webmcp.choices.js';
import { commandTool } from '$lib/utils/webmcp/webmcp.commands.js';
import { watchWebMCP, type WebMCPExpose } from '$lib/utils/webmcp/webmcp.exposure.svelte.js';
import { followLink, siteAddress } from '$lib/utils/webmcp/webmcp.navigation.js';
import { exposureOf, toolOptions } from '$lib/utils/webmcp/webmcp.registry.js';
import type { WebMCPToolProp } from '$lib/utils/webmcp/webmcp.types.js';
import type { CommandGroup, CommandItem } from './command.props.js';

export type CommandToolSource = {
	readonly tool: WebMCPToolProp | undefined;
	readonly groups: readonly CommandGroup[];
	readonly closed: boolean;
	readonly backLabel?: string;
	readonly back: () => void;
	readonly openPath: (path: string[]) => void;
	/** The palette's Dialog while it is open. */
	readonly surface: string | undefined;
	readonly select: (item: CommandItem) => void;
};

type Action = { item: CommandItem; label: string; parents: string[] };

function actions(groups: readonly CommandGroup[], descend: boolean) {
	const result: Action[] = [];
	function visit(groups: readonly CommandGroup[], prefix: string, parents: string[]) {
		for (const group of groups) {
			const context = prefix + (group.heading ? group.heading + ' > ' : '');
			for (const item of group.items) {
				if (item.disabled) continue;
				const label = context + item.label;
				if (descend && Array.isArray(item.children)) {
					visit(item.children, label + ' > ', [...parents, item.value]);
				} else result.push({ item, label, parents });
			}
		}
	}
	visit(groups, '', []);
	return result;
}

export const expose: WebMCPExpose<CommandToolSource> = (source, config) => {
	let choices: WebMCPChoice[] = [];
	const contribution = commandTool.contribute(() => choices);
	const stop = watchWebMCP(() => {
		const { consequential } = toolOptions(source.tool);
		const exposedTo = exposureOf(source.tool, config);
		const surface = source.surface ?? config.surface;
		const closed = source.closed;
		const entries = actions(source.groups, closed);
		// Values are unique within a page. A closed palette offers actions from many pages
		// together, so qualify their ids while preserving the original root command ids.
		const taken = new Set(
			entries.filter(({ parents }) => !parents.length).map(({ item }) => item.value)
		);
		const unique = (id: string) => {
			while (taken.has(id)) id = '/' + id;
			taken.add(id);
			return id;
		};
		choices = entries.map(({ item, label, parents }) => ({
			key: item,
			id: parents.length
				? unique([...parents, item.value].map(encodeURIComponent).join('/'))
				: item.value,
			label,
			description: item.description,
			consequential,
			exposedTo,
			surface,
			run: () => {
				// Listing a lazy branch never invokes its loader.
				if (closed && item.children) return source.openPath([...parents, item.value]);
				source.select(item);
				const to = !item.children && siteAddress(item.href);
				if (to) followLink(to);
			}
		}));
		if (source.backLabel)
			choices.unshift({
				key: source,
				id: unique('command-back'),
				label: source.backLabel,
				consequential: false,
				exposedTo,
				surface,
				run: source.back
			});
		contribution.refresh();
	});
	return () => {
		stop();
		contribution.remove();
	};
};
