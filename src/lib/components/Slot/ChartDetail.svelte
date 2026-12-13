<script lang="ts">
	let { text }: { text: string } = $props();
</script>

<div
	data-slot="chart-detail"
	role="status"
	class="bg-neutral/5 px-md py-sm text-neutral w-full min-w-0 rounded-sm text-center text-xs [overflow-wrap:anywhere] tabular-nums"
>
	{text}
</div>
