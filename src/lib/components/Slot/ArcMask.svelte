<script lang="ts">
	// SVG paints work on strokes in WebKit as well as Chromium. Coordinates are
	// local to the arc, before RadialBar rotates each circle into place.
	let {
		id,
		striped,
		cx,
		cy,
		radius,
		start,
		sweep
	}: {
		id: string;
		striped: boolean;
		cx: number;
		cy: number;
		radius: number;
		start: number;
		sweep: number;
	} = $props();
	const end = $derived(start + sweep);
	// Widen the gradient as the ends approach one another on a nearly full ring.
	// At 100% the two caps meet with the same opacity.
	const spread = $derived(Math.max(0, (sweep - Math.PI) / Math.PI) * radius * 0.55);
	const dx = $derived(Math.sin(start + sweep / 2) * spread);
	const dy = $derived(-Math.cos(start + sweep / 2) * spread);
	const fade = $derived(Math.max(0, 1 - sweep / (2 * Math.PI)));
</script>

<defs>
	{#if striped}
		<pattern
			id="{id}-paint"
			patternUnits="userSpaceOnUse"
			width="5"
			height="5"
			patternTransform="rotate(45)"
		>
			<rect width="2.5" height="5" fill="white" />
		</pattern>
	{:else}
		<linearGradient
			id="{id}-paint"
			gradientUnits="userSpaceOnUse"
			x1={cx + radius * Math.cos(start) + dx}
			y1={cy + radius * Math.sin(start) + dy}
			x2={cx + radius * Math.cos(end) - dx}
			y2={cy + radius * Math.sin(end) - dy}
		>
			<stop offset="0" stop-color="white" stop-opacity={0.84 - Math.min(0.49, fade * 3)} />
			<stop offset="1" stop-color="white" stop-opacity="0.84" />
		</linearGradient>
	{/if}
	<mask {id} maskUnits="userSpaceOnUse" x="0" y="0" width={2 * cx} height={2 * cy}>
		<rect width={2 * cx} height={2 * cy} fill="url(#{id}-paint)" />
	</mask>
</defs>
