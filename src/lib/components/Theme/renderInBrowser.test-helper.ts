import { render } from 'vitest-browser-svelte';
import type { Component, ComponentProps } from 'svelte';
import ThemeProviderHarness from './ThemeProviderHarness.test.svelte';

// Match renderInTheme for the browser runner, including components with required props.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function renderInBrowser<C extends Component<any, any, any>>(
	component: C,
	props: ComponentProps<C>
) {
	const ComponentUnderTest = component as unknown as Component<Record<string, unknown>>;
	const view = await render(ThemeProviderHarness, {
		props: { component: ComponentUnderTest, ...props }
	});
	return {
		...view,
		rerender: (next: ComponentProps<C>) => view.rerender({ component: ComponentUnderTest, ...next })
	};
}
