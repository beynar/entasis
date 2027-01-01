<!--
	All-in-one Entasis chrome for edytor v9, adapted from edytor's v9 reference `EdytorChrome`:
	attaches v9's headless controllers (toolbar, slash menu, block handles, block menu, find &
	replace, drag-and-drop, marquee, mentions, page links, comments, suggestions) and renders
	Entasis's accessible `DocumentEditor*` menus, bars, and islands.
-->
<script lang="ts">
	import { getAllContexts, mount, unmount } from 'svelte';
	import {
		attachBlockDnd,
		attachMarquee,
		caret,
		createBlockHandlesController,
		createBlockMenuController,
		createFindController,
		createSlashMenuController,
		createToolbarController,
		embedSourceOf,
		findControllerOf,
		getTriggerController,
		isMediaUploading,
		mediaUploaderOf,
		onUrlPaste,
		rangeSelection,
		safeImageSrc,
		safeMediaSrc,
		safeWebUrl,
		type BlockId,
		type BlockMenuOptions,
		type CommentAuthor,
		type CommentsController,
		type Editor,
		type FindController,
		type MarqueeOptions,
		type MediaPluginOptions,
		type MentionItem,
		type PageLinkItem,
		type Selection,
		type SlashItem,
		type TriggerController
	} from 'edytor/core';
	import type { Attachment } from 'svelte/attachments';
	import { on } from 'svelte/events';
	import { onResize } from '$lib/utils/onResize.js';
	import { useLiveAnnouncer } from '$lib/utils/useLiveAnnouncer.svelte.js';
	import type { ReviewController } from 'edytor/review';
	import DocumentEditorBlockHandle from './DocumentEditorBlockHandle.svelte';
	import DocumentEditorBlockMenu from './DocumentEditorBlockMenu.svelte';
	import DocumentEditorCalloutIcons from './DocumentEditorCalloutIcons.svelte';
	import DocumentEditorCodeHeader from './DocumentEditorCodeHeader.svelte';
	import DocumentEditorCommentCard from './DocumentEditorCommentCard.svelte';
	import DocumentEditorCommentsHeader from './DocumentEditorCommentsHeader.svelte';
	import DocumentEditorEquationPanel from './DocumentEditorEquationPanel.svelte';
	import DocumentEditorFindBar from './DocumentEditorFindBar.svelte';
	import DocumentEditorImageToolbar from './DocumentEditorImageToolbar.svelte';
	import DocumentEditorLanguageMenu from './DocumentEditorLanguageMenu.svelte';
	import DocumentEditorLinkCard from './DocumentEditorLinkCard.svelte';
	import DocumentEditorMediaEmpty, { type MediaEmptyKind } from './DocumentEditorMediaEmpty.svelte';
	import DocumentEditorSlashMenu from './DocumentEditorSlashMenu.svelte';
	import DocumentEditorSuggestionBar from './DocumentEditorSuggestionBar.svelte';
	import DocumentEditorTableChrome from './DocumentEditorTableChrome.svelte';
	import DocumentEditorToolbar from './DocumentEditorToolbar.svelte';
	import DocumentEditorTriggerMenu from './DocumentEditorTriggerMenu.svelte';
	import DocumentEditorUrlPasteMenu, {
		type UrlPasteOption
	} from './DocumentEditorUrlPasteMenu.svelte';
	import {
		blockElement,
		escapeId,
		firstRowCenter,
		floatPosition,
		onPressOutside,
		virtualAnchor
	} from './documentEditor.chrome.js';
	import { documentEditorSlashItems } from './documentEditor.plugins.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';
	import { useController, useControllerState } from './documentEditor.controllers.svelte.js';
	import { blockSlugOf, kindLabel } from './documentEditor.words.js';

	let {
		editor,
		host = null,
		toolbar = true,
		slashMenu = true,
		blockHandles = true,
		blockMenu = true,
		blockMenuOptions,
		calloutIcons = true,
		calloutIconOptions,
		imageToolbar = true,
		mediaEmpty = true,
		find = true,
		dnd = true,
		marquee = true,
		mentions = true,
		pageLinks = true,
		comments = null,
		commentAuthor,
		commentingDraft = $bindable(false),
		commentDraftSelection = $bindable<Selection>(null),
		showResolvedComments = $bindable(false),
		suggestions = null,
		readonly = false,
		upload,
		onFindController
	}: {
		editor?: Editor;
		host?: HTMLElement | null;
		toolbar?: boolean;
		slashMenu?: boolean | readonly SlashItem[];
		blockHandles?: boolean;
		blockMenu?: boolean;
		blockMenuOptions?: Pick<BlockMenuOptions, 'focusReturn' | 'items'>;
		calloutIcons?: boolean;
		calloutIconOptions?: { icons?: readonly string[]; columns?: number };
		imageToolbar?: boolean;
		mediaEmpty?: boolean;
		find?: boolean;
		dnd?: boolean;
		marquee?: boolean | (Omit<MarqueeOptions, 'container'> & { container?: HTMLElement | string });
		mentions?: boolean | TriggerController<MentionItem>;
		pageLinks?: boolean | TriggerController<PageLinkItem>;
		comments?: CommentsController | null;
		commentAuthor?: CommentAuthor;
		commentingDraft?: boolean;
		commentDraftSelection?: Selection;
		showResolvedComments?: boolean;
		suggestions?: ReviewController | null;
		readonly?: boolean;
		upload?: MediaPluginOptions['upload'];
		onFindController?: (ctrl: FindController | null) => void;
	} = $props();

	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const contexts = getAllContexts();
	const uid = $props.id();
	const blockMenuId = `${uid}-block-menu`;

	const ed = $derived(editor);
	const hostEl = $derived(host);
	const announcer = useLiveAnnouncer(uid);

	let editorReadonly = $state(false);
	$effect(() => {
		const current = ed;
		if (!current) {
			editorReadonly = false;
			return;
		}
		editorReadonly = current.readonly;
		return current.subscribe(() => {
			if (editorReadonly !== current.readonly) editorReadonly = current.readonly;
		});
	});
	const isReadonly = $derived(readonly || editorReadonly);

	$effect(() => {
		const el = hostEl;
		const e = ed;
		if (!el || !e) return;
		const onKey = (ev: KeyboardEvent) => {
			if (
				(ev.metaKey || ev.ctrlKey) &&
				ev.shiftKey &&
				(ev.key === 'ArrowUp' || ev.key === 'ArrowDown')
			) {
				const sel = e.selection;
				const id = sel?.kind === 'range' ? sel.anchor.block : sel?.ids[0];
				const blk = id ? e.doc.block(id) : undefined;
				if (!blk) return;
				const moved = ev.key === 'ArrowUp' ? t.documentEditorMovedUp : t.documentEditorMovedDown;
				announcer.announce(moved(kindLabel(t, blockSlugOf(blk))));
			}
		};
		el.addEventListener('keydown', onKey, true);
		return () => el.removeEventListener('keydown', onKey, true);
	});

	const contentOf = (root: HTMLElement, id: BlockId) => {
		const block = blockElement(root, id);
		return [...(block?.querySelectorAll<HTMLElement>('[data-edytor-content]') ?? [])].find(
			(content) => content.closest('[data-edytor-block]') === block
		);
	};

	/** What hides a hovered part of the chrome, a moment after the pointer left it. */
	const closeSoon = (close: () => void) => {
		let timer: ReturnType<typeof setTimeout> | undefined;
		const cancel = () => {
			clearTimeout(timer);
			timer = undefined;
		};
		const schedule = () => {
			timer ??= setTimeout(() => {
				timer = undefined;
				close();
			}, 160);
		};
		return { cancel, schedule };
	};

	const toolbarCtrl = useController(() => ed && toolbar && createToolbarController(ed));

	// ── Slash menu controller (+ searchable insert mode from BlockHandle `+`) ──
	/** The block whose `+` opened the menu, which then has a search field. */
	let slashInsertAnchor = $state<HTMLElement | null>(null);
	const slashCtrl = useController(
		() =>
			ed &&
			slashMenu &&
			createSlashMenuController(
				ed,
				Array.isArray(slashMenu) ? slashMenu : documentEditorSlashItems(ed, t)
			)
	);
	$effect(() => {
		const off = slashCtrl.current?.subscribe((state) => {
			if (!state.open) slashInsertAnchor = null;
		});
		return () => {
			off?.();
			slashInsertAnchor = null;
		};
	});

	const openPlusInsertMenu = (blockId: BlockId, event: MouseEvent) => {
		const ctrl = slashCtrl.current;
		if (!ctrl?.openInsert || isReadonly) return;
		slashInsertAnchor = blockElement(hostEl, blockId) ?? (event.currentTarget as HTMLElement);
		ctrl.openInsert(blockId, event.altKey ? 'before' : 'after');
	};

	const handlesCtrl = useController(() => ed && blockHandles && createBlockHandlesController(ed));

	const blockMenuCtrl = useController(
		() =>
			ed &&
			blockMenu &&
			createBlockMenuController(ed, {
				editorHost: () => hostEl,
				focusReturn: blockMenuOptions?.focusReturn ?? 'trigger',
				...(blockMenuOptions?.items ? { items: blockMenuOptions.items } : {})
			})
	);
	const blockMenuState = useControllerState(() => blockMenuCtrl.current);
	const blockMenuOpen = $derived(!!blockMenuState.current?.isOpen);
	const blockMenuBlockId = $derived(blockMenuState.current?.blockId ?? null);

	// Track active block drag on `hostEl` so handles freeze & hide cleanly during DnD.
	let dndActive = $state(false);
	$effect(() => {
		const root = hostEl;
		if (!root) {
			dndActive = false;
			return;
		}
		dndActive = root.hasAttribute('data-edytor-dnd-active');
		const mo = new MutationObserver(() => {
			dndActive = root.hasAttribute('data-edytor-dnd-active');
		});
		mo.observe(root, { attributes: true, attributeFilter: ['data-edytor-dnd-active'] });
		return () => {
			mo.disconnect();
			dndActive = false;
		};
	});

	const typeOf = (block: Element) =>
		ed?.doc.block(block.getAttribute('data-edytor-block') ?? '')?.type ?? '';

	/** The block among `parent`'s children at this height, give or take `slack`. */
	const childAt = (parent: Element | null | undefined, y: number, slack = 0) =>
		[...(parent?.children ?? [])].find((child) => {
			if (!child.hasAttribute('data-edytor-block')) return false;
			const { top, bottom, height } = child.getBoundingClientRect();
			return height > 0 && y >= top - slack && y <= bottom + slack;
		});

	/** The innermost block at this height that has handles, from the one `el` is in. */
	const resolveHandleTarget = (el: Element, root: HTMLElement, y: number): BlockId | null => {
		let block: Element | null = el.closest('[data-edytor-block]');
		while (block && /^table(Cell|Row)$/.test(typeOf(block)))
			block = block.parentElement?.closest('[data-edytor-block]') ?? null;
		if (!block || !root.contains(block) || /^columns?$/.test(typeOf(block))) return null;
		for (;;) {
			const child: Element | undefined = /^(table|columns)$/.test(typeOf(block))
				? undefined
				: childAt(block.querySelector(':scope > [data-edytor-children]'), y);
			if (!child) return block.getAttribute('data-edytor-block');
			block = child;
		}
	};

	/** The block beside the gutter at this height: in columns, one of the first. */
	const resolveGutterBlock = (root: HTMLElement, y: number): BlockId | null => {
		let block = childAt(root, y, 4);
		if (block && typeOf(block) === 'columns') {
			const first = block.querySelector('[data-edytor-column]');
			block = childAt(first?.querySelector(':scope > [data-edytor-children]'), y, 4);
		}
		return block ? resolveHandleTarget(block, root, y) : null;
	};

	let handleHovering = $state(false);
	const handleClosing = closeSoon(() => {
		if (blockMenuOpen) return;
		handleHovering = false;
		handlesCtrl.current?.hover(null);
	});

	$effect(() => {
		const ctrl = handlesCtrl.current;
		const root = hostEl;
		if (!ctrl || !root) {
			handleHovering = false;
			return;
		}
		const inGutter = ({ clientX: x, clientY: y }: PointerEvent) => {
			const { left, right, top, bottom } = root.getBoundingClientRect();
			if (y < top || y > bottom) return false;
			return getComputedStyle(root).direction === 'rtl'
				? x >= right - 8 && x <= right + 72
				: x >= left - 72 && x <= left + 8;
		};
		const doc = root.ownerDocument;
		const offs = [
			on(
				doc,
				'pointermove',
				(event) => {
					if (blockMenuOpen || dndActive) return;
					const el = event.target instanceof Element ? event.target : null;
					if (el?.closest('[data-edytor-block-handle-host]')) {
						handleClosing.cancel();
						handleHovering = true;
						return;
					}
					const id =
						(el && root.contains(el) && resolveHandleTarget(el, root, event.clientY)) ||
						(inGutter(event) && resolveGutterBlock(root, event.clientY));
					if (!id) return handleClosing.schedule();
					handleClosing.cancel();
					handleHovering = true;
					ctrl.hover(id);
				},
				{ passive: true }
			),
			on(doc, 'pointerleave', () => {
				if (!blockMenuOpen) handleClosing.schedule();
			})
		];
		return () => {
			handleClosing.cancel();
			offs.forEach((off) => off());
		};
	});

	const blockMenuAnchor = $derived.by(() => {
		const id = blockMenuBlockId;
		const root = hostEl;
		if (!id || !root) return null;
		return virtualAnchor(() => {
			const block = blockElement(root, id);
			if (!block) return null;
			const { left, right } = block.getBoundingClientRect();
			const rtl = getComputedStyle(root).direction === 'rtl';
			return new DOMRect(rtl ? right + 4 : left - 22, firstRowCenter(block) - 12, 18, 24);
		});
	});

	const openBlockMenu = (blockId: BlockId, trigger: HTMLElement) => {
		const ctrl = blockMenuCtrl.current;
		if (ctrl?.isOpen && ctrl.blockId === blockId) ctrl.close('action');
		else ctrl?.open(blockId, trigger);
	};

	// ── Find & Replace controller + highlights ─────────────────────────────
	let findCtrl = $state.raw<FindController | null>(null);
	$effect(() => {
		if (!ed || !find) {
			findCtrl = null;
			onFindController?.(null);
			return;
		}
		const existing = findControllerOf(ed);
		const owned = !existing;
		const ctrl = existing ?? createFindController(ed);
		findCtrl = ctrl;
		onFindController?.(ctrl);
		return () => {
			if (owned) ctrl.destroy();
			findCtrl = null;
			onFindController?.(null);
		};
	});

	$effect(() => {
		const ctrl = findCtrl;
		const root = hostEl;
		if (!ctrl || !root) return;
		return ctrl.mountHighlights(root, (id) => contentOf(root, id));
	});

	// ── Block DnD ──────────────────────────────────────────────────────────
	$effect(() => {
		if (!ed || !hostEl || !dnd || isReadonly) return;
		const handle = attachBlockDnd(ed, hostEl);
		return () => handle.destroy();
	});

	// ── Marquee selection ──────────────────────────────────────────────────
	$effect(() => {
		if (!ed || !hostEl || !marquee) return;
		let container: HTMLElement | undefined;
		let threshold: number | undefined;
		if (typeof marquee === 'object') {
			threshold = marquee.threshold;
			if (typeof marquee.container === 'string') {
				container =
					(hostEl.closest(marquee.container) as HTMLElement | null) ??
					(hostEl.ownerDocument.querySelector(marquee.container) as HTMLElement | null) ??
					undefined;
			} else {
				container = marquee.container;
			}
		}
		const handle = attachMarquee(ed, hostEl, { container, threshold });
		return () => handle.destroy();
	});

	// ── Mention & page link trigger controllers ────────────────────────────
	const mentionCtrl = $derived.by(() => {
		if (!ed || !mentions) return null;
		if (typeof mentions === 'object') return mentions;
		return getTriggerController<MentionItem>(ed, '@') ?? null;
	});

	const pageLinkCtrl = $derived.by(() => {
		if (!ed || !pageLinks) return null;
		if (typeof pageLinks === 'object') return pageLinks;
		return getTriggerController<PageLinkItem>(ed, '[[') ?? null;
	});

	// ── Callout icon picker state ──────────────────────────────────────────
	let calloutPicker = $state<{ blockId: BlockId; anchor: HTMLElement } | null>(null);
	$effect(() => {
		if (!hostEl || !calloutIcons) {
			calloutPicker = null;
			return;
		}
		return on(hostEl, 'edytor:callout-icon', (event: Event) => {
			const { blockId, anchor } = (event as CustomEvent).detail ?? {};
			if (blockId && anchor)
				calloutPicker = calloutPicker?.blockId === blockId ? null : { blockId, anchor };
		});
	});

	// ── Equation panel state (block & inline equations) ───────────────────
	let equationTarget = $state<{
		blockId: BlockId;
		atomId?: string;
		display: boolean;
		expression: string;
		anchor: HTMLElement;
		createdEmpty?: boolean;
		edited?: boolean;
	} | null>(null);

	const resolveEquationAnchor = (blockId: BlockId, atomId?: string): HTMLElement | null => {
		if (!atomId)
			return (
				blockElement(hostEl, blockId, ' [data-edytor-equation]') ?? blockElement(hostEl, blockId)
			);
		const inline = '[data-edytor-inline-equation]';
		const atom = blockElement(hostEl, blockId, ` [data-edytor-atom="${escapeId(atomId)}"]`);
		return atom?.matches(inline) ? atom : (atom?.querySelector<HTMLElement>(inline) ?? atom);
	};

	const equationAnchor = $derived.by(() => {
		if (!equationTarget) return null;
		const { blockId, atomId } = equationTarget;
		return virtualAnchor(() => resolveEquationAnchor(blockId, atomId)?.getBoundingClientRect());
	});

	/** An inline equation, and where it is in its block's text. */
	const findAtom = (blockId: BlockId, atomId: string) => {
		let offset = 0;
		for (const run of ed?.doc.block(blockId)?.runs ?? []) {
			if ('atom' in run && run.id === atomId) return { run, offset };
			offset += 'atom' in run ? 1 : run.text.length;
		}
	};

	const updateInlineEquation = (blockId: BlockId, atomId: string, tex: string) => {
		const found = findAtom(blockId, atomId);
		if (!found) return;
		const { run, offset } = found;
		const target = equationTarget?.atomId === atomId ? equationTarget : null;
		if (target) target.edited = true;
		ed?.transact((tx) => {
			tx.splice(blockId, offset, 1, { id: atomId, type: run.type, data: { ...run.data, tex } });
		});
		const fresh = resolveEquationAnchor(blockId, atomId);
		if (fresh && target && target.anchor !== fresh) target.anchor = fresh;
	};

	const focusHost = () => hostEl?.focus({ preventScroll: true });

	const closeEquationPanel = (restoreFocus = false) => {
		const target = equationTarget;
		// An inline equation left empty goes.
		if (target?.atomId && !target.expression.trim()) {
			const found = findAtom(target.blockId, target.atomId);
			if (target.createdEmpty && !target.edited) ed?.undo();
			else if (found)
				ed?.transact((tx) => {
					tx.splice(target.blockId, found.offset, 1);
					tx.select(caret(target.blockId, found.offset));
				});
		}
		equationTarget = null;
		if (restoreFocus) focusHost();
	};

	const openEquationTarget = (blockId: BlockId, atomId?: string, createdEmpty = false): boolean => {
		if (!ed || !hostEl || isReadonly) return false;
		if (equationTarget && (equationTarget.blockId !== blockId || equationTarget.atomId !== atomId))
			closeEquationPanel();
		const data = ed.doc.block(blockId);
		if (!atomId && data?.type !== 'equation') return false;
		const anchor = resolveEquationAnchor(blockId, atomId);
		if (!anchor) return false;
		if (!atomId) {
			const { tex, expression } = data?.data ?? {};
			const text = [tex, expression].find((value) => typeof value === 'string') as string;
			equationTarget = { blockId, display: true, expression: text ?? '', anchor };
			return true;
		}
		const expression = anchor.getAttribute('data-tex') ?? '';
		equationTarget = {
			blockId,
			atomId,
			display: false,
			expression,
			anchor,
			createdEmpty: createdEmpty && !expression.trim(),
			edited: false
		};
		return true;
	};

	$effect(() => {
		const anchor = equationTarget?.anchor ?? null;
		if (!anchor) return;
		anchor.setAttribute('data-editing', 'true');
		return () => anchor.removeAttribute('data-editing');
	});

	$effect(() => {
		const root = hostEl;
		const current = ed;
		if (!root || !current || isReadonly) {
			equationTarget = null;
			return;
		}
		const offs = [
			on(root, 'click', (event) => {
				const target = event.target as HTMLElement;
				const equation = target.closest('[data-edytor-inline-equation], [data-edytor-equation]');
				if (!equation || !root.contains(equation)) return;
				const inline = equation.matches('[data-edytor-inline-equation]');
				const atomId = equation.closest('[data-edytor-atom]')?.getAttribute('data-edytor-atom');
				const blockId = equation.closest('[data-edytor-block]')?.getAttribute('data-edytor-block');
				if (blockId && (atomId || !inline))
					openEquationTarget(blockId, (inline && atomId) || undefined);
			}),
			on(root, 'edytor:open-equation', (event: Event) => {
				const { blockId, atomId } = (event as CustomEvent).detail ?? {};
				if (blockId && openEquationTarget(blockId, atomId, true)) event.preventDefault();
			}),
			on(root, 'edytor:open-block-menu', (event: Event) => {
				const at = current.selection;
				const id =
					(event as CustomEvent).detail?.blockId ??
					(at?.kind === 'range' ? at.focus.block : at?.ids[0]);
				if (id && current.doc.block(id)) blockMenuCtrl.current?.open(id, blockElement(root, id));
			})
		];
		return () => offs.forEach((off) => off());
	});

	// A press outside closes what a press opened.
	$effect(() => {
		const doc = hostEl?.ownerDocument;
		if (!doc) return;
		const offs = [
			onPressOutside(
				'mousedown',
				'[data-document-editor-menu="callout-icons"], [data-edytor-callout-icon]',
				() => (calloutPicker = null),
				doc
			),
			onPressOutside(
				'mousedown',
				'[data-edytor-equation-editor], [data-edytor-equation], [data-edytor-inline-equation]',
				() => closeEquationPanel(),
				doc
			),
			onPressOutside(
				'mousedown',
				'[data-edytor-code-language-menu], [data-edytor-code-language]',
				() => (codeLangTarget = null),
				doc
			),
			onPressOutside(
				'mousedown',
				'[data-document-editor-menu="table"], [data-edytor-table-grip]',
				() => (tableMenu = null),
				doc
			),
			onPressOutside('pointerdown', '[data-edytor-url-paste-menu]', () => (urlPaste = null), doc)
		];
		return () => offs.forEach((off) => off());
	});

	/**
	 * What shows over the part of the document under the pointer (`find`, in the document), until the
	 * pointer has left it and what shows (`card`) for a moment.
	 */
	const hoverCard = <T extends { anchor: HTMLElement }>(
		enabled: () => boolean,
		card: string,
		find: (target: Element) => T | null
	) => {
		let shown = $state<T | null>(null);
		const { cancel, schedule } = closeSoon(() => (shown = null));
		$effect(() => {
			const root = hostEl;
			if (!root || !enabled()) {
				shown = null;
				return;
			}
			const offs = [
				on(
					root,
					'pointermove',
					({ target }) => {
						const found = find(target as Element);
						if (found && root.contains(found.anchor)) {
							cancel();
							if (shown?.anchor !== found.anchor) shown = found;
						} else if (shown && !(target as Element).closest(card)) schedule();
					},
					{ passive: true }
				),
				on(root, 'pointerleave', () => {
					if (shown) schedule();
				})
			];
			return () => {
				cancel();
				offs.forEach((off) => off());
			};
		});
		return {
			get current() {
				return shown;
			},
			hide: () => (shown = null),
			cancel,
			schedule
		};
	};
	const blockIdOf = (el: Element | null | undefined) =>
		el?.closest('[data-edytor-block]')?.getAttribute('data-edytor-block');

	// ── Link hover card state ─────────────────────────────────────────────
	const linkHover = hoverCard(
		() => true,
		'[data-edytor-link-card]',
		(target) => {
			const anchor = target.closest<HTMLAnchorElement>('a[href]');
			const blockId = blockIdOf(anchor);
			const href = anchor?.getAttribute('href');
			if (!anchor || !blockId || !href) return null;
			return { href, blockId, linkText: anchor.textContent ?? '', anchor };
		}
	);

	const findLinkRunRange = (
		current: Editor,
		blockId: BlockId,
		href: string,
		linkText: string
	): { start: number; end: number } | null => {
		const blk = current.doc.block(blockId);
		if (!blk) return null;
		let pos = 0;
		let fallback: { start: number; end: number } | null = null;
		for (const run of blk.runs) {
			const len = 'atom' in run ? 1 : run.text.length;
			if (!('atom' in run)) {
				const raw = run.marks?.link;
				const runHref =
					typeof raw === 'string'
						? raw
						: raw && typeof raw === 'object' && 'href' in raw
							? String((raw as { href?: unknown }).href ?? '')
							: '';
				if (runHref && (runHref === href || href.endsWith(runHref))) {
					const span = { start: pos, end: pos + len };
					if (!fallback) fallback = span;
					if (run.text === linkText) return span;
				}
			}
			pos += len;
		}
		return fallback;
	};

	/** Acts on the text of the hovered link, then hides its card. */
	const onLink = (act: (current: Editor, blockId: BlockId, start: number, end: number) => void) =>
		isReadonly
			? undefined
			: () => {
					const link = linkHover.current;
					if (!link || !ed) return;
					const range = findLinkRunRange(ed, link.blockId, link.href, link.linkText);
					if (range) act(ed, link.blockId, range.start, range.end);
					linkHover.hide();
				};

	// ── Image toolbar state ───────────────────────────────────────────────
	const imageHover = hoverCard(
		() => !!ed && !isReadonly && imageToolbar,
		'[data-image-toolbar], [data-edytor-image-alt-panel]',
		(target) => {
			const image = target.closest<HTMLElement>('[data-edytor-type="image"]');
			const blockId = image?.getAttribute('data-edytor-block');
			if (!image || !blockId) return null;
			return { blockId, anchor: image.querySelector<HTMLElement>('.v9-image-media') ?? image };
		}
	);

	// ── Chrome-active marker, CodeHeader + LanguageMenu, and MediaEmpty islands ──
	const MEDIA_EMPTY_KINDS = new Set<string>([
		'image',
		'video',
		'audio',
		'file',
		'embed',
		'bookmark'
	]);
	let codeLangTarget = $state<{ blockId: BlockId; anchor: HTMLElement } | null>(null);

	$effect(() => {
		const root = hostEl;
		const current = ed;
		const ro = isReadonly;
		const mountEmpty = mediaEmpty;
		if (!root || !current) {
			codeLangTarget = null;
			return;
		}
		root.setAttribute('data-edytor-chrome-active', 'true');
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- Imperative DOM island cache scoped to this effect.
		const islands = new Map<
			BlockId,
			{ type: string; host: HTMLElement; slot: HTMLElement; inst: Record<string, unknown> }
		>();

		const isEmptyMedia = (id: BlockId, type: string, data: Record<string, unknown>): boolean => {
			if (!mountEmpty || !MEDIA_EMPTY_KINDS.has(type) || isMediaUploading(current, id))
				return false;
			if (type === 'image') return !safeImageSrc(data.src);
			if (type === 'embed' || type === 'bookmark') return !safeWebUrl(data.url ?? data.src);
			return !safeMediaSrc(data.src);
		};

		const drop = (id: BlockId) => {
			const island = islands.get(id);
			if (!island) return;
			void unmount(island.inst);
			island.slot.remove();
			islands.delete(id);
			if (codeLangTarget?.blockId === id) codeLangTarget = null;
		};

		/** Gives a block the island it needs (a code block's header, an empty media's field), or none. */
		const sync = (id: BlockId) => {
			const blk = current.doc.block(id);
			const code = blk?.type === 'code';
			if (!blk || (!code && !isEmptyMedia(id, blk.type, blk.data))) return drop(id);
			const last = islands.get(id);
			if (last?.type === blk.type && last.slot.isConnected && last.host.isConnected) return;
			drop(id);
			const host = blockElement(root, id, code ? ' > [data-edytor-code-header]' : '');
			if (!host) return;
			const slot = root.ownerDocument.createElement('div');
			slot.className = code ? 'edytor-code-header-slot' : 'edytor-media-empty-slot';
			slot.setAttribute('data-edytor-control', '');
			if (!code) slot.contentEditable = 'false';
			host.appendChild(slot);
			const kind = blk.type as MediaEmptyKind;
			const island = { target: slot, context: contexts };
			const inst = code
				? mount(DocumentEditorCodeHeader, {
						...island,
						props: {
							editor: current,
							blockId: id,
							editable: !ro,
							onOpenLanguages: (anchor: HTMLElement) => {
								codeLangTarget = codeLangTarget?.blockId === id ? null : { blockId: id, anchor };
							}
						}
					})
				: mount(DocumentEditorMediaEmpty, {
						...island,
						props: {
							editor: current,
							blockId: id,
							kind,
							upload:
								upload ??
								(kind === 'embed' || kind === 'bookmark'
									? undefined
									: mediaUploaderOf(current, kind)),
							readonly: ro
						}
					});
			islands.set(id, { type: blk.type, host, slot, inst });
		};

		for (const id of current.doc.order()) sync(id);
		const offChange = current.onChange((change) => {
			change.removed.forEach(drop);
			change.dirty.forEach(sync);
			if (!change.orderChanged.size) return;
			for (const [id, { slot }] of [...islands]) if (!slot.isConnected) sync(id);
		});
		return () => {
			offChange();
			root.removeAttribute('data-edytor-chrome-active');
			[...islands.keys()].forEach(drop);
			codeLangTarget = null;
		};
	});

	// ── Table chrome state ────────────────────────────────────────────────
	type TableHover = {
		tableId: BlockId;
		rowId: BlockId;
		rowIndex: number;
		colIndex: number;
		tableEl: HTMLElement;
		cellEl: HTMLElement;
	};
	let tableHover = $state<TableHover | null>(null);
	const hoveredTable = $derived(tableHover?.tableEl);
	let tableSize = $state([0, 0]);
	$effect(() => {
		if (!hoveredTable) return;
		return onResize(hoveredTable, (...size) => (tableSize = size), 'border-box');
	});

	let tableMenu = $state<(TableHover & { kind: 'row' | 'column'; anchor: HTMLElement }) | null>(
		null
	);
	let tableDragging = $state(false);
	const tableClosing = closeSoon(() => {
		if (!tableMenu && !tableDragging) tableHover = null;
	});

	/** A grip sits on the table's edge, facing the hovered cell. */
	const onTableEdge = (place: (table: DOMRect, cell: DOMRect) => DOMRect) =>
		virtualAnchor(
			() =>
				tableHover &&
				place(tableHover.tableEl.getBoundingClientRect(), tableHover.cellEl.getBoundingClientRect())
		);
	const rowEdge = onTableEdge((table, cell) => new DOMRect(table.left, cell.top, 0, cell.height));
	const columnEdge = onTableEdge((table, cell) => new DOMRect(cell.left, table.top, cell.width, 0));
	const rowGrip = floatPosition(() => rowEdge, { placement: 'left', gap: -9 });
	const columnGrip = floatPosition(() => columnEdge, { placement: 'top', gap: -9 });
	const rowAdd = floatPosition(() => hoveredTable, { placement: 'bottom', gap: 4 });
	const columnAdd = floatPosition(() => hoveredTable, { placement: 'right', gap: 4 });

	const toggleTableMenu = (kind: 'row' | 'column', anchor: HTMLElement) => {
		if (!tableHover) return;
		const { rowId, colIndex } = tableHover;
		const same = kind === 'row' ? tableMenu?.rowId === rowId : tableMenu?.colIndex === colIndex;
		tableMenu = same && tableMenu?.kind === kind ? null : { ...tableHover, kind, anchor };
	};

	$effect(() => {
		const root = hostEl;
		const current = ed;
		if (!root || !current || isReadonly) {
			tableHover = null;
			tableMenu = null;
			return;
		}
		const doc = root.ownerDocument;
		const offs = [
			on(
				doc,
				'pointermove',
				(event) => {
					if (dndActive || blockMenuOpen || tableDragging) return;
					const target = event.target instanceof Element ? event.target : null;
					if (target?.closest('[data-edytor-table-chrome], [data-document-editor-menu="table"]'))
						return tableClosing.cancel();
					const cellEl = target?.closest<HTMLElement>('[data-edytor-type="tableCell"]');
					const rowEl = cellEl?.closest('[data-edytor-type="tableRow"]');
					const tableEl = rowEl?.closest<HTMLElement>('[data-edytor-type="table"]');
					const cellId = blockIdOf(cellEl);
					const rowId = blockIdOf(rowEl);
					const tableId = blockIdOf(tableEl);
					if (!cellEl || !tableEl || !cellId || !rowId || !tableId || !root.contains(cellEl)) {
						if (tableHover) tableClosing.schedule();
						return;
					}
					tableClosing.cancel();
					const rowIndex = current.doc.children(tableId).indexOf(rowId);
					const colIndex = current.doc.children(rowId).indexOf(cellId);
					const same =
						tableHover?.cellEl === cellEl &&
						tableHover.rowIndex === rowIndex &&
						tableHover.colIndex === colIndex;
					if (!same && rowIndex >= 0 && colIndex >= 0)
						tableHover = { tableId, rowId, rowIndex, colIndex, tableEl, cellEl };
				},
				{ passive: true }
			),
			on(doc, 'pointerleave', () => {
				if (tableHover) tableClosing.schedule();
			})
		];
		return () => {
			tableClosing.cancel();
			offs.forEach((off) => off());
		};
	});

	// ── URL paste menu state ──────────────────────────────────────────────
	let urlPaste = $state<{ blockId: BlockId; url: string; anchor: HTMLElement } | null>(null);
	$effect(() => {
		const current = ed;
		const root = hostEl;
		if (!current || !root || isReadonly) {
			urlPaste = null;
			return;
		}
		return onUrlPaste(current, ({ blockId, url }) => {
			urlPaste = { blockId, url, anchor: blockElement(root, blockId) ?? root };
		});
	});

	const urlPasteOptions = $derived.by<UrlPasteOption[]>(() => {
		const up = urlPaste;
		const current = ed;
		if (!up || !current) return [];
		/** The pasted line becomes a block of its own, in one step of the history. */
		const become = (type: 'embed' | 'bookmark') => ({
			id: type,
			run: () => {
				current.backend.stopCapturing();
				current.transact((tx) => {
					if (!tx.doc.block(up.blockId)) return;
					const len = tx.doc.lengthOf(up.blockId);
					if (len > 0) tx.splice(up.blockId, 0, len);
					tx.patch(up.blockId, { type, data: { url: up.url } });
					tx.select({ kind: 'blocks', ids: [up.blockId] });
				});
				current.backend.stopCapturing();
				focusHost();
			}
		});
		const opts: UrlPasteOption[] = [{ id: 'link', run: focusHost }];
		if (embedSourceOf(up.url) && current.blocks.has('embed')) opts.push(become('embed'));
		if (current.blocks.has('bookmark')) opts.push(become('bookmark'));
		return opts;
	});

	// ── Comments state ─────────────────────────────────────────────────────
	const commentsState = useControllerState(() => comments);
	const threads = $derived(commentsState.current?.threads ?? []);
	$effect(() => {
		if (comments) return;
		commentingDraft = false;
		commentDraftSelection = null;
	});

	$effect(() => {
		const root = hostEl;
		const ctrl = comments;
		const activeId = commentsState.current?.activeThreadId;
		if (!root || !ctrl) return;
		const resolvedMap = new Map(threads.map((item) => [item.id, Boolean(item.resolved)]));
		for (const markEl of root.querySelectorAll<HTMLElement>('[data-comment-id]')) {
			const ids = (markEl.getAttribute('data-comment-id') ?? '')
				.split(',')
				.map((s) => s.trim())
				.filter(Boolean);
			const allResolved = ids.length > 0 && ids.every((id) => resolvedMap.get(id) === true);
			if (allResolved) markEl.setAttribute('data-resolved', 'true');
			else markEl.removeAttribute('data-resolved');
			if (activeId && ids.includes(activeId)) markEl.setAttribute('data-active', 'true');
			else markEl.removeAttribute('data-active');
		}
		const onClick = (e: MouseEvent) => {
			const el = e.target instanceof Element ? e.target : null;
			const markEl = el?.closest(
				'[data-comment-id], [data-edytor-mark="comment"]'
			) as HTMLElement | null;
			if (!markEl || !root.contains(markEl)) return;
			const raw = markEl.getAttribute('data-comment-id') ?? '';
			const id = raw
				.split(',')
				.map((s) => s.trim())
				.find(Boolean);
			if (id) ctrl.selectThread(id);
		};
		root.addEventListener('click', onClick);
		return () => root.removeEventListener('click', onClick);
	});

	const visibleThreads = $derived(threads.filter((item) => showResolvedComments || !item.resolved));

	const review = useControllerState(() => suggestions);
