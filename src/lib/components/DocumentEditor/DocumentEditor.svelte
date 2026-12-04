<!--
	A Notion-style document editor on edytor 8: edytor's starter editor (every bundled plugin, its
	slash and block menus, toolbar, handles, tables, media, comments and suggestions) drawn with
	entasis menus, with a Mod+K command palette. Local by default (edytor's local-first `<Edytor>`,
	no CRDT or sync code); `collaboration` loads `<CollaborativeEdytor>` and presence on demand.
	`history` adds a version history panel, loaded the first time it opens; `<Theme webmcp>` exposes
	the document to agents through `documentEditor.webmcp.ts`, loaded only then.
-->
<script lang="ts">
	import { getAllContexts, onMount, untrack } from 'svelte';
	import {
		Edytor,
		commentsController,
		convertToKind,
		findController,
		sharedSuggestionsController,
		turnCommands,
		type BlockHandleSnippetPayload,
		type BlockMenuController,
		type CalloutIconPicker,
		type Caret,
		type CodeHeader,
		type CommentCardPayload,
		type CommentsController,
		type EdytorInstance,
		type EquationEditor,
		type FindController,
		type ImageToolbar,
		type JSONBlock,
		type JSONDoc,
		type LanguageMenu,
		type MarqueeBoxPayload,
		type MediaEmptyController,
		type MentionItem,
		type PageLinkItem,
		type Plugin,
		type SlashMenuController,
		type SuggestionBarPayload,
		type TableAddPayload,
		type TableChrome,
		type TableGripPayload,
		type ToolbarController,
		type TriggerMenuController,
		type UrlPasteController
	} from 'edytor';
	import { useI18n } from '$lib/i18n/context.svelte.js';
	import { useWebMCPExposure } from '$lib/utils/webmcp/webmcp.exposure.svelte.js';
	import { actAsAgent, isAgentAction } from '$lib/utils/webmcp/webmcp.agent.js';
	import Button from '../Button/Button.svelte';
	import Command from '../Command/Command.svelte';
	import type { CommandGroup } from '../Command/command.props.js';
	import Spinner from '../Spinner/Spinner.svelte';
	import { pencilSimpleIcon } from '../Icons/pencilSimple.js';
	import { magnifyingGlassIcon } from '../Icons/magnifyingGlass.js';
	import { chatCircleTextIcon } from '../Icons/chatCircleText.js';
	import { checkCircleIcon } from '../Icons/checkCircle.js';
	import { arrowUUpLeftIcon } from '../Icons/arrowUUpLeft.js';
	import { arrowClockwiseIcon } from '../Icons/arrowClockwise.js';
	import { textHOneIcon } from '../Icons/textHOne.js';
	import { textHTwoIcon } from '../Icons/textHTwo.js';
	import { textHThreeIcon } from '../Icons/textHThree.js';
	import { clockCounterClockwiseIcon } from '../Icons/clockCounterClockwise.js';
	import { xIcon } from '../Icons/x.js';
	import { checkIcon } from '../Icons/check.js';
	import DocumentEditorContext from './DocumentEditorContext.svelte';
	import DocumentEditorSlashMenu from './DocumentEditorSlashMenu.svelte';
	import DocumentEditorTriggerMenu from './DocumentEditorTriggerMenu.svelte';
	import DocumentEditorBlockMenu from './DocumentEditorBlockMenu.svelte';
	import DocumentEditorBlockHandle from './DocumentEditorBlockHandle.svelte';
	import DocumentEditorToolbar from './DocumentEditorToolbar.svelte';
	import DocumentEditorLinkCard from './DocumentEditorLinkCard.svelte';
	import DocumentEditorUrlPasteMenu from './DocumentEditorUrlPasteMenu.svelte';
	import DocumentEditorCodeHeader from './DocumentEditorCodeHeader.svelte';
	import DocumentEditorLanguageMenu from './DocumentEditorLanguageMenu.svelte';
	import DocumentEditorCalloutIcons from './DocumentEditorCalloutIcons.svelte';
	import DocumentEditorTableChrome from './DocumentEditorTableChrome.svelte';
	import DocumentEditorEquationPanel from './DocumentEditorEquationPanel.svelte';
	import DocumentEditorImageToolbar from './DocumentEditorImageToolbar.svelte';
	import DocumentEditorMediaEmpty from './DocumentEditorMediaEmpty.svelte';
	import DocumentEditorFindBar from './DocumentEditorFindBar.svelte';
	import DocumentEditorSuggestionBar from './DocumentEditorSuggestionBar.svelte';
	import DocumentEditorCommentCard from './DocumentEditorCommentCard.svelte';
	import DocumentEditorCommentsHeader from './DocumentEditorCommentsHeader.svelte';
	import DocumentEditorMarqueeBox from './DocumentEditorMarqueeBox.svelte';
	import type { DocumentEditorProps, DocumentEditorValue } from './documentEditor.props.js';
	import type {
		DocumentEditorApi,
		DocumentEditorHeading,
		DocumentEditorInsertPosition
	} from './documentEditor.api.js';
	import { useDocumentEditorTheme } from './documentEditor.theme.js';
	import { setDocumentEditorUi } from './documentEditor.context.js';
	import {
		documentEditorPlugins,
		isOn,
		type DocumentEditorChrome
	} from './documentEditor.plugins.js';
	import { edytorLabels } from './documentEditor.words.js';
	import { iconOf } from './documentEditor.icons.js';
	import type {
		DocumentEditorEdit,
		DocumentEditorToolFormat,
		DocumentEditorToolSource
	} from './documentEditor.webmcp.js';
	import './documentEditor.styles.js';

	let {
		value = $bindable(),
		defaultValue,
		onValueChange,
		format = 'json',
		readOnly = false,
		placeholder,
		label,
		plugins,
		extraPlugins,
		upload,
		people = [],
		user,
		pages,
		comments,
		collaboration,
		history,
		tool,
		commandPalette = true,
		review = true,
		nesting = true,
		size = 'normal',
		density = 'normal',
		fullWidth = false,
		// eslint-disable-next-line no-useless-assignment -- Written below, for `bind:api`.
		api = $bindable(),
		header,
		footer,
		i18n,
		class: className,
		theme,
		...attachments
	}: DocumentEditorProps = $props();

	const t = $derived(useI18n(i18n));
	const classes = $derived(useDocumentEditorTheme(theme));
	const uid = $props.id();
	const rootId = `document-editor-${uid}`;

	setDocumentEditorUi({
		get t() {
			return t;
		},
		get size() {
			return size;
		},
		get classes() {
			return classes;
		},
		person: (id) => {
			const one = people.find((person) => person.id === id);
			return one && { label: one.label, avatar: one.avatar, color: one.color };
		}
	});
	// Every context this editor sees (its own, the Theme's, the i18n catalog's), for the menus
	// edytor mounts outside this tree.
	const contexts = getAllContexts();

	// ── The view ────────────────────────────────────────────────────────────────────────────
	/** The mounted edytor view (the collaborative one once it replaced the pending one). */
	let view = $state.raw<EdytorInstance>();
	let mounted = $state(false);
	onMount(() => {
		mounted = true;
		return () => (mounted = false);
	});

	/** Hands the view to this component as each view starts (a plugin is where edytor gives it). */
	const capture: Plugin = (edytor) => {
		if (edytor) view = edytor;
		return {};
	};

	// ── The value ───────────────────────────────────────────────────────────────────────────
	type Markdown = typeof import('./documentEditor.markdown.js');
	let markdown = $state.raw<Markdown>();
	const loadMarkdown = async () => (markdown ??= await import('./documentEditor.markdown.js'));

	/** The value as it came: what the editor was given or last reported. */
	let known: DocumentEditorValue | null | undefined = untrack(() => value ?? defaultValue);
	/** The document the next mount reads (`undefined` while a markdown seed converts). */
	const seedOf = (given: DocumentEditorValue | null | undefined): JSONDoc | undefined =>
		given == null ? { children: [] } : typeof given === 'string' ? undefined : given;
	let seed = $state.raw<JSONDoc | undefined>(untrack(() => seedOf(known)));
	/** Bumped when the parent replaces the document: the editor remounts on it. */
	let revision = $state(0);

	const convertSeed = (given: string) => {
		void loadMarkdown().then((module) => {
			if (known !== given) return;
			seed = module.markdownToDocument(given);
			revision += 1;
		});
	};
	if (typeof untrack(() => known) === 'string' && typeof window !== 'undefined')
		convertSeed(known as string);
	onMount(() => {
		if (format === 'markdown') void loadMarkdown();
	});

	// A value the parent passes replaces the document; the one the editor reported does not.
	// A shared document is the source of truth: the parent's value only seeded the room.
	$effect.pre(() => {
		const next = value;
		if (next === undefined || next === known || untrack(() => collaboration)) return;
		known = next;
		if (typeof next === 'string') convertSeed(next);
		else {
			seed = seedOf($state.snapshot(next) as JSONDoc);
			revision += 1;
		}
	});

	const publish = (next: DocumentEditorValue) => {
		value = next;
		// What a bound parent holds now (its state's proxy of `next`): not a new value to load.
		known = value;
		onValueChange?.(next);
	};

	const changed = (doc: JSONDoc) => {
		if (format !== 'markdown') return publish(doc);
		const edytor = view;
		// An agent's edit stays one for `isAgentAction()` once the converter loaded.
		const agent = isAgentAction();
		void loadMarkdown().then((module) => {
			const next = () => publish(module.documentToMarkdown(doc, edytor));
			return agent ? actAsAgent(next) : next();
		});
	};

	/**
	 * Replaces the document with `doc` (a version restored on a local page): the view remounts on
	 * it, every block keeping its id, and the value is published as an edit's.
	 */
	const replaceDocument = (doc: JSONDoc) => {
		seed = doc;
		revision += 1;
		changed(doc);
	};

	// ── The plugins: read once, as edytor reads them ────────────────────────────────────────
	const marqueeContainer = `#${rootId}`;
	const labels = untrack(() => edytorLabels(t, placeholder));

	// ── Collaboration: loaded only once `collaboration` is set ──────────────────────────────
	type Collaborative = typeof import('./documentEditor.collaboration.js');
	let collaborative = $state.raw<Collaborative>();
	const shared = untrack(() => collaboration);
	onMount(() => {
		if (!shared) return;
		void import('./documentEditor.collaboration.js').then((module) => (collaborative = module));
	});
	const collaborativeProps = $derived(
		collaborative && shared ? collaborative.collaborativeProps(shared, people, user) : undefined
	);

	// ── Review: shared suggestions ──────────────────────────────────────────────────────────
	const sharedSuggestions = $derived(
		view && mounted ? sharedSuggestionsController(view) : undefined
	);
	const editable = $derived(!readOnly && !!view && !view.readonly);
	const pending = $derived((sharedSuggestions?.changes().length ?? 0) > 0);
	const showReview = $derived(review && editable && !!sharedSuggestions);

	// ── Outline, text and positions ─────────────────────────────────────────────────────────
	const textOf = (block: JSONBlock) =>
		(block.content ?? []).map((part) => ('text' in part ? part.text : '')).join('');

	const headingLevel = (block: JSONBlock) => {
		if (block.type !== 'heading' && block.type !== 'toggle-heading') return null;
		const level = block.data?.level;
		return level === undefined || level === 'h1' ? 1 : level === 'h2' ? 2 : 3;
	};

	const walk = (blocks: readonly JSONBlock[], visit: (block: JSONBlock) => void) => {
		for (const block of blocks) {
			visit(block);
			if (block.children) walk(block.children, visit);
		}
	};

	const outline = (): DocumentEditorHeading[] => {
		const doc = view?.value;
		const headings: DocumentEditorHeading[] = [];
		if (!doc) return headings;
		walk(doc.children, (block) => {
			const level = headingLevel(block);
			if (level !== null && block.id) headings.push({ id: block.id, level, text: textOf(block) });
		});
		return headings;
	};

	const getText = () => {
		const lines: string[] = [];
		const doc = view?.value;
		if (doc) walk(doc.children, (block) => lines.push(textOf(block)));
		return lines.join('\n');
	};

	/** Where an insertion goes: after the caret's top block or a block, else the end of the document. */
	const destination = (edytor: EdytorInstance, position: DocumentEditorInsertPosition) => {
		if (typeof position === 'object') {
			const at = edytor.document.positionOf(position.after);
			return at && { parent: at.parent, index: at.index + 1 };
		}
		const caret = edytor.selection.caret?.block;
		if (position === 'caret' && caret?.isInTree && !caret.isRoot) {
			const parent = caret.parent;
			return { parent: parent && !parent.isRoot ? parent.id : null, index: caret.index + 1 };
		}
		return { parent: null, index: edytor.root?.children.length ?? 0 };
	};

	const insertBlocks = (
		blocks: readonly JSONBlock[],
		position: DocumentEditorInsertPosition = 'end'
	) => {
		const edytor = view;
		if (!edytor || !mounted || readOnly || edytor.readonly || blocks.length === 0) return false;
		const at = destination(edytor, position);
		return !!at && edytor.insertBlocks(at, blocks).status === 'applied';
	};

	// ── What agents edit with (`documentEditor.webmcp.ts`): the view's own operations ─────────
	/** A paragraph a line. */
	const paragraphs = (text: string): JSONBlock[] =>
		text.split(/\r?\n/).map((line) => ({
			type: 'paragraph',
			content: line ? [{ text: line }] : []
		}));

	const REFUSED: DocumentEditorEdit = { status: 'refused', ids: [] };

	/** The live block `id` of a view that takes edits, or nothing. */
	const editableBlock = (id: string) => {
		const edytor = view;
		if (!edytor || !mounted || readOnly || edytor.readonly) return undefined;
		return edytor.document.hasBlock(id) && edytor.document.isVisibleBlock(id) ? edytor : undefined;
	};

	const agentInsert = (blocks: readonly JSONBlock[], after: string | null): DocumentEditorEdit => {
		const edytor = view;
		if (!edytor || !mounted || readOnly || edytor.readonly) return REFUSED;
		const at = destination(edytor, after === null ? 'end' : { after });
		return at ? edytor.insertBlocks(at, blocks) : REFUSED;
	};

	/**
	 * A childless block that becomes one is rewritten in place, keeping its id; otherwise the new
	 * blocks take its place, its children going with it.
	 */
	const agentReplace = (id: string, blocks: readonly JSONBlock[]): DocumentEditorEdit => {
		const edytor = editableBlock(id);
		const [only] = blocks;
		if (!edytor || !only) return REFUSED;
		if (blocks.length === 1 && !only.children?.length && !edytor.document.childrenIds(id).length) {
			const result = edytor.setBlock(id, {
				type: only.type,
				data: only.data ?? {},
				content: only.content ?? []
			});
			return result.status === 'applied' ? { status: 'applied', ids: [id] } : result;
		}
		const at = edytor.document.positionOf(id);
		if (!at) return REFUSED;
		return edytor.transact(() => {
			const inserted = edytor.insertBlocks({ parent: at.parent, index: at.index + 1 }, blocks);
			if (inserted.status !== 'applied') return inserted;
			const removed = edytor.deleteBlock(id, { keepChildren: false });
			return removed.status === 'refused' ? removed : inserted;
		});
	};

	const agentRemove = (id: string): DocumentEditorEdit =>
		editableBlock(id)?.deleteBlock(id, { keepChildren: false }) ?? REFUSED;

	const agentParse = async (content: string, as: DocumentEditorToolFormat) =>
		as === 'text'
			? paragraphs(content)
			: (await loadMarkdown()).markdownToDocument(content).children;

	const agentMarkdown = async (blocks: readonly JSONBlock[]) => {
		const module = await loadMarkdown();
		return blocks.map((block) => module.documentToMarkdown({ children: [block] }, view).trim());
	};

	const placeCaret = (edge: 'start' | 'end') => {
		const edytor = view;
		const top = edytor?.root?.children;
		if (!edytor || !top?.length) return;
		let block = edge === 'start' ? top[0]! : top[top.length - 1]!;
		if (edge === 'end') while (block.children.length) block = block.children.at(-1)!;
		edytor.selection.setCaret({
			block,
			offset: edge === 'end' ? (block.lastText?.length ?? 0) : 0
		});
	};

	// ── Version history: its panel loads the first time it opens ────────────────────────────
	type HistoryModule = typeof import('./documentEditor.history.js');
	let historyModule = $state.raw<HistoryModule>();
	let historyOpen = $state(false);
	/** The preview's plugins: the page's kinds without its menus, comments or shared suggestions. */
	let historyPlugins = $state.raw<Plugin[]>();

	const openHistory = () => {
		if (!history || !view || !mounted) return false;
		historyPlugins ??= documentEditorPlugins(
			{
				...pluginInput,
				comments: false,
				plugins: {
					...pluginInput.plugins,
					sharedSuggestions: false,
					suggestionBar: false,
					blockHandles: false,
					blockMenu: false,
					slashMenu: false,
					toolbar: false,
					marquee: false,
					find: false
				}
			},
			chrome
		);
		if (historyModule) historyOpen = true;
		else
			void import('./documentEditor.history.js').then((module) => {
				historyModule = module;
				historyOpen = true;
			});
		return true;
	};

	// ── The command palette ─────────────────────────────────────────────────────────────────
	let paletteOpen = $state(false);
	/** The caret when the palette opened: its commands act there. */
	let paletteCaret: Caret | null = null;
	const paletteOn = $derived(commandPalette && !readOnly);

	const openPalette = () => {
		if (!paletteOn || !view) return false;
		paletteCaret = view.selection.caret;
		paletteOpen = true;
		return true;
	};

	/** Runs a palette command at the caret the palette opened on, once it closed. */
	const fromPalette = (action: (edytor: EdytorInstance) => unknown) => () => {
		const edytor = view;
		const caret = paletteCaret;
		paletteOpen = false;
		if (!edytor) return;
		setTimeout(() => {
			edytor.focus();
			if (caret?.block.isInTree) edytor.selection.setCaret(caret);
			action(edytor);
		}, 0);
	};

	const HEADING_ICONS = [textHOneIcon, textHTwoIcon, textHThreeIcon];
	/** edytor's group for text and list blocks (`edytor/kinds`, not exported), first in its slash menu. */
	const BASIC_BLOCKS = 'Basic blocks';

	const paletteGroups = $derived.by((): CommandGroup<string>[] => {
		if (!paletteOpen || !view) return [];
		const edytor = view;
		const groups: CommandGroup<string>[] = [];
		const insert = [...edytor.commands.values()].filter(
			(command) => !/^(color|background)\./.test(command.id) && command.group
		);
		// The slash menu's order: edytor's basic blocks first, then each group as it was listed.
		const order = [...new Set(insert.map((command) => command.group))].sort(
			(a, b) => Number(b === BASIC_BLOCKS) - Number(a === BASIC_BLOCKS)
		);
		insert.sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group));
		if (insert.length)
			groups.push({
				heading: t.documentEditorPaletteInsert,
				items: insert.map((command) => ({
					value: `insert:${command.id}`,
					label: command.label,
					icon: iconOf(command.id),
					keywords: command.keywords ? [...command.keywords] : undefined,
					onSelect: fromPalette((view) => view.runCommand(command.id))
				}))
			});
		const block = paletteCaret?.block;
		const targets = edytor.selection.focusedBlocks.size
			? [...edytor.selection.focusedBlocks]
			: block
				? [block]
				: [];
		const kinds = targets.length ? turnCommands(edytor, targets) : [];
		if (kinds.length)
			groups.push({
				heading: t.documentEditorPaletteTurnInto,
				items: kinds.map((row) => ({
					value: `turn:${row.id}`,
					label: row.label,
					icon: iconOf(row.id),
					onSelect: fromPalette((view) => {
						for (const target of targets) convertToKind(view, target, row, target === block);
					})
				}))
			});
		const headings = outline();
		if (headings.length)
			groups.push({
				heading: t.documentEditorPaletteHeadings,
				items: headings.map((heading) => ({
					value: `heading:${heading.id}`,
					label: heading.text || t.documentEditorUntitled,
					icon: HEADING_ICONS[heading.level - 1],
					onSelect: () => {
						paletteOpen = false;
						setTimeout(() => goTo(heading.id), 0);
					}
				}))
			});
		const actions: CommandGroup<string>['items'] = [];
		if (findController(edytor))
			actions.push({
				value: 'action:find',
				label: t.documentEditorPaletteFind,
				icon: magnifyingGlassIcon,
				shortcut: '⌘F',
				onSelect: fromPalette((view) => findController(view)?.open())
			});
		const thread = commentsController(edytor);
		if (thread?.canComment)
			actions.push({
				value: 'action:comment',
				label: t.documentEditorPaletteComment,
				icon: chatCircleTextIcon,
				onSelect: fromPalette((view) => commentsController(view)?.start())
			});
		if (thread && thread.resolved.length)
			actions.push({
				value: 'action:resolved',
				label: thread.showResolved
					? t.documentEditorPaletteHideResolved
					: t.documentEditorPaletteShowResolved,
				icon: checkCircleIcon,
				onSelect: fromPalette((view) => {
					const controller = commentsController(view);
					if (controller) controller.showResolved = !controller.showResolved;
				})
			});
		const suggestions = sharedSuggestionsController(edytor);
		if (suggestions) {
			actions.push({
				value: 'action:suggesting',
				label: suggestions.suggesting
					? t.documentEditorPaletteStopSuggesting
					: t.documentEditorPaletteStartSuggesting,
				icon: pencilSimpleIcon,
				onSelect: fromPalette((view) => {
					const controller = sharedSuggestionsController(view);
					if (controller) controller.suggesting = !controller.suggesting;
				})
			});
			if (suggestions.changes().length) {
				actions.push(
					{
						value: 'action:accept-all',
						label: t.documentEditorPaletteAcceptAll,
						icon: checkIcon,
						onSelect: fromPalette((view) => sharedSuggestionsController(view)?.acceptAll())
					},
					{
						value: 'action:reject-all',
						label: t.documentEditorPaletteRejectAll,
						icon: xIcon,
						onSelect: fromPalette((view) => sharedSuggestionsController(view)?.rejectAll())
					}
				);
			}
		}
		if (history)
			actions.push({
				value: 'action:history',
				label: t.documentEditorHistory,
				icon: clockCounterClockwiseIcon,
				onSelect: () => {
					paletteOpen = false;
					setTimeout(openHistory, 0);
				}
			});
		actions.push(
			{
				value: 'action:undo',
				label: t.documentEditorPaletteUndo,
				icon: arrowUUpLeftIcon,
				shortcut: '⌘Z',
				onSelect: fromPalette((view) => view.historyUndo())
			},
			{
				value: 'action:redo',
				label: t.documentEditorPaletteRedo,
				icon: arrowClockwiseIcon,
				shortcut: '⇧⌘Z',
				onSelect: fromPalette((view) => view.historyRedo())
			}
		);
		groups.push({ heading: t.documentEditorPaletteActions, items: actions });
		return groups;
	});

	/** Mod+K opens the palette, unless the editor took the chord (the toolbar's link with a selection). */
	const keydown = (event: KeyboardEvent) => {
		if (event.defaultPrevented || event.isComposing || !paletteOn) return;
		if (event.key.toLowerCase() !== 'k' || event.altKey || event.shiftKey) return;
		if (!(event.metaKey || event.ctrlKey)) return;
		if (openPalette()) event.preventDefault();
	};

	const goTo = (id: string) => {
		const edytor = view;
		const block = edytor?.idToBlock.get(id);
		if (!edytor || !block?.isInTree) return false;
		edytor.focus();
		edytor.selection.setCaret({ block, offset: 0 });
		block.node?.scrollIntoView?.({ block: 'center' });
		return true;
	};

	// ── The handle ──────────────────────────────────────────────────────────────────────────
	const handle: DocumentEditorApi = {
		get ready() {
			return mounted && !!view;
		},
		get readOnly() {
			return readOnly || !!view?.readonly;
		},
		get collaborative() {
			return !!shared;
		},
		focus: (position) => {
			if (!view) return;
			view.focus();
			if (position) placeCaret(position);
		},
		getJSON: () => view?.value,
		getText,
		exportMarkdown: async () => {
			const doc = view?.value;
			return doc ? (await loadMarkdown()).documentToMarkdown(doc, view) : '';
		},
		exportHTML: async () => {
			const doc = view?.value;
			return doc ? (await loadMarkdown()).documentToHTML(doc, view) : '';
		},
		outline,
		goTo,
		insertText: (text, position = 'end') => insertBlocks(paragraphs(text), position),
		insertBlocks,
		openFind: (query) => {
			const find = view && findController(view);
			if (!find) return false;
			find.open(query);
			return true;
		},
		openCommandPalette: openPalette,
		openHistory: () => openHistory(),
		undo: () => view?.historyUndo(),
		redo: () => view?.historyRedo()
	};
	// eslint-disable-next-line no-useless-assignment -- Read by the parent through `bind:api`.
	api = handle;

	// ── Agents (`<Theme webmcp>`): the tools load with `documentEditor.webmcp.ts` ───────────
	let rootElement = $state<HTMLElement | null>(null);
	useWebMCPExposure<DocumentEditorToolSource>(() => import('./documentEditor.webmcp.js'), {
		get tool() {
			return tool;
		},
		get root() {
			return rootElement;
		},
		get label() {
			return label ?? t.documentEditorLabel;
		},
		get ready() {
			return mounted && !!view;
		},
		get readOnly() {
			return readOnly || !!view?.readonly;
		},
		get suggesting() {
			return !!sharedSuggestions?.suggesting;
		},
		get pending() {
			return sharedSuggestions?.changes().length ?? 0;
		},
		blocks: () => view?.value.children ?? [],
		outline,
		markdown: agentMarkdown,
		parse: agentParse,
		has: (id) => !!view?.document.hasBlock(id) && view.document.isVisibleBlock(id),
		insert: agentInsert,
		replace: agentReplace,
		remove: agentRemove
	});

	// ── The menus edytor mounts in its overlay ──────────────────────────────────────────────
	const chrome: DocumentEditorChrome = {
		slashMenu,
		mentionMenu,
		pageLinkMenu,
		blockMenu,
		blockHandle,
		toolbar,
		linkCard,
		urlPasteMenu,
		codeHeader,
		languageMenu,
		calloutIcons,
		tableGrip,
		tableMenu,
		tableAdd,
		equationPanel,
		imageToolbar,
		mediaEmpty,
		findBar,
		suggestionBar,
		commentCard,
		commentsHeader,
		marqueeBox
	};

	const pluginInput = untrack(() => ({
		// Shared suggestions need a CRDT document: on by default only when collaborating.
		plugins: { sharedSuggestions: !!shared, ...plugins },
		extraPlugins,
		upload,
		people: () => people,
		pages: () => pages,
		comments,
		user,
		container: marqueeContainer
	}));
	const pluginList = [capture, ...documentEditorPlugins(pluginInput, chrome)];
	// The read-only stand-in shown until the collaborative code loads: the same blocks, without the
	// view capture (the API stays not ready) or what needs the shared document.
	const previewPlugins = shared
		? documentEditorPlugins(
				{ ...pluginInput, plugins: { ...pluginInput.plugins, sharedSuggestions: false } },
				chrome
			)
		: [];
	const findOn = untrack(() => isOn(plugins, 'find'));
