<!--
	A floating surface of the document editor (a menu, a bar, a panel, a card): an entasis Popover
	with no trigger, placed against an edytor controller's anchor, around the element the menu
	renders (the `children` snippet, spreading what it is handed). edytor's controllers own the keys, the focus, the ARIA and the dismissal (Escape, a
	press outside, a pick): the Popover is only the container, so it closes on nothing, moves no
	focus and locks nothing. Its panel stays in edytor's overlay host, in the browser's top layer
	(`topLayer`): edytor tells its chrome from the page by DOM containment in that overlay, and the
	panel keeps the editor's custom properties (its dark palette), direction and font.

	edytor mounts a menu only while it is open: the Popover plays its entrance as it mounts, and a
	copy of it plays its exit once edytor unmounts it (`leaveGhost`). Each frame it follows its
	anchor (the caret and the selection move without a scroll or a resize), and it hides while that
	anchor reads empty (the selection went elsewhere) unless the focus is in it.
-->
<script lang="ts">
	import { untrack, type Snippet } from 'svelte';
	import { createAttachmentKey, type Attachment } from 'svelte/attachments';
	import Popover from '../Popover/Popover.svelte';
	import { popoverInternals, type PopoverState } from '../Popover/popover.state.svelte.js';
	import type { PopoverApi } from '../Popover/popover.api.js';
	import type { PopoverPlacement } from '../Popover/popover.props.js';
	import { fso } from '$lib/transitions/transition.js';
	import {
		isEmptyBox,
		leaveGhost,
		steadyAnchor,
		type ChromeAnchor
	} from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';

	let {
		anchor,
		position = 'bottom-start',
		offset = 8,
		haspopup = 'menu',
		hideWithAnchor = true,
		children: body
	}: {
		/** What the panel is placed against (read on every placement). */
		anchor: () => ChromeAnchor | null | undefined;
		position?: PopoverPlacement;
		/** The gap from the anchor, in px. */
		offset?: number;
		/**
		 * The role edytor gives the list inside, if any: it makes the Popover's wrapper a plain
		 * element (not a `<dialog>`), and the element with that role is the one the Popover finds.
		 */
		haspopup?: 'menu' | 'listbox';
		/**
		 * Whether the panel hides while its anchor is scrolled out of view (`false`: it stays in
		 * the viewport, as the find bar stays over a long document).
		 */
		hideWithAnchor?: boolean;
		/**
		 * The surface's element, spreading what it is handed: its side and alignment
		 * (`data-side`, `data-align`) and the attachment that lets the panel know it.
		 */
		children: Snippet<[FloatingContent]>;
	} = $props();

	const ui = useDocumentEditorUi();
	const reference = steadyAnchor(() => anchor());
	const exit = fso();
	let popover: PopoverState | null = null;
	let element = $state<HTMLElement>();
	let hidden = $state(false);

	const remember = (api: PopoverApi) => (popover = popoverInternals(api));

	type FloatingContent = {
		'data-side'?: string;
		'data-align'?: string;
		[key: symbol]: Attachment<HTMLElement>;
	};
	const elementKey = createAttachmentKey();
	const own: Attachment<HTMLElement> = (node) => {
		element = node;
		return () => {
			if (element === node) element = undefined;
		};
	};
	/** What the surface's element spreads: where the panel sits, and the element's attachment. */
	const contentOf = (state: PopoverState): FloatingContent => ({
		'data-side': state.placement?.side,
		'data-align': state.placement ? (state.placement.align ?? 'center') : undefined,
		[elementKey]: own
	});

	// The anchor moves without a scroll or a resize (the caret, the selection, a growing equation):
	// placed again whenever its box changed, as floating-ui would on its own observers.
	$effect(() => {
		let seen = '';
		const follow = () => {
			const box = anchor()?.getBoundingClientRect();
			const empty = isEmptyBox(box);
			const hide = empty && !element?.contains(element.ownerDocument.activeElement);
			if (hide !== hidden) hidden = hide;
			const key = empty ? seen : `${box!.x} ${box!.y} ${box!.width} ${box!.height}`;
			if (key !== seen) {
				seen = key;
				const root = popover?.dialogElement;
				if (popover && root) void popover.place(root);
			}
			frame = requestAnimationFrame(follow);
		};
		let frame = requestAnimationFrame(follow);
		return () => cancelAnimationFrame(frame);
	});

	/** On the Popover's wrapper: unmounted while open (edytor closed the menu), its copy leaves. */
	const leave = (root: HTMLElement) => {
		const parent = root.parentNode;
		return () => {
			const state = popover;
			if (!state || !untrack(() => state.isOpen)) return;
			leaveGhost(
				root,
				parent,
				untrack(() => state.computedTransition.out),
				exit
			);
		};
	};

	// Popover's own panel classes come first: the surface (the theme's slot) styles the panel, its
	// padding and width are the content's. Hidden by the Popover while the anchor is scrolled away.
	const panelClass = $derived(
		[
			'w-auto max-w-none p-0',
			ui.classes.surface({ size: ui.size }),
			hideWithAnchor ? 'data-[anchor-hidden]:invisible' : '',
			hidden ? 'invisible' : ''
		].join(' ')
	);
</script>

<!-- `visible!`: a Popover hides its wrapper until the first placement lands (a few microtasks,
     before any paint), and nothing hidden can take focus; edytor focuses a menu's field as it
     mounts. The anchor-hidden state stays on the panel above. -->
<Popover
	arrow={false}
	open
	trigger={false}
	topLayer
	ref={reference}
	{position}
	{offset}
	{haspopup}
	size="small"
	openOnClick={false}
	closeOnEscape={false}
	closeOnClickOutside={false}
	closeOnFocusOut={false}
	focusOnOpen={false}
	focusOnClose={false}
	lockScroll={false}
	tabBridge={false}
	class={panelClass}
	theme={{ root: { base: 'visible!' } }}
	{@attach leave}
>
	{#snippet children(api)}
		{@render body(contentOf(remember(api)))}
	{/snippet}
</Popover>
