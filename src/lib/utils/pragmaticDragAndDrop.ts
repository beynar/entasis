import type * as AutoScrollElement from '@atlaskit/pragmatic-drag-and-drop-auto-scroll/element';
import type * as Combine from '@atlaskit/pragmatic-drag-and-drop/combine';
import type * as ElementAdapter from '@atlaskit/pragmatic-drag-and-drop/element/adapter';
import type * as DisableNativeDragPreview from '@atlaskit/pragmatic-drag-and-drop/element/disable-native-drag-preview';
import type * as PointerOutsideOfPreview from '@atlaskit/pragmatic-drag-and-drop/element/pointer-outside-of-preview';
import type * as SetCustomNativeDragPreview from '@atlaskit/pragmatic-drag-and-drop/element/set-custom-native-drag-preview';
import type * as PreventUnhandled from '@atlaskit/pragmatic-drag-and-drop/prevent-unhandled';
import type * as Reorder from '@atlaskit/pragmatic-drag-and-drop/reorder';

// The Atlaskit packages publish directory entry points that Node cannot load after SSR
// externalization. `npm run generate:drag-and-drop` writes what this module uses of them as one
// file, and this boundary reconnects it to their public types.
// The auto-scroll element entry point would bind itself to its own copy of the adapter, whose monitor
// never sees a drag, so the scroller is built here on the same adapter as everything else.
import * as bundle from './pragmaticDragAndDrop.bundle.js';

type Runtime = Pick<typeof Combine, 'combine'> &
	Pick<typeof ElementAdapter, 'draggable' | 'dropTargetForElements' | 'monitorForElements'> &
	Pick<typeof DisableNativeDragPreview, 'disableNativeDragPreview'> &
	Pick<typeof PointerOutsideOfPreview, 'pointerOutsideOfPreview'> &
	Pick<typeof SetCustomNativeDragPreview, 'setCustomNativeDragPreview'> &
	Pick<typeof PreventUnhandled, 'preventUnhandled'> &
	Pick<typeof Reorder, 'reorder'> & {
		makeApi: (args: { monitor: typeof ElementAdapter.monitorForElements }) => {
			autoScroll: typeof AutoScrollElement.autoScrollForElements;
			autoScrollWindow: typeof AutoScrollElement.autoScrollWindowForElements;
		};
	};

const runtime = bundle as unknown as Runtime;
const { preventUnhandled } = runtime;
const autoScroll = runtime.makeApi({ monitor: runtime.monitorForElements });

export const autoScrollForElements = autoScroll.autoScroll;
export const autoScrollWindowForElements = autoScroll.autoScrollWindow;
export const draggable: typeof ElementAdapter.draggable = (args) =>
	runtime.draggable({
		...args,
		onDragStart(payload) {
			// Keep every library-owned drag on the managed drop path instead of native snap-back.
			preventUnhandled.start();
			args.onDragStart?.(payload);
		},
		onDrop(payload) {
			preventUnhandled.stop();
			args.onDrop?.(payload);
		}
	});
export const {
	combine,
	disableNativeDragPreview,
	dropTargetForElements,
	monitorForElements,
	pointerOutsideOfPreview,
	reorder,
	setCustomNativeDragPreview
} = runtime;

export type { ElementEventPayloadMap } from '@atlaskit/pragmatic-drag-and-drop/element/adapter';