</script>

<!-- A table's grip or `+`, beside what it acts on. -->
{#snippet tablePart(
	kind: 'row' | 'column',
	mode: 'grip' | 'add',
	place: Attachment<HTMLElement>,
	style?: string
)}
	{#if ed && tableHover}
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			class="z-35 flex items-center justify-center"
			data-edytor-table-chrome
			onpointerenter={tableClosing.cancel}
			onpointerleave={tableClosing.schedule}
			{style}
			{@attach place}
		>
			<DocumentEditorTableChrome
				editor={ed}
				tableId={tableHover.tableId}
				tableEl={tableHover.tableEl}
				rowIndex={tableHover.rowIndex}
				colIndex={tableHover.colIndex}
				{kind}
				{mode}
				onDragChange={(dragging) => {
					tableDragging = dragging;
					if (!dragging) return;
					tableClosing.cancel();
					tableMenu = null;
				}}
				onOpenMenu={(trigger) => toggleTableMenu(kind, trigger)}
			/>
		</div>
	{/if}
{/snippet}

{#if ed}
	{#if toolbarCtrl.current}
		<DocumentEditorToolbar
			controller={toolbarCtrl.current}
			editor={ed}
			host={hostEl}
			onComment={comments && !isReadonly
				? () => {
						commentDraftSelection = ed.selection;
						commentingDraft = true;
					}
				: undefined}
		/>
	{/if}
	{#if slashCtrl.current}
		<DocumentEditorSlashMenu
			controller={slashCtrl.current}
			host={hostEl}
			searchable={!!slashInsertAnchor}
			anchor={slashInsertAnchor}
		/>
	{/if}
	{#if urlPaste && urlPasteOptions.length > 0 && !isReadonly}
		<DocumentEditorUrlPasteMenu
			options={urlPasteOptions}
			host={hostEl}
			anchor={urlPaste.anchor}
			onClose={() => (urlPaste = null)}
		/>
	{/if}
	{#if handlesCtrl.current}
		<DocumentEditorBlockHandle
			controller={handlesCtrl.current}
			editor={ed}
			host={hostEl}
			draggable={Boolean(dnd)}
			readonly={isReadonly}
			pinnedBlockId={blockMenuOpen ? blockMenuBlockId : null}
			menuId={blockMenuId}
			hidden={dndActive || (!handleHovering && !blockMenuOpen)}
			onAdd={slashCtrl.current ? openPlusInsertMenu : undefined}
			onOpenMenu={openBlockMenu}
		/>
	{/if}
	{#if blockMenuCtrl.current}
		<DocumentEditorBlockMenu
			controller={blockMenuCtrl.current}
			editor={ed}
			anchor={blockMenuAnchor}
			menuId={blockMenuId}
		/>
	{/if}
	{#if calloutPicker && !isReadonly}
		<DocumentEditorCalloutIcons
			editor={ed}
			blockId={calloutPicker.blockId}
			current={String(ed.doc.block(calloutPicker.blockId)?.data?.icon ?? '')}
			icons={calloutIconOptions?.icons}
			columns={calloutIconOptions?.columns}
			anchor={calloutPicker.anchor}
			onClose={() => {
				calloutPicker = null;
				focusHost();
			}}
		/>
	{/if}
	{#if equationTarget && !isReadonly}
		<DocumentEditorEquationPanel
			editor={ed}
			blockId={equationTarget.blockId}
			display={equationTarget.display}
			bind:expression={equationTarget.expression}
			anchor={equationAnchor ?? equationTarget.anchor}
			onChange={equationTarget.atomId
				? (tex) => updateInlineEquation(equationTarget!.blockId, equationTarget!.atomId!, tex)
				: undefined}
			onClose={() => closeEquationPanel(true)}
		/>
	{/if}
	{#if linkHover.current}
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div class="contents" onpointerenter={linkHover.cancel} onpointerleave={linkHover.schedule}>
			<DocumentEditorLinkCard
				href={linkHover.current.href}
				anchor={linkHover.current.anchor}
				onEdit={onLink((current, block, start, end) => {
					current.setSelection(rangeSelection({ block, offset: start }, { block, offset: end }));
					hostEl?.focus({ preventScroll: true });
				})}
				onRemove={onLink((current, block, start, end) => {
					current.transact((tx) => {
						tx.format(block, start, end - start, { link: null });
					});
				})}
			/>
		</div>
	{/if}
	{#if imageHover.current && !isReadonly}
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div class="contents" onpointerenter={imageHover.cancel} onpointerleave={imageHover.schedule}>
			<DocumentEditorImageToolbar
				editor={ed}
				blockId={imageHover.current.blockId}
				anchor={imageHover.current.anchor}
			/>
		</div>
	{/if}
	{#if tableHover && !isReadonly}
		{@const [width, height] = tableSize}
		{@render tablePart('row', 'grip', rowGrip)}
		{@render tablePart('column', 'grip', columnGrip)}
		{@render tablePart('row', 'add', rowAdd, `width:${width}px`)}
		{@render tablePart('column', 'add', columnAdd, `height:${height}px`)}
	{/if}
	{#if codeLangTarget && !isReadonly}
		<DocumentEditorLanguageMenu
			editor={ed}
			blockId={codeLangTarget.blockId}
			current={String(ed.doc.block(codeLangTarget.blockId)?.data?.language ?? 'javascript')}
			anchor={codeLangTarget.anchor}
			onClose={() => {
				codeLangTarget = null;
				focusHost();
			}}
		/>
	{/if}
	{#if tableMenu && !isReadonly}
		<DocumentEditorTableChrome
			editor={ed}
			tableId={tableMenu.tableId}
			tableEl={tableMenu.tableEl}
			rowId={tableMenu.rowId}
			rowIndex={tableMenu.rowIndex}
			colIndex={tableMenu.colIndex}
			kind={tableMenu.kind}
			mode="menu"
			anchor={tableMenu.anchor}
			onClose={() => {
				tableMenu = null;
				focusHost();
			}}
		/>
	{/if}
	{#if findCtrl}
		<DocumentEditorFindBar
			controller={findCtrl}
			anchor={hostEl}
			host={hostEl}
			canReplace={!isReadonly}
		/>
	{/if}
	{#if mentionCtrl}
		<DocumentEditorTriggerMenu controller={mentionCtrl} kind="mention" host={hostEl} />
	{/if}
	{#if pageLinkCtrl}
		<DocumentEditorTriggerMenu controller={pageLinkCtrl} kind="page" host={hostEl} />
	{/if}
	{#if suggestions && review.current?.items.length}
		<div class="gap-xs mt-sm flex flex-col" data-edytor-chrome-suggestions>
			{#each review.current.items as item (item.id)}
				<DocumentEditorSuggestionBar
					controller={suggestions}
					suggestion={item}
					readonly={isReadonly}
				/>
			{/each}
		</div>
	{/if}
	{#if comments && (commentingDraft || threads.length > 0)}
		<aside class="gap-sm mt-md flex flex-col" data-edytor-chrome-comments>
			{#if threads.length > 0}
				<DocumentEditorCommentsHeader
					controller={comments}
					bind:showResolved={showResolvedComments}
				/>
			{/if}
			{#if commentingDraft && !isReadonly}
				<DocumentEditorCommentCard
					controller={comments}
					author={commentAuthor}
					selection={commentDraftSelection}
					onCancel={() => {
						commentingDraft = false;
						commentDraftSelection = null;
					}}
					onSubmit={() => {
						commentingDraft = false;
						commentDraftSelection = null;
					}}
				/>
			{/if}
			{#each visibleThreads as thread (thread.id)}
				<DocumentEditorCommentCard
					controller={comments}
					{thread}
					author={commentAuthor}
					active={commentsState.current?.activeThreadId === thread.id}
					readonly={isReadonly}
				/>
			{/each}
		</aside>
	{/if}
{/if}
<div {...announcer.regionAttrs} data-edytor-live class="sr-only">{announcer.message}</div>
