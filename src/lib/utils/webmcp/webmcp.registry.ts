import { DEV } from 'esm-env';
import { getContext, setContext } from 'svelte';
import { actAsAgent } from './webmcp.agent.js';
import type {
	ModelContextLike,
	WebMCPOptions,
	WebMCPRegisterOptions,
	WebMCPTool,
	WebMCPToolOptions,
	WebMCPToolProp
} from './webmcp.types.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyTool = WebMCPTool<any>;

type Entry = {
	tool: AnyTool;
	options: WebMCPRegisterOptions;
	surface: unknown;
	name: string;
	signature: string | null;
	controller: AbortController | null;
};

export type WebMCPToolHandle = {
	update: (tool: AnyTool, options?: Pick<WebMCPRegisterOptions, 'exposedTo'>) => void;
	remove: () => void;
};

const MAX_NAME_LENGTH = 128;
const entries = new Set<Entry>();
const surfaces = new Map<unknown, number>();
let flushScheduled = false;

const topSurface = () => [...surfaces.keys()].at(-1);
const isReachable = ({ surface }: Entry) =>
	surface === undefined ? surfaces.size === 0 : surface === topSurface();

const retainSurface = (s: unknown) => surfaces.set(s, (surfaces.get(s) ?? 0) + 1);
const releaseSurface = (s: unknown) => {
	const n = (surfaces.get(s) ?? 0) - 1;
	if (n > 0) surfaces.set(s, n);
	else surfaces.delete(s);
};

export function getModelContext(): ModelContextLike | null {
	if (typeof document === 'undefined') return null;
	for (const host of [document, navigator] as unknown as { modelContext?: ModelContextLike }[]) {
		if (typeof host.modelContext?.registerTool === 'function') return host.modelContext;
	}
	return null;
}

export const toolText = (slot: unknown): string =>
	typeof slot === 'string' ? slot.replace(/\s+/g, ' ').trim().slice(0, 200) : '';

export const webmcpSupported = (): boolean => getModelContext() !== null;

export function toToolName(text: string | undefined): string | undefined {
	return (
		text
			?.normalize('NFKD')
			.replace(/\p{M}/gu, '')
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, '_')
			.replace(/^_+|_+$/g, '')
			.slice(0, 120) || undefined
	);
}

const uniqueName = (requested: string, surface: unknown): string => {
	const base = requested.replace(/[^A-Za-z0-9_.-]/g, '_').slice(0, MAX_NAME_LENGTH) || 'tool';
	if (DEV && base !== requested) {
		console.warn(`[WebMCP] The tool name "${requested}" is not valid; using "${base}".`);
	}
	const taken = new Set([...entries].filter((e) => e.surface === surface).map((e) => e.name));
	if (!taken.has(base)) return base;
	for (let n = 2; ; n++) {
		const suffix = `_${n}`;
		const name = `${base.slice(0, MAX_NAME_LENGTH - suffix.length)}${suffix}`;
		if (!taken.has(name)) return name;
	}
};

const signatureOf = ({ tool, options, name }: Entry) =>
	JSON.stringify([
		name,
		tool.title,
		tool.description,
		tool.inputSchema,
		tool.annotations,
		options.exposedTo
	]);

function unregister(context: ModelContextLike, entry: Entry) {
	entry.controller?.abort();
	entry.controller = entry.signature = null;
	try {
		context.unregisterTool?.(entry.name);
	} catch {
		// Older Chrome throws for unknown names; signal already removed it.
	}
}

function register(context: ModelContextLike, entry: Entry) {
	const controller = new AbortController();
	const { tool, options } = entry;
	const report = (error: unknown) => {
		if (entry.controller === controller) entry.controller = entry.signature = null;
		if (DEV) console.warn(`[WebMCP] Could not register the tool "${entry.name}".`, error);
	};
	entry.controller = controller;
	entry.signature = signatureOf(entry);
	try {
		const result = context.registerTool(
			{
				name: entry.name,
				...(tool.title ? { title: tool.title } : {}),
				description: tool.description,
				inputSchema: tool.inputSchema ?? { type: 'object', properties: {} },
				...(tool.annotations ? { annotations: tool.annotations } : {}),
				execute: (input: unknown, runOptions?: { signal?: AbortSignal }) =>
					actAsAgent(() => entry.tool.execute(input ?? {}, runOptions ?? {}))
			},
			{ signal: controller.signal, ...(options.exposedTo ? { exposedTo: options.exposedTo } : {}) }
		);
		void Promise.resolve(result).catch(report);
	} catch (error) {
		report(error);
	}
}

