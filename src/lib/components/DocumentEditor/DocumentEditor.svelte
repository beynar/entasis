<!--
	A Notion-style document editor on edytor 9: edytor's headless plugins & controllers drawn with
	entasis chrome (`DocumentEditorChrome`) and a Mod+K command palette. Local by default (edytor's
	local-first `<Edytor>` from `edytor/svelte`, zero CRDT or sync code); `collaboration` loads
	`<CollaborativeEdytor>` / CRDT collaboration on demand. `history` adds a version history panel,
	loaded the first time it opens; `<Theme webmcp>` exposes the document to agents through
	`documentEditor.webmcp.ts`, loaded only then.
-->
<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { Edytor } from 'edytor/svelte';
	import {
		caret,
		createCommentsController,
		createSuggestionsController,
		insertBlocks as insertEdytorBlocks,
		setBlockType,
		type BlockId,
		type BlockSpec,
		type CommentAuthor,
		type CommentsController,
		type CommentsState,
		type ContentRun,
		type Editor,
		type FindController,
		type JsonDoc,
		type Plugin,
		type Selection,
		type SlashItem,
		type SuggestionsController,
		type SuggestionsState
	} from 'edytor/core';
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
	import DocumentEditorChrome from './DocumentEditorChrome.svelte';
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
		documentEditorSlashItems,
		isOn,
		optionsOf
	} from './documentEditor.plugins.js';
	import { blockText, headingLevelOf, toV9Block, toV9Doc } from './documentEditor.json.js';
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

	const SUGGESTION_INSERT_MARK = 'suggestionInsert';
	const SUGGESTION_DELETE_MARK = 'suggestionDelete';
	const SUGGESTION_ORIGIN = 'suggestion';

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

	// ── The view ────────────────────────────────────────────────────────────────────────────
	/** The mounted edytor v9 Editor instance. */
	let view = $state.raw<Editor>();
	let mounted = $state(false);
	let pageElement = $state<HTMLElement | null>(null);
	let hostEl = $state.raw<HTMLElement | null>(null);

	onMount(() => {
		mounted = true;
		return () => (mounted = false);
	});

	// Track the live `[data-edytor]` element whenever `<Edytor>` mounts, attaches, or remounts.
	$effect(() => {
		const page = pageElement;
		void view;
		void revision;
		void collaborative;
		if (!page) {
			hostEl = null;
			return;
		}
		const syncHost = () => {
			const next = page.querySelector<HTMLElement>('[data-edytor]');
			if (hostEl !== next) hostEl = next;
		};
		syncHost();
		const mo = new MutationObserver(syncHost);
		mo.observe(page, {
			childList: true,
			subtree: true,
			attributes: true,
			attributeFilter: ['data-edytor']
		});
		return () => mo.disconnect();
	});

	// ── The value ───────────────────────────────────────────────────────────────────────────
	type Markdown = typeof import('./documentEditor.markdown.js');
	let markdown = $state.raw<Markdown>();
	const loadMarkdown = async () => (markdown ??= await import('./documentEditor.markdown.js'));

	/** The value as it came: what the editor was given or last reported. */
	let known: DocumentEditorValue | null | undefined = untrack(() => value ?? defaultValue);
	/** The document the next mount reads (`undefined` while a markdown seed converts). */
	const seedOf = (given: DocumentEditorValue | null | undefined): JsonDoc | undefined =>
		given == null ? { children: [] } : typeof given === 'string' ? undefined : toV9Doc(given);
	let seed = $state.raw<JsonDoc | undefined>(untrack(() => seedOf(known)));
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
			seed = seedOf($state.snapshot(next) as DocumentEditorValue);
			revision += 1;
		}
	});

	const publish = (next: DocumentEditorValue) => {
		value = next;
		// What a bound parent holds now (its state's proxy of `next`): not a new value to load.
		known = value;
		onValueChange?.(next);
	};

	const changed = (doc: JsonDoc) => {
		if (format !== 'markdown') return publish(doc);
		// An agent's edit stays one for `isAgentAction()` once the converter loaded.
		const agent = isAgentAction();
		void loadMarkdown().then((module) => {
			const next = () => publish(module.documentToMarkdown(doc));
			return agent ? actAsAgent(next) : next();
		});
	};

	// Subscribe to commits on the live v9 editor instance.
	$effect(() => {
		const ed = view;
		if (!ed) return;
		return ed.onChange(() => {
			changed(ed.doc.toJSON());
		});
	});

	/**
	 * Replaces the document with `doc` (a version restored on a local page): the view remounts on
	 * it, every block keeping its id, and the value is published as an edit's.
	 */
	const replaceDocument = (doc: JsonDoc) => {
		seed = toV9Doc(doc);
		revision += 1;
		changed(seed);
	};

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

	// ── Current actor (for comments & suggestions) ──────────────────────────────────────────
	const currentAuthor = $derived.by((): CommentAuthor => {
		const chosen = user ? people.find((person) => person.id === user) : people[0];
		return {
			id: chosen?.id ?? user ?? 'local',
			name: chosen?.label ?? user ?? t.documentEditorYou,
			...(chosen?.color ? { color: chosen.color } : {})
		};
	});

	// ── Comments controller ─────────────────────────────────────────────────────────────────
	const commentsEnabled = untrack(() => Boolean(comments) && isOn(plugins, 'comments'));
	let commentsCtrl = $state.raw<CommentsController | null>(null);
	let commentsState = $state<CommentsState>({ threads: [], activeThreadId: null });
	let commentingDraft = $state(false);
	let commentDraftSelection = $state<Selection>(null);
	let showResolvedComments = $state(false);

	$effect(() => {
		const ed = view;
		if (!ed || !commentsEnabled) {
			commentsCtrl = null;
			commentsState = { threads: [], activeThreadId: null };
			return;
		}
		const author = untrack(() => currentAuthor);
		const client = typeof comments === 'object' && comments ? comments : null;
		const ctrl = createCommentsController(ed, {
			user: author,
			onCreate: (thread) => {
				if (!client) return;
				const first = thread.comments[0];
				if (!first) return;
				void client
					.send({
						type: 'create',
						id: thread.id,
						body: first.body,
						quote: thread.quote
					} as never)
					?.catch?.(() => {});
			},
			onReply: (thread, message) => {
				void client
					?.send({ type: 'reply', thread: thread.id, body: message.body } as never)
					?.catch?.(() => {});
			},
			onResolve: (thread, resolved) => {
				void client
					?.send({ type: resolved ? 'resolve' : 'reopen', thread: thread.id } as never)
					?.catch?.(() => {});
			},
			onDelete: (threadId) => {
				void client?.send({ type: 'delete', thread: threadId } as never)?.catch?.(() => {});
			}
		});
		commentsCtrl = ctrl;
		commentsState = ctrl.state;
		const off = ctrl.subscribe((next) => {
			commentsState = next;
		});
		return () => {
			off();
			ctrl.destroy();
			commentsCtrl = null;
		};
	});

	// ── Review: suggestions ─────────────────────────────────────────────────────────────────
	const suggestionsEnabled = untrack(() =>
		plugins?.suggestions !== undefined ? Boolean(plugins.suggestions) : !!shared
	);
	let suggestionsCtrl = $state.raw<SuggestionsController | null>(null);
	let suggestionsState = $state<SuggestionsState>({ suggesting: false, items: [] });

	$effect(() => {
		const ed = view;
		if (!ed || !suggestionsEnabled) {
			suggestionsCtrl = null;
			suggestionsState = { suggesting: false, items: [] };
			return;
		}
		const author = untrack(() => currentAuthor);
		const ctrl = createSuggestionsController(ed, { author });
		suggestionsCtrl = ctrl;
		suggestionsState = ctrl.state;
		const off = ctrl.subscribe((next) => {
			suggestionsState = next;
		});
		return () => {
			off();
			ctrl.destroy();
			suggestionsCtrl = null;
		};
	});

	const editable = $derived(!readOnly && !!view && !view.readonly);
	const pending = $derived(suggestionsState.items.length > 0);
	const showReview = $derived(review && editable && !!suggestionsCtrl);

	// ── Find controller reference (provided by DocumentEditorChrome) ────────────────────────
	let findCtrl = $state.raw<FindController | null>(null);

	// ── Outline, text and positions ─────────────────────────────────────────────────────────
	const blockHeadingLevel = (block: BlockSpec): 1 | 2 | 3 | null =>
		block.type === 'heading' || block.type === 'toggle-heading'
			? headingLevelOf(block.data?.level)
			: null;

	const walk = (blocks: readonly BlockSpec[], visit: (block: BlockSpec) => void) => {
		for (const block of blocks) {
			visit(block);
			if (block.children) walk(block.children, visit);
		}
	};

	const outline = (): DocumentEditorHeading[] => {
		const doc = view?.doc.toJSON();
		const headings: DocumentEditorHeading[] = [];
		if (!doc) return headings;
		walk(doc.children, (block) => {
			const level = blockHeadingLevel(block);
			if (level !== null && block.id) {
				headings.push({ id: block.id, level, text: blockText(block) });
			}
		});
		return headings;
	};

	const getText = () => {
		const lines: string[] = [];
		const doc = view?.doc.toJSON();
		if (doc) walk(doc.children, (block) => lines.push(blockText(block)));
		return lines.join('\n');
	};

	/** Where an insertion goes: after the caret's block or a block id, else the end of the document. */
	const destination = (
		ed: Editor,
		position: DocumentEditorInsertPosition
	): { parent: BlockId | null; index: number } | undefined => {
		if (typeof position === 'object') {
			if (!ed.doc.block(position.after)) return undefined;
			const parent = ed.doc.parentOf(position.after);
			const siblings = ed.doc.children(parent);
			const index = siblings.indexOf(position.after);
			return index >= 0 ? { parent, index: index + 1 } : undefined;
		}
		if (position === 'caret' && ed.selection) {
			const id = ed.selection.kind === 'range' ? ed.selection.focus.block : ed.selection.ids.at(-1);
			if (id && ed.doc.block(id)) {
				const parent = ed.doc.parentOf(id);
				const siblings = ed.doc.children(parent);
				const index = siblings.indexOf(id);
				if (index >= 0) return { parent, index: index + 1 };
			}
		}
		return { parent: null, index: ed.doc.children(null).length };
	};

	const insertBlocks = (
		blocks: readonly BlockSpec[],
		position: DocumentEditorInsertPosition = 'end'
	) => {
		const ed = view;
		if (!ed || !mounted || readOnly || ed.readonly || blocks.length === 0) return false;
		const at = destination(ed, position);
		if (!at) return false;
		const specs = blocks.map((b) => toV9Block(b));
		const ids = insertEdytorBlocks(ed, at.parent, at.index, specs);
		return ids.length > 0;
	};

	// ── What agents edit with (`documentEditor.webmcp.ts`) ──────────────────────────────────
	const paragraphs = (text: string): BlockSpec[] =>
		text.split(/\r?\n/).map((line) => ({
			type: 'paragraph',
			runs: line ? [{ text: line }] : []
		}));

	const REFUSED: DocumentEditorEdit = { status: 'refused', ids: [] };

	const editableBlock = (id: string) => {
		const ed = view;
		if (!ed || !mounted || readOnly || ed.readonly) return undefined;
		return ed.doc.block(id) ? ed : undefined;
	};

	let agentSuggestionSeq = 0;
	const nextAgentSuggestionId = () => `s-agent-${++agentSuggestionSeq}-${Date.now().toString(36)}`;

	const tagRunsSuggested = (runs: readonly ContentRun[] | undefined, sid: string): ContentRun[] =>
		(runs ?? []).map((run) =>
			'atom' in run
				? run
				: {
						...run,
						marks: { ...(run.marks ?? {}), [SUGGESTION_INSERT_MARK]: sid }
					}
		);

	const tagBlocksSuggested = (blocks: readonly BlockSpec[], sid: string): BlockSpec[] =>
		blocks.map((block) => ({
			...block,
			runs: tagRunsSuggested(block.runs, sid),
			...(block.children?.length ? { children: tagBlocksSuggested(block.children, sid) } : {})
		}));

	const agentInsert = (blocks: readonly BlockSpec[], after: string | null): DocumentEditorEdit => {
		const ed = view;
		if (!ed || !mounted || readOnly || ed.readonly) return REFUSED;
		const at = destination(ed, after === null ? 'end' : { after });
		if (!at) return REFUSED;
		const specs = blocks.map((b) => toV9Block(b));
		if (suggestionsCtrl?.suggesting) {
			const sid = nextAgentSuggestionId();
			const tagged = tagBlocksSuggested(specs, sid);
			let ids: readonly BlockId[] = [];
			ed.transact((tx) => {
				ids = tx.insert(at.parent, at.index, tagged);
			}, SUGGESTION_ORIGIN);
			return ids.length > 0 ? { status: 'applied', ids: [...ids] } : REFUSED;
		}
		const ids = insertEdytorBlocks(ed, at.parent, at.index, specs);
		return ids.length > 0 ? { status: 'applied', ids: [...ids] } : REFUSED;
	};

	/**
	 * A childless block that becomes one is rewritten in place, keeping its id; otherwise the new
	 * blocks take its place, its children going with it.
	 */
	const agentReplace = (id: string, blocks: readonly BlockSpec[]): DocumentEditorEdit => {
		const ed = editableBlock(id);
		const normalized = blocks.map((b) => toV9Block(b));
		const [only] = normalized;
		if (!ed || !only) return REFUSED;
		const parent = ed.doc.parentOf(id);
		const siblings = ed.doc.children(parent);
		const index = siblings.indexOf(id);
		if (index < 0) return REFUSED;

		if (suggestionsCtrl?.suggesting) {
			const sid = nextAgentSuggestionId();
			const tagged = tagBlocksSuggested(normalized, sid);
			let ids: readonly BlockId[] = [];
			ed.transact((tx) => {
				const queue: BlockId[] = [id];
				for (const cur of queue) {
					const len = tx.doc.lengthOf(cur);
					if (len > 0) tx.format(cur, 0, len, { [SUGGESTION_DELETE_MARK]: sid });
					queue.push(...tx.doc.children(cur));
				}
				ids = tx.insert(parent, index + 1, tagged);
			}, SUGGESTION_ORIGIN);
			return ids.length > 0 ? { status: 'applied', ids: [...ids] } : REFUSED;
		}

		if (normalized.length === 1 && !only.children?.length && ed.doc.children(id).length === 0) {
			ed.transact((tx) => {
				tx.patch(id, { type: only.type, data: only.data ?? {} });
				const oldLen = tx.doc.lengthOf(id);
				if (oldLen > 0) tx.splice(id, 0, oldLen);
				let offset = 0;
				for (const run of only.runs ?? []) {
					if ('atom' in run) {
						tx.splice(id, offset, 0, { id: run.id, type: run.type, data: run.data });
						offset += 1;
					} else if (run.text.length > 0) {
						tx.splice(id, offset, 0, run.text);
						if (run.marks && Object.keys(run.marks).length > 0) {
							tx.format(id, offset, run.text.length, run.marks);
						}
						offset += run.text.length;
					}
				}
			});
			return { status: 'applied', ids: [id] };
		}

		let inserted: readonly BlockId[] = [];
		ed.transact((tx) => {
			inserted = tx.insert(parent, index + 1, normalized);
			if (inserted.length > 0) tx.remove([id], false);
		});
		return inserted.length > 0 ? { status: 'applied', ids: [...inserted] } : REFUSED;
	};

	const agentRemove = (id: string): DocumentEditorEdit => {
		const ed = editableBlock(id);
		if (!ed) return REFUSED;
		if (suggestionsCtrl?.suggesting) {
			const sid = nextAgentSuggestionId();
			ed.transact((tx) => {
				const queue: BlockId[] = [id];
				for (const cur of queue) {
					const len = tx.doc.lengthOf(cur);
					if (len > 0) tx.format(cur, 0, len, { [SUGGESTION_DELETE_MARK]: sid });
					queue.push(...tx.doc.children(cur));
				}
			}, SUGGESTION_ORIGIN);
			return { status: 'applied', ids: [id] };
		}
		ed.transact((tx) => {
			tx.remove([id], false);
		});
		return { status: 'applied', ids: [id] };
	};

	const agentParse = async (content: string, as: DocumentEditorToolFormat): Promise<BlockSpec[]> =>
		as === 'text'
			? paragraphs(content)
			: [...(await loadMarkdown()).markdownToDocument(content).children];

	const agentMarkdown = async (blocks: readonly BlockSpec[]) => {
		const module = await loadMarkdown();
		return blocks.map((block) => module.documentToMarkdown({ children: [block] }).trim());
	};

	const placeCaret = (edge: 'start' | 'end') => {
		const ed = view;
		const top = ed?.doc.children(null);
		if (!ed || !top?.length) return;
		let id = edge === 'start' ? top[0]! : top[top.length - 1]!;
		if (edge === 'end') {
			for (;;) {
				const kids = ed.doc.children(id);
				if (!kids.length) break;
				id = kids[kids.length - 1]!;
			}
		}
		ed.setSelection(caret(id, edge === 'end' ? ed.doc.lengthOf(id) : 0));
	};

	// ── Version history: its panel loads the first time it opens ────────────────────────────
	type HistoryModule = typeof import('./documentEditor.history.js');
	let historyModule = $state.raw<HistoryModule>();
	let historyOpen = $state(false);
	let historyPlugins = $state.raw<Plugin[]>();

	const openHistory = () => {
		if (!history || !view || !mounted) return false;
		historyPlugins ??= documentEditorPlugins({
			...pluginInput,
			comments: false,
			plugins: {
				...pluginInput.plugins,
				suggestions: false,
				find: false
			}
		});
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
	/** The selection when the palette opened: its commands act there. */
	let paletteSelection: Selection = null;
	const paletteOn = $derived(commandPalette && !readOnly);

	const openPalette = () => {
		if (!paletteOn || !view) return false;
		paletteSelection = view.selection;
		paletteOpen = true;
		return true;
	};

	/** Runs a palette command at the caret the palette opened on, once it closed. */
	const fromPalette = (action: (ed: Editor) => unknown) => () => {
		const ed = view;
		const saved = paletteSelection;
		paletteOpen = false;
		if (!ed) return;
		setTimeout(() => {
			hostEl?.focus({ preventScroll: true });
			if (saved) ed.setSelection(saved);
			action(ed);
		}, 0);
	};

	const HEADING_ICONS = [textHOneIcon, textHTwoIcon, textHThreeIcon];

	type TurnOption = { id: string; label: string; type: string; level?: 1 | 2 | 3 };
	const turnOptions = $derived<TurnOption[]>([
		{ id: 'block.paragraph', label: t.documentEditorParagraph, type: 'paragraph' },
		{ id: 'block.heading1', label: t.documentEditorHeading(1), type: 'heading', level: 1 },
		{ id: 'block.heading2', label: t.documentEditorHeading(2), type: 'heading', level: 2 },
		{ id: 'block.heading3', label: t.documentEditorHeading(3), type: 'heading', level: 3 },
		{ id: 'block.bulletList', label: t.documentEditorBulletedList, type: 'bullet' },
		{ id: 'block.numberedList', label: t.documentEditorNumberedList, type: 'ordered' },
		{ id: 'block.todo', label: t.documentEditorTodoList, type: 'todo' },
		{ id: 'block.quote', label: t.documentEditorQuote, type: 'quote' },
		{ id: 'block.callout', label: t.documentEditorCallout, type: 'callout' },
		{ id: 'block.toggle', label: t.documentEditorToggleList, type: 'toggle' },
		{ id: 'block.code', label: t.documentEditorCode, type: 'code' }
	]);

	const applyTurnOption = (ed: Editor, targets: readonly BlockId[], option: TurnOption) => {
		for (const target of targets) {
			if (!ed.doc.block(target)) continue;
			if (option.level !== undefined) {
				ed.transact((tx) => {
					const blk = tx.doc.block(target);
					if (!blk) return;
					tx.patch(target, {
						type: option.type,
						data: { ...blk.data, level: option.level }
					});
				});
			} else {
				setBlockType(ed, target, option.type);
			}
		}
	};

	const paletteGroups = $derived.by((): CommandGroup<string>[] => {
		if (!paletteOpen || !view) return [];
		const ed = view;
		const groups: CommandGroup<string>[] = [];

		const slashItems: readonly SlashItem[] =
			(typeof plugins?.slashMenu === 'object' ? plugins.slashMenu.items : undefined) ??
			documentEditorSlashItems(ed, t);
		const activeBlockId =
			paletteSelection?.kind === 'range'
				? paletteSelection.focus.block
				: paletteSelection?.kind === 'blocks'
					? paletteSelection.ids[0]
					: ed.doc.children(null)[0];
		if (slashItems.length && activeBlockId) {
			groups.push({
				heading: t.documentEditorPaletteInsert,
				items: slashItems.map((item) => ({
					value: `insert:${item.id}`,
					label: item.label,
					icon: iconOf(item.id),
					keywords: item.keywords ? [...item.keywords] : undefined,
					onSelect: fromPalette((current) => {
						const target =
							current.selection?.kind === 'range'
								? current.selection.focus.block
								: current.selection?.kind === 'blocks'
									? current.selection.ids[0]
									: activeBlockId;
						if (target && current.doc.block(target)) item.run(current, target);
					})
				}))
			});
		}

		const targets: BlockId[] =
			paletteSelection?.kind === 'blocks'
				? [...paletteSelection.ids]
				: paletteSelection?.kind === 'range'
					? [paletteSelection.focus.block]
					: [];
		const validTargets = targets.filter((id) => Boolean(ed.doc.block(id)));
		if (validTargets.length) {
			groups.push({
				heading: t.documentEditorPaletteTurnInto,
				items: turnOptions
					.filter((opt) => ed.blocks.has(opt.type))
					.map((opt) => ({
						value: `turn:${opt.id}`,
						label: opt.label,
						icon: iconOf(opt.id),
						onSelect: fromPalette((current) => applyTurnOption(current, validTargets, opt))
					}))
			});
		}

		const headings = outline();
		if (headings.length) {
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
		}

		const actions: CommandGroup<string>['items'] = [];
		if (findCtrl) {
			actions.push({
				value: 'action:find',
				label: t.documentEditorPaletteFind,
				icon: magnifyingGlassIcon,
				shortcut: '⌘F',
				onSelect: fromPalette(() => findCtrl?.open())
			});
		}
		if (commentsCtrl && !readOnly) {
			actions.push({
				value: 'action:comment',
				label: t.documentEditorPaletteComment,
				icon: chatCircleTextIcon,
				onSelect: fromPalette((current) => {
					commentDraftSelection = current.selection;
					commentingDraft = true;
				})
			});
		}
		if (commentsCtrl && commentsState.threads.some((thread) => thread.resolved)) {
			actions.push({
				value: 'action:resolved',
				label: showResolvedComments
					? t.documentEditorPaletteHideResolved
					: t.documentEditorPaletteShowResolved,
				icon: checkCircleIcon,
				onSelect: fromPalette(() => {
					showResolvedComments = !showResolvedComments;
				})
			});
		}
		if (suggestionsCtrl) {
			actions.push({
				value: 'action:suggesting',
				label: suggestionsState.suggesting
					? t.documentEditorPaletteStopSuggesting
					: t.documentEditorPaletteStartSuggesting,
				icon: pencilSimpleIcon,
				onSelect: fromPalette(() => {
					if (suggestionsCtrl) suggestionsCtrl.suggesting = !suggestionsCtrl.suggesting;
				})
			});
			if (suggestionsState.items.length > 0) {
				actions.push(
					{
						value: 'action:accept-all',
						label: t.documentEditorPaletteAcceptAll,
						icon: checkIcon,
						onSelect: fromPalette(() => suggestionsCtrl?.acceptAll())
					},
					{
						value: 'action:reject-all',
						label: t.documentEditorPaletteRejectAll,
						icon: xIcon,
						onSelect: fromPalette(() => suggestionsCtrl?.rejectAll())
					}
				);
			}
		}
		if (history) {
			actions.push({
				value: 'action:history',
				label: t.documentEditorHistory,
				icon: clockCounterClockwiseIcon,
				onSelect: () => {
					paletteOpen = false;
					setTimeout(openHistory, 0);
				}
			});
		}
		actions.push(
			{
				value: 'action:undo',
				label: t.documentEditorPaletteUndo,
				icon: arrowUUpLeftIcon,
				shortcut: '⌘Z',
				onSelect: fromPalette((current) => current.undo())
			},
			{
				value: 'action:redo',
				label: t.documentEditorPaletteRedo,
				icon: arrowClockwiseIcon,
				shortcut: '⇧⌘Z',
				onSelect: fromPalette((current) => current.redo())
			}
		);
		groups.push({ heading: t.documentEditorPaletteActions, items: actions });
		return groups;
	});

	/** Mod+K opens the palette when focus is inside the editor wrapper and not swallowed by a range link edit. */
	const keydown = (event: KeyboardEvent) => {
		if (event.defaultPrevented || event.isComposing || !paletteOn) return;
		if (event.key.toLowerCase() !== 'k' || event.altKey || event.shiftKey) return;
		if (!(event.metaKey || event.ctrlKey)) return;
		if (openPalette()) event.preventDefault();
	};

	const goTo = (id: string) => {
		const ed = view;
		if (!ed || !ed.doc.block(id)) return false;
		hostEl?.focus({ preventScroll: true });
		ed.setSelection(caret(id, 0));
		const esc = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(id) : id;
		hostEl?.querySelector(`[data-edytor-block="${esc}"]`)?.scrollIntoView?.({ block: 'center' });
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
			hostEl?.focus({ preventScroll: true });
			if (position) placeCaret(position);
		},
		getJSON: () => view?.doc.toJSON(),
		getText,
		exportMarkdown: async () => {
			const doc = view?.doc.toJSON();
			return doc ? (await loadMarkdown()).documentToMarkdown(doc) : '';
		},
		exportHTML: async () => {
			const doc = view?.doc.toJSON();
			return doc ? (await loadMarkdown()).documentToHTML(doc) : '';
		},
		outline,
		goTo,
		insertText: (text, position = 'end') => insertBlocks(paragraphs(text), position),
		insertBlocks,
		openFind: (query) => {
			if (!findCtrl) return false;
			findCtrl.open();
			if (query !== undefined) findCtrl.setQuery(query);
			return true;
		},
		openCommandPalette: openPalette,
		openHistory: () => openHistory(),
		undo: () => {
			view?.undo();
		},
		redo: () => {
			view?.redo();
		}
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
			return suggestionsState.suggesting;
		},
		get pending() {
			return suggestionsState.items.length;
		},
		blocks: () => view?.doc.toJSON().children ?? [],
		outline,
		markdown: agentMarkdown,
		parse: agentParse,
		has: (id) => Boolean(view?.doc.block(id)),
		insert: agentInsert,
		replace: agentReplace,
		remove: agentRemove
	});

	// ── The plugins: read once, as edytor reads them ────────────────────────────────────────
	// Last-wins Mod+K handler: opens the command palette on a collapsed caret; with a non-collapsed
	// range selection, returns false so `richTextPlugin()` opens the toolbar's link input.
	const modKPlugin: Plugin = () => ({
		keymap: {
			'mod+k': (ed) => {
				const sel = ed.selection;
				const hasRange =
					sel?.kind === 'range' &&
					(sel.anchor.block !== sel.focus.block || sel.anchor.offset !== sel.focus.offset);
				if (hasRange || !paletteOn) return false;
				return openPalette();
			}
		}
	});

	const pluginInput = untrack(() => ({
		plugins: { suggestions: suggestionsEnabled, ...plugins },
		extraPlugins,
		upload,
		people: () => people,
		pages: () => pages,
		comments: commentsEnabled,
		suggestions: suggestionsEnabled,
		nesting
	}));

	const pluginList = untrack(() => [...documentEditorPlugins(pluginInput), modKPlugin]);

	const previewPlugins = shared
		? documentEditorPlugins({
				...pluginInput,
				suggestions: false,
				plugins: { ...pluginInput.plugins, suggestions: false }
			})
		: [];

	const findOn = untrack(() => isOn(plugins, 'find'));
	const toolbarOn = untrack(() => isOn(plugins, 'toolbar'));
	const slashMenuOn = untrack(() => isOn(plugins, 'slashMenu'));
	const slashMenuItems = untrack(() => optionsOf(plugins ?? {}, 'slashMenu')?.items);
	const blockHandlesOn = untrack(() => isOn(plugins, 'blockHandles'));
	const blockMenuOn = untrack(() => isOn(plugins, 'blockMenu'));
	const blockMenuOpts = untrack(() => optionsOf(plugins ?? {}, 'blockMenu'));
	const dndOn = untrack(() => isOn(plugins, 'dnd') && nesting);
	const marqueeOn = untrack(() => isOn(plugins, 'marquee'));
	const marqueeOpts = untrack(() => optionsOf(plugins ?? {}, 'marquee'));
	const calloutIconsOn = untrack(() => isOn(plugins, 'calloutIcons'));
	const calloutIconOpts = untrack(() => optionsOf(plugins ?? {}, 'calloutIcons'));
	const imageToolbarOn = untrack(() => isOn(plugins, 'imageToolbar'));
	const mediaEmptyOn = untrack(() => isOn(plugins, 'mediaEmpty'));
	const mentionsOn = untrack(() => isOn(plugins, 'mention'));
	const pageLinksOn = untrack(() => isOn(plugins, 'pageLink'));

	const resolvedPlaceholder = $derived(placeholder ?? t.documentEditorEmptyPlaceholder);
	const ssrDoc = $derived(shared?.snapshot ? toV9Doc(shared.snapshot) : seed);
