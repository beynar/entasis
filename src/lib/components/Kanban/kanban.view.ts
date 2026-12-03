// What the board's parts read to render: the resolved props and theme, through getters so they
// stay reactive. Internal.
import type { Messages } from '$lib/i18n/en.js';
import type { Density } from '$lib/types/theme.js';
import type { useKanbanTheme } from './kanban.theme.js';
import type {
	KanbanCard,
	KanbanColumnData,
	KanbanLane,
	KanbanProps,
	KanbanSelectionMode
} from './kanban.props.js';

export type KanbanView<C extends KanbanCard, L extends KanbanLane> = {
	readonly uid: string;
	readonly classes: ReturnType<typeof useKanbanTheme>;
	readonly messages: Messages;
	readonly indicator: boolean;
	readonly density: Density;
	readonly cardHandle: boolean;
	readonly disabled: boolean;
	readonly keyboard: boolean;
	readonly selectionMode: KanbanSelectionMode;
	readonly sortableColumns: boolean;
	readonly columnHeight: string | undefined;
	readonly flipParams: { duration: number; easing: (t: number) => number };
	readonly canDrag: KanbanProps<C, L>['canDrag'];
	readonly onCardDragStart: KanbanProps<C, L>['onCardDragStart'];
	readonly onCardDragEnd: KanbanProps<C, L>['onCardDragEnd'];
	readonly card: KanbanProps<C, L>['card'];
	readonly columnHeader: KanbanProps<C, L>['columnHeader'];
	readonly columnFooter: KanbanProps<C, L>['columnFooter'];
	readonly column: KanbanProps<C, L>['column'];
	readonly empty: KanbanProps<C, L>['empty'];
	readonly laneHeader: KanbanProps<C, L>['laneHeader'];
	/** Replaces one column's cards (a card dropped outside the board). */
	updateCards(columnId: string, cards: C[]): void;
};

export type { KanbanColumnData };
