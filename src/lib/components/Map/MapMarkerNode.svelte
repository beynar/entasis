<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = { mapMarker: en.mapMarker, openMarker: en.openMarker };
</script>

<script lang="ts" generics="TData = unknown">
	import { untrack, type Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { on } from 'svelte/events';
	import MapMarkerDefault from './MapMarkerDefault.svelte';
	import MapMarkerPopup from './MapMarkerPopup.svelte';
	import MapMarkerTooltip from './MapMarkerTooltip.svelte';
	import { applyMapMarkerTriggerAccessibility } from './map-marker-accessibility.js';
	import { mapElement } from './map-marker-attachment.js';
	import { getPlainHtmlText } from './map-html.js';
	import type { MapMarker } from './map-data.js';
	import type {
		MapMarkerPopupContentArg,
		MapMarkerSnippetArg,
		MapMarkerTooltipContentArg
	} from './map-types.js';
	import type { MapLibreMap, MapLibreMarkerConstructor } from './maplibre-types.js';

	type Props<TData = unknown> = {
		map: MapLibreMap;
		Marker: MapLibreMarkerConstructor;
		marker: MapMarker<TData>;
		content?: Snippet<[MapMarkerSnippetArg<TData>]>;
		popup?: boolean | Snippet<[MapMarkerPopupContentArg<TData>]>;
		tooltip?: boolean | Snippet<[MapMarkerTooltipContentArg<TData>]>;
		onMarkerClick?: (marker: MapMarker<TData>) => void;
	};

	let { map, Marker, marker, content, popup, tooltip, onMarkerClick }: Props<TData> = $props();
	const t = $derived(useScopedI18n(I18N));

	let popupOpen = $state(false);
	let markerColor = $derived(marker.color ?? 'var(--color-neutral)');
	let lngLat = $derived<[number, number]>([marker.lng, marker.lat]);
	let snippetArg = $derived<MapMarkerSnippetArg<TData>>({
		marker,
		data: marker.data,
		map,
		lngLat
	});
	let popupContent = $derived(popup === true ? true : (popup ?? marker.popup));
	let tooltipContent = $derived(tooltip === true ? true : (tooltip ?? marker.tooltip));
	let hasPopup = $derived(popup !== false && popupContent != null);
	let hasTooltip = $derived(tooltip !== false && tooltipContent != null);
	let plainLabel = $derived(marker.label ? getPlainHtmlText(marker.label) : String(marker.id));
	let isInteractive = $derived(hasPopup || !!onMarkerClick);
	let isFocusable = $derived(isInteractive || hasTooltip);
	let triggerLabel = $derived(
		isInteractive ? t.openMarker(plainLabel || marker.id) : t.mapMarker(plainLabel || marker.id)
	);
	const noopAttachment: Attachment<HTMLElement> = () => {};

	function handleContainerClick(event: MouseEvent): void {
		if (!isInteractive || !(event.target instanceof Node)) {
			if (hasTooltip) {
				event.stopPropagation();
			}
			return;
		}

		event.stopPropagation();
		// entasis's Popover only auto-wires open-on-click for ButtonProps triggers, not
		// snippet triggers, so we toggle the (bound) popup open state ourselves on click
		// — mirroring the keyboard-activation path.
		if (hasPopup) {
			popupOpen = !popupOpen;
		}
		notifyMarkerClick();
	}

	function notifyMarkerClick(): void {
		onMarkerClick?.(marker);
	}

	function activateCustomTriggerFromKeyboard(): void {
		if (hasPopup) {
			popupOpen = !popupOpen;
		}

		notifyMarkerClick();
	}

	function createCustomTriggerAttachment(
		popupAttach: Attachment<HTMLElement>,
		tooltipAttach: Attachment<HTMLElement>
	): Attachment<HTMLElement> {
		return (node) => {
			const accessibilityOptions = {
				isInteractive,
				isFocusable,
				label: triggerLabel,
				activate: activateCustomTriggerFromKeyboard
			};

			return untrack(() => {
				const removeAccessibility = applyMapMarkerTriggerAccessibility(node, accessibilityOptions);
				const removePopup = popupAttach(node);
				const removeTooltip = tooltipAttach(node);

				return () => {
					removeTooltip?.();
					removePopup?.();
					removeAccessibility();
				};
			});
		};
	}

	const attachMarker = mapElement('bottom', () => ({ map, Marker, lngLat }));
	// On the node itself, below the map: the map must not take the press for its own.
	const attachClick: Attachment<HTMLDivElement> = (node) => on(node, 'click', handleContainerClick);
</script>

{#snippet markerVisual()}
	{#if content}
		{@render content(snippetArg)}
	{:else}
		<MapMarkerDefault {marker} color={markerColor} />
	{/if}
{/snippet}

{#snippet markerTrigger(
	popupAttach: Attachment<HTMLElement>,
	tooltipAttach: Attachment<HTMLElement>
)}
	{#if content}
		<div
			data-slot="map-marker-trigger"
			class="group flex max-w-40 flex-col items-center outline-none"
			{@attach createCustomTriggerAttachment(popupAttach, tooltipAttach)}
		>
			{@render markerVisual()}
		</div>
	{:else if isFocusable}
		<button
			type="button"
			data-slot="map-marker-trigger"
			class="group flex max-w-40 flex-col items-center outline-none"
			aria-label={triggerLabel}
			{@attach popupAttach}
			{@attach tooltipAttach}
		>
			{@render markerVisual()}
		</button>
	{:else}
		<div
			data-slot="map-marker-trigger"
			class="group flex max-w-40 flex-col items-center outline-none"
			role="img"
			aria-label={triggerLabel}
		>
			{@render markerVisual()}
		</div>
	{/if}
{/snippet}

<div
	{@attach attachMarker}
	{@attach attachClick}
	data-slot="map-marker"
	class="flex flex-col items-center"
>
	{#if hasPopup && popupContent}
		<MapMarkerPopup args={snippetArg} content={popupContent} bind:open={popupOpen}>
			{#snippet children(popupAttach)}
				{#if hasTooltip && tooltipContent}
					<MapMarkerTooltip args={snippetArg} content={tooltipContent} disabled={popupOpen}>
						{#snippet children(tooltipAttach)}
							{@render markerTrigger(popupAttach, tooltipAttach)}
						{/snippet}
					</MapMarkerTooltip>
				{:else}
					{@render markerTrigger(popupAttach, noopAttachment)}
				{/if}
			{/snippet}
		</MapMarkerPopup>
	{:else if hasTooltip && tooltipContent}
		<MapMarkerTooltip args={snippetArg} content={tooltipContent}>
			{#snippet children(tooltipAttach)}
				{@render markerTrigger(noopAttachment, tooltipAttach)}
			{/snippet}
		</MapMarkerTooltip>
	{:else}
		{@render markerTrigger(noopAttachment, noopAttachment)}
	{/if}
</div>
