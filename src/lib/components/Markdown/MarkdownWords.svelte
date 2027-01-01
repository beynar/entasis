<script lang="ts">
	// A text that arrives word by word, each playing the streaming animation once.
	import { splitForAnimation, type StreamdownContext } from 'svelte-streamdown/core';

	let { streamdown, text }: { streamdown: StreamdownContext; text: string } = $props();

	const pieces = $derived(splitForAnimation(text, streamdown.animation.tokenize));
</script>

{#if streamdown.isMounted}
	<!-- A space stays a plain text node: in an inline-block it would keep its width at the end of a
	     line, or open the next one. -->
	<!-- eslint-disable-next-line svelte/require-each-key -- words repeat, and each keeps its place -->
	{#each pieces as piece}{#if piece.trim()}<span style={streamdown.animationTextStyle}>
				{piece}
			</span>{:else}{piece}{/if}{/each}
{:else}{text}{/if}

<style>
	/* What `animation` plays, on a block too: the names come from svelte-streamdown, the movement is
	   ours. Here and not in MarkdownBlock, where Svelte would mark every dynamic element with a class. */
	@keyframes -global-sd-fade {
		from {
			opacity: 0;
		}
	}
	@keyframes -global-sd-blur {
		from {
			opacity: 0;
			filter: blur(5px);
		}
	}
	@keyframes -global-sd-slideUp {
		from {
			opacity: 0;
			transform: translateY(10%);
		}
	}
	@keyframes -global-sd-slideDown {
		from {
			opacity: 0;
			transform: translateY(-10%);
		}
	}
</style>
