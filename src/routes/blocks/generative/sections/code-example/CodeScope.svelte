<script lang="ts">
	import type { Snippet } from 'svelte';

	/**
	 * Code declares its syntax colours on `:root`, so they resolve against the page's scheme. An
	 * inverse section flips the scheme for its subtree only; this wrapper re-declares the same token
	 * roles where it sits, so highlighted code reads in whichever scheme its section paints.
	 */
	let { children }: { children: Snippet } = $props();
</script>

<div class="code-scope contents">{@render children()}</div>

<style>
	.code-scope {
		--code-token-surface: var(--color-surface);
		--code-token-plain: var(--color-neutral);
		--code-token-comment: color-mix(in oklab, var(--color-neutral) 58%, var(--code-token-surface));
		--code-token-punctuation: color-mix(
			in oklab,
			var(--color-neutral) 72%,
			var(--code-token-surface)
		);
		--code-token-keyword: var(--color-primary-readable);
		--code-token-string: var(--color-success-readable);
		--code-token-number: var(--color-warning-readable);
		--code-token-constant: var(--color-warning-readable);
		--code-token-function: var(--color-info-readable);
		--code-token-variable: color-mix(in oklab, var(--color-neutral) 88%, var(--color-info));
		--code-token-property: color-mix(in oklab, var(--color-info) 60%, var(--color-neutral));
		--code-token-tag: var(--color-danger-readable);
		--code-token-regex: var(--color-success-readable);
		--code-token-escape: var(--color-warning-readable);
		--code-token-error: var(--color-danger-readable);
	}
	:global(.dark) .code-scope {
		--code-token-tag: color-mix(in oklab, var(--color-danger-light) 70%, var(--color-neutral));
		--code-token-error: color-mix(in oklab, var(--color-danger-light) 70%, var(--color-neutral));
		--code-token-property: color-mix(in oklab, var(--color-info) 70%, var(--color-neutral));
	}
</style>
