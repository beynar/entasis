<!--
	DocumentEditor's version history dialog: the panel (`DocumentEditorHistoryPanel`) renders while
	the dialog is open, so each opening lists the versions again. It carries its own `<Confirmation />`
	for the restore's question, so the question sits inside the dialog, above its inert page.
-->
<script lang="ts">
	import type { EdytorDocument, HistoryClient, JSONDoc, PartialLabels, Plugin } from 'edytor';
	import Dialog from '../Dialog/Dialog.svelte';
	import Confirmation from '../Confirmation/Confirmation.svelte';
	import DocumentEditorHistoryPanel from './DocumentEditorHistoryPanel.svelte';
	import { useDocumentEditorUi } from './documentEditor.context.js';

	let {
		open = $bindable(false),
		client,
		document,
		current,
		write,
		plugins,
		labels,
		readOnly
	}: {
		open?: boolean;
		/** The app's history. */
		client: HistoryClient;
		/** The page's document, compared with each version (read again when the view changes). */
		document: () => EdytorDocument | undefined;
		/** The page as it is now. */
		current: () => JSONDoc | undefined;
		/** For a local document: writes a restored version into the page. A room writes its own. */
		write?: (doc: JSONDoc) => void;
		/** The preview's plugins: the page's kinds, without its menus. */
		plugins: Plugin[];
		labels: PartialLabels;
		/** No Restore: the reader only looks. */
		readOnly: boolean;
	} = $props();

	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
</script>

<Dialog
	bind:open
	title={t.documentEditorHistory}
	size="large"
	closable
	theme={{ content: { size: { large: 'max-w-5xl w-full' } } }}
>
	<Confirmation />
	<DocumentEditorHistoryPanel {client} {document} {current} {write} {plugins} {labels} {readOnly} />
</Dialog>
