import { LazyModule } from '$lib/utils/lazyModule.svelte.js';

/**
 * What only an open popover needs: placement, focus scope, safe area, Tab bridge, scroll lock. A
 * page of closed Selects and menus starts without it.
 */
export const popoverEngine = /* @__PURE__ */ new LazyModule(() => import('./popover.open.js'));
