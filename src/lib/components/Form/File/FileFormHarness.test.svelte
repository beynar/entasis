<script lang="ts">
	import Theme from '../../Theme/Theme.svelte';
	import FileInput from './FileInput.svelte';

	let {
		variant,
		disabled,
		readOnly,
		defaultValue
	}: {
		variant: 'dropzone' | 'button';
		disabled?: boolean;
		readOnly?: boolean;
		defaultValue?: File[];
	} = $props();
</script>

<Theme>
	<form id="uploads" onsubmit={(e) => e.preventDefault()}></form>
	<input aria-label="Before" />
	<FileInput
		form="uploads"
		name="files"
		label="Attachments"
		mode="multiple"
		{variant}
		{disabled}
		{readOnly}
		{defaultValue}
		types={['.txt', 'image/*']}
		maxFiles={3}
		showFiles
		required
	/>
	<input aria-label="After" />
</Theme>
