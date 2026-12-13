<script lang="ts" generics="Item extends object">
	import TextFit from '$lib/components/Slot/TextFit.svelte';
	import type { AvatarGroupProps } from './avatarGroup.props.js';
	import { useAvatarGroupTheme } from './avatarGroup.theme.js';
	import Avatar from './Avatar.svelte';

	let {
		items,
		max,
		class: className,
		remainingCount,
		avatar,
		theme,
		size,
		delay,
		revealDelay,
		fallbackDelay,
		image,
		loading,
		prefix,
		suffix,
		...attachments
	}: AvatarGroupProps<Item> = $props();

	const classes = $derived(useAvatarGroupTheme(theme));
	const visibleCount = $derived(
		max === undefined || !Number.isFinite(max) ? items.length : Math.max(0, Math.floor(max))
	);
	const visibleItems = $derived(items.slice(0, visibleCount));
	const remaining = $derived(Math.max(0, items.length - visibleItems.length));
</script>

<div data-size={size || 'normal'} class={classes.root({ size, className })} {...attachments}>
	{#each visibleItems as item, index (index)}
		{#if avatar}
			{@render avatar({
				item,
				index,
				avatarProps: {
					delay,
					revealDelay,
					fallbackDelay,
					image,
					size,
					loading,
					prefix,
					suffix
				}
			})}
		{:else}
			<Avatar
				{delay}
				{revealDelay}
				{fallbackDelay}
				{image}
				{size}
				{loading}
				{prefix}
				{suffix}
				{theme}
				src={item.src}
				alt={item.alt}
				name={item.name}
			/>
		{/if}
	{/each}
	{#if remaining > 0}
		<div class={classes.avatarGroupCount({ size })}>
			{#if remainingCount}
				{@render remainingCount({ items, remaining })}
			{:else}
				<TextFit class="max-w-[85%]">+{remaining}</TextFit>
			{/if}
		</div>
	{/if}
</div>
