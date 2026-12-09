import { watchWebMCPTool, type WebMCPExpose } from '$lib/utils/webmcp/webmcp.exposure.svelte.js';
import { exposureOf, toolOptions } from '$lib/utils/webmcp/webmcp.registry.js';
import type { WebMCPToolProp } from '$lib/utils/webmcp/webmcp.types.js';
import type { KanbanBoard } from './kanban.board.svelte.js';

export type KanbanToolSource = {
	readonly tool: WebMCPToolProp | undefined;
	readonly root?: HTMLElement | null;
	readonly board: KanbanBoard;
};

type MoveInput = { cardId: unknown; columnId: unknown; laneId?: unknown; index?: unknown };

const fail = (status: 'invalid' | 'refused', message: string) => ({ status, message });
const ids = (xs: readonly { id: string }[]) => xs.map((x) => x.id);
const lanesOf = (b: KanbanBoard) => (b.lanesOn() ? b.cfg().lanes! : undefined);
const strEnum = (vals: string[], description?: string) => ({
	type: 'string',
	enum: vals,
	...(description ? { description } : {})
});

function moveCard(b: KanbanBoard, { cardId, columnId, laneId, index }: MoveInput) {
	const to = typeof columnId === 'string' ? b.column(columnId) : undefined;
	const loc = typeof cardId === 'string' ? b.locate(cardId) : undefined;
	if (!to || !loc)
		return fail(
			'invalid',
			`No ${loc ? `column "${String(columnId)}"` : `card "${String(cardId)}"`} on the board: call read_board for the current ids.`
		);
	const lanes = lanesOf(b);
	if (lanes && laneId !== undefined && !lanes.some((l) => l.id === laneId))
		return fail(
			'invalid',
			`No lane "${String(laneId)}" on the board: the lanes are ${ids(lanes)
				.map((x) => `"${x}"`)
				.join(', ')}.`
		);
	const toLane = lanes ? (laneId !== undefined ? String(laneId) : loc.lid) : null;
	const { disabled, canDrag } = b.cfg();
	if (disabled || canDrag?.({ card: loc.card, column: loc.col }) === false)
		return fail('refused', 'This card cannot be moved.');
	const target = [to.id, toLane] as const;
	const res = b.check([loc.card.id], target);
	if (res !== 'ok')
		return fail(
			'refused',
			res === 'full'
				? 'This column is full: it holds as many cards as it takes.'
				: `This ${toLane !== null && to === loc.col ? 'lane' : 'column'} does not take this card.`
		);
	const size = b.cellCards(target).filter((c) => c !== loc.card).length;
	const place = typeof index === 'number' ? Math.max(0, Math.min(Math.trunc(index), size)) : size;
	b.move(loc.card.id, target, place, true);
	return {
		status: 'done',
		cardId,
		columnId,
		...(toLane !== null ? { laneId: toLane } : {}),
		index: place
	};
}

export const expose: WebMCPExpose<KanbanToolSource> = (s, config) => {
	const exposure = () => ({ exposedTo: exposureOf(s.tool, config), modal: config.surface });
	const b = s.board;
	const label = () => b.cfg().messages.kanbanBoard;
	const stopRead = watchWebMCPTool(() => {
		const lanes = lanesOf(b);
		return {
			name: 'read_board',
			description: `Reads the columns and cards of ${label()}.`,
			inputSchema: { type: 'object', properties: {}, additionalProperties: false },
			annotations: { readOnlyHint: true, untrustedContentHint: true },
			execute: () => ({
				...(lanes ? { lanes: lanes.map(({ id, title }) => ({ id, title })) } : {}),
				columns: b.cols().map(({ id, title, limit, cards }) => ({
					id,
					title,
					limit,
					cards: cards.map((c) => ({
						id: c.id,
						title: c.title,
						description: c.description,
						...(lanes ? { laneId: b.laneOf(c) } : {})
					}))
				}))
			})
		};
	}, exposure);
	const stopMove = watchWebMCPTool(() => {
		if (b.cfg().disabled) return null;
		const opts = toolOptions(s.tool);
		const lanes = lanesOf(b);
		const cols = b.cols();
		return {
			name: opts.name ?? 'move_card',
			title: opts.title,
			description:
				opts.description ??
				`Moves a card of ${label()} to a column${lanes ? " and a lane, at an index among that lane's cards in the column" : ', at an index'}. Read the board first.`,
			inputSchema: {
				type: 'object',
				properties: {
					cardId: strEnum(cols.flatMap((c) => ids(c.cards))),
					columnId: strEnum(ids(cols)),
					...(lanes ? { laneId: strEnum(ids(lanes), "Defaults to the card's current lane.") } : {}),
					index: {
						type: 'integer',
						minimum: 0,
						description: lanes
							? "Position among the target lane's cards in that column. Defaults to the end."
							: 'Defaults to the end of the column.'
					}
				},
				required: ['cardId', 'columnId'],
				additionalProperties: false
			},
			annotations: { consequentialHint: opts.consequential ?? true },
			execute: (input: MoveInput) => moveCard(b, input)
		};
	}, exposure);
	return () => {
		stopRead();
		stopMove();
	};
};
