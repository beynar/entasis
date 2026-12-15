<script lang="ts">
	// Diagonal stripe mask for SVG strokes (works in WebKit as well as Chromium).
	let {
		id,
		cx,
		cy
	}: {
		id: string;
		cx: number;
		cy: number;
	} = $props();
</script>

<defs>
	<pattern
		id="{id}-paint"
		patternUnits="userSpaceOnUse"
		width="5"
		height="5"
		patternTransform="rotate(45)"
	>
		<rect width="2.5" height="5" fill="white" />
	</pattern>
	<mask {id} maskUnits="userSpaceOnUse" x="0" y="0" width={2 * cx} height={2 * cy}>
		<rect width={2 * cx} height={2 * cy} fill="url(#{id}-paint)" />
	</mask>
</defs>
