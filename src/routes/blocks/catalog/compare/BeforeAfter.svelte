<script lang="ts">
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { Heading } from 'entasis/heading';
	import { checkCircleIcon } from 'entasis/icons/checkCircle';
	import { minusCircleIcon } from 'entasis/icons/minusCircle';
</script>

<section class="gap-xl p-lg md:p-xl flex flex-col">
	<Heading as="h2" size="h2" align="center" weight="bold">Bring the work back together.</Heading>
	<div class="gap-lg grid md:grid-cols-2">
		<Card
			variant="outline"
			title="When work is scattered"
			description="A familiar kind of friction"
		>
			<ul class="gap-lg flex flex-col">
				{#each ['Decisions disappear into long threads', 'The latest file is hard to find', 'Every project starts with another setup', 'Progress lives in someone’s head'] as pain (pain)}<li
						class="gap-md text-neutral/70 flex"
					>
						<span>{@render minusCircleIcon()}</span>{pain}
					</li>{/each}
			</ul>
		</Card><Card
			variant="outline"
			color="primary"
			title="When the context is shared"
			description="A clearer way forward"
		>
			<ul class="gap-lg flex flex-col">
				{#each ['Decisions stay beside the work', 'One home for the current version', 'Useful patterns carry into the next project', 'Everyone can see the next step'] as benefit (benefit)}<li
						class="gap-md flex"
					>
						<span class="text-primary-readable">{@render checkCircleIcon()}</span>{benefit}
					</li>{/each}
			</ul>
		</Card>
	</div>
	<p class="text-neutral/70 max-w-2xl self-center text-center">
		The goal is simple: less time finding the work, more time making it good.
	</p>
	<Button href="/blocks" class="self-center">See it in practice</Button>
</section>
