import { DEV } from 'esm-env';
import {
	registerWebMCPTool,
	toolText,
	toToolName,
	type WebMCPToolHandle
} from './webmcp.registry.js';

export type WebMCPChoice = {
	key: unknown;
	label: string;
	description?: string;
	id?: string;
	consequential?: boolean;
	surface?: string;
	exposedTo?: string[];
	available?: () => boolean;
	node?: Node;
	context?: (peers: WebMCPChoice[]) => string;
	run: () => unknown;
};

export type WebMCPChoiceSource = { refresh: () => void; remove: () => void };

export type WebMCPChoiceToolOptions = {
	name: string;
	consequentialName: string;
	title: string;
	description: string;
	consequentialDescription: string;
	param: string;
	doneStatus: string;
	limit: number;
	beyondLimit?: string;
	read?: { name: string; consequentialName: string; title: string; description: string };
};

type Option = { id: string; choice: WebMCPChoice; rank?: string; context?: string | null };
type Group = {
	surface: string | undefined;
	consequential: boolean;
	exposedTo: string[] | undefined;
	choices: Option[];
	omitted: number;
};

const REFRESH_DELAY = 50;
const MAX_QUOTED_IDS = 30;

const quoteIds = (ids: string[]) =>
	ids.length > MAX_QUOTED_IDS
		? [...ids.slice(0, MAX_QUOTED_IDS), `…and ${ids.length - MAX_QUOTED_IDS} more`]
		: ids;

const titleOf = ({ label, description }: WebMCPChoice) =>
	[toolText(label), toolText(description)].filter(Boolean).join(': ');

const inDocumentOrder = (a: WebMCPChoice, b: WebMCPChoice) =>
	!a.node || !b.node
		? 0
		: a.node.compareDocumentPosition(b.node) & Node.DOCUMENT_POSITION_FOLLOWING
			? -1
			: 1;

