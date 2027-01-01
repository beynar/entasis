import '@testing-library/jest-dom/vitest';
import { configure } from '@testing-library/svelte';
import { afterEach, vi } from 'vitest';
import { installJsdomStubs, resetJsdomStubs } from './src/lib/testing/jsdom.test-helper.js';

// What a press opens is fetched then, once per test file: on a busy machine that takes longer than
// the second `waitFor` and `findBy…` wait by default.
configure({ asyncUtilTimeout: 4000 });

// required for svelte5 + jsdom as jsdom does not support matchMedia
Object.defineProperty(window, 'matchMedia', {
	writable: true,
	enumerable: true,
	value: vi.fn().mockImplementation((query) => ({
		matches: false,
		media: query,
		onChange: null,
		addEventListener: vi.fn(),
		removeEventListener: vi.fn(),
		dispatchEvent: vi.fn()
	}))
});

// jsdom lacks these observers; components (ScrollArea, DocumentViewer) construct them on mount.
class MockObserver {
	observe() {}
	unobserve() {}
	disconnect() {}
	takeRecords() {
		return [];
	}
}
for (const name of ['IntersectionObserver', 'ResizeObserver'] as const) {
	if (!(name in window)) {
		Object.defineProperty(window, name, { writable: true, value: MockObserver });
	}
}

// jsdom lacks the Web Animations API; Svelte 5 drives CSS transitions (e.g. the
// Popover open/close) via element.animate(), so stub it or those transitions
// throw an unhandled "element.animate is not a function" that fails `vitest run`.
// The stub finishes on the next macrotask so a closing overlay with a real duration still
// leaves the DOM (Svelte waits for `finished` / `onfinish` before removing the node).
if (!('animate' in Element.prototype)) {
	Object.defineProperty(Element.prototype, 'animate', {
		writable: true,
		value: () => {
			const animation = {
				cancel() {},
				finish() {},
				play() {},
				pause() {},
				finished: Promise.resolve(),
				onfinish: null as null | (() => void),
				oncancel: null as null | (() => void)
			};
			setTimeout(() => animation.onfinish?.(), 0);
			return animation;
		}
	});
}

// CloseWatcher, visualViewport and per-element rects (every element reports one 1×1 client rect
// unless a test mocks it, so tabbability checks behave like a real browser). Tests drive them
// through the controls in src/lib/testing/jsdom.test-helper.ts; they reset after every test.
installJsdomStubs();
afterEach(() => resetJsdomStubs());

// jsdom does not implement programmatic scrolling. `scrollIntoView` is on the list because
// roving focus (useNavigation) calls it on every move, so any test that opens a menu or a
// listbox would otherwise fail on an unhandled rejection rather than on its own assertion.
for (const name of ['scrollTo', 'scrollBy', 'scrollIntoView'] as const) {
	if (!(name in Element.prototype)) {
		Object.defineProperty(Element.prototype, name, { writable: true, value: () => {} });
	}
}

// add more mocks here if you need them
