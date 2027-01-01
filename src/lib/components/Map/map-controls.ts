import type { MapControlAction } from './map-types.js';
import type { Messages } from '$lib/i18n/en.js';
import * as en from '$lib/i18n/en.messages.js';

/** The English words this module shows; a component spreads them into its own. */
export const MAP_CONTROLS_I18N = {
	fitMarkers: en.fitMarkers,
	resetMapView: en.resetMapView,
	showUserLocation: en.showUserLocation,
	zoomIn: en.zoomIn,
	zoomOut: en.zoomOut
};

export type MapControlsMessages = Pick<Messages, keyof typeof MAP_CONTROLS_I18N>;

export const DEFAULT_MAP_CONTROL_ACTIONS: MapControlAction[] = [
	'zoom-in',
	'zoom-out',
	'fit-markers',
	'geolocate',
	'reset'
];

export function resolveMapControlActions(controls: true | MapControlAction[]): MapControlAction[] {
	return controls === true ? DEFAULT_MAP_CONTROL_ACTIONS : [...new Set(controls)];
}

export function getMapControlActionLabel(
	action: MapControlAction,
	messages: MapControlsMessages = MAP_CONTROLS_I18N
): string {
	switch (action) {
		case 'zoom-in':
			return messages.zoomIn;
		case 'zoom-out':
			return messages.zoomOut;
		case 'fit-markers':
			return messages.fitMarkers;
		case 'geolocate':
			return messages.showUserLocation;
		case 'reset':
			return messages.resetMapView;
	}
}

export function isMapControlActionDisabled(action: MapControlAction, markerCount: number): boolean {
	return action === 'fit-markers' && markerCount === 0;
}
