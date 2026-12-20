<script lang="ts">
	import { LinkPreview } from 'entasis/link-preview';
	import { sizes } from '$lib/utils/tokens.js';
	import ComponentCard from '../../ComponentCard.svelte';
	import { arrowControl, arrowCode, arrowProp } from '../popover/arrowControl.js';
	import { createComponentControls } from '../../componentControls.svelte.js';
	import DocPage from '../../DocPage.svelte';

	const controls = createComponentControls([
		{
			name: 'size',
			type: 'segmented',
			label: 'Size',
			value: 'normal',
			options: sizes
		},
		arrowControl
	]);

	const entasisMetadata = {
		title: 'Entasis',
		description: 'Configuration-first Svelte components for application interfaces.',
		siteName: 'Entasis',
		url: 'https://entasis.dev',
		favicon: '/favicon.png'
	};
</script>

<DocPage
	title="Link Preview"
	subtitle="A HoverCard-derived link preview that loads page metadata asynchronously."
	component="LinkPreview"
	features={[
		'Renders a real anchor trigger',
		'Loads metadata when opened or prefetched',
		'Skeleton loading and explicit error states',
		'Supports Open Graph images and favicons',
		'Wraps across lines inside a paragraph; the card anchors to the line the pointer entered',
		'Custom fetcher or endpoint contract'
	]}
>
	<ComponentCard
		{controls}
		description="Hover or focus the link to load metadata through the default endpoint."
		code={`<LinkPreview href="https://svelte.dev" size="${controls.value.size}"${arrowCode(controls.value.arrow, ' ')}>Svelte</LinkPreview>`}
	>
		<LinkPreview
			href="https://svelte.dev"
			size={controls.value.size}
			arrow={arrowProp(controls.value.arrow)}
		>
			Svelte
		</LinkPreview>
	</ComponentCard>

	{#snippet examples()}
		<ComponentCard
			title="Preloaded Metadata"
			description="Pass metadata when it is already available from your route data or CMS."
			class="!min-h-fit"
			code={`<LinkPreview
	href="https://entasis.dev"
	metadata={{
		title: 'Entasis',
		description: 'Configuration-first Svelte components.',
		siteName: 'Entasis',
		favicon: '/favicon.png'
	}}
>
	Entasis
</LinkPreview>`}
		>
			<LinkPreview href="https://entasis.dev" metadata={entasisMetadata}>Entasis</LinkPreview>
		</ComponentCard>

		<ComponentCard
			title="In a paragraph"
			description="The link flows with the text around it. When it breaks across lines the card sits under the line the pointer entered and stays there while it is open; wrap={false} keeps the link one box."
			class="!min-h-fit"
			code={`<p class="w-56">
	Read the
	<LinkPreview href="https://entasis.dev" metadata={metadata}>
		documentation about wrapping links in paragraphs
	</LinkPreview>
	and keep reading.
</p>`}
		>
			<p class="w-56 text-sm leading-6">
				Read the
				<LinkPreview href="https://entasis.dev" metadata={entasisMetadata}>
					documentation about wrapping links in paragraphs
				</LinkPreview>
				and keep reading.
			</p>
		</ComponentCard>

		<ComponentCard
			title="Prefetch"
			description="Use prefetch when a preview should be ready before the first hover."
			class="!min-h-fit"
			code={`<LinkPreview href="https://kit.svelte.dev" prefetch>
	SvelteKit
</LinkPreview>`}
		>
			<LinkPreview href="https://kit.svelte.dev" prefetch>SvelteKit</LinkPreview>
		</ComponentCard>

		<ComponentCard
			title="Custom Endpoint"
			description="Point the component at your own server route when the default URL is not used."
			class="!min-h-fit"
			code={`<LinkPreview
	href="https://developer.mozilla.org"
	metadataEndpoint="/api/link-metadata"
	target="_blank"
>
	MDN Web Docs
</LinkPreview>`}
		>
			<LinkPreview
				href="https://developer.mozilla.org"
				metadataEndpoint="/api/link-metadata"
				target="_blank"
			>
				MDN Web Docs
			</LinkPreview>
		</ComponentCard>

		<ComponentCard
			title="Custom Trigger"
			description="The trigger slot receives the preview payload, including loading status."
			class="!min-h-fit"
			code={`<LinkPreview href="https://svelte.dev">
	{#snippet children(preview)}
		<span>{preview.status === 'loading' ? 'Loading...' : 'Svelte'}</span>
	{/snippet}
</LinkPreview>`}
		>
			<LinkPreview href="https://svelte.dev">
				{#snippet children(preview)}
					<span>{preview.status === 'loading' ? 'Loading...' : 'Svelte'}</span>
				{/snippet}
			</LinkPreview>
		</ComponentCard>

		<ComponentCard
			title="Error State"
			description="Failures remain visible instead of falling back to fabricated metadata."
			class="!min-h-fit"
			code={`<LinkPreview href="https://example.com" metadataEndpoint="/api/missing-preview">
	Broken preview
</LinkPreview>`}
		>
			<LinkPreview href="https://example.com" metadataEndpoint="/api/missing-preview">
				Broken preview
			</LinkPreview>
		</ComponentCard>
	{/snippet}
</DocPage>
