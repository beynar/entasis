<!--
	The version history panel, the port of edytor's starter `HistoryPanel` (registry/edytor/chrome):
	edytor's `VersionHistory` lists the versions (its `option` and `keys` attachments make the list a
	listbox, arrows, Home and End moving the selection), reads the selected one and compares it with
	the page; this draws the preview, its change counts, the list and Restore / Undo restore, with the
	catalog's words. Made each time the dialog opens: its effects list the versions.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import {
		Edytor,
		VersionHistory,
		type EdytorDocument,
		type HistoryClient,
		type HistoryVersion,
		type JSONDoc,
		type PartialLabels,
		type Plugin,
		type VersionHistoryStatus
	} from 'edytor';
	import Button from '../Button/Button.svelte';
	import { popconfirm } from '../Confirmation/confirmation.state.svelte.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';
	import { localHistoryClient } from './documentEditor.historyClient.js';

	let {
		client,
		document,
		current,
		write,
		plugins,
		labels,
		readOnly
	}: {
		client: HistoryClient;
		document: () => EdytorDocument | undefined;
		current: () => JSONDoc | undefined;
		write?: (doc: JSONDoc) => void;
		plugins: Plugin[];
		labels: PartialLabels;
		readOnly: boolean;
	} = $props();

	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);
	const uid = $props.id();

	// Its options are read once, as edytor's are: the dialog makes a new panel at each opening.
	const history = untrack(
		() =>
			new VersionHistory({
				// A local page has no room to write a restore into it: the editor does.
				client: write ? localHistoryClient(client, { read: current, write }) : client,
				// A getter: a local restore remounts the view, and the comparison follows its document.
				get document() {
					return document();
				},
				plugins,
				locale: ui.t.locale,
				id: `${uid}-version`
			})
	);

	/**
	 * When a version was saved: the time alone, as its title already gives the day, unless the
	 * viewer's day differs from the room's (another time zone), where edytor's date and time stay.
	 */
	const savedAt = (version: HistoryVersion) => {
		const at = new Date(version.at);
		if (Number.isNaN(at.getTime())) return '';
		const pad = (value: number) => String(value).padStart(2, '0');
		const localDay = `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;
		if (localDay !== version.date) return history.timeOf(version);
		return new Intl.DateTimeFormat(ui.t.locale, { timeStyle: 'short' }).format(at);
	};

	/** A version's day and half of the day (`Oct 8, 2026 · Morning`). */
	const titleOf = (version: HistoryVersion) =>
		`${history.dateOf(version)} · ${version.slot === 'am' ? t.documentEditorHistoryMorning : t.documentEditorHistoryEvening}`;

	/** Who edited a version, by their names among `people` (`Ada Lovelace, Grace Hopper +2`). */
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

	const said: Record<Exclude<VersionHistoryStatus, ''>, () => string> = {
		restoring: () => t.documentEditorHistoryRestoring,
		restored: () => t.documentEditorHistoryRestored,
		unchanged: () => t.documentEditorHistoryUnchanged,
		unavailable: () => t.documentEditorHistoryUnavailable,
		undone: () => t.documentEditorHistoryUndone,
		nothingToUndo: () => t.documentEditorHistoryNothingToUndo,
		denied: () => t.documentEditorHistoryDenied,
		failed: () => t.documentEditorHistoryFailed
	};

	const diff = $derived(history.diff);
	const selected = $derived(history.selectedVersion);
</script>

<div class={classes.historyFrame()}>
	<div class={classes.history()} data-document-editor-history="">
		<section class={classes.historyPreview()} aria-label={t.documentEditorHistoryPreview}>
			<header class={classes.historyHeader()}>
				<h3 class={classes.historyTitle()} data-testid="history-title">
					{selected ? titleOf(selected) : t.documentEditorHistoryVersions}
				</h3>
				{#if diff}
					<div class={classes.historyLegend()} data-testid="history-legend">
						{#if history.highlight}
							{#if diff.added + diff.removed + diff.changed === 0}
								<span class={classes.historyCount({ change: 'same' })}
									>{t.documentEditorHistorySame}</span
								>
							{/if}
							{#if diff.added}
								<span class={classes.historyCount({ change: 'added' })} data-change="added"
									>{t.documentEditorHistoryAdded(diff.added)}</span
								>
							{/if}
							{#if diff.removed}
								<span class={classes.historyCount({ change: 'removed' })} data-change="removed"
									>{t.documentEditorHistoryRemoved(diff.removed)}</span
								>
							{/if}
							{#if diff.changed}
								<span class={classes.historyCount({ change: 'changed' })} data-change="changed"
									>{t.documentEditorHistoryChanged(diff.changed)}</span
								>
							{/if}
						{/if}
						<Button
							size="small"
							variant={history.highlight ? 'soft' : 'ghost'}
							pressed={history.highlight}
							tool={false}
							onclick={() => (history.highlight = !history.highlight)}
						>
							{t.documentEditorHistoryHighlight}
						</Button>
					</div>
				{/if}
			</header>
			<div class={classes.historyPage()} aria-busy={history.reading}>
				{#if history.preview}
					<!-- The page's look (documentEditor.css reads these attributes), compact. -->
					<div
						class="edytor-notion"
						data-entasis-document-editor=""
						data-document-editor-history="preview"
						data-size={ui.size}
						data-density="compact"
					>
						{#key history.previewKey}
							<Edytor
								readonly
								value={history.preview}
								plugins={history.previewPlugins}
								{labels}
								aria-label={t.documentEditorHistoryPreview}
							/>
						{/key}
					</div>
				{:else}
					<p class={classes.historyEmpty()}>
						{history.reading || history.versions === null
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
			{#if history.versions === null}
				<p class={classes.historyEmpty()} role="status">{t.documentEditorHistoryLoading}</p>
			{:else if history.versions.length === 0}
				<p class={classes.historyEmpty()}>{t.documentEditorHistoryEmpty}</p>
			{:else}
				<ul
					class={classes.historyList()}
					role="listbox"
					aria-labelledby="{uid}-versions"
					data-testid="history-list"
					{@attach history.keys}
				>
					{#each history.versions as version, index (version.key)}
						<li role="presentation">
							<button
								type="button"
								class={classes.historyOption()}
								data-document-editor-version={version.key}
								data-selected={version.key === history.selected ? '' : undefined}
								{@attach history.option(index)}
								onclick={() => void history.select(version.key)}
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
					data-failed={history.failed ? '' : undefined}
				>
					{history.status ? said[history.status]() : ''}
				</p>
				{#if !readOnly}
					<div class={classes.historyActions()}>
						{#if history.undoable}
							<Button
								size="small"
								variant="ghost"
								disabled={history.busy}
								data-testid="history-undo"
								onclick={() => void history.undo()}
							>
								{t.documentEditorHistoryUndo}
							</Button>
						{/if}
						<Button
							size="small"
							color="primary"
							loading={history.busy}
							disabled={history.busy || history.selected === null || history.shown === null}
							data-testid="history-restore"
							onclick={popconfirm(() => history.restore(), {
								title: t.documentEditorHistoryConfirmTitle,
								description: t.documentEditorHistoryConfirmDescription,
								confirm: { text: t.documentEditorHistoryConfirm, color: 'primary' }
							})}
						>
							{history.busy ? t.documentEditorHistoryRestoring : t.documentEditorHistoryRestore}
						</Button>
					</div>
				{/if}
			</footer>
		</aside>
	</div>
</div>
