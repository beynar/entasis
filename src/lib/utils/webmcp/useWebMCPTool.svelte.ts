import { registerWebMCPTool, type WebMCPToolHandle } from './webmcp.registry.js';
import type { WebMCPRegisterOptions, WebMCPTool } from './webmcp.types.js';

export function useWebMCPTool<Input = Record<string, unknown>>(
	tool: () => WebMCPTool<Input> | null | false | undefined,
	options: WebMCPRegisterOptions = {}
): void {
	let handle: WebMCPToolHandle | null = null;
	$effect(() => {
		const cur = tool();
		if (!cur) {
			handle?.remove();
			handle = null;
		} else if (handle) {
			handle.update(cur);
		} else {
			handle = registerWebMCPTool(cur, options);
		}
	});
	$effect(() => () => {
		handle?.remove();
		handle = null;
	});
}
