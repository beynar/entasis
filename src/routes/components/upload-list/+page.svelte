<script lang="ts">
	import ComponentCard from '../../ComponentCard.svelte';
	import { createComponentControls } from '../../componentControls.svelte.js';
	import DocPage from '../../DocPage.svelte';
	import { FileInput } from '$lib/components/Form/File/index.js';
	import Stack from '$lib/components/Stack/Stack.svelte';
	import {
		UploadList,
		type UploadListItem,
		type UploadListVariant
	} from '$lib/components/UploadList/index.js';
	import { densities, sizes } from '$lib/utils/tokens.js';

	const controls = createComponentControls([
		{
			name: 'variant',
			type: 'segmented',
			label: 'Variant',
			value: 'bordered',
			options: ['bordered', 'plain']
		},
		{ name: 'size', type: 'segmented', label: 'Size', value: 'normal', options: sizes },
		{ name: 'density', type: 'segmented', label: 'Density', value: 'normal', options: densities }
	]);
	const variant = $derived(controls.value.variant as UploadListVariant);

	const MB = 1024 * 1024;
	let items = $state<UploadListItem[]>([
		{
			id: 1,
			file: { name: 'brand-guidelines.pdf', size: 8.4 * MB },
			status: 'uploading',
			progress: 64
		},
		{ id: 2, file: { name: 'walkthrough.mov', size: 212 * MB }, status: 'pending' },
		{
			id: 3,
			file: { name: 'q4-forecast.xlsx', size: 0.3 * MB },
			status: 'failed',
			error: 'Connection lost'
		},
		{ id: 4, file: { name: 'logo.svg', size: 0.02 * MB }, status: 'uploaded' }
	]);
	const remove = ({ id }: UploadListItem) => {
		items = items.filter((item) => item.id !== id);
	};
	const retry = (item: UploadListItem) => {
		Object.assign(item, { status: 'uploading', progress: 12, error: undefined });
	};

	// The files chosen here stay in the page: a timer stands for the server.
	type Upload = UploadListItem & { file: File; timer?: ReturnType<typeof setInterval> };
	let uploads = $state<Upload[]>([]);
	let sent = 0;
	const send = (upload: Upload) => {
		const fails = sent++ % 3 === 1;
		Object.assign(upload, { status: 'uploading', progress: 0, error: undefined });
		upload.timer = setInterval(() => {
			upload.progress = Math.min(100, (upload.progress ?? 0) + 4 + Math.random() * 10);
			if (fails && upload.progress > 60) {
				clearInterval(upload.timer);
				Object.assign(upload, { status: 'failed', error: 'Connection lost' });
			} else if (upload.progress === 100) {
				clearInterval(upload.timer);
				upload.status = 'uploaded';
			}
		}, 180);
	};
	const add = (files: File[] | null) => {
		for (const file of files ?? []) {
			uploads.push({ id: crypto.randomUUID(), file, status: 'pending' });
			send(uploads[uploads.length - 1]);
		}
	};
	const drop = (upload: Upload) => {
		clearInterval(upload.timer);
		uploads = uploads.filter(({ id }) => id !== upload.id);
	};
	$effect(() => () => uploads.forEach(({ timer }) => clearInterval(timer)));
</script>

<DocPage
	title="Upload list"
	subtitle="Files on their way to a server, with their progress and what can be done about each."
	component="UploadList"
	features={[
		'Icon, name, size and progress of each file',
		'Cancel, retry and remove, each shown when the app takes it',
		'Rows keep their height while files are sent',
		'The end of an upload is announced; its progress is not',
		{
			label: 'The focus stays in the list when a row leaves',
			test: 'a11y:upload-list.keeps-focus'
		}
	]}
>
	<ComponentCard
		{controls}
		description="The list draws the state of each upload and reports what a person asks for. The app sends the files."
		code={`<script lang="ts">
  import { UploadList, type UploadListItem } from 'entasis/upload-list';

  let items = $state<UploadListItem[]>([
    { id: 1, file: { name: 'brand-guidelines.pdf', size: 8808038 }, status: 'uploading', progress: 64 },
    { id: 2, file: { name: 'walkthrough.mov', size: 222298112 }, status: 'pending' },
    { id: 3, file: { name: 'q4-forecast.xlsx', size: 314573 }, status: 'failed', error: 'Connection lost' },
    { id: 4, file: { name: 'logo.svg', size: 20972 }, status: 'uploaded' }
  ]);
  const remove = ({ id }: UploadListItem) => (items = items.filter((item) => item.id !== id));
${'</' + 'script>'}

<UploadList
  {items}
  variant="${controls.value.variant}"
  size="${controls.value.size}"
  density="${controls.value.density}"
  onCancel={remove}
  onRemove={remove}
  onRetry={(item) => Object.assign(item, { status: 'uploading', progress: 12, error: undefined })}
/>`}
	>
		<div class="w-full max-w-lg">
			<UploadList
				{items}
				{variant}
				size={controls.value.size}
				density={controls.value.density}
				onCancel={remove}
				onRemove={remove}
				onRetry={retry}
			/>
		</div>
	</ComponentCard>

	{#snippet examples()}
		<ComponentCard
			title="With a file input"
			description="Choose or drop files: a timer stands for the server, and one upload out of three fails so that it can be tried again. The input keeps no file: its value stays empty and each choice goes to the list."
			class="!min-h-[320px]"
			code={`<FileInput
  mode="multiple"
  label="Files"
  placeholder="Drop files here, or click to choose"
  types={[]}
  maxFiles={Infinity}
  showFiles={false}
  bind:value={() => [], add}
/>
<UploadList items={uploads} onCancel={remove} onRetry={send} onRemove={remove} />`}
		>
			<div class="w-full max-w-lg">
				<Stack gap="lg">
					<FileInput
						mode="multiple"
						label="Files"
						placeholder="Drop files here, or click to choose"
						types={[]}
						maxFiles={Infinity}
						showFiles={false}
						bind:value={() => [], add}
					/>
					{#if uploads.length > 0}
						<UploadList items={uploads} onCancel={drop} onRetry={send} onRemove={drop} />
					{/if}
				</Stack>
			</div>
		</ComponentCard>
	{/snippet}
</DocPage>
