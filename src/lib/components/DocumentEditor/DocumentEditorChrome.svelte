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
		type BlockHandlesController,
		type BlockId,
		type BlockMenuController,
		type BlockMenuOptions,
		type ChangeReport,
		type CommentAuthor,
		type CommentsController,
		type CommentsState,
		type Editor,
		type FindController,
		type MarqueeOptions,
		type MediaPluginOptions,
		type MentionItem,
		type PageLinkItem,
		type Selection,
		type SlashItem,
		type SlashMenuController,
		type ToolbarController,
		type TriggerController
	} from 'edytor/core';
	import type { ReviewController, ReviewState } from 'edytor/review';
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
	import { floatPosition, virtualAnchor } from './documentEditor.chrome.js';
	import { documentEditorSlashItems } from './documentEditor.plugins.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';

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
	let liveAnnouncement = $state('');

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
		const kindName = (type: string) =>
			type === 'paragraph' ? 'Text' : type[0] ? type[0].toUpperCase() + type.slice(1) : 'Block';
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
				const dir = ev.key === 'ArrowUp' ? 'up' : 'down';
				queueMicrotask(() => {
					liveAnnouncement = `Moved ${kindName(blk.type)} block ${dir}`;
				});
			}
		};
		el.addEventListener('keydown', onKey, true);
		return () => el.removeEventListener('keydown', onKey, true);
	});

	const contentOf = (root: HTMLElement, id: BlockId): HTMLElement | undefined => {
		const safeId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(id) : id;
		const blockEl = root.querySelector(`[data-edytor-block="${safeId}"]`);
		if (!blockEl) return undefined;
		for (const el of blockEl.querySelectorAll('[data-edytor-content]')) {
			if (el.closest('[data-edytor-block]') === blockEl) return el as HTMLElement;
		}
		return undefined;
	};

	// ── Toolbar controller ─────────────────────────────────────────────────
	let toolbarCtrl = $state.raw<ToolbarController | null>(null);
	$effect(() => {
		if (!ed || !toolbar) {
			toolbarCtrl = null;
			return;
		}
		const ctrl = createToolbarController(ed);
		toolbarCtrl = ctrl;
		return () => {
			ctrl.destroy();
			toolbarCtrl = null;
		};
	});

	// ── Slash menu controller (+ searchable insert mode from BlockHandle `+`) ──
	let slashCtrl = $state.raw<SlashMenuController | null>(null);
	let slashSearchable = $state(false);
	let slashInsertAnchor = $state<HTMLElement | null>(null);
	$effect(() => {
		if (!ed || !slashMenu) {
			slashCtrl = null;
			slashSearchable = false;
			slashInsertAnchor = null;
			return;
		}
		const items = Array.isArray(slashMenu) ? slashMenu : documentEditorSlashItems(ed, t);
		const ctrl = createSlashMenuController(ed, items);
		slashCtrl = ctrl;
		const offSlash = ctrl.subscribe((s) => {
			if (!s.open) {
				slashSearchable = false;
				slashInsertAnchor = null;
			}
		});
		return () => {
			offSlash();
			ctrl.destroy();
			slashCtrl = null;
			slashSearchable = false;
			slashInsertAnchor = null;
		};
	});

	const openPlusInsertMenu = (blockId: BlockId, event: MouseEvent) => {
		const ctrl = slashCtrl;
		if (!ctrl?.openInsert || isReadonly) return;
		const root = hostEl;
		const safeId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(blockId) : blockId;
		const blockEl =
			(root?.querySelector(`[data-edytor-block="${safeId}"]`) as HTMLElement | null) ??
			(event.currentTarget as HTMLElement | null);
		slashSearchable = true;
		slashInsertAnchor = blockEl;
		ctrl.openInsert(blockId, event.altKey ? 'before' : 'after');
	};

	// ── Block handles controller & hover tracking ──────────────────────────
	let handlesCtrl = $state.raw<BlockHandlesController | null>(null);
	$effect(() => {
		if (!ed || !blockHandles) {
			handlesCtrl = null;
			return;
		}
		const ctrl = createBlockHandlesController(ed);
		handlesCtrl = ctrl;
		return () => {
			ctrl.destroy();
			handlesCtrl = null;
		};
	});

	// ── Block menu controller & handle locking ─────────────────────────────
	let blockMenuCtrl = $state.raw<BlockMenuController | null>(null);
	let blockMenuOpen = $state(false);
	let blockMenuBlockId = $state<BlockId | null>(null);
	$effect(() => {
		if (!ed || !blockMenu) {
			blockMenuCtrl = null;
			blockMenuOpen = false;
			blockMenuBlockId = null;
			return;
		}
		const ctrl = createBlockMenuController(ed, {
			editorHost: () => hostEl,
			focusReturn: blockMenuOptions?.focusReturn ?? 'trigger',
			...(blockMenuOptions?.items ? { items: blockMenuOptions.items } : {})
		});
		blockMenuCtrl = ctrl;
		blockMenuOpen = ctrl.state.isOpen;
		blockMenuBlockId = ctrl.state.blockId;
		const off = ctrl.subscribe((next) => {
			blockMenuOpen = next.isOpen;
			blockMenuBlockId = next.blockId;
		});
		return () => {
			off();
			ctrl.destroy();
			blockMenuCtrl = null;
			blockMenuOpen = false;
			blockMenuBlockId = null;
		};
	});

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

	const resolveHandleTarget = (
		el: HTMLElement | null,
		root: HTMLElement,
		clientY: number
	): BlockId | null => {
		let cur = el?.closest('[data-edytor-block]') as HTMLElement | null;
		while (cur && root.contains(cur)) {
			const id = cur.getAttribute('data-edytor-block');
			const type = id ? ed?.doc.block(id)?.type : undefined;
			if (type === 'tableCell' || type === 'tableRow') {
				cur = cur.parentElement?.closest('[data-edytor-block]') as HTMLElement | null;
				continue;
			}
			if (type === 'column' || type === 'columns') {
				return null;
			}
			let best: HTMLElement = cur;
			for (;;) {
				const bId = best.getAttribute('data-edytor-block');
				const bType = bId ? ed?.doc.block(bId)?.type : undefined;
				if (bType === 'table' || bType === 'columns') break;
				const kidsWrap = best.querySelector(
					':scope > [data-edytor-children]'
				) as HTMLElement | null;
				if (!kidsWrap) break;
				let matchedKid: HTMLElement | null = null;
				for (const kid of kidsWrap.children) {
					if (!(kid instanceof HTMLElement) || !kid.hasAttribute('data-edytor-block')) continue;
					const kr = kid.getBoundingClientRect();
					if (kr.height > 0 && clientY >= kr.top && clientY <= kr.bottom) {
						matchedKid = kid;
						break;
					}
				}
				if (!matchedKid) break;
				best = matchedKid;
			}
			return best.getAttribute('data-edytor-block');
		}
		return null;
	};

	const resolveGutterBlock = (root: HTMLElement, clientY: number): BlockId | null => {
		const children = root.children;
		for (let i = 0; i < children.length; i++) {
			const child = children[i];
			if (!(child instanceof HTMLElement) || !child.hasAttribute('data-edytor-block')) continue;
			const r = child.getBoundingClientRect();
			if (r.height > 0 && clientY >= r.top - 4 && clientY <= r.bottom + 4) {
				const type = ed?.doc.block(child.getAttribute('data-edytor-block') ?? '')?.type;
				if (type === 'columns') {
					const firstCol = child.querySelector('[data-edytor-column]') as HTMLElement | null;
					const colKids = firstCol?.querySelector(':scope > [data-edytor-children]');
					if (colKids) {
						for (const k of colKids.children) {
							if (!(k instanceof HTMLElement) || !k.hasAttribute('data-edytor-block')) continue;
							const kr = k.getBoundingClientRect();
							if (kr.height > 0 && clientY >= kr.top - 4 && clientY <= kr.bottom + 4) {
								return resolveHandleTarget(k, root, clientY);
							}
						}
					}
					return null;
				}
				return resolveHandleTarget(child, root, clientY);
			}
		}
		return null;
	};

	let handleHovering = $state(false);
	let handleCloseTimer: ReturnType<typeof setTimeout> | null = null;
	const cancelHandleClose = () => {
		if (handleCloseTimer !== null) {
			clearTimeout(handleCloseTimer);
			handleCloseTimer = null;
		}
	};
	const scheduleHandleClose = () => {
		if (handleCloseTimer !== null) return;
		handleCloseTimer = setTimeout(() => {
			handleCloseTimer = null;
			if (!blockMenuOpen) {
				handleHovering = false;
				handlesCtrl?.hover(null);
			}
		}, 150);
	};

	$effect(() => {
		const ctrl = handlesCtrl;
		const root = hostEl;
		if (!ctrl || !root) {
			handleHovering = false;
			return;
		}
		const doc = root.ownerDocument;
		const onMove = (event: PointerEvent) => {
			if (blockMenuOpen || dndActive) return;
			if (!(event.target instanceof Node)) {
				scheduleHandleClose();
				return;
			}
			const el =
				event.target.nodeType === 1 ? (event.target as HTMLElement) : event.target.parentElement;
			if (el?.closest('[data-edytor-block-handle-host]')) {
				cancelHandleClose();
				handleHovering = true;
				return;
			}
			if (el && root.contains(el)) {
				const id = resolveHandleTarget(el, root, event.clientY);
				if (id) {
					cancelHandleClose();
					handleHovering = true;
					ctrl.hover(id);
					return;
				}
			}
			const rr = root.getBoundingClientRect();
			const rtl = getComputedStyle(root).direction === 'rtl';
			const inGutter = rtl
				? event.clientX >= rr.right - 8 && event.clientX <= rr.right + 72
				: event.clientX >= rr.left - 72 && event.clientX <= rr.left + 8;
			if (inGutter && event.clientY >= rr.top && event.clientY <= rr.bottom) {
				const id = resolveGutterBlock(root, event.clientY);
				if (id) {
					cancelHandleClose();
					handleHovering = true;
					ctrl.hover(id);
					return;
				}
			}
			scheduleHandleClose();
		};
		const onLeave = () => {
			if (!blockMenuOpen) scheduleHandleClose();
		};
		doc.addEventListener('pointermove', onMove, { passive: true });
		doc.addEventListener('pointerleave', onLeave);
		return () => {
			cancelHandleClose();
			doc.removeEventListener('pointermove', onMove);
			doc.removeEventListener('pointerleave', onLeave);
		};
	});

	const blockMenuAnchor = $derived.by(() => {
		const id = blockMenuBlockId;
		const root = hostEl;
		if (!id || !root) return null;
		return virtualAnchor(() => {
			const safeId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(id) : id;
			const blockEl = root.querySelector(`[data-edytor-block="${safeId}"]`) as HTMLElement | null;
			if (!blockEl) return null;
			const r = blockEl.getBoundingClientRect();
			const bType = blockEl.getAttribute('data-edytor-type');
			const content =
				bType !== 'code' && bType !== 'image' && bType !== 'equation' && bType !== 'table'
					? (blockEl.querySelector(':scope > [data-edytor-content]') as HTMLElement | null)
					: null;
			const cr = content ? (content.getClientRects()[0] ?? content.getBoundingClientRect()) : null;
			const centerY =
				cr && cr.height > 0
					? cr.top + Math.min(cr.height, 44) / 2
					: r.top + Math.min(r.height, 28) / 2;
			const rtl = getComputedStyle(root).direction === 'rtl';
			const left = rtl ? r.right + 4 : r.left - 22;
			return {
				top: centerY - 12,
				left,
				right: left + 18,
				bottom: centerY + 12,
				width: 18,
				height: 24
			};
		});
	});

	const openBlockMenu = (blockId: BlockId, trigger: HTMLElement) => {
		if (!blockMenuCtrl) return;
		if (blockMenuCtrl.isOpen && blockMenuCtrl.blockId === blockId) {
			blockMenuCtrl.close('action');
			return;
		}
		blockMenuCtrl.open(blockId, trigger);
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
		const root = hostEl;
		if (!root || !calloutIcons) {
			calloutPicker = null;
			return;
		}
		const onCalloutIcon = (event: Event) => {
			const detail = (event as CustomEvent<{ blockId?: BlockId; anchor?: HTMLElement }>).detail;
			if (!detail?.blockId || !detail.anchor) return;
			if (calloutPicker?.blockId === detail.blockId) {
				calloutPicker = null;
			} else {
				calloutPicker = { blockId: detail.blockId, anchor: detail.anchor };
			}
		};
		const onDocDown = (event: MouseEvent) => {
			if (!calloutPicker) return;
			const target = event.target as HTMLElement | null;
			if (
				target?.closest('[data-document-editor-menu="callout-icons"]') ||
				target?.closest('[data-edytor-callout-icon]')
			) {
				return;
			}
			calloutPicker = null;
		};
		root.addEventListener('edytor:callout-icon', onCalloutIcon);
		root.ownerDocument.addEventListener('mousedown', onDocDown);
		return () => {
			root.removeEventListener('edytor:callout-icon', onCalloutIcon);
			root.ownerDocument.removeEventListener('mousedown', onDocDown);
		};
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

	const resolveEquationAnchor = (
		root: HTMLElement | null,
		blockId: BlockId,
		atomId?: string
	): HTMLElement | null => {
		if (!root) return null;
		const escBlock = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(blockId) : blockId;
		if (atomId) {
			const escAtom = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(atomId) : atomId;
			const atomEl = root.querySelector(
				`[data-edytor-block="${escBlock}"] [data-edytor-atom="${escAtom}"]`
			) as HTMLElement | null;
			return (
				(atomEl?.matches('[data-edytor-inline-equation]')
					? atomEl
					: (atomEl?.querySelector('[data-edytor-inline-equation]') as HTMLElement | null)) ??
				atomEl
			);
		}
		return (
			(root.querySelector(
				`[data-edytor-block="${escBlock}"] [data-edytor-equation]`
			) as HTMLElement | null) ??
			(root.querySelector(`[data-edytor-block="${escBlock}"]`) as HTMLElement | null)
		);
	};

	const eqTargetKey = $derived(
		equationTarget ? `${equationTarget.blockId}\0${equationTarget.atomId ?? ''}` : null
	);
	const equationAnchor = $derived.by(() => {
		const key = eqTargetKey;
		const root = hostEl;
		if (!key || !root) return null;
		const sep = key.indexOf('\0');
		const blockId = key.slice(0, sep);
		const atomId = key.slice(sep + 1) || undefined;
		return virtualAnchor(() => {
			const el = resolveEquationAnchor(root, blockId, atomId);
			return el ? el.getBoundingClientRect() : null;
		});
	});

	const updateInlineEquation = (blockId: BlockId, atomId: string, tex: string) => {
		if (!ed) return;
		const blk = ed.doc.block(blockId);
		if (!blk) return;
		let offset = 0;
		for (const run of blk.runs) {
			if ('atom' in run && run.id === atomId) {
				if (equationTarget?.atomId === atomId) equationTarget.edited = true;
				ed.transact((tx) => {
					tx.splice(blockId, offset, 1, { id: atomId, type: run.type, data: { ...run.data, tex } });
				});
				const fresh = resolveEquationAnchor(hostEl, blockId, atomId);
				if (fresh && equationTarget?.atomId === atomId && equationTarget.anchor !== fresh) {
					equationTarget.anchor = fresh;
				}
				return;
			}
			offset += 'atom' in run ? 1 : run.text.length;
		}
	};

	const closeEquationPanel = (restoreFocus = false) => {
		const target = equationTarget;
		if (target?.atomId && !target.expression.trim() && ed) {
			if (target.createdEmpty && !target.edited) {
				ed.undo();
			} else {
				const blk = ed.doc.block(target.blockId);
				let offset = 0;
				for (const run of blk?.runs ?? []) {
					if ('atom' in run && run.id === target.atomId) {
						ed.transact((tx) => {
							tx.splice(target.blockId, offset, 1);
							tx.select(caret(target.blockId, offset));
						});
						break;
					}
					offset += 'atom' in run ? 1 : run.text.length;
				}
			}
		}
		equationTarget = null;
		if (restoreFocus) hostEl?.focus({ preventScroll: true });
	};

	const openEquationTarget = (blockId: BlockId, atomId?: string, createdEmpty = false): boolean => {
		const current = ed;
		const root = hostEl;
		if (!current || !root || isReadonly) return false;
		if (
			equationTarget &&
			(equationTarget.blockId !== blockId || equationTarget.atomId !== atomId)
		) {
			closeEquationPanel(false);
		}
		if (atomId) {
			const inlineEl = resolveEquationAnchor(root, blockId, atomId);
			if (!inlineEl) return false;
			const expr = inlineEl.getAttribute('data-tex') ?? '';
			equationTarget = {
				blockId,
				atomId,
				display: false,
				expression: expr,
				anchor: inlineEl,
				createdEmpty: createdEmpty && !expr.trim(),
				edited: false
			};
			return true;
		}
		const blk = current.doc.block(blockId);
		if (blk?.type !== 'equation') return false;
		const anchor = resolveEquationAnchor(root, blockId);
		if (!anchor) return false;
		const expr =
			typeof blk.data?.tex === 'string'
				? blk.data.tex
				: typeof blk.data?.expression === 'string'
					? blk.data.expression
					: '';
		equationTarget = { blockId, display: true, expression: expr, anchor };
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
		const onClick = (event: MouseEvent) => {
			const target = event.target as HTMLElement | null;
			if (!target) return;
			const inlineEl = target.closest('[data-edytor-inline-equation]') as HTMLElement | null;
			if (inlineEl && root.contains(inlineEl)) {
				const blockEl = inlineEl.closest('[data-edytor-block]') as HTMLElement | null;
				const atomEl = inlineEl.closest('[data-edytor-atom]') as HTMLElement | null;
				const blockId = blockEl?.getAttribute('data-edytor-block');
				const atomId = atomEl?.getAttribute('data-edytor-atom') ?? undefined;
				if (blockId && atomId) {
					openEquationTarget(blockId, atomId, false);
					return;
				}
			}
			const eqEl = target.closest('[data-edytor-equation]') as HTMLElement | null;
			if (eqEl && root.contains(eqEl)) {
				const blockEl = eqEl.closest('[data-edytor-block]') as HTMLElement | null;
				const blockId = blockEl?.getAttribute('data-edytor-block');
				if (blockId) openEquationTarget(blockId);
			}
		};
		const onOpenEquation = (event: Event) => {
			const detail = (event as CustomEvent<{ blockId?: BlockId; atomId?: string }>).detail;
			if (detail?.blockId && openEquationTarget(detail.blockId, detail.atomId, true)) {
				event.preventDefault();
			}
		};
		const onOpenBlockMenu = (event: Event) => {
			if (!blockMenuCtrl) return;
			const detail = (event as CustomEvent<{ blockId?: BlockId }>).detail;
			const id =
				detail?.blockId ??
				(current.selection?.kind === 'range'
					? current.selection.focus.block
					: current.selection?.ids[0]);
			if (!id || !current.doc.block(id)) return;
			const esc = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(id) : id;
			const blockEl = root.querySelector(`[data-edytor-block="${esc}"]`) as HTMLElement | null;
			blockMenuCtrl.open(id, blockEl);
		};
		const onDocDown = (event: MouseEvent) => {
			if (!equationTarget) return;
			const target = event.target as HTMLElement | null;
			if (
				target?.closest('[data-edytor-equation-editor]') ||
				target?.closest('[data-edytor-equation]') ||
				target?.closest('[data-edytor-inline-equation]')
			) {
				return;
			}
			closeEquationPanel(false);
		};
		root.addEventListener('click', onClick);
		root.addEventListener('edytor:open-equation', onOpenEquation);
		root.addEventListener('edytor:open-block-menu', onOpenBlockMenu);
		root.ownerDocument.addEventListener('mousedown', onDocDown);
		return () => {
			root.removeEventListener('click', onClick);
			root.removeEventListener('edytor:open-equation', onOpenEquation);
			root.removeEventListener('edytor:open-block-menu', onOpenBlockMenu);
			root.ownerDocument.removeEventListener('mousedown', onDocDown);
		};
	});

	// ── Link hover card state ─────────────────────────────────────────────
	let linkHover = $state<{
		href: string;
		blockId: BlockId;
		linkText: string;
		anchor: HTMLAnchorElement;
	} | null>(null);
	let linkCloseTimer: ReturnType<typeof setTimeout> | null = null;

	const cancelLinkClose = () => {
		if (linkCloseTimer !== null) {
			clearTimeout(linkCloseTimer);
			linkCloseTimer = null;
		}
	};
	const scheduleLinkClose = () => {
		if (linkCloseTimer !== null) return;
		linkCloseTimer = setTimeout(() => {
			linkCloseTimer = null;
			linkHover = null;
		}, 160);
	};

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

	$effect(() => {
		const root = hostEl;
		if (!root) {
			linkHover = null;
			return;
		}
		const onMove = (event: PointerEvent) => {
			const target = event.target as HTMLElement | null;
			const a = target?.closest('a[href]') as HTMLAnchorElement | null;
			if (a && root.contains(a)) {
				const blockEl = a.closest('[data-edytor-block]') as HTMLElement | null;
				const blockId = blockEl?.getAttribute('data-edytor-block');
				const href = a.getAttribute('href') ?? '';
				if (blockId && href) {
					cancelLinkClose();
					if (linkHover?.anchor !== a) {
						linkHover = { href, blockId, linkText: a.textContent ?? '', anchor: a };
					}
					return;
				}
			}
			if (linkHover && !target?.closest('[data-edytor-link-card]')) {
				scheduleLinkClose();
			}
		};
		const onLeave = () => {
			if (linkHover) scheduleLinkClose();
		};
		root.addEventListener('pointermove', onMove, { passive: true });
		root.addEventListener('pointerleave', onLeave);
		return () => {
			cancelLinkClose();
			root.removeEventListener('pointermove', onMove);
			root.removeEventListener('pointerleave', onLeave);
		};
	});

	// ── Image toolbar state ───────────────────────────────────────────────
	let imageTarget = $state<{ blockId: BlockId; anchor: HTMLElement } | null>(null);
	let imageCloseTimer: ReturnType<typeof setTimeout> | null = null;

	const cancelImageClose = () => {
		if (imageCloseTimer !== null) {
			clearTimeout(imageCloseTimer);
			imageCloseTimer = null;
		}
	};
	const scheduleImageClose = () => {
		if (imageCloseTimer !== null) return;
		imageCloseTimer = setTimeout(() => {
			imageCloseTimer = null;
			imageTarget = null;
		}, 160);
	};

	$effect(() => {
		const root = hostEl;
		const current = ed;
		if (!root || !current || isReadonly || !imageToolbar) {
			imageTarget = null;
			return;
		}
		const onMove = (event: PointerEvent) => {
			const target = event.target as HTMLElement | null;
			const imgBlock = target?.closest('[data-edytor-type="image"]') as HTMLElement | null;
			if (imgBlock && root.contains(imgBlock)) {
				const blockId = imgBlock.getAttribute('data-edytor-block');
				if (blockId) {
					cancelImageClose();
					const anchor =
						(imgBlock.querySelector('.v9-image-media') as HTMLElement | null) ?? imgBlock;
					if (imageTarget?.blockId !== blockId || imageTarget.anchor !== anchor) {
						imageTarget = { blockId, anchor };
					}
					return;
				}
			}
			if (
				imageTarget &&
				!target?.closest('[data-image-toolbar]') &&
				!target?.closest('[data-edytor-image-alt-panel]')
			) {
				scheduleImageClose();
			}
		};
		const onLeave = () => {
			if (imageTarget) scheduleImageClose();
		};
		root.addEventListener('pointermove', onMove, { passive: true });
		root.addEventListener('pointerleave', onLeave);
		return () => {
			cancelImageClose();
			root.removeEventListener('pointermove', onMove);
			root.removeEventListener('pointerleave', onLeave);
		};
	});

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
		const codeMounts = new Map<
			BlockId,
			{ slot: HTMLElement; header: HTMLElement; inst: Record<string, unknown> }
		>();
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- Imperative DOM island cache scoped to this effect.
		const mediaMounts = new Map<
			BlockId,
			{ slot: HTMLElement; kind: MediaEmptyKind; host: HTMLElement; inst: Record<string, unknown> }
		>();
		const esc = (id: string) => (typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(id) : id);

		const isEmptyMedia = (id: BlockId, type: string, data: Record<string, unknown>): boolean => {
			if (isMediaUploading(current, id)) return false;
			if (type === 'image') return !safeImageSrc(data.src);
			if (type === 'embed' || type === 'bookmark') return !safeWebUrl(data.url ?? data.src);
			return !safeMediaSrc(data.src);
		};

		const dropCode = (id: BlockId) => {
			const entry = codeMounts.get(id);
			if (!entry) return;
			void unmount(entry.inst);
			entry.slot.remove();
			codeMounts.delete(id);
			if (codeLangTarget?.blockId === id) codeLangTarget = null;
		};

		const dropMedia = (id: BlockId) => {
			const entry = mediaMounts.get(id);
			if (!entry) return;
			void unmount(entry.inst);
			entry.slot.remove();
			mediaMounts.delete(id);
		};

		const syncOne = (id: BlockId) => {
			const blk = current.doc.block(id);
			if (!blk) {
				dropCode(id);
				dropMedia(id);
				return;
			}
			if (blk.type === 'code') {
				dropMedia(id);
				const prev = codeMounts.get(id);
				if (prev && prev.slot.isConnected && prev.header.isConnected) return;
				const header = root.querySelector(
					`[data-edytor-block="${esc(id)}"] > [data-edytor-code-header]`
				) as HTMLElement | null;
				if (!header) {
					dropCode(id);
					return;
				}
				if (prev) dropCode(id);
				const slot = root.ownerDocument.createElement('div');
				slot.className = 'edytor-code-header-slot';
				slot.setAttribute('data-edytor-control', '');
				header.appendChild(slot);
				const inst = mount(DocumentEditorCodeHeader, {
					target: slot,
					context: contexts,
					props: {
						editor: current,
						blockId: id,
						editable: !ro,
						onOpenLanguages: (trigger: HTMLElement) => {
							codeLangTarget =
								codeLangTarget?.blockId === id ? null : { blockId: id, anchor: trigger };
						}
					}
				});
				codeMounts.set(id, { slot, header, inst });
				return;
			}
			dropCode(id);
			if (mountEmpty && MEDIA_EMPTY_KINDS.has(blk.type) && isEmptyMedia(id, blk.type, blk.data)) {
				const kind = blk.type as MediaEmptyKind;
				const prev = mediaMounts.get(id);
				if (prev && prev.kind === kind && prev.slot.isConnected && prev.host.isConnected) return;
				const blockEl = root.querySelector(
					`[data-edytor-block="${esc(id)}"]`
				) as HTMLElement | null;
				if (!blockEl) {
					dropMedia(id);
					return;
				}
				if (prev) dropMedia(id);
				const resolvedUpload =
					upload ??
					(kind === 'image' || kind === 'video' || kind === 'audio' || kind === 'file'
						? mediaUploaderOf(current, kind)
						: undefined);
				const slot = root.ownerDocument.createElement('div');
				slot.className = 'edytor-media-empty-slot';
				slot.setAttribute('data-edytor-control', '');
				slot.contentEditable = 'false';
				blockEl.appendChild(slot);
				const inst = mount(DocumentEditorMediaEmpty, {
					target: slot,
					context: contexts,
					props: { editor: current, blockId: id, kind, upload: resolvedUpload, readonly: ro }
				});
				mediaMounts.set(id, { slot, kind, host: blockEl, inst });
				return;
			}
			dropMedia(id);
		};

		const syncIslands = (change?: ChangeReport) => {
			if (!change) {
				for (const id of current.doc.order()) syncOne(id);
				return;
			}
			for (const id of change.removed) {
				dropCode(id);
				dropMedia(id);
			}
			for (const id of change.dirty) syncOne(id);
			if (change.orderChanged.size > 0) {
				for (const [id, entry] of [...codeMounts]) {
					if (!entry.slot.isConnected) syncOne(id);
				}
				for (const [id, entry] of [...mediaMounts]) {
					if (!entry.slot.isConnected) syncOne(id);
				}
			}
		};

		syncIslands();
		const offChange = current.onChange((c) => syncIslands(c));
		const onDocDown = (event: MouseEvent) => {
			if (!codeLangTarget) return;
			const target = event.target as HTMLElement | null;
			if (
				target?.closest('[data-edytor-code-language-menu]') ||
				target?.closest('[data-edytor-code-language]')
			) {
				return;
			}
			codeLangTarget = null;
		};
		root.ownerDocument.addEventListener('mousedown', onDocDown);
		return () => {
			offChange();
			root.ownerDocument.removeEventListener('mousedown', onDocDown);
			root.removeAttribute('data-edytor-chrome-active');
			for (const entry of codeMounts.values()) {
				void unmount(entry.inst);
				entry.slot.remove();
			}
			codeMounts.clear();
			for (const entry of mediaMounts.values()) {
				void unmount(entry.inst);
				entry.slot.remove();
			}
			mediaMounts.clear();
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
		rowEl: HTMLElement;
		cellEl: HTMLElement;
	};
	let tableHover = $state<TableHover | null>(null);
	let tableRect = $state<{ width: number; height: number } | null>(null);

	$effect(() => {
		const th = tableHover;
		const current = ed;
		if (!th || !current) {
			tableRect = null;
			return;
		}
		const el = th.tableEl;
		const win = el.ownerDocument.defaultView;
		let raf = 0;
		let lastW = -1;
		let lastH = -1;
		const measure = () => {
			if (!el.isConnected) return;
			const r = el.getBoundingClientRect();
			const width = Math.round(r.width);
			const height = Math.round(r.height);
			if (lastW !== width || lastH !== height) {
				lastW = width;
				lastH = height;
				tableRect = { width, height };
			}
		};
		const schedule = () => {
			if (raf) return;
			if (win?.requestAnimationFrame) {
				raf = win.requestAnimationFrame(() => {
					raf = 0;
					measure();
				});
			} else {
				measure();
			}
		};
		measure();
		const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
		ro?.observe(el);
		win?.addEventListener('resize', schedule, { passive: true });
		const offChange = current.onChange((c) => {
			if (c.dirty.has(th.tableId) || c.orderChanged.has(th.tableId)) schedule();
		});
		return () => {
			if (raf) win?.cancelAnimationFrame?.(raf);
			ro?.disconnect();
			win?.removeEventListener('resize', schedule);
			offChange();
		};
	});

	let tableMenu = $state<{
		kind: 'row' | 'column';
		tableId: BlockId;
		rowId: BlockId;
		rowIndex: number;
		colIndex: number;
		anchor: HTMLElement;
	} | null>(null);
	let tableDragging = $state(false);
	let tableCloseTimer: ReturnType<typeof setTimeout> | null = null;

	const cancelTableClose = () => {
		if (tableCloseTimer !== null) {
			clearTimeout(tableCloseTimer);
			tableCloseTimer = null;
		}
	};
	const scheduleTableClose = () => {
		if (tableCloseTimer !== null) return;
		tableCloseTimer = setTimeout(() => {
			tableCloseTimer = null;
			if (!tableMenu && !tableDragging) tableHover = null;
		}, 160);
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
		const onMove = (event: PointerEvent) => {
			if (dndActive || blockMenuOpen || tableDragging) return;
			const target = event.target as HTMLElement | null;
			if (
				target?.closest('[data-edytor-table-chrome]') ||
				target?.closest('[data-document-editor-menu="table"]')
			) {
				cancelTableClose();
				return;
			}
			const cellEl = target?.closest('[data-edytor-type="tableCell"]') as HTMLElement | null;
			if (cellEl && root.contains(cellEl)) {
				const rowEl = cellEl.closest('[data-edytor-type="tableRow"]') as HTMLElement | null;
				const tableEl = rowEl?.closest('[data-edytor-type="table"]') as HTMLElement | null;
				const tableId = tableEl?.getAttribute('data-edytor-block');
				const rowId = rowEl?.getAttribute('data-edytor-block');
				const cellId = cellEl.getAttribute('data-edytor-block');
				if (tableId && rowId && cellId && tableEl && rowEl) {
					cancelTableClose();
					const rowIndex = current.doc.children(tableId).indexOf(rowId);
					const colIndex = current.doc.children(rowId).indexOf(cellId);
					if (rowIndex >= 0 && colIndex >= 0) {
						if (
							tableHover?.tableId !== tableId ||
							tableHover.rowId !== rowId ||
							tableHover.colIndex !== colIndex
						) {
							tableHover = { tableId, rowId, rowIndex, colIndex, tableEl, rowEl, cellEl };
						}
					}
					return;
				}
			}
			if (tableHover) scheduleTableClose();
		};
		const onLeave = () => {
			if (tableHover) scheduleTableClose();
		};
		const onDocDown = (event: MouseEvent) => {
			if (!tableMenu) return;
			const target = event.target as HTMLElement | null;
			if (
				target?.closest('[data-document-editor-menu="table"]') ||
				target?.closest('[data-edytor-table-grip]')
			) {
				return;
			}
			tableMenu = null;
		};
		doc.addEventListener('pointermove', onMove, { passive: true });
		doc.addEventListener('pointerleave', onLeave);
		doc.addEventListener('mousedown', onDocDown);
		return () => {
			cancelTableClose();
			doc.removeEventListener('pointermove', onMove);
			doc.removeEventListener('pointerleave', onLeave);
			doc.removeEventListener('mousedown', onDocDown);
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
		const offPaste = onUrlPaste(current, ({ blockId, url }) => {
			const safeId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(blockId) : blockId;
			const anchor =
				(root.querySelector(`[data-edytor-block="${safeId}"]`) as HTMLElement | null) ?? root;
			urlPaste = { blockId, url, anchor };
		});
		const onDocDown = (e: PointerEvent) => {
			if (!urlPaste || !(e.target instanceof Node)) return;
			const el = e.target.nodeType === 1 ? (e.target as HTMLElement) : e.target.parentElement;
			if (el?.closest('[data-edytor-url-paste-menu]')) return;
			urlPaste = null;
		};
		const doc = root.ownerDocument;
		doc.addEventListener('pointerdown', onDocDown, true);
		return () => {
			offPaste();
			doc.removeEventListener('pointerdown', onDocDown, true);
		};
	});

	const urlPasteOptions = $derived.by<UrlPasteOption[]>(() => {
		const up = urlPaste;
		const current = ed;
		if (!up || !current) return [];
		const opts: UrlPasteOption[] = [
			{
				id: 'link',
				run: () => {
					hostEl?.focus({ preventScroll: true });
				}
			}
		];
		const embed = embedSourceOf(up.url);
		if (embed && current.blocks.has('embed')) {
			opts.push({
				id: 'embed',
				run: () => {
					current.backend.stopCapturing();
					current.transact((tx) => {
						if (!tx.doc.block(up.blockId)) return;
						const len = tx.doc.lengthOf(up.blockId);
						if (len > 0) tx.splice(up.blockId, 0, len);
						tx.patch(up.blockId, { type: 'embed', data: { url: up.url } });
						tx.select({ kind: 'blocks', ids: [up.blockId] });
					});
					current.backend.stopCapturing();
					hostEl?.focus({ preventScroll: true });
				}
			});
		}
		if (current.blocks.has('bookmark')) {
			opts.push({
				id: 'bookmark',
				run: () => {
					current.backend.stopCapturing();
					current.transact((tx) => {
						if (!tx.doc.block(up.blockId)) return;
						const len = tx.doc.lengthOf(up.blockId);
						if (len > 0) tx.splice(up.blockId, 0, len);
						tx.patch(up.blockId, { type: 'bookmark', data: { url: up.url } });
						tx.select({ kind: 'blocks', ids: [up.blockId] });
					});
					current.backend.stopCapturing();
					hostEl?.focus({ preventScroll: true });
				}
			});
		}
		return opts;
	});

	// ── Comments state ─────────────────────────────────────────────────────
	let commentsState = $state<CommentsState>({ threads: [], activeThreadId: null });
	$effect(() => {
		if (!comments) {
			commentsState = { threads: [], activeThreadId: null };
			commentingDraft = false;
			commentDraftSelection = null;
			return;
		}
		commentsState = comments.state;
		return comments.subscribe((next) => {
			commentsState = next;
		});
	});

	$effect(() => {
		const root = hostEl;
		const ctrl = comments;
		const threads = commentsState.threads;
		const activeId = commentsState.activeThreadId;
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

	const visibleThreads = $derived(
		commentsState.threads.filter((item) => showResolvedComments || !item.resolved)
	);

	// ── Suggestions state ──────────────────────────────────────────────────
	const EMPTY_REVIEW_STATE: ReviewState = {
		mode: 'edit',
		suggesting: false,
		access: 'write',
		items: [],
		changes: []
	};
	let suggestionsState = $state<ReviewState>(EMPTY_REVIEW_STATE);
	$effect(() => {
		if (!suggestions) {
			suggestionsState = EMPTY_REVIEW_STATE;
			return;
		}
		suggestionsState = suggestions.state;
		return suggestions.subscribe((next) => {
			suggestionsState = next;
		});
	});
</script>

{#if ed}
	{#if toolbarCtrl}
		<DocumentEditorToolbar
			controller={toolbarCtrl}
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
	{#if slashCtrl}
		<DocumentEditorSlashMenu
			controller={slashCtrl}
			host={hostEl}
			searchable={slashSearchable}
			anchor={slashSearchable ? slashInsertAnchor : undefined}
		/>
	{/if}
	{#if urlPaste && urlPasteOptions.length > 0 && !isReadonly}
		<DocumentEditorUrlPasteMenu
			options={urlPasteOptions}
			anchor={urlPaste.anchor}
			onClose={() => (urlPaste = null)}
		/>
	{/if}
	{#if handlesCtrl}
		<DocumentEditorBlockHandle
			controller={handlesCtrl}
			editor={ed}
			host={hostEl}
			draggable={Boolean(dnd)}
			readonly={isReadonly}
			pinnedBlockId={blockMenuOpen ? blockMenuBlockId : null}
			menuId={blockMenuId}
			hidden={dndActive || (!handleHovering && !blockMenuOpen)}
			onAdd={slashCtrl ? openPlusInsertMenu : undefined}
			onOpenMenu={openBlockMenu}
		/>
	{/if}
	{#if blockMenuCtrl}
		<DocumentEditorBlockMenu
			controller={blockMenuCtrl}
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
			onClose={() => (calloutPicker = null)}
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
	{#if linkHover}
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div class="contents" onpointerenter={cancelLinkClose} onpointerleave={scheduleLinkClose}>
			<DocumentEditorLinkCard
				href={linkHover.href}
				anchor={linkHover.anchor}
				onEdit={!isReadonly
					? () => {
							const lh = linkHover;
							if (!lh || !ed) return;
							const range = findLinkRunRange(ed, lh.blockId, lh.href, lh.linkText);
							if (range) {
								ed.setSelection(
									rangeSelection(
										{ block: lh.blockId, offset: range.start },
										{ block: lh.blockId, offset: range.end }
									)
								);
								hostEl?.focus({ preventScroll: true });
							}
							linkHover = null;
						}
					: undefined}
				onRemove={!isReadonly
					? () => {
							const lh = linkHover;
							if (!lh || !ed) return;
							const range = findLinkRunRange(ed, lh.blockId, lh.href, lh.linkText);
							if (range) {
								ed.transact((tx) => {
									tx.format(lh.blockId, range.start, range.end - range.start, { link: null });
								});
							}
							linkHover = null;
						}
					: undefined}
			/>
		</div>
	{/if}
	{#if imageTarget && !isReadonly}
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div class="contents" onpointerenter={cancelImageClose} onpointerleave={scheduleImageClose}>
			<DocumentEditorImageToolbar
				editor={ed}
				blockId={imageTarget.blockId}
				anchor={imageTarget.anchor}
			/>
		</div>
	{/if}
	{#if tableHover && !isReadonly}
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			class="z-35 flex items-center justify-center"
			data-edytor-table-chrome
			onpointerenter={cancelTableClose}
			onpointerleave={scheduleTableClose}
			{@attach floatPosition(() => tableHover?.rowEl ?? null, { placement: 'left', gap: -9 })}
		>
			<DocumentEditorTableChrome
				editor={ed}
				tableId={tableHover.tableId}
				tableEl={tableHover.tableEl}
				rowId={tableHover.rowId}
				rowIndex={tableHover.rowIndex}
				colIndex={tableHover.colIndex}
				kind="row"
				mode="grip"
				onDragChange={(d) => {
					tableDragging = d;
					if (d) {
						cancelTableClose();
						tableMenu = null;
					}
				}}
				onOpenMenu={(trigger) => {
					const th = tableHover;
					if (!th) return;
					tableMenu =
						tableMenu?.kind === 'row' && tableMenu.rowId === th.rowId
							? null
							: {
									kind: 'row',
									tableId: th.tableId,
									rowId: th.rowId,
									rowIndex: th.rowIndex,
									colIndex: th.colIndex,
									anchor: trigger
								};
				}}
			/>
		</div>
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			class="z-35 flex items-center justify-center"
			data-edytor-table-chrome
			onpointerenter={cancelTableClose}
			onpointerleave={scheduleTableClose}
			{@attach floatPosition(
				() => {
					const th = tableHover;
					if (!th) return null;
					return {
						getBoundingClientRect: () => {
							const tr = th.tableEl.getBoundingClientRect();
							const cr = th.cellEl.getBoundingClientRect();
							return {
								top: tr.top,
								bottom: tr.top,
								left: cr.left,
								right: cr.right,
								width: cr.width,
								height: 0,
								x: cr.left,
								y: tr.top,
								toJSON: () => ({})
							};
						}
					};
				},
				{ placement: 'top', gap: -9 }
			)}
		>
			<DocumentEditorTableChrome
				editor={ed}
				tableId={tableHover.tableId}
				tableEl={tableHover.tableEl}
				rowId={tableHover.rowId}
				rowIndex={tableHover.rowIndex}
				colIndex={tableHover.colIndex}
				kind="column"
				mode="grip"
				onDragChange={(d) => {
					tableDragging = d;
					if (d) {
						cancelTableClose();
						tableMenu = null;
					}
				}}
				onOpenMenu={(trigger) => {
					const th = tableHover;
					if (!th) return;
					tableMenu =
						tableMenu?.kind === 'column' && tableMenu.colIndex === th.colIndex
							? null
							: {
									kind: 'column',
									tableId: th.tableId,
									rowId: th.rowId,
									rowIndex: th.rowIndex,
									colIndex: th.colIndex,
									anchor: trigger
								};
				}}
			/>
		</div>
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			class="z-35 flex items-center justify-center"
			data-edytor-table-chrome
			onpointerenter={cancelTableClose}
			onpointerleave={scheduleTableClose}
			style:width={tableRect ? `${tableRect.width}px` : undefined}
			{@attach floatPosition(() => tableHover?.tableEl ?? null, { placement: 'bottom', gap: 4 })}
		>
			<DocumentEditorTableChrome editor={ed} tableId={tableHover.tableId} kind="row" mode="add" />
		</div>
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			class="z-35 flex items-center justify-center"
			data-edytor-table-chrome
			onpointerenter={cancelTableClose}
			onpointerleave={scheduleTableClose}
			style:height={tableRect ? `${tableRect.height}px` : undefined}
			{@attach floatPosition(() => tableHover?.tableEl ?? null, { placement: 'right', gap: 4 })}
		>
			<DocumentEditorTableChrome
				editor={ed}
				tableId={tableHover.tableId}
				kind="column"
				mode="add"
			/>
		</div>
	{/if}
	{#if codeLangTarget && !isReadonly}
		<DocumentEditorLanguageMenu
			editor={ed}
			blockId={codeLangTarget.blockId}
			current={String(ed.doc.block(codeLangTarget.blockId)?.data?.language ?? 'javascript')}
			anchor={codeLangTarget.anchor}
			onClose={() => (codeLangTarget = null)}
		/>
	{/if}
	{#if tableMenu && !isReadonly}
		<DocumentEditorTableChrome
			editor={ed}
			tableId={tableMenu.tableId}
			rowId={tableMenu.rowId}
			rowIndex={tableMenu.rowIndex}
			colIndex={tableMenu.colIndex}
			kind={tableMenu.kind}
			mode="menu"
			anchor={tableMenu.anchor}
			onClose={() => (tableMenu = null)}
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
	{#if suggestions && suggestionsState.items.length > 0}
		<div class="gap-xs mt-sm flex flex-col" data-edytor-chrome-suggestions>
			{#each suggestionsState.items as item (item.id)}
				<DocumentEditorSuggestionBar
					controller={suggestions}
					suggestion={item}
					readonly={isReadonly}
				/>
			{/each}
		</div>
	{/if}
	{#if comments && (commentingDraft || visibleThreads.length > 0 || commentsState.threads.length > 0)}
		<aside class="gap-sm mt-md flex flex-col" data-edytor-chrome-comments>
			{#if commentsState.threads.length > 0}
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
					active={commentsState.activeThreadId === thread.id}
					readonly={isReadonly}
				/>
			{/each}
		</aside>
	{/if}
{/if}
<div data-edytor-live aria-live="polite" aria-atomic="true" class="sr-only">
	{liveAnnouncement}
</div>
