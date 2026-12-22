<!--
	The version history panel over edytor v9's `HistoryClient` and `versionDiff`: lists the
	versions in an APG listbox (ArrowUp/ArrowDown/Home/End roving focus), reads the selected one,
	compares it with the current page, renders a readonly `<Edytor>` preview with block-level
	`data-edytor-version-change` markers, and supports confirmed Restore and Undo restore.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import { Edytor } from 'edytor/svelte';
	import type { Editor, JsonDoc, Plugin } from 'edytor/core';
	import {
		HistoryRequestError,
		versionDiff,
		type HistoryClient,
		type HistoryVersion,
		type JSONDoc,
		type VersionDiff
	} from 'edytor';
	import Button from '../Button/Button.svelte';
	import { popconfirm } from '../Confirmation/confirmation.state.svelte.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';
	import { localHistoryClient } from './documentEditor.historyClient.js';
	import { toLegacyDoc, toV9Doc } from './documentEditor.json.js';

	type HistoryStatus =
		| 'restoring'
		| 'restored'
		| 'unchanged'
		| 'unavailable'
		| 'undone'
		| 'nothingToUndo'
		| 'denied'
		| 'failed'
		| '';

	let {
		client,
		editor,
		current,
		write,
		plugins,
		readOnly
	}: {
		client: HistoryClient;
		editor: () => Editor | undefined;
		current: () => JsonDoc | undefined;
		write?: (doc: JsonDoc) => void;
		plugins: Plugin[];
		readOnly: boolean;
	} = $props();

	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);
	const uid = $props.id();

	const activeClient = untrack(() =>
		write ? localHistoryClient(client, { read: current, write }) : client
	);

	let versions = $state<HistoryVersion[] | null>(null);
	let selected = $state<string | null>(null);
	let shown = $state<JSONDoc | null>(null);
	let shownKey = $state<string | null>(null);
	let reading = $state(false);
	let busy = $state(false);
	let undoable = $state(false);
	let highlight = $state(true);
	let status = $state<HistoryStatus>('');
	let failed = $state(false);
	let docTick = $state(0);
	let previewHost = $state<HTMLElement>();
	let listEl = $state<HTMLUListElement>();

	$effect(() => {
		const ed = editor();
		// A local restore remounts `<Edytor>`, giving a new `Editor` instance: bump `docTick` too.
		untrack(() => {
			docTick++;
		});
		if (!ed) return;
		return ed.onChange(() => {
			docTick++;
		});
	});

	const dateFmt = $derived(
		new Intl.DateTimeFormat(t.locale, { month: 'short', day: 'numeric', year: 'numeric' })
	);
	const dateTimeFmt = $derived(
		new Intl.DateTimeFormat(t.locale, { dateStyle: 'medium', timeStyle: 'short' })
	);
	const timeFmt = $derived(new Intl.DateTimeFormat(t.locale, { timeStyle: 'short' }));

	const dateOf = (version: HistoryVersion) => {
		const [year, month, day] = version.date.split('-').map(Number);
		return year && month && day ? dateFmt.format(new Date(year, month - 1, day)) : version.date;
	};

	const savedAt = (version: HistoryVersion) => {
		const at = new Date(version.at);
		if (Number.isNaN(at.getTime())) return '';
		const pad = (value: number) => String(value).padStart(2, '0');
		const localDay = `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;
		if (localDay !== version.date) return dateTimeFmt.format(at);
		return timeFmt.format(at);
	};

	const titleOf = (version: HistoryVersion) =>
		`${dateOf(version)} · ${version.slot === 'am' ? t.documentEditorHistoryMorning : t.documentEditorHistoryEvening}`;

	const editorsOf = (version: HistoryVersion) => {
		if (version.editors.length === 0 && !version.more) return t.documentEditorHistoryNoEditors;
		const names = version.editors.map((id) => ui.person(id)?.label ?? id);
		let list = names.join(', ');
		try {
			list = new Intl.ListFormat(t.locale, { style: 'short', type: 'unit' }).format(names);
		} catch {
			// An engine without ListFormat keeps the commas.
		}
		return t.documentEditorHistoryEditors(list, version.more);
	};

	const reportError = (err: unknown) => {
		failed = true;
		if (err instanceof HistoryRequestError && (err.status === 401 || err.status === 403)) {
			status = 'denied';
		} else {
			status = 'failed';
		}
	};

	const select = async (key: string) => {
		selected = key;
		reading = true;
		failed = false;
		try {
			const doc = await activeClient.read(key);
			if (selected !== key) return;
			shown = doc;
			shownKey = key;
			if (!doc) status = 'unavailable';
		} catch (err) {
			if (selected === key) reportError(err);
		} finally {
			if (selected === key) reading = false;
		}
	};

	$effect(() => {
		let cancelled = false;
		versions = null;
		selected = null;
		shown = null;
		shownKey = null;
		status = '';
		failed = false;
		void activeClient
			.list()
			.then((list) => {
				if (cancelled) return;
				versions = list;
				if (list[0]) void select(list[0].key);
			})
			.catch((err) => {
				if (!cancelled) {
					versions = [];
					reportError(err);
				}
			});
		return () => {
			cancelled = true;
		};
	});

	const restore = async () => {
		if (!selected || busy) return;
		busy = true;
		failed = false;
		status = 'restoring';
		try {
			const res = await activeClient.restore(selected);
			if (res.status === 'applied') {
				status = 'restored';
				undoable = true;
				docTick++;
			} else if (res.status === 'noop') {
				status = 'unchanged';
			} else {
				status = 'unavailable';
			}
		} catch (err) {
			reportError(err);
		} finally {
			busy = false;
		}
	};

	const undo = async () => {
		if (busy) return;
		busy = true;
		failed = false;
		try {
			const res = await activeClient.undo();
			if (res.status === 'applied') {
				status = 'undone';
				undoable = false;
				docTick++;
			} else {
				status = 'nothingToUndo';
				undoable = false;
			}
		} catch (err) {
			reportError(err);
		} finally {
			busy = false;
		}
	};

	const selectedVersion = $derived(versions?.find((v) => v.key === selected) ?? null);

	const diff = $derived.by<VersionDiff | null>(() => {
		void docTick;
		const now = current();
		if (!shown || !now) return null;
		return versionDiff(toLegacyDoc(toV9Doc(shown)), toLegacyDoc(now));
	});

	const previewDoc = $derived.by<JsonDoc | null>(() => {
		if (!shown) return null;
		const src = highlight && diff ? diff.preview : shown;
		return toV9Doc(src);
	});

	const previewKey = $derived(`${shownKey ?? ''}:${highlight ? 'diff' : 'raw'}:${docTick}`);

	// Paint block-level diff markers on rendered v9 preview blocks when highlight is enabled.
	$effect(() => {
		const root = previewHost;
		const activeDiff = highlight ? diff : null;
		void previewKey;
		if (!root) return;
		for (const el of root.querySelectorAll<HTMLElement>('[data-edytor-block]')) {
			const id = el.getAttribute('data-edytor-block');
			const change = id && activeDiff ? activeDiff.changes.get(id) : undefined;
			if (change) el.setAttribute('data-edytor-version-change', change);
			else el.removeAttribute('data-edytor-version-change');
		}
	});

	const onListKeyDown = (event: KeyboardEvent) => {
		if (!versions?.length) return;
		const idx = Math.max(
			0,
			versions.findIndex((v) => v.key === selected)
		);
		let nextIdx: number | null = null;
		if (event.key === 'ArrowDown') nextIdx = (idx + 1) % versions.length;
		else if (event.key === 'ArrowUp') nextIdx = (idx - 1 + versions.length) % versions.length;
		else if (event.key === 'Home') nextIdx = 0;
		else if (event.key === 'End') nextIdx = versions.length - 1;
		if (nextIdx === null) return;
		event.preventDefault();
		const target = versions[nextIdx];
		if (!target) return;
		void select(target.key);
		const safeKey = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(target.key) : target.key;
		listEl?.querySelector<HTMLElement>(`[data-document-editor-version="${safeKey}"]`)?.focus();
	};

	const said: Record<Exclude<HistoryStatus, ''>, () => string> = {
		restoring: () => t.documentEditorHistoryRestoring,
		restored: () => t.documentEditorHistoryRestored,
		unchanged: () => t.documentEditorHistoryUnchanged,
		unavailable: () => t.documentEditorHistoryUnavailable,
		undone: () => t.documentEditorHistoryUndone,
		nothingToUndo: () => t.documentEditorHistoryNothingToUndo,
		denied: () => t.documentEditorHistoryDenied,
		failed: () => t.documentEditorHistoryFailed
	};
</script>

<div class={classes.historyFrame()}>
	<div class={classes.history()} data-document-editor-history="">
		<section class={classes.historyPreview()} aria-label={t.documentEditorHistoryPreview}>
			<header class={classes.historyHeader()}>
				<h3 class={classes.historyTitle()} data-testid="history-title">
					{selectedVersion ? titleOf(selectedVersion) : t.documentEditorHistoryVersions}
				</h3>
				{#if diff}
					<div class={classes.historyLegend()} data-testid="history-legend">
						{#if highlight}
							{#if diff.added + diff.removed + diff.changed === 0}
								<span class={classes.historyCount({ change: 'same' })}>
									{t.documentEditorHistorySame}
								</span>
							{/if}
							{#if diff.added}
								<span class={classes.historyCount({ change: 'added' })} data-change="added">
									{t.documentEditorHistoryAdded(diff.added)}
								</span>
							{/if}
							{#if diff.removed}
								<span class={classes.historyCount({ change: 'removed' })} data-change="removed">
									{t.documentEditorHistoryRemoved(diff.removed)}
								</span>
							{/if}
							{#if diff.changed}
								<span class={classes.historyCount({ change: 'changed' })} data-change="changed">
									{t.documentEditorHistoryChanged(diff.changed)}
								</span>
							{/if}
						{/if}
						<Button
							type="button"
							size="small"
							variant={highlight ? 'soft' : 'ghost'}
							pressed={highlight}
							tool={false}
							onclick={() => (highlight = !highlight)}
						>
							{t.documentEditorHistoryHighlight}
						</Button>
					</div>
				{/if}
			</header>
			<div class={classes.historyPage()} aria-busy={reading} bind:this={previewHost}>
				{#if previewDoc}
					<!-- The page's look (documentEditor.css reads these attributes), compact. -->
					<div
						class="edytor-notion"
						data-entasis-document-editor=""
						data-document-editor-history="preview"
						data-size={ui.size}
						data-density="compact"
					>
						{#key previewKey}
							<Edytor
								readonly
								initial={previewDoc}
								{plugins}
								aria-label={t.documentEditorHistoryPreview}
							/>
						{/key}
					</div>
				{:else}
					<p class={classes.historyEmpty()}>
						{reading || versions === null
							? t.documentEditorHistoryLoading
							: t.documentEditorHistoryChoose}
					</p>
				{/if}
			</div>
		</section>
		<aside class={classes.historySide()} aria-labelledby="{uid}-versions">
			<h3 class={classes.historyHeading()} id="{uid}-versions">
				{t.documentEditorHistoryVersions}
			</h3>
			{#if versions === null}
				<p class={classes.historyEmpty()} role="status">{t.documentEditorHistoryLoading}</p>
			{:else if versions.length === 0}
				<p class={classes.historyEmpty()}>{t.documentEditorHistoryEmpty}</p>
			{:else}
				<ul
					class={classes.historyList()}
					role="listbox"
					aria-labelledby="{uid}-versions"
					data-testid="history-list"
					bind:this={listEl}
					onkeydown={onListKeyDown}
				>
					{#each versions as version, index (version.key)}
						{@const isSelected = version.key === selected}
						<li role="presentation">
							<button
								type="button"
								id="{uid}-version-{index}"
								role="option"
								aria-selected={isSelected}
								tabindex={isSelected || (selected === null && index === 0) ? 0 : -1}
								class={classes.historyOption()}
								data-document-editor-version={version.key}
								data-selected={isSelected ? '' : undefined}
								onclick={() => void select(version.key)}
							>
								<span class={classes.historyOptionTitle()}>{titleOf(version)}</span>
								<span class={classes.historyOptionMeta()}>{editorsOf(version)}</span>
								<span class={classes.historyOptionMeta()}>
									{t.documentEditorHistorySaved(savedAt(version))} · {t.documentEditorHistoryBlocks(
										version.blocks
									)}
								</span>
							</button>
						</li>
					{/each}
				</ul>
			{/if}
			<footer class={classes.historyFooter()}>
				<p
					class={classes.historyStatus()}
					role="status"
					aria-live="polite"
					data-testid="history-status"
					data-failed={failed ? '' : undefined}
				>
					{status ? said[status]() : ''}
				</p>
				{#if !readOnly}
					<div class={classes.historyActions()}>
						{#if undoable}
							<Button
								type="button"
								size="small"
								variant="ghost"
								disabled={busy}
								data-testid="history-undo"
								onclick={() => void undo()}
							>
								{t.documentEditorHistoryUndo}
							</Button>
						{/if}
						<Button
							type="button"
							size="small"
							color="primary"
							loading={busy}
							disabled={busy || selected === null || shown === null}
							data-testid="history-restore"
							onclick={popconfirm(() => restore(), {
								title: t.documentEditorHistoryConfirmTitle,
								description: t.documentEditorHistoryConfirmDescription,
								confirm: { text: t.documentEditorHistoryConfirm, color: 'primary' }
							})}
						>
							{busy ? t.documentEditorHistoryRestoring : t.documentEditorHistoryRestore}
						</Button>
					</div>
				{/if}
			</footer>
		</aside>
	</div>
</div>