export function createChoiceTool(options: WebMCPChoiceToolOptions) {
	const sources = new Set<() => WebMCPChoice[]>();
	const handles = new Map<string, WebMCPToolHandle>();
	const ids = new Map<() => WebMCPChoice[], Map<unknown, string>>();
	const reads = new Map<string, Map<unknown, string>>();
	const warned = new Set<string>();
	let timer: ReturnType<typeof setTimeout> | undefined;

	const idFor = (
		choice: WebMCPChoice,
		source: () => WebMCPChoice[],
		taken: Set<string>
	): string | null => {
		if (choice.id) return taken.has(choice.id) ? null : choice.id;
		let remembered = ids.get(source);
		if (!remembered) ids.set(source, (remembered = new Map()));
		const known = remembered.get(choice.key);
		if (known && !taken.has(known)) return known;
		const base = toToolName(choice.label) ?? 'option';
		let id = base;
		for (let n = 2; taken.has(id); n++) id = `${base}_${n}`;
		remembered.set(choice.key, id);
		return id;
	};

	const separateHomonyms = (entry: Group) => {
		const sameTitle = new Map<string, Option[]>();
		for (const opt of entry.choices) {
			const t = titleOf(opt.choice);
			(sameTitle.get(t) ?? sameTitle.set(t, []).get(t)!).push(opt);
		}
		for (const [title, same] of sameTitle) {
			if (same.length < 2) continue;
			const peers = same.map((o) => o.choice);
			const contexts = same.map(({ choice }) => toolText(choice.context?.(peers) ?? ''));
			same.forEach((opt, i) => {
				const ctx = contexts[i];
				opt.context = ctx && contexts.indexOf(ctx) === contexts.lastIndexOf(ctx) ? ctx : null;
			});
			if (DEV && same.some(({ context }) => !context) && !warned.has(title)) {
				warned.add(title);
				console.warn(
					`[WebMCP] Nothing tells apart the "${title}" options of ${options.name}. Give them a \`tool.description\`.`
				);
			}
			const kept = same.filter(({ context }) => context || !entry.consequential);
			kept.forEach((opt, i) => (opt.rank = `(${i + 1} of ${kept.length})`));
			entry.choices = entry.choices.filter((o) => !same.includes(o) || kept.includes(o));
		}
	};

	const group = () => {
		const groups = new Map<string, Group>();
		const choices = [...sources]
			.flatMap((source) => source().map((choice) => ({ choice, source })))
			.filter(({ choice }) => toolText(choice.label) !== '')
			.sort((a, b) => inDocumentOrder(a.choice, b.choice));
		if (DEV && choices.length > options.limit) {
			console.warn(
				`[WebMCP] ${choices.length} options for ${options.name}; agents see ${options.limit}.`
			);
		}
		for (const { choice, source } of choices) {
			const consequential = Boolean(choice.consequential);
			const key = `${choice.surface ?? ''}:${consequential}:${JSON.stringify(choice.exposedTo ?? null)}`;
			let entry = groups.get(key);
			if (!entry) {
				entry = {
					surface: choice.surface,
					consequential,
					exposedTo: choice.exposedTo,
					choices: [],
					omitted: 0
				};
				groups.set(key, entry);
			}
			// Each group has its own room: the page's buttons do not use up those of a dialog.
			if (entry.choices.length >= options.limit) {
				entry.omitted++;
				continue;
			}
			const id = idFor(choice, source, new Set(entry.choices.map((item) => item.id)));
			if (id) entry.choices.push({ id, choice });
		}
		for (const [key, entry] of groups) {
			if (options.read) separateHomonyms(entry);
			if (!entry.choices.length) groups.delete(key);
		}
		return groups;
	};

	const readName = (e: Group) =>
		e.consequential ? options.read?.consequentialName : options.read?.name;
	const mustBeRead = (e: Group) => e.choices.some(({ context }) => context);

	const buildTool = (key: string, entry: Group) => {
		const { param } = options;
		const description = [
			entry.consequential ? options.consequentialDescription : options.description,
			mustBeRead(entry) &&
				`Options numbered like "(2 of 3)" read the same: call ${readName(entry)} first to tell them apart.`,
			entry.omitted > 0 &&
				`${entry.omitted} more ${entry.omitted === 1 ? 'is' : 'are'} on the page but not listed, as the list holds only the first ${options.limit}.${options.beyondLimit ? ` ${options.beyondLimit}` : ''}`
		]
			.filter(Boolean)
			.join(' ');
		return {
			name: entry.consequential ? options.consequentialName : options.name,
			title: options.title,
			description,
			inputSchema: {
				type: 'object',
				properties: {
					[param]: {
						type: 'string',
						enum: entry.choices.map(({ id }) => id),
						oneOf: entry.choices.map(({ id, choice, rank }) => ({
							const: id,
							title: rank ? `${titleOf(choice)} ${rank}` : titleOf(choice)
						}))
					}
				},
				required: [param],
				additionalProperties: false
			},
			annotations: { consequentialHint: entry.consequential },
			execute: async (input: Record<string, unknown>) => {
				const fresh = group().get(key);
				const option = fresh?.choices.find(({ id }) => id === input[param]);
				const picked = option?.choice;
				const current = quoteIds(fresh?.choices.map(({ id }) => id) ?? []);
				if (!option || !fresh || !picked) {
					refresh();
					return {
						status: 'unavailable',
						[param]: input[param],
						message: `"${String(input[param])}" is not on the page any more: the list changed. Pick one of the current ids, which the tool now lists as well.`,
						current
					};
				}
				if (picked.available?.() === false) {
					refresh();
					return {
						status: 'unavailable',
						[param]: input[param],
						message: `"${titleOf(picked)}" cannot be used right now: it is disabled, hidden or covered by a dialog, as it would be for the user. Try again once the page allows it, or pick another id.`,
						current
					};
				}
				if (option.context && reads.get(key)?.get(picked.key) !== option.context) {
					return {
						status: 'read_first',
						message: `Several options read the same. Call ${readName(fresh)} and pick by what it says.`
					};
				}
				try {
					await picked.run();
				} catch {
					schedule();
					return {
						status: 'failed',
						[param]: input[param],
						message: `The app's own handler for "${titleOf(picked)}" failed, so the action may not have happened. Check the page before trying again, and tell the user if it keeps failing.`
					};
				}
				schedule();
				return { status: options.doneStatus, [param]: input[param] };
			}
		};
	};

	const buildReadTool = (key: string, entry: Group) => ({
		name: readName(entry) as string,
		title: options.read?.title,
		description: options.read?.description as string,
		inputSchema: { type: 'object', properties: {}, additionalProperties: false },
		annotations: { readOnlyHint: true, untrustedContentHint: true },
		execute: () => {
			const same = (group().get(key)?.choices ?? []).filter(({ rank }) => rank);
			reads.set(key, new Map(same.flatMap((o) => (o.context ? [[o.choice.key, o.context]] : []))));
			return {
				options: same.map((o) => ({
					[options.param]: o.id,
					label: titleOf(o.choice),
					context: o.context
				}))
			};
		}
	});

	const refresh = () => {
		clearTimeout(timer);
		const groups = group();
		const wanted = new Set<string>();
		const place = (key: string, tool: Parameters<typeof registerWebMCPTool>[0], entry: Group) => {
			wanted.add(key);
			const handle = handles.get(key);
			if (handle) handle.update(tool, { exposedTo: entry.exposedTo });
			else
				handles.set(
					key,
					registerWebMCPTool(tool, { exposedTo: entry.exposedTo, modal: entry.surface })
				);
		};
		for (const [key, entry] of groups) {
			place(key, buildTool(key, entry), entry);
			if (mustBeRead(entry)) place(`${key}:read`, buildReadTool(key, entry), entry);
		}
		for (const [key, handle] of handles) {
			if (wanted.has(key)) continue;
			handle.remove();
			handles.delete(key);
			reads.delete(key);
		}
	};

	const schedule = () => {
		clearTimeout(timer);
		timer = setTimeout(refresh, REFRESH_DELAY);
	};

	return {
		contribute(source: () => WebMCPChoice[]): WebMCPChoiceSource {
			sources.add(source);
			schedule();
			return {
				refresh: schedule,
				remove() {
					sources.delete(source);
					ids.delete(source);
					schedule();
				}
			};
		}
	};
}
