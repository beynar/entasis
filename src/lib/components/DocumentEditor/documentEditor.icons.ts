// The icons of the document editor's menus: entasis icon snippets by edytor command or row id (a
// slash command `block.heading1`, a block menu action `action.duplicate`, a table menu row), and
// the chrome's own controls. A menu row without one shows its command's text icon.
import { arrowDownIcon } from '../Icons/arrowDown.js';
import { arrowLeftIcon } from '../Icons/arrowLeft.js';
import { arrowRightIcon } from '../Icons/arrowRight.js';
import { arrowUpIcon } from '../Icons/arrowUp.js';
import { arrowsClockwiseIcon } from '../Icons/arrowsClockwise.js';
import { atIcon } from '../Icons/at.js';
import { bookmarkSimpleIcon } from '../Icons/bookmarkSimple.js';
import { browserIcon } from '../Icons/browser.js';
import { caretRightIcon } from '../Icons/caretRight.js';
import { checkSquareIcon } from '../Icons/checkSquare.js';
import { codeBlockIcon } from '../Icons/codeBlock.js';
import { columnsIcon } from '../Icons/columns.js';
import { columnsPlusLeftIcon } from '../Icons/columnsPlusLeft.js';
import { columnsPlusRightIcon } from '../Icons/columnsPlusRight.js';
import { copyIcon } from '../Icons/copy.js';
import { fileIcon } from '../Icons/file.js';
import { fileTextIcon } from '../Icons/fileText.js';
import { frameCornersIcon } from '../Icons/frameCorners.js';
import { imageIcon } from '../Icons/image.js';
import { lightbulbIcon } from '../Icons/lightbulb.js';
import { linkIcon } from '../Icons/link.js';
import { listBulletsIcon } from '../Icons/listBullets.js';
import { listDashesIcon } from '../Icons/listDashes.js';
import { listNumbersIcon } from '../Icons/listNumbers.js';
import { minusIcon } from '../Icons/minus.js';
import { musicNoteIcon } from '../Icons/musicNote.js';
import { paletteIcon } from '../Icons/palette.js';
import { quotesIcon } from '../Icons/quotes.js';
import { rowsPlusBottomIcon } from '../Icons/rowsPlusBottom.js';
import { rowsPlusTopIcon } from '../Icons/rowsPlusTop.js';
import { sigmaIcon } from '../Icons/sigma.js';
import { squareHalfIcon } from '../Icons/squareHalf.js';
import { tableIcon } from '../Icons/table.js';
import { textHOneIcon } from '../Icons/textHOne.js';
import { textHThreeIcon } from '../Icons/textHThree.js';
import { textHTwoIcon } from '../Icons/textHTwo.js';
import { textTIcon } from '../Icons/textT.js';
import { trashIcon } from '../Icons/trash.js';
import { videoCameraIcon } from '../Icons/videoCamera.js';

export type DocumentEditorIcon = typeof textTIcon;

const ICONS: Record<string, DocumentEditorIcon> = {
	'block.paragraph': textTIcon,
	'block.heading1': textHOneIcon,
	'block.heading2': textHTwoIcon,
	'block.heading3': textHThreeIcon,
	'block.toggle-heading1': textHOneIcon,
	'block.toggle-heading2': textHTwoIcon,
	'block.toggle-heading3': textHThreeIcon,
	'block.bulleted-list-item': listBulletsIcon,
	'block.numbered-list-item': listNumbersIcon,
	'block.todo-item': checkSquareIcon,
	'block.toggle': caretRightIcon,
	'block.toc': listDashesIcon,
	'page.new': fileTextIcon,
	'block.quote': quotesIcon,
	'block.callout': lightbulbIcon,
	'block.divider': minusIcon,
	'block.code': codeBlockIcon,
	'block.embed': browserIcon,
	'block.bookmark': bookmarkSimpleIcon,
	'block.file': fileIcon,
	'block.video': videoCameraIcon,
	'block.audio': musicNoteIcon,
	'block.image': imageIcon,
	'block.table': tableIcon,
	'block.equation': sigmaIcon,
	'block.block-equation': sigmaIcon,
	'equation.block': sigmaIcon,
	'equation.inline': sigmaIcon,
	'inline.equation': sigmaIcon,
	'inline.mention': atIcon,
	'mention.person': atIcon,
	'table.header-row': rowsPlusTopIcon,
	'table.header-column': columnsPlusLeftIcon,
	'table.full-width': frameCornersIcon,
	'table.distribute-columns': columnsIcon,
	'columns.2': columnsIcon,
	'columns.3': columnsIcon,
	'columns.4': columnsIcon,
	'columns.5': columnsIcon,
	'action.duplicate': copyIcon,
	'action.delete': trashIcon,
	'action.turn': arrowsClockwiseIcon,
	'action.color': paletteIcon,
	'action.up': arrowUpIcon,
	'action.down': arrowDownIcon,
	'action.link': linkIcon,
	'insert-above': rowsPlusTopIcon,
	'insert-below': rowsPlusBottomIcon,
	'insert-left': columnsPlusLeftIcon,
	'insert-right': columnsPlusRightIcon,
	'move-up': arrowUpIcon,
	'move-down': arrowDownIcon,
	'move-left': arrowLeftIcon,
	'move-right': arrowRightIcon,
	'delete-row': trashIcon,
	'delete-column': trashIcon
};

/** The icon of a command or row id, if it has one (a command's group falls back to a half square). */
export const iconOf = (id: string | undefined): DocumentEditorIcon | undefined => {
	if (!id) return undefined;
	if (ICONS[id]) return ICONS[id];
	if (id.startsWith('block.heading')) return textHOneIcon;
	if (id.startsWith('columns.')) return columnsIcon;
	if (id.startsWith('color.') || id.startsWith('background.')) return squareHalfIcon;
	return undefined;
};
