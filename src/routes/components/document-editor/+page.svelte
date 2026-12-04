<script lang="ts">
	import { createMemoryCommentsClient } from 'edytor';
	import {
		DocumentEditor,
		type DocumentEditorApi,
		type DocumentEditorValue
	} from '$lib/components/DocumentEditor/index.js';
	import { resolve } from '$app/paths';
	import Button from '$lib/components/Button/Button.svelte';
	import Stack from '$lib/components/Stack/Stack.svelte';
	import Kbd from '$lib/components/Kbd/Kbd.svelte';
	import ComponentCard from '../../ComponentCard.svelte';
	import DocPage from '../../DocPage.svelte';
	import { createComponentControls } from '../../componentControls.svelte.js';
	import { densities, sizes } from '$lib/utils/tokens.js';
	import {
		historySample,
		localUpload,
		pages,
		people,
		sampleDocument
	} from './documentEditorSamples.js';

	const controls = createComponentControls([
		{ name: 'size', type: 'segmented', label: 'Size', value: 'normal', options: [...sizes] },
		{
			name: 'density',
			type: 'segmented',
			label: 'Density',
			value: 'normal',
			options: [...densities]
		},
		{ name: 'fullWidth', type: 'switch', label: 'Full width', value: false }
	]);

	// Only what differs from the defaults is written in the Usage code.
	const usageProps = $derived(
		[
			controls.value.size !== 'normal' && `size="${controls.value.size}"`,
			controls.value.density !== 'normal' && `density="${controls.value.density}"`,
			controls.value.fullWidth && 'fullWidth'
		]
			.filter(Boolean)
			.map((line) => `\n\t${line}`)
			.join('')
	);

	let value = $state<DocumentEditorValue>(sampleDocument());
	const comments = createMemoryCommentsClient({ user: 'ada' });
	let paletteApi = $state<DocumentEditorApi>();
	const versions = historySample();
	let historyApi = $state<DocumentEditorApi>();
	let saved = $state(false);
	const saveVersion = () => {
		const doc = historyApi?.getJSON();
		if (!doc) return;
		versions.save(doc, ['ada']);
		saved = true;
		setTimeout(() => (saved = false), 1500);
	};
	let markdown = $state<DocumentEditorValue>(
		'# Meeting notes\n\n- Decide the launch date\n- **Owner:** Grace\n\n> Ship small, ship often.'
	);
</script>

<DocPage
	title="Document editor"
	subtitle="A Notion-style document editor: slash menu, block handles, toolbar, tables, media, comments and a command palette."
	component="DocumentEditor"
	features={[
		{
			label: 'Slash menu, block menu and toolbar keep the caret: arrows, Enter and Escape',
			test: 'a11y:document-editor.menus-keyboard'
		},
		{
			label: 'Command palette on Mod+K, focus returns to the document',
			test: 'a11y:document-editor.command-palette'
		},
		{
			label: 'Menus follow the keyboard patterns in left-to-right and right-to-left',
			test: 'a11y:document-editor.apg'
		},
		'Tables, columns, code, callouts, equations, images, files, video, audio, embeds and bookmarks',
		'Mentions, page links, a table of contents, find and replace',
		'Comments and suggestions with a review bar',
		{
			label:
				'Version history: preview a version with its changes, restore it after a confirmation, undo the restore',
			test: 'history:document-editor.restore'
		},
		{
			label:
				'Version history list follows the listbox keyboard pattern in left-to-right and right-to-left',
			test: 'a11y:document-editor.history-keyboard'
		},
		{
			label:
				'Agents read and edit it under <Theme webmcp>; a read-only document refuses their edits',
			test: 'webmcp:document-editor.read-only'
		},
		{
			label: "An agent's edits become suggestions while the editor suggests",
			test: 'webmcp:document-editor.suggestions'
		},
		'Every bundled plugin on or off, with its options',
		'Local by default; collaboration and presence load only when asked',
		'JSON or markdown values'
	]}
