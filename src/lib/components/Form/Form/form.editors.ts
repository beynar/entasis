import { BROWSER } from 'esm-env';
import { LazyModule } from '$lib/utils/lazyModule.svelte.js';
import { JsonEditorBody, RichTextInputEditor } from '#form-editors';
import type { FormInputs } from './form.js';

/**
 * The editors of the `rich-text` and `json` inputs. Together they weigh as much as a third of a
 * form, and few forms have one: a page fetches them with the first form that does.
 */
export const richTextEditor = /* @__PURE__ */ new LazyModule(() =>
	import('../../RichTextInput/RichTextInputEditor.svelte').then((module) => module.default)
);
export const jsonEditor = /* @__PURE__ */ new LazyModule(() =>
	import('../JsonEditor/JsonEditorBody.svelte').then((module) => module.default)
);

// The server has them from the start and draws them with the form. `#form-editors` (`imports` in
// package.json) gives a browser `null` for each: behind a test of `BROWSER`, an import of theirs
// stays in what every page loads with some versions of the bundlers.
richTextEditor.current = RichTextInputEditor;
jsonEditor.current = JsonEditorBody;

const editors = { 'rich-text': richTextEditor, json: jsonEditor };

/** Starts fetching the editors a form has, its hidden fields included: they may show any time. */
export const fetchFormEditors = (inputs: FormInputs): void => {
	if (!BROWSER) return;
	for (const input of Object.values(inputs)) {
		if (input.type === 'group') fetchFormEditors(input.inputs as FormInputs);
		// A failure is told where the editor shows, with a way to try again.
		else if (input.type === 'rich-text' || input.type === 'json')
			editors[input.type].load().catch(() => {});
	}
};
