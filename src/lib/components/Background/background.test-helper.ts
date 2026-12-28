import { render } from 'svelte/server';
import type { ThemeDesignTokenMap } from '../Theme/theme.designTokens.js';
import Background from './Background.svelte';
import type { BackgroundProps } from './background.props.js';

/** The server's markup, below a Theme with these design tokens if there are any. */
export const renderBackground = (props: BackgroundProps, designTokens?: ThemeDesignTokenMap) =>
	render(Background, {
		props,
		context: designTokens && new Map([['entasisTheme', { designTokens }]])
	}).body;
