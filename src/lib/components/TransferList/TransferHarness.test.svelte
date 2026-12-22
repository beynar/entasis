<script lang="ts">
	import TransferList from './TransferList.svelte';
	import type { TransferListProps } from './transferList.props.js';
	let { dir = 'ltr', ...props }: TransferListProps & { dir?: 'ltr' | 'rtl' } = $props();
</script>

<form {dir} data-testid="transfer-form" style="width:min(100%,760px)">
	<TransferList name="people" {...props} />
</form>
