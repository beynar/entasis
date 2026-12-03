import {
	alignMeta,
	backdropDims,
	backdropLeverMeta,
	backdropRules,
	booleanValues,
	densityMeta,
	headlineMeta,
	toneMeta
} from '../../engine/levers.js';
import type { SectionType } from '../../engine/types.js';

export const codeTabs: SectionType = {
	id: 'code-tabs',
	category: 'code-example',
	title: 'Code tabs',
	description:
		'One API call in a highlighted code frame: language tabs, protocol tabs or both, in a plain bar or an editor window, with a copy button and the response under it, stacked under the heading or beside it.',
	file: 'code-example/CodeTabs.svelte',
	dims: {
		layout: ['split', 'stacked'],
		tabs: ['language', 'protocol', 'both'],
		chrome: ['window', 'plain'],
		copy: [true, false],
		response: [false, true],
		textCols: [5, 6],
		side: ['end', 'start'],
		align: ['start', 'center'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: { split: 'Split', stacked: 'Stacked' },
			hint: 'Split: the heading, points and actions beside the code. Stacked: the code under the heading, the points in a row below.'
		},
		tabs: {
			label: 'Tabs',
			values: { language: 'Languages', protocol: 'Protocols', both: 'Both' },
			hint: 'Both: a protocol switch above language tabs.'
		},
		chrome: {
			label: 'Chrome',
			values: { window: 'Window', plain: 'Plain' },
			hint: 'Window: an editor title bar with the file name and line numbers.'
		},
		copy: { label: 'Copy button', values: booleanValues },
		response: {
			label: 'Response',
			values: booleanValues,
			hint: 'The JSON the call returns, or the payload a webhook delivers.'
		},
		textCols: { label: 'Text columns', hint: 'Split only: the span of the copy column.' },
		side: {
			label: 'Code side',
			values: { start: 'Start', end: 'End' },
			hint: 'Split only.'
		},
		align: alignMeta,
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	rules: [
		{
			id: 'stacked-no-columns',
			text: 'Stacked code runs under the heading: it has no text span or side (canonical: 5, End)',
			test: (p) => p.layout !== 'stacked' || (p.textCols === 5 && p.side === 'end')
		},
		{
			id: 'split-start',
			text: 'A copy column beside code reads flush start (canonical)',
			test: (p) => p.layout !== 'split' || p.align === 'start'
		},
		{
			id: 'split-narrow-both',
			text: 'A protocol switch over language tabs needs the wider code column: 5 text columns',
			test: (p) => p.layout !== 'split' || p.tabs !== 'both' || p.textCols === 5
		},
		...backdropRules
	]
};

export const codeExplorer: SectionType = {
	id: 'code-explorer',
	category: 'code-example',
	title: 'Code explorer',
	description:
		'Pick a file in a project tree, an operation in an accordion, or a mode on a switch, and see its code, with the output it prints when run.',
	file: 'code-example/CodeExplorer.svelte',
	dims: {
		layout: ['tree', 'accordion', 'modes'],
		preview: ['code', 'output'],
		items: [4, 3],
		lines: [true, false],
		header: ['top', 'side'],
		cards: ['outline', 'ghost', 'soft', 'solid'],
		align: ['start', 'center'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: { tree: 'File tree', accordion: 'Accordion', modes: 'Modes' },
			hint: 'File tree: files beside the open one. Accordion: one operation open at a time. Modes: a switch over one code frame.'
		},
		preview: {
			label: 'Preview',
			values: { code: 'Code', output: 'Code and output' },
			hint: 'Output adds the terminal lines the code prints when run.'
		},
		items: { label: 'Items', hint: 'Files, operations or modes.' },
		lines: { label: 'Line numbers', values: booleanValues },
		header: {
			label: 'Heading',
			values: { top: 'Above', side: 'Beside' },
			hint: 'Beside: the heading holds still at the start while the explorer runs beside it.'
		},
		cards: {
			label: 'Cards',
			values: { ghost: 'None', outline: 'Outline', soft: 'Soft', solid: 'Solid' },
			hint: 'The Card the explorer sits in; an accordion takes the matching variant.'
		},
		align: alignMeta,
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	rules: [
		{
			id: 'tree-above',
			text: 'A file tree needs the full width beside its code: the heading sits above it',
			test: (p) => p.layout !== 'tree' || p.header === 'top'
		},
		{
			id: 'side-start',
			text: 'A heading held beside the explorer reads flush start (canonical)',
			test: (p) => p.header !== 'side' || p.align === 'start'
		},
		{
			id: 'tree-start',
			text: 'A file tree reads from the start edge: its heading is flush start',
			test: (p) => p.layout !== 'tree' || p.align === 'start'
		},
		{
			id: 'accordion-variants',
			text: 'An accordion draws rows, outlines or cards: no soft variant',
			test: (p) => p.layout !== 'accordion' || p.cards !== 'soft'
		},
		{
			id: 'side-headline',
			text: 'A heading held in four columns beside the explorer stays at H3',
			test: (p) => p.header !== 'side' || p.headline === 'h3'
		},
		{
			id: 'tint-cards',
			text: 'Outlines, soft fills and row rules vanish on a tint band: solid cards on tint',
			test: (p) => p.tone !== 'tint' || p.cards === 'solid'
		},
		{
			id: 'muted-soft',
			text: 'A soft card on a muted band is two greys apart: outline or solid cards on muted',
			test: (p) => p.tone !== 'muted' || p.cards !== 'soft'
		},
		...backdropRules
	]
};

export const sectionTypes = [codeTabs, codeExplorer];
