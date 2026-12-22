<script lang="ts">
	import CommentPin from './CommentPin.svelte';
	import type { CommentPinProps } from './commentPin.props.js';
	let { ready, ...props }: CommentPinProps & { ready: (open: (id: string) => void) => void } =
		$props();
	let pins = $state<{ openPin: (id: string) => void }>();
	$effect(() => {
		if (pins) ready(pins.openPin);
	});
</script>

<CommentPin {...props} bind:this={pins} />