>
	<ComponentCard
		{controls}
		description="A document with its value bound. Type / for blocks, select text for the toolbar, or press Mod+K."
		code={`<script lang="ts">
	import { DocumentEditor, type DocumentEditorValue } from 'entasis/document-editor';

	let value = $state<DocumentEditorValue>({ children: [] });
</scr${'ipt'}>

<DocumentEditor bind:value${usageProps} />`}
	>
		<div class="w-full">
			<DocumentEditor
				bind:value
				size={controls.value.size}
				density={controls.value.density}
				fullWidth={controls.value.fullWidth}
			/>
		</div>
	</ComponentCard>

	<ComponentCard
		title="People, pages, comments and uploads"
		description="Pass people for @ mentions and comment authors, pages for [[ links, a comments client for threads and an upload function for files. Select text and press Comment in the toolbar."
		code={`<script lang="ts">
	import { createMemoryCommentsClient } from 'edytor';
	import { DocumentEditor } from 'entasis/document-editor';

	const people = [
		{ id: 'ada', label: 'Ada Lovelace', description: 'Engineering', color: '#2f80ed' },
		{ id: 'grace', label: 'Grace Hopper', description: 'Compilers', color: '#27ae60' }
	];
	const pages = [{ id: 'roadmap', title: 'Roadmap', icon: '🗺️' }];
	const comments = createMemoryCommentsClient({ user: 'ada' });
	const upload = async (file: File, report: { progress(fraction: number): void }) => {
		report.progress(1);
		return URL.createObjectURL(file); // your storage's URL
	};
</scr${'ipt'}>

<DocumentEditor {people} user="ada" {pages} {comments} {upload} />`}
	>
		<div class="w-full">
			<DocumentEditor
				defaultValue={sampleDocument()}
				{people}
				user="ada"
				{pages}
				{comments}
				upload={localUpload}
			/>
		</div>
	</ComponentCard>

	<ComponentCard
		title="Read-only"
		description="The document shows without handles, menus, toolbar or palette."
		code={`<DocumentEditor value={doc} readOnly />`}
	>
		<div class="w-full">
			<DocumentEditor defaultValue={sampleDocument()} readOnly density="compact" />
		</div>
	</ComponentCard>

	<ComponentCard
		title="Plugins off"
		description="Turn bundled plugins off by their key: here a plain notes editor without tables, media, equations, columns or comments."
		code={`<DocumentEditor
	plugins={{
		table: false,
		columns: false,
		image: false,
		file: false,
		video: false,
		audio: false,
		embed: false,
		bookmark: false,
		equation: false,
		mediaEmpty: false,
		imageToolbar: false,
		toc: false
	}}
/>`}
	>
		<div class="w-full">
			<DocumentEditor
				density="compact"
				placeholder="Write a note…"
				plugins={{
					table: false,
					columns: false,
					image: false,
					file: false,
					video: false,
					audio: false,
					embed: false,
					bookmark: false,
					equation: false,
					mediaEmpty: false,
					imageToolbar: false,
					toc: false
				}}
			/>
		</div>
	</ComponentCard>

	<ComponentCard
		title="Command palette"
		description="Mod+K opens it: insert a block, turn the block into another kind, go to a heading, find, comment, undo. The handle opens it too; commandPalette={false} leaves it out."
		code={`<script lang="ts">
	import { DocumentEditor, type DocumentEditorApi } from 'entasis/document-editor';
	import { Button } from 'entasis/button';

	let api = $state<DocumentEditorApi>();
</scr${'ipt'}>

<Button onclick={() => api?.openCommandPalette()}>Open the palette</Button>
<DocumentEditor bind:api />`}
	>
		<Stack gap="md" class="w-full">
			<Stack orientation="horizontal" gap="sm" align="center">
				<Button variant="outline" size="small" onclick={() => paletteApi?.openCommandPalette()}>
					Open the palette
				</Button>
				<span class="text-neutral/70 text-sm"
					>or press <Kbd size="small">⌘K</Kbd> in the document</span
				>
			</Stack>
			<DocumentEditor bind:api={paletteApi} defaultValue={sampleDocument()} density="compact" />
		</Stack>
	</ComponentCard>

	<ComponentCard
		title="Version history"
		description="Pass a history client (edytor's HistoryClient: list, read, restore, undo) and open the panel from the palette or the handle. Select a version to preview it with what changed since, then Restore it. Here the versions live in memory: Save a version adds one."
		code={`<script lang="ts">
	import type { HistoryClient, HistoryVersion, JSONDoc } from 'edytor';
	import { DocumentEditor, type DocumentEditorApi } from 'entasis/document-editor';
	import { Button } from 'entasis/button';

	// Your store: here, versions kept in memory, newest first.
	const saved: { version: HistoryVersion; doc: JSONDoc }[] = [];
	const save = (doc: JSONDoc, editors: string[]) => {
		const at = Date.now();
		saved.unshift({
			doc: structuredClone(doc),
			version: {
				key: String(at),
				date: new Date(at).toISOString().slice(0, 10),
				slot: new Date(at).getHours() < 12 ? 'am' : 'pm',
				bytes: JSON.stringify(doc).length,
				blocks: doc.children.length,
				editors,
				more: 0,
				at,
				expiresAt: null
			}
		});
	};
	const history: HistoryClient = {
		list: async () => saved.map(({ version }) => version),
		read: async (key) => saved.find(({ version }) => version.key === key)?.doc ?? null,
		restore: async (key) => ({ status: 'applied', key }), // the editor writes it into the page
		undo: async () => ({ status: 'applied' })
	};
	let api = $state<DocumentEditorApi>();
</scr${'ipt'}>

<Button onclick={() => save(api!.getJSON()!, ['ada'])}>Save a version</Button>
<Button onclick={() => api?.openHistory()}>Version history</Button>
<DocumentEditor bind:api {people} user="ada" {history} />`}
	>
		<Stack gap="md" class="w-full">
			<Stack orientation="horizontal" gap="sm" align="center">
				<Button variant="outline" size="small" onclick={saveVersion}>
					{saved ? 'Saved' : 'Save a version'}
				</Button>
				<Button variant="outline" size="small" onclick={() => historyApi?.openHistory()}>
					Version history
				</Button>
			</Stack>
			<DocumentEditor
				bind:api={historyApi}
				defaultValue={versions.page}
				{people}
				user="ada"
				history={versions.history}
				density="compact"
			/>
		</Stack>
	</ComponentCard>

	<ComponentCard
		title="Agents (WebMCP)"
		description="Under <Theme webmcp>, agents in the browser read the document (outline and blocks with their ids, as markdown or text), search it, and insert, replace or delete blocks. Their edits are undoable, report isAgentAction() in onValueChange, become suggestions while the editor suggests, and are not offered when it is read-only. tool={false} keeps the document from them."
		code={`<script lang="ts">
	import { Theme } from 'entasis/theme';
	import { DocumentEditor, type DocumentEditorValue } from 'entasis/document-editor';
	import { isAgentAction } from 'entasis/webmcp';

	let value = $state<DocumentEditorValue>({ children: [] });
	const save = (next: DocumentEditorValue) => {
		if (isAgentAction()) console.info('An agent edited the document');
	};
</scr${'ipt'}>

<Theme webmcp>
	<!-- read_editor_document, search_editor_document, insert_blocks, replace_block, delete_block -->
	<DocumentEditor bind:value label="Launch plan" onValueChange={save} />
</Theme>`}
	>
		<p class="text-neutral/70 text-sm">
			See <a class="underline" href={resolve('/docs/webmcp')}>WebMCP</a> for the tools of every component
			and how to try them in Chrome.
		</p>
	</ComponentCard>

	<ComponentCard
		title="Markdown"
		description="With format=&quot;markdown&quot;, the value is a markdown string. The converter loads on demand."
		code={`<DocumentEditor format="markdown" bind:value={markdown} />`}
	>
		<Stack gap="md" class="w-full">
			<DocumentEditor format="markdown" bind:value={markdown} density="compact" />
			<pre
				class="bg-surface-recessed p-md max-h-40 overflow-auto rounded-md text-xs">{typeof markdown ===
				'string'
					? markdown
					: ''}</pre>
		</Stack>
	</ComponentCard>
</DocPage>
