<!-- The rubber band (Notion's), for `createMarqueePlugin({ box })`: its host is placed and sized to it. -->
<script lang="ts">
	import type { MarqueeBoxPayload } from 'edytor';

	let { box }: { box: MarqueeBoxPayload } = $props();
</script>

<div
	class="border-focus/40 bg-focus/15 box-border size-full rounded-sm border"
	data-edytor-marquee
	data-adding={box.adding ? 'true' : undefined}
></div>
