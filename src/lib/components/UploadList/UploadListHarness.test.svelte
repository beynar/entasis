<script lang="ts">
	import Theme from '../Theme/Theme.svelte';
	import UploadList from './UploadList.svelte';
	import type { UploadListItem, UploadListProps } from './uploadList.props.js';

	let { items: initial, ...props }: UploadListProps = $props();
	// svelte-ignore state_referenced_locally
	let items = $state<UploadListItem[]>([...initial]);

	export const update = (id: string, next: Partial<UploadListItem>) => {
		items = items.map((item) => (item.id === id ? { ...item, ...next } : item));
	};
	const remove = ({ id }: UploadListItem) => {
		items = items.filter((item) => item.id !== id);
	};
</script>

<Theme>
	<button type="button">Before</button>
	<UploadList
		{items}
		onCancel={remove}
		onRemove={remove}
		onRetry={({ id }) =>
			update(String(id), { status: 'uploading', progress: 10, error: undefined })}
		{...props}
	/>
</Theme>
