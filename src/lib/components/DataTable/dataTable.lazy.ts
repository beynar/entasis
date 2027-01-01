import { LazyModule } from '$lib/utils/lazyModule.svelte.js';

/**
 * The fields of a table (their date picker, their select) come with the first cell being edited or
 * the first filter shown, and early when the browser is idle and a column has one: a table that is
 * only read starts without them.
 */
export const dataTableEditor = /* @__PURE__ */ new LazyModule(
	() => import('./DataTableEditor.svelte')
);
export const dataTableFilter = /* @__PURE__ */ new LazyModule(
	() => import('./DataTableFilter.svelte')
);
