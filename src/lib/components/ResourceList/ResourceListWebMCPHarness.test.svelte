<script lang="ts">
	import Theme from '../Theme/Theme.svelte';
	import ResourceList from './ResourceList.svelte';
	import type { ResourceListProps } from './resourceList.props.js';

	let {
		webmcp = false,
		off = false,
		...rest
	}: ResourceListProps & { webmcp?: boolean; off?: boolean } = $props();
</script>

<Theme {webmcp}>
	<div data-webmcp-off={off ? '' : undefined}>
		<ResourceList {...rest} />
	</div>
</Theme>
