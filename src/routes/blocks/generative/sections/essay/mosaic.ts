/**
 * Mosaic templates for the photo essay: each arrangement places 4, 5 or 6 photographs on a
 * 12-column grid with square-ish row units, as [column start, column span, row start, row span].
 * Every template fills its rectangle (the staggered columns leave one deliberate offset), so the
 * mosaic never shows a hole the eye reads as a missing picture.
 */
export type Tile = readonly [number, number, number, number];
export type Arrangement = 'gallery' | 'feature' | 'columns' | 'strip' | 'pairs';

export const mosaicTemplates: Record<Arrangement, Record<4 | 5 | 6, readonly Tile[]>> = {
	// Tall portraits flank smaller frames, as in a lookbook spread.
	gallery: {
		4: [
			[1, 4, 1, 6],
			[5, 4, 1, 3],
			[5, 4, 4, 3],
			[9, 4, 1, 6]
		],
		5: [
			[1, 4, 1, 6],
			[5, 4, 1, 3],
			[9, 4, 1, 3],
			[5, 5, 4, 3],
			[10, 3, 4, 3]
		],
		6: [
			[1, 3, 1, 6],
			[4, 3, 1, 3],
			[7, 3, 1, 3],
			[10, 3, 1, 6],
			[4, 3, 4, 3],
			[7, 3, 4, 3]
		]
	},
	// One dominant photograph, the others beside and under it.
	feature: {
		4: [
			[1, 8, 1, 6],
			[9, 4, 1, 2],
			[9, 4, 3, 2],
			[9, 4, 5, 2]
		],
		5: [
			[1, 8, 1, 6],
			[9, 4, 1, 3],
			[9, 4, 4, 3],
			[1, 4, 7, 3],
			[5, 8, 7, 3]
		],
		6: [
			[1, 8, 1, 6],
			[9, 4, 1, 3],
			[9, 4, 4, 3],
			[1, 4, 7, 3],
			[5, 4, 7, 3],
			[9, 4, 7, 3]
		]
	},
	// Staggered columns, each a different rhythm of tall and short frames.
	columns: {
		4: [
			[1, 6, 1, 5],
			[1, 6, 6, 4],
			[7, 6, 1, 4],
			[7, 6, 5, 5]
		],
		5: [
			[1, 4, 1, 5],
			[1, 4, 6, 3],
			[5, 4, 2, 6],
			[9, 4, 1, 4],
			[9, 4, 5, 4]
		],
		6: [
			[1, 4, 1, 5],
			[1, 4, 6, 3],
			[5, 4, 1, 3],
			[5, 4, 4, 5],
			[9, 4, 1, 4],
			[9, 4, 5, 4]
		]
	},
	// A contact strip: one height, uneven widths (two strips for six).
	strip: {
		4: [
			[1, 3, 1, 4],
			[4, 4, 1, 4],
			[8, 2, 1, 4],
			[10, 3, 1, 4]
		],
		5: [
			[1, 3, 1, 4],
			[4, 2, 1, 4],
			[6, 3, 1, 4],
			[9, 2, 1, 4],
			[11, 2, 1, 4]
		],
		6: [
			[1, 4, 1, 3],
			[5, 3, 1, 3],
			[8, 5, 1, 3],
			[1, 5, 4, 3],
			[6, 4, 4, 3],
			[10, 3, 4, 3]
		]
	},
	// Diptychs: a wide and a narrow frame, then the reverse.
	pairs: {
		4: [
			[1, 7, 1, 4],
			[8, 5, 1, 4],
			[1, 5, 5, 4],
			[6, 7, 5, 4]
		],
		5: [
			[1, 7, 1, 4],
			[8, 5, 1, 4],
			[1, 4, 5, 3],
			[5, 4, 5, 3],
			[9, 4, 5, 3]
		],
		6: [
			[1, 7, 1, 4],
			[8, 5, 1, 4],
			[1, 5, 5, 4],
			[6, 7, 5, 4],
			[1, 6, 9, 3],
			[7, 6, 9, 3]
		]
	}
};
