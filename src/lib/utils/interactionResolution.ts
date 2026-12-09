export type InteractionResolution<TProposal, TReason> =
	| Readonly<{ state: 'pending' }>
	| Readonly<{ state: 'accepted'; proposal: TProposal }>
	| Readonly<{ state: 'rejected'; proposal: TProposal | null; reason: TReason; message: string }>;

export const pendingInteraction: InteractionResolution<never, never> = { state: 'pending' };

export const acceptInteraction = <TProposal, TReason = never>(
	proposal: TProposal
): InteractionResolution<TProposal, TReason> => ({ state: 'accepted', proposal });

export const rejectInteraction = <TProposal, TReason>(
	reason: TReason,
	message: string,
	proposal: TProposal | null = null
): InteractionResolution<TProposal, TReason> => ({ state: 'rejected', proposal, reason, message });

export const createRejectInteraction =
	<TReason>(resolveMessage: (reason: TReason) => string) =>
	<TProposal>(
		reason: TReason,
		proposal: TProposal | null = null
	): InteractionResolution<TProposal, TReason> =>
		rejectInteraction(reason, resolveMessage(reason), proposal);
