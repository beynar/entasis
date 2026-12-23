import { appWindowIconFill } from '../Icons/appWindow.js';
import { archiveIconFill } from '../Icons/archive.js';
import { bookOpenIconFill } from '../Icons/bookOpen.js';
import { codeSimpleIconBold } from '../Icons/codeSimple.js';
import { cubeIconFill } from '../Icons/cube.js';
import { databaseIconFill } from '../Icons/database.js';
import { envelopeSimpleIconFill } from '../Icons/envelopeSimple.js';
import { imageSquareIconFill } from '../Icons/imageSquare.js';
import { musicNotesIconFill } from '../Icons/musicNotes.js';
import { penNibIconFill } from '../Icons/penNib.js';
import { playIconFill } from '../Icons/play.js';
import { presentationChartIconFill } from '../Icons/presentationChart.js';
import { tableIconFill } from '../Icons/table.js';
import { textAaIconBold } from '../Icons/textAa.js';
import { textAlignLeftIconBold } from '../Icons/textAlignLeft.js';
import type { FileFormatKind } from './fileFormat.formats.js';

/** An `other` file has no glyph: the component draws plain lines on its page. */
export const FILE_FORMAT_GLYPHS = {
	pdf: textAlignLeftIconBold,
	document: textAlignLeftIconBold,
	text: textAlignLeftIconBold,
	spreadsheet: tableIconFill,
	presentation: presentationChartIconFill,
	image: imageSquareIconFill,
	video: playIconFill,
	audio: musicNotesIconFill,
	archive: archiveIconFill,
	code: codeSimpleIconBold,
	data: databaseIconFill,
	design: penNibIconFill,
	font: textAaIconBold,
	model: cubeIconFill,
	book: bookOpenIconFill,
	message: envelopeSimpleIconFill,
	app: appWindowIconFill,
	other: undefined
} satisfies Record<FileFormatKind, unknown>;
