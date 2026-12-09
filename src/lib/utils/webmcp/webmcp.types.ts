export type WebMCPJsonSchema = Record<string, unknown>;

export type WebMCPToolAnnotations = {
	readOnlyHint?: boolean;
	consequentialHint?: boolean;
	untrustedContentHint?: boolean;
	debugging?: boolean;
};

export type WebMCPTool<Input = Record<string, unknown>> = {
	name: string;
	title?: string;
	description: string;
	inputSchema?: WebMCPJsonSchema;
	annotations?: WebMCPToolAnnotations;
	execute: (input: Input, options: { signal?: AbortSignal }) => unknown;
};

export type WebMCPRegisterOptions = {
	exposedTo?: string[];
	modal?: boolean | string;
};

export type WebMCPOptions = Pick<WebMCPRegisterOptions, 'exposedTo'>;

export type WebMCPToolOptions = {
	name?: string;
	title?: string;
	description?: string;
	consequential?: boolean;
	exposedTo?: string[];
};

export type WebMCPToolProp = boolean | WebMCPToolOptions;

export type ModelContextLike = {
	registerTool: (
		tool: Record<string, unknown>,
		options?: { signal?: AbortSignal; exposedTo?: string[] }
	) => unknown;
	unregisterTool?: (name: string) => void;
};
