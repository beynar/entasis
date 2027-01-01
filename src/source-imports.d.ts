// The `#` imports: one module for a browser, another for the server. `imports` in package.json sends
// them to the built package, `sourceImports` in vite.config.ts to the source (`*.server.ts` and
// `*.browser.ts`).
declare module '#form-editors' {
	export const RichTextInputEditor:
		typeof import('$lib/components/RichTextInput/RichTextInputEditor.svelte').default | null;
	export const JsonEditorBody:
		typeof import('$lib/components/Form/JsonEditor/JsonEditorBody.svelte').default | null;
}

declare module '#color-names' {
	export const parseColorName:
		((name: string) => import('$lib/components/Form/ColorPicker/parseColor.js').Rgb | null) | null;
}
