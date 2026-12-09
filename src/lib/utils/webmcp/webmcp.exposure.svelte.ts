import { BROWSER } from 'esm-env';
import {
	getModelContext,
	isStaticOffWebMCP,
	registerWebMCPTool,
	startExposure,
	useWebMCPConfig,
	type WebMCPConfig,
	type WebMCPToolHandle
} from './webmcp.registry.js';
import { isAgentOff } from './webmcp.dom.js';
import type { WebMCPRegisterOptions, WebMCPTool, WebMCPToolProp } from './webmcp.types.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyTool = WebMCPTool<any>;

export type WebMCPExpose<Source> = (source: Source, config: WebMCPConfig) => () => void;

export function useWebMCPExposure<Source extends object>(
	load: () => Promise<{ expose: WebMCPExpose<Source> }>,
	source: Source,
	enabled: () => boolean = () => true
): void {
	if (!BROWSER) return;
	const config = useWebMCPConfig();
	if (isStaticOffWebMCP(config)) return;
	// Boolean derived so a fresh inline `<Theme webmcp={{ ... }}>` object does not restart exposure.
	const enabledByTheme = $derived(Boolean(config.options));
	$effect(() => {
		if (!enabledByTheme || !getModelContext()) return;
		const active = $derived(
			enabled() &&
				(source as { readonly tool?: WebMCPToolProp }).tool !== false &&
				!isAgentOff((source as { readonly root?: Element | null }).root)
		);
		$effect(() => {
			if (!active) return;
			return startExposure(load, ({ expose }) => expose(source, config));
		});
	});
}

export const watchWebMCP = (run: () => void): (() => void) =>
	$effect.root(() => {
		$effect(run);
	});

export function watchWebMCPTool(
	build: () => AnyTool | null,
	options: () => WebMCPRegisterOptions
): () => void {
	let handle: WebMCPToolHandle | null = null;
	const stop = watchWebMCP(() => {
		const tool = build();
		const { exposedTo, modal } = options();
		if (!tool) {
			handle?.remove();
			handle = null;
		} else if (handle) {
			handle.update(tool, { exposedTo });
		} else {
			handle = registerWebMCPTool(tool, { exposedTo, modal });
		}
	});
	return () => {
		stop();
		handle?.remove();
		handle = null;
	};
}