function flush() {
	flushScheduled = false;
	const context = getModelContext();
	if (!context) return;
	const list = [...entries];
	for (const e of list) {
		if (e.controller && (!isReachable(e) || e.signature !== signatureOf(e))) unregister(context, e);
	}
	for (const e of list) if (isReachable(e) && !e.controller) register(context, e);
}

const scheduleFlush = () => {
	if (flushScheduled) return;
	flushScheduled = true;
	queueMicrotask(flush);
};

export function registerWebMCPTool(
	tool: AnyTool,
	options: WebMCPRegisterOptions = {}
): WebMCPToolHandle {
	const entry: Entry = {
		tool,
		options,
		surface: typeof options.modal === 'string' ? options.modal : undefined,
		name: '',
		signature: null,
		controller: null
	};
	if (options.modal === true) {
		entry.surface = entry;
		retainSurface(entry);
	}
	entry.name = uniqueName(tool.name, entry.surface);
	let baseName = tool.name;
	entries.add(entry);
	scheduleFlush();

	return {
		update(nextTool, nextOptions) {
			if (!entries.has(entry)) return;
			entry.tool = nextTool;
			if (nextOptions) entry.options = { ...entry.options, ...nextOptions };
			if (nextTool.name !== baseName) {
				baseName = nextTool.name;
				entries.delete(entry);
				const ctx = getModelContext();
				if (ctx && entry.controller) unregister(ctx, entry);
				entry.name = uniqueName(nextTool.name, entry.surface);
				entries.add(entry);
			}
			scheduleFlush();
		},
		remove() {
			if (!entries.delete(entry)) return;
			if (entry.options.modal === true) releaseSurface(entry);
			const ctx = getModelContext();
			if (ctx && entry.controller) unregister(ctx, entry);
			scheduleFlush();
		}
	};
}

export function holdWebMCPSurface(id: string): () => void {
	retainSurface(id);
	scheduleFlush();
	return () => {
		releaseSurface(id);
		scheduleFlush();
	};
}

export type WebMCPConfig = {
	readonly options: WebMCPOptions | null;
	readonly surface: string | undefined;
};

const SURFACE_CONTEXT = Symbol('webmcp-surface');

export function provideWebMCPSurface(surface: () => string | undefined): void {
	const parent = getContext<(() => string | undefined) | undefined>(SURFACE_CONTEXT);
	setContext(SURFACE_CONTEXT, () => surface() ?? parent?.());
}

const NO_WEBMCP_CONFIG: WebMCPConfig = Object.freeze({ options: null, surface: undefined });
const EMPTY_WEBMCP_OPTIONS: WebMCPOptions = Object.freeze({});
const themeWebMCPConfigCache = new WeakMap<object, WebMCPConfig>();

/** True when no `<Theme>` ancestor exists, so `config.options` is permanently `null`. */
export const isStaticOffWebMCP = (config: WebMCPConfig): boolean => config === NO_WEBMCP_CONFIG;

const normalizeOptions = (webmcp: boolean | WebMCPOptions | undefined): WebMCPOptions | null =>
	!webmcp ? null : webmcp === true ? EMPTY_WEBMCP_OPTIONS : webmcp;

export function useWebMCPConfig(): WebMCPConfig {
	const theme = getContext<{ webmcp?: boolean | WebMCPOptions } | undefined>('entasisTheme');
	const surface = getContext<(() => string | undefined) | undefined>(SURFACE_CONTEXT);
	if (!theme && !surface) return NO_WEBMCP_CONFIG;
	if (theme && !surface) {
		let cached = themeWebMCPConfigCache.get(theme);
		if (!cached) {
			cached = {
				get options() {
					return normalizeOptions(theme.webmcp);
				},
				surface: undefined
			};
			themeWebMCPConfigCache.set(theme, cached);
		}
		return cached;
	}
	return {
		get options() {
			return normalizeOptions(theme?.webmcp);
		},
		get surface() {
			return surface?.();
		}
	};
}

export function startExposure<Module>(
	load: () => Promise<Module>,
	start: (module: Module) => () => void
): () => void {
	let stop: (() => void) | undefined;
	let stopped = false;
	void load().then((m) => {
		if (!stopped) stop = start(m);
	});
	return () => {
		stopped = true;
		stop?.();
	};
}

export const toolOptions = (tool: WebMCPToolProp | undefined): WebMCPToolOptions =>
	typeof tool === 'object' ? tool : {};

export const exposureOf = (
	tool: WebMCPToolProp | undefined,
	config: WebMCPConfig
): string[] | undefined => toolOptions(tool).exposedTo ?? config.options?.exposedTo;

export function toolValue(value: unknown): unknown {
	if (value == null || typeof value === 'function' || typeof value === 'symbol') return null;
	if (value instanceof Date) return value.toISOString();
	if (typeof value === 'bigint') return value.toString();
	return value;
}
