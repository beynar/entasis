import { fromAction, type Attachment } from 'svelte/attachments';
import { resetMarkerRootAccessibility } from './map-marker-accessibility.js';
import type { MapLibreMap, MapLibreMarkerConstructor } from './maplibre-types.js';

type MapElement = {
	map: MapLibreMap;
	Marker: MapLibreMarkerConstructor;
	lngLat: [number, number];
};

/**
 * Holds an element at a place on the map. A new place moves it; another map, or the library
 * loaded again, puts it there anew.
 */
export const mapElement = (
	anchor: 'bottom' | 'center',
	source: () => MapElement
): Attachment<HTMLDivElement> =>
	fromAction((node: HTMLDivElement, first: MapElement) => {
		const place = ({ map, Marker, lngLat }: MapElement) => {
			const marker = new Marker({ element: node, anchor }).setLngLat(lngLat).addTo(map);
			resetMarkerRootAccessibility(node);
			return marker;
		};
		let current = first;
		let marker = place(first);
		return {
			update(next: MapElement) {
				if (next.map !== current.map || next.Marker !== current.Marker) {
					marker.remove();
					marker = place(next);
				} else {
					marker.setLngLat(next.lngLat);
				}
				current = next;
			},
			destroy: () => marker.remove()
		};
	}, source);
