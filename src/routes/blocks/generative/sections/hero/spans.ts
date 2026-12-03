import type { Params } from '../../engine/types.js';

/**
 * How the split hero shares the 12 columns, shared by its `derive` and its component. Narrow media
 * (a phone, a form, the integration hub) leaves the copy seven columns; everything else splits
 * evenly. An overlapping panel reaches 2 columns into the media; stacked media spans all 12 under
 * a 7-column headline.
 */
export function splitSpans(p: Params) {
	const narrowMedia = p.media === 'phone' || p.media === 'form' || p.media === 'integrations';
	const textCols = p.layout === 'stacked' ? 7 : narrowMedia ? 7 : 6;
	const shared = p.layout === 'overlap' ? 2 : 0;
	const mediaCols = p.layout === 'stacked' ? 12 : 12 - textCols + shared;
	return { textCols, shared, mediaCols };
}
