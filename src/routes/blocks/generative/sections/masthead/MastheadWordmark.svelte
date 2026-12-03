<script lang="ts">
	import { mastheads, type MastheadName } from './copy.js';
	import { fitWidth } from './fit.js';

	/**
	 * A masthead wordmark that runs across the measure it is given: the widest line is fitted to a
	 * share of the column, in the kit's display face (`gen-display`). Two-word mastheads stack when
	 * the column is narrow, as a magazine sets its name on a spine or in a side column.
	 */
	interface Props {
		name: MastheadName;
		/** Fraction of the column the widest line fills. */
		share?: number;
		/** Stack the words: always, below the section breakpoint, or never. */
		stack?: 'always' | 'narrow' | 'never';
		as?: 'h1' | 'p';
		center?: boolean;
		class?: string;
	}

	let {
		name,
		share = 1,
		stack = 'narrow',
		as = 'h1',
		center = false,
		class: className = ''
	}: Props = $props();
	const masthead = $derived(mastheads[name]);
	// Before the fit runs, a container-unit estimate of the same size stands in (about 0.62em a
	// character), so the server render already sits close to the fitted measure.
	const longest = $derived(
		stack === 'never'
			? masthead.name.length
			: Math.max(...masthead.words.map((word) => word.length))
	);
	const fallback = $derived(`${((share * 100) / (longest * 0.64)).toFixed(2)}cqi`);
	const wordClass = $derived(
		stack === 'always' ? 'block' : stack === 'narrow' ? 'block @min-[48rem]/section:inline' : ''
	);
</script>

<div class="@container min-w-0 {center ? 'text-center' : 'text-start'} {className}">
	<div style:font-size={fallback}>
		<!-- A flex line, so the wordmark's own box sets the height: an inline box would sit on a
		     strut sized by the stand-in font size and leave a band of air above the name. -->
		<svelte:element this={as} class="m-0 flex {center ? 'justify-center' : 'justify-start'}">
			<span
				class="gen-display inline-block shrink-0 leading-[0.88] font-bold tracking-tighter whitespace-nowrap {masthead.upper
					? 'uppercase'
					: ''}"
				{@attach fitWidth(share)}
			>
				{#each masthead.words as word, index (word)}{index > 0 ? ' ' : ''}<span class={wordClass}
						>{word}</span
					>{/each}
			</span>
		</svelte:element>
	</div>
</div>