</script>

{#snippet slashMenu(controller: SlashMenuController)}
	<DocumentEditorContext {contexts}><DocumentEditorSlashMenu {controller} /></DocumentEditorContext>
{/snippet}
{#snippet mentionMenu(controller: TriggerMenuController<MentionItem>)}
	<DocumentEditorContext {contexts}
		><DocumentEditorTriggerMenu {controller} kind="mention" /></DocumentEditorContext
	>
{/snippet}
{#snippet pageLinkMenu(controller: TriggerMenuController<PageLinkItem>)}
	<DocumentEditorContext {contexts}
		><DocumentEditorTriggerMenu {controller} kind="page" /></DocumentEditorContext
	>
{/snippet}
{#snippet blockMenu(controller: BlockMenuController)}
	<DocumentEditorContext {contexts}><DocumentEditorBlockMenu {controller} /></DocumentEditorContext>
{/snippet}
{#snippet blockHandle(payload: BlockHandleSnippetPayload)}
	<DocumentEditorContext {contexts}
		><DocumentEditorBlockHandle handle={payload} /></DocumentEditorContext
	>
{/snippet}
{#snippet toolbar(controller: ToolbarController)}
	<DocumentEditorContext {contexts}><DocumentEditorToolbar {controller} /></DocumentEditorContext>
{/snippet}
{#snippet linkCard(controller: ToolbarController)}
	<DocumentEditorContext {contexts}><DocumentEditorLinkCard {controller} /></DocumentEditorContext>
{/snippet}
{#snippet urlPasteMenu(controller: UrlPasteController)}
	<DocumentEditorContext {contexts}
		><DocumentEditorUrlPasteMenu {controller} /></DocumentEditorContext
	>
{/snippet}
{#snippet codeHeader(payload: CodeHeader)}
	<DocumentEditorContext {contexts}
		><DocumentEditorCodeHeader header={payload} /></DocumentEditorContext
	>
{/snippet}
{#snippet languageMenu(menu: LanguageMenu)}
	<DocumentEditorContext {contexts}><DocumentEditorLanguageMenu {menu} /></DocumentEditorContext>
{/snippet}
{#snippet calloutIcons(picker: CalloutIconPicker)}
	<DocumentEditorContext {contexts}><DocumentEditorCalloutIcons {picker} /></DocumentEditorContext>
{/snippet}
{#snippet tableGrip(grip: TableGripPayload)}
	<DocumentEditorContext {contexts}><DocumentEditorTableChrome {grip} /></DocumentEditorContext>
{/snippet}
{#snippet tableMenu(menu: TableChrome)}
	<DocumentEditorContext {contexts}><DocumentEditorTableChrome {menu} /></DocumentEditorContext>
{/snippet}
{#snippet tableAdd(add: TableAddPayload)}
	<DocumentEditorContext {contexts}><DocumentEditorTableChrome {add} /></DocumentEditorContext>
{/snippet}
{#snippet equationPanel(editor: EquationEditor)}
	<DocumentEditorContext {contexts}><DocumentEditorEquationPanel {editor} /></DocumentEditorContext>
{/snippet}
{#snippet imageToolbar(controls: ImageToolbar)}
	<DocumentEditorContext {contexts}><DocumentEditorImageToolbar {controls} /></DocumentEditorContext
	>
{/snippet}
{#snippet mediaEmpty(panel: MediaEmptyController)}
	<DocumentEditorContext {contexts}><DocumentEditorMediaEmpty {panel} /></DocumentEditorContext>
{/snippet}
{#snippet findBar(find: FindController)}
	<DocumentEditorContext {contexts}><DocumentEditorFindBar {find} /></DocumentEditorContext>
{/snippet}
{#snippet suggestionBar(bar: SuggestionBarPayload)}
	<DocumentEditorContext {contexts}><DocumentEditorSuggestionBar {bar} /></DocumentEditorContext>
{/snippet}
{#snippet commentCard(card: CommentCardPayload)}
	<DocumentEditorContext {contexts}><DocumentEditorCommentCard {card} /></DocumentEditorContext>
{/snippet}
{#snippet commentsHeader(controller: CommentsController)}
	<DocumentEditorContext {contexts}
		><DocumentEditorCommentsHeader comments={controller} /></DocumentEditorContext
	>
{/snippet}
{#snippet marqueeBox(box: MarqueeBoxPayload)}
	<DocumentEditorContext {contexts}><DocumentEditorMarqueeBox {box} /></DocumentEditorContext>
{/snippet}

<div
	id={rootId}
	class={['edytor-notion', classes.root({ size, class: className })]}
	data-entasis-document-editor=""
	data-size={size}
	data-density={density}
	data-full-width={fullWidth ? '' : undefined}
	data-readonly={readOnly ? '' : undefined}
	data-collaborative={shared ? '' : undefined}
	data-ready={mounted && view ? '' : undefined}
	data-find={findOn ? '' : undefined}
	onkeydown={keydown}
	bind:this={rootElement}
	{...attachments}
>
	{#if header}
		<div class={classes.slot()} data-slot="document-editor-header">{@render header(handle)}</div>
	{/if}
	<div class={classes.page()} data-slot="document-editor-page">
		{#if showReview && sharedSuggestions}
			<div
				class={classes.review()}
				role="toolbar"
				aria-label={t.documentEditorReview}
				data-slot="document-editor-review"
			>
				<Button
					variant={sharedSuggestions.suggesting ? 'soft' : 'ghost'}
					size="small"
					tool={false}
					pressed={sharedSuggestions.suggesting}
					onclick={() => (sharedSuggestions.suggesting = !sharedSuggestions.suggesting)}
				>
					{@render pencilSimpleIcon({ size: '1rem' })}
					{sharedSuggestions.suggesting ? t.documentEditorSuggesting : t.documentEditorEditing}
				</Button>
				{#if pending}
					<Button variant="ghost" size="small" onclick={() => sharedSuggestions.acceptAll()}>
						{t.documentEditorAcceptAll}
					</Button>
					<Button variant="ghost" size="small" onclick={() => sharedSuggestions.rejectAll()}>
						{t.documentEditorRejectAll}
					</Button>
				{/if}
			</div>
		{/if}
		{#if shared && collaborative && collaborativeProps}
			{@const CollaborativeEdytor = collaborative.CollaborativeEdytor}
			<CollaborativeEdytor
				{...collaborativeProps}
				value={seed}
				readonly={readOnly}
				allowNesting={nesting}
				plugins={pluginList}
				{labels}
				aria-label={label ?? t.documentEditorLabel}
				onChange={changed}
			/>
		{:else if shared || !seed}
			<!-- Until the shared document's code loads (and on the server): the room's snapshot, or
			the seed, read-only. A markdown seed converts in the browser. -->
			{#if seed || shared?.snapshot}
				<Edytor
					value={shared?.snapshot ?? seed}
					readonly
					plugins={shared ? previewPlugins : pluginList}
					{labels}
					aria-label={label ?? t.documentEditorLabel}
				/>
			{:else}
				<div class={classes.loading()} role="status" data-slot="document-editor-loading">
					<Spinner size="small" />
					{t.documentEditorLoading}
				</div>
			{/if}
		{:else}
			{#key revision}
				<Edytor
					value={seed}
					readonly={readOnly}
					allowNesting={nesting}
					plugins={pluginList}
					{labels}
					aria-label={label ?? t.documentEditorLabel}
					onChange={changed}
				/>
			{/key}
		{/if}
	</div>
	{#if footer}
		<div class={classes.slot()} data-slot="document-editor-footer">{@render footer(handle)}</div>
	{/if}
	{#if paletteOn}
		<Command
			dialog
			bind:open={paletteOpen}
			shortcut={false}
			tool={false}
			size={size === 'large' ? 'large' : 'normal'}
			title={t.documentEditorPaletteTitle}
			placeholder={t.documentEditorPalettePlaceholder}
			empty={t.documentEditorPaletteEmpty}
			items={paletteGroups}
		/>
	{/if}
	{#if history && historyModule && historyPlugins}
		{@const DocumentEditorHistory = historyModule.DocumentEditorHistory}
		{#key history}
			<DocumentEditorHistory
				bind:open={historyOpen}
				client={history}
				document={() => view?.document}
				current={() => view?.value}
				write={shared ? undefined : replaceDocument}
				plugins={historyPlugins}
				{labels}
				readOnly={readOnly || !!view?.readonly}
			/>
		{/key}
	{/if}
</div>
