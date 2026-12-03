<script lang="ts">
	import CollageCard, { type CollageKind } from './CollageCard.svelte';

	/**
	 * Loose cards — product moments and photographs — as hero media. `stack` lays four of them on a
	 * fixed board beside the copy, scaled as a whole when its column narrows; `fan` deals five in an
	 * arc under the copy, the most important one upright in front.
	 */
	let { arrangement }: { arrangement: 'stack' | 'fan' } = $props();

	// The stack is drawn on a fixed 30rem board: one 16rem lead card behind, and 10rem cards in
	// front at its corners, below its header, each overlapping the lead by a fifth of its area.
	const stack: Array<{
		kind: CollageKind;
		spot: string;
		angle: number;
		caption: 'top-start' | 'bottom-end' | 'bottom-start';
	}> = [
		{
			kind: 'photo-0',
			spot: 'start-[3rem] top-[2rem] w-[16rem] z-10',
			angle: -2,
			caption: 'top-start'
		},
		{
			kind: 'stat',
			spot: 'start-[17.5rem] top-[4rem] w-[10rem] z-20',
			angle: 3,
			caption: 'bottom-end'
		},
		{
			kind: 'decision',
			spot: 'start-[16.5rem] top-[18rem] w-[10rem] z-30',
			angle: -2,
			caption: 'bottom-end'
		},
		{
			kind: 'photo-1',
			spot: 'start-[0.5rem] top-[17.5rem] w-[10rem] z-30',
			angle: 3,
			caption: 'bottom-start'
		}
	];
	// The fan lays the most important card in the middle and alternates the rest outwards.
	const deck: CollageKind[] = ['stat', 'photo-0', 'decision', 'photo-3', 'task'];
	const fanned = deck
		.map((kind, index) => {
			const step = Math.ceil(index / 2);
			return { kind, offset: index === 0 ? 0 : index % 2 === 1 ? -step : step };
		})
		.sort((left, right) => left.offset - right.offset);
	// A phone shows the middle three cards; the leftmost of those starts the row there.
	const fanMargin = (offset: number) => {
		const phone = offset === -1 ? '' : '-ms-24';
		const wide = offset === -2 ? '@min-[48rem]/section:ms-0' : '@min-[48rem]/section:-ms-4';
		return `${phone} ${wide}`;
	};
</script>

{#if arrangement === 'stack'}
	<div class="@container/collage w-full" aria-hidden="true">
		<div
			class="relative mx-auto h-[calc(30.5rem*0.58)] w-[17.4rem] @min-[22rem]/collage:h-[calc(30.5rem*0.72)] @min-[22rem]/collage:w-[21.6rem] @min-[30rem]/collage:h-[30.5rem] @min-[30rem]/collage:w-[30rem]"
		>
			<div
				class="absolute start-0 top-0 h-[30.5rem] w-[30rem] origin-top-left scale-[0.58] @min-[22rem]/collage:scale-[0.72] @min-[30rem]/collage:scale-100 rtl:origin-top-right"
			>
				{#each stack as card (card.kind)}
					<div class="absolute {card.spot}" style:rotate="{card.angle}deg">
						<CollageCard kind={card.kind} fill caption={card.caption} />
					</div>
				{/each}
			</div>
		</div>
	</div>
{:else}
	<!-- A hand of cards: each turns about a point well below the row, so the outer cards drop and
	     spread along an arc. -->
	<div class="pt-layout-sm pb-layout-sm flex items-end justify-center" aria-hidden="true">
		{#each fanned as slot (slot.kind)}
			{@const distance = Math.abs(slot.offset)}
			<div
				class="duration-normal ease-standard w-40 shrink-0 origin-[50%_160%] transition-[translate] hover:-translate-y-2 motion-reduce:transition-none @min-[48rem]/section:w-52 {fanMargin(
					slot.offset
				)} {distance > 1 ? 'gen-mobile-hidden' : ''}"
				style:rotate="{slot.offset * 5}deg"
				style:z-index={10 - distance}
			>
				<CollageCard
					kind={slot.kind}
					fill
					caption={slot.offset > 0 ? 'bottom-end' : 'bottom-start'}
				/>
			</div>
		{/each}
	</div>
{/if}
