<script lang="ts">
	import type { Framework } from './copy.js';

	/**
	 * A certification seal drawn from tokens: a ring in primary ink, a dashed inner ring, the
	 * framework's short code set large, and a ribbon across the foot. No image: the palette, the
	 * scheme and the type preset repaint it like any other text.
	 */
	interface Props {
		framework: Framework;
		size?: 'normal' | 'large';
		/** On a brand-coloured band the seal inverts instead of disappearing into it. */
		onBrand?: boolean;
		/** The surface the seal sits on, so the ribbon's notch reads as cut out of it. */
		class?: string;
	}

	let { framework, size = 'normal', onBrand = false, class: className = '' }: Props = $props();

	const ring = $derived(onBrand ? 'border-primary-contrast' : 'border-primary-readable');
	const dash = $derived(onBrand ? 'border-primary-contrast/50' : 'border-primary-readable/40');
	const glyph = $derived(onBrand ? 'text-primary-contrast' : 'text-primary-readable');
	const ribbon = $derived(
		onBrand ? 'bg-primary-contrast text-primary' : 'bg-primary text-primary-contrast'
	);
	const box = $derived(size === 'large' ? 'size-32 text-lg' : 'size-24 text-base');
</script>

<!-- The ribbon hangs 0.35em under the ring; the bottom margin keeps that room in the layout. -->
<span
	class="relative mb-[0.45em] inline-grid shrink-0 place-items-center {box} {className}"
	aria-hidden="true"
>
	<span class="absolute inset-0 rounded-full border-2 {ring}"></span>
	<span class="absolute inset-[0.4em] rounded-full border border-dashed {dash}"></span>
	<span class="relative flex flex-col items-center leading-none">
		<span class="mb-xs text-[1.15em] {glyph}">{@render framework.icon()}</span>
		<!-- Seals in a row set their codes on one size, and a long sub-label tightens instead of
		     running into the dashed ring. -->
		<span class="text-[1.05em] font-bold tracking-tight">{framework.code}</span>
		<span
			class="mt-xs font-mono uppercase {framework.sub.length > 7
				? 'text-[0.55em] tracking-wide'
				: 'text-[0.6em] tracking-widest'}"
		>
			{framework.sub}
		</span>
	</span>
	<span
		class="absolute -bottom-[0.35em] rounded-sm px-[0.6em] py-[0.15em] font-mono text-[0.55em] font-semibold tracking-widest uppercase {ribbon}"
	>
		Verified
	</span>
</span>