</script>

{#snippet ssrBlocks(blocks: readonly BlockSpec[])}
	{#each blocks as block, i (block.id ?? i)}
		{@const text = blockText(block)}
		{@const level = blockHeadingLevel(block)}
		<div data-edytor-block={block.id ?? ''} data-edytor-type={block.type}>
			{#if level === 1}
				<h1>{text}</h1>
			{:else if level === 2}
				<h2>{text}</h2>
			{:else if level === 3}
				<h3>{text}</h3>
			{:else if block.type === 'quote'}
				<blockquote>{text}</blockquote>
			{:else if text}
				<p>{text}</p>
			{/if}
			{#if block.children?.length}
				{@render ssrBlocks(block.children)}
			{/if}
		</div>
	{/each}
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
	<div class={classes.page()} data-slot="document-editor-page" bind:this={pageElement}>
		{#if showReview && suggestionsCtrl}
			<div
				class={classes.review()}
				role="toolbar"
				aria-label={t.documentEditorReview}
				data-slot="document-editor-review"
			>
				<Button
					variant={suggestionsState.suggesting ? 'soft' : 'ghost'}
					size="small"
					tool={false}
					pressed={suggestionsState.suggesting}
					onclick={() => {
						if (suggestionsCtrl) suggestionsCtrl.suggesting = !suggestionsCtrl.suggesting;
					}}
				>
					{@render pencilSimpleIcon({ size: '1rem' })}
					{suggestionsState.suggesting ? t.documentEditorSuggesting : t.documentEditorEditing}
				</Button>
				{#if pending}
					<Button variant="ghost" size="small" onclick={() => suggestionsCtrl?.acceptAll()}>
						{t.documentEditorAcceptAll}
					</Button>
					<Button variant="ghost" size="small" onclick={() => suggestionsCtrl?.rejectAll()}>
						{t.documentEditorRejectAll}
					</Button>
				{/if}
			</div>
		{/if}
		{#if !mounted}
			{#if ssrDoc}
				<div data-edytor="" aria-label={label ?? t.documentEditorLabel}>
					{@render ssrBlocks(ssrDoc.children)}
				</div>
			{:else}
				<div class={classes.loading()} role="status" data-slot="document-editor-loading">
					<Spinner size="small" />
					{t.documentEditorLoading}
				</div>
			{/if}
		{:else if shared && collaborative && shared.backend}
			<Edytor
				backend={shared.backend}
				initial={seed}
				readonly={readOnly}
				plugins={pluginList}
				placeholder={resolvedPlaceholder}
				aria-label={label ?? t.documentEditorLabel}
				bind:editor={view}
			/>
		{:else if shared && collaborative && collaborativeProps}
			{@const CollaborativeEdytor = collaborative.CollaborativeEdytor}
			<CollaborativeEdytor
				{...collaborativeProps}
				initial={seed}
				readonly={readOnly}
				plugins={pluginList}
				placeholder={resolvedPlaceholder}
				aria-label={label ?? t.documentEditorLabel}
				bind:editor={view}
			/>
		{:else if shared || !seed}
			<!-- Until the shared document's code loads (and on the server): the room's snapshot, or
			the seed, read-only. A markdown seed converts in the browser. -->
			{#if seed || shared?.snapshot}
				<Edytor
					initial={toV9Doc(shared?.snapshot ?? seed)}
					readonly
					plugins={shared ? previewPlugins : pluginList}
					placeholder={resolvedPlaceholder}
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
					initial={seed}
					readonly={readOnly}
					plugins={pluginList}
					placeholder={resolvedPlaceholder}
					aria-label={label ?? t.documentEditorLabel}
					bind:editor={view}
				/>
			{/key}
		{/if}
		{#if view && mounted}
			<DocumentEditorChrome
				editor={view}
				host={hostEl}
				toolbar={toolbarOn}
				slashMenu={slashMenuOn ? (slashMenuItems ?? true) : false}
				blockHandles={blockHandlesOn}
				blockMenu={blockMenuOn}
				blockMenuOptions={blockMenuOpts}
				calloutIcons={calloutIconsOn}
				calloutIconOptions={calloutIconOpts}
				imageToolbar={imageToolbarOn}
				mediaEmpty={mediaEmptyOn}
				find={findOn}
				dnd={dndOn}
				marquee={marqueeOn ? { container: `#${rootId}`, ...marqueeOpts } : false}
				mentions={mentionsOn}
				pageLinks={pageLinksOn}
				comments={commentsCtrl}
				commentAuthor={currentAuthor}
				bind:commentingDraft
				bind:commentDraftSelection
				bind:showResolvedComments
				suggestions={suggestionsCtrl}
				readonly={readOnly}
				{upload}
				onFindController={(ctrl) => (findCtrl = ctrl)}
			/>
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
				editor={() => view}
				current={() => view?.doc.toJSON()}
				write={shared ? undefined : replaceDocument}
				plugins={historyPlugins}
				readOnly={readOnly || !!view?.readonly}
			/>
		{/key}
	{/if}
</div>
