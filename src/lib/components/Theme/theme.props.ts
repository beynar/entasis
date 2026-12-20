import type { Snippet } from 'svelte';
import type { SvelteThemeProps } from 'svelte-themes';
import type { PopoverProps } from '../Popover/popover.props.js';
import type { SpinnerVariant } from '../Spinner/spinner.props.js';
import type { ThemeState } from './theme.state.svelte.js';
import type { ThemeTransitionInput } from './themeTransition.js';
import type { ThemeDesignTokenMap } from './theme.designTokens.js';
import type { WebMCPOptions } from '$lib/utils/webmcp/webmcp.types.js';
import type { DeepPartial, MotionTokens } from '$lib/tailwind/scales.js';
import type { ThemeClassGroups } from '$lib/utils/cva/merge.js';
import type { ComponentThemeRegistry } from '$lib/utils/cva/theme.js';

export type ThemeProps<T extends readonly string[] = readonly string[]> = Omit<
	SvelteThemeProps<T>,
	'children' | 'enableSystem' | 'enableColorScheme' | 'disableTransitionOnChange'
> & {
	/** App content. The snippet receives the shared ThemeState instance. */
	children: Snippet<[ThemeState]>;
	/**
	 * Follows `prefers-color-scheme` and appends `'system'` to `themes`.
	 * Maps to svelte-themes' `enableSystem`. @default true
	 */
	systemTheme?: boolean;
	/**
	 * Writes the resolved scheme to the document `color-scheme` so built-in browser UI
	 * (inputs, scrollbars) matches. Maps to svelte-themes' `enableColorScheme`. @default true
	 */
	syncColorScheme?: boolean;
	/**
	 * Keeps CSS transitions running while the theme changes. Set false to suppress them for
	 * the swap. Maps to svelte-themes' `disableTransitionOnChange`. @default true
	 */
	transitionOnChange?: boolean;
	/** Global default animation for loading indicators. */
	spinnerVariant?: SpinnerVariant;
	/**
	 * Defaults for anchored popups. Set `arrow` to `'triangle'`, `'rounded'`, `'tail'` or
	 * `false`. A local `arrow` takes precedence. Omit to keep each component's own default.
	 */
	popover?: Pick<PopoverProps, 'arrow'>;
	/** Runtime design tokens keyed by logical theme name. */
	designTokens?: ThemeDesignTokenMap<T>;
	/**
	 * View transition used when ThemeState.theme changes: a variation name, or
	 * `{ type, duration, easing }` to tune its timing (duration in ms). Omit for an instant change.
	 */
	transition?: ThemeTransitionInput;
	/**
	 * Forces reduced motion on (`true`) or off (`false`) for every entasis animation.
	 * Omit to follow the user's OS reduced-motion setting.
	 */
	reduceMotion?: boolean;
	/**
	 * Global motion scale: `duration` steps in ms (`instant` … `slower`) and `easing`
	 * roles (`standard`, `enter`, `exit`, `emphasized`). Retunes every component preset
	 * that resolves its tokens through the Theme; omitted tokens keep their default.
	 */
	motion?: DeepPartial<MotionTokens>;
	/**
	 * App-wide component theme defaults, keyed by theme name (`dialog`, `button`, ...).
	 * Each entry takes the same slots as the component's `theme` prop, motion included.
	 * A `set<Component>Theme` call or an instance `theme` prop still wins.
	 */
	components?: ComponentThemeRegistry;
	/** Application utility names by merge group, e.g. `{px:['page-gutter'], p:['page-padding']}`. */
	classGroups?: ThemeClassGroups;
	/**
	 * Content-Security-Policy nonce. Applied to every `<script>` and `<style>` the Theme and the
	 * components below it inject (the theme and viewport boot scripts, design-token CSS, and the
	 * CDN loaders of PhoneInput, Map and Mermaid). Generate one per request in `hooks.server`,
	 * pass it through `locals` and layout data, and send the Content-Security-Policy header with
	 * that same nonce yourself (`kit.csp` generates its own and cannot take this one).
	 */
	nonce?: string;
	/**
	 * Exposes the interface to AI agents running in the browser, through WebMCP. Off by default.
	 * Forms, buttons, menus, links, tables and the other components that act or show data become
	 * tools, with names and descriptions from their existing props. The agent acts as a user
	 * would: a Form goes through the same validation and the same `onSubmit`, and passwords can
	 * be filled in but are never sent back. Does nothing where the browser has no WebMCP.
	 * Experimental: the WebMCP API is still changing. See `entasis/webmcp`.
	 */
	webmcp?: boolean | WebMCPOptions;
	/**
	 * Where portaled panels (dialogs, popovers, menus, tooltips, the floating-window layer) are
	 * mounted. Defaults to `document.body`, or to the shadow root when the Theme renders inside
	 * one. Pass an element, or a function for a container that does not exist yet at render time:
	 * a function over `$state` (`() => host`) moves the panels in when the container appears, a
	 * function over a plain variable is read when each panel mounts.
	 */
	portalContainer?: HTMLElement | ShadowRoot | (() => HTMLElement | ShadowRoot | null | undefined);
};
