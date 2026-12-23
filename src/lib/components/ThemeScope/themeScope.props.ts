import type { Snippet } from 'svelte';
import type { WithAttachments } from '$lib/types/props.js';
import type { Density } from '$lib/types/theme.js';
import type { ThemeRadius } from '$lib/tailwind/scales.js';
import type { LayoutRootAttributes } from '../Layout/layoutAttributes.js';
import type { StackElement } from '../Stack/stack.props.js';

export type ThemeScopeProps = WithAttachments<
	LayoutRootAttributes & {
		/**
		 * Corner radius of everything inside, with the steps of the theme's `radius` token, or a
		 * number that multiplies them. Left out, corners stay those of the page.
		 */
		radius?: ThemeRadius;
		/**
		 * Density of the components inside that set none themselves. Left out, it stays that of
		 * the page.
		 */
		density?: Density;
		/** Element rendered around the content. @default 'div' */
		as?: StackElement;
		/** Bindable reference to the root element. */
		ref?: HTMLElement | null;
		/** Additional classes for the root element. */
		class?: string;
		/** The part of the page the scope covers. */
		children: Snippet;
	}
>;
