// How a Kanban appears to AI agents: `read_board`, then `move_card`, held to what a drag is held to.

import { watchWebMCPTool, type WebMCPExpose } from '$lib/utils/webmcp/webmcp.exposure.svelte.js';
import { exposureOf, toolOptions } from '$lib/utils/webmcp/webmcp.registry.js';
import type { WebMCPToolProp } from '$lib/utils/webmcp/webmcp.types.js';
import type { KanbanCard, KanbanColumnData, KanbanLane } from './kanban.props.js';

export type KanbanToolSource = {
	readonly tool: WebMCPToolProp | undefined;
	/** The element it renders into: the tools go while it sits in a `data-webmcp-off` zone. */
	readonly root?: HTMLElement | null;
	readonly label: string;
	readonly columns: readonly KanbanColumnData[];
	/** The swimlanes, on a board with lanes. */
	readonly lanes: readonly KanbanLane[] | undefined;
	/** The lane a card shows in (null without lanes). */
	readonly laneOf: (card: KanbanCard) => string | null;
	readonly disabled: boolean;
	readonly canDrag:
		((payload: { card: KanbanCard; column: KanbanColumnData }) => boolean) | undefined;
	/** What a drop of `card` into `to` (and lane) meets: the column `limit`, then `accepts`. */
	readonly check: (
		card: KanbanCard,
		to: KanbanColumnData,
		laneId: string | null
	) => 'ok' | 'full' | 'refused' | 'missing';
	/** Applies a move as a drop does, `onCardMove` included. `index` counts the target lane's cards. */
	readonly move: (
		card: KanbanCard,
		to: KanbanColumnData,
		laneId: string | null,
		index: number
	) => void;
};

type MoveInput = { cardId: unknown; columnId: unknown; laneId?: unknown; index?: unknown };

function moveCard(source: KanbanToolSource, { cardId, columnId, laneId, index }: MoveInput) {
	const to = source.columns.find((column) => column.id === columnId);
	const from = source.columns.find((column) => column.cards.some((card) => card.id === cardId));
	const card = from?.cards.find((candidate) => candidate.id === cardId);
	if (!to || !from || !card) {
		return {
			status: 'invalid',
			message: `${card ? `No column "${String(columnId)}"` : `No card "${String(cardId)}"`} on the board: call read_board for the current ids.`
		};
	}
	const lanes = source.lanes;
	if (lanes && laneId !== undefined && !lanes.some((lane) => lane.id === laneId)) {
		return {
			status: 'invalid',
			message: `No lane "${String(laneId)}" on the board: the lanes are ${lanes.map((lane) => `"${lane.id}"`).join(', ')}.`
		};
	}
	const toLane = lanes ? (laneId !== undefined ? String(laneId) : source.laneOf(card)) : null;
	if (source.disabled || source.canDrag?.({ card, column: from }) === false) {
		return { status: 'refused', message: 'This card cannot be moved.' };
	}
	const check = source.check(card, to, toLane);
	if (check === 'full' || check === 'refused') {
		return {
			status: 'refused',
			message:
				check === 'full'
					? 'This column is full: it holds as many cards as it takes.'
					: toLane !== null && to === from
						? 'This lane does not take this card.'
						: 'This column does not take this card.'
		};
	}
	const size = to.cards.filter(
		(candidate) => candidate !== card && (toLane === null || source.laneOf(candidate) === toLane)
	).length;
	const place = typeof index === 'number' ? Math.max(0, Math.min(Math.trunc(index), size)) : size;
	source.move(card, to, toLane, place);
	return toLane === null
		? { status: 'done', cardId, columnId, index: place }
		: { status: 'done', cardId, columnId, laneId: toLane, index: place };
}

export const expose: WebMCPExpose<KanbanToolSource> = (source, config) => {
	const exposure = () => ({
		exposedTo: exposureOf(source.tool, config),
		modal: config.surface
	});
	const stops = [
		watchWebMCPTool(
			() => ({
				name: 'read_board',
				description: `Reads the columns and cards of ${source.label}.`,
				inputSchema: { type: 'object', properties: {}, additionalProperties: false },
				annotations: { readOnlyHint: true, untrustedContentHint: true },
				execute: () => ({
					...(source.lanes ? { lanes: source.lanes.map(({ id, title }) => ({ id, title })) } : {}),
					columns: source.columns.map(({ id, title, limit, cards }) => ({
						id,
						title,
						limit,
						cards: cards.map((card) => ({
							id: card.id,
							title: card.title,
							description: card.description,
							...(source.lanes ? { laneId: source.laneOf(card) } : {})
						}))
					}))
				})
			}),
			exposure
		),
		watchWebMCPTool(() => {
			if (source.disabled) return null;
			const options = toolOptions(source.tool);
			return {
				name: options.name ?? 'move_card',
				title: options.title,
				description:
					options.description ??
					(source.lanes
						? `Moves a card of ${source.label} to a column and a lane, at an index among that lane's cards in the column. Read the board first.`
						: `Moves a card of ${source.label} to a column, at an index. Read the board first.`),
				inputSchema: {
					type: 'object',
					properties: {
						cardId: {
							type: 'string',
							enum: source.columns.flatMap((column) => column.cards.map((card) => card.id))
						},
						columnId: { type: 'string', enum: source.columns.map((column) => column.id) },
						...(source.lanes
							? {
									laneId: {
										type: 'string',
										enum: source.lanes.map((lane) => lane.id),
										description: "Defaults to the card's current lane."
									}
								}
							: {}),
						index: {
							type: 'integer',
							minimum: 0,
							description: source.lanes
								? "Position among the target lane's cards in that column. Defaults to the end."
								: 'Defaults to the end of the column.'
						}
					},
					required: ['cardId', 'columnId'],
					additionalProperties: false
				},
				annotations: { consequentialHint: options.consequential ?? true },
				execute: (input: MoveInput) => moveCard(source, input)
			};
		}, exposure)
	];
	return () => {
		for (const stop of stops) stop();
	};
};
