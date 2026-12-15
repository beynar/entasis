export const proposals = [
	{
		id: 'color-scale',
		name: 'ColorScale',
		description:
			'Read a color against a continuous or stepped scale. A map legend could mark the current temperature alongside reference points.',
		alt: 'A blue to red temperature scale with a marker at 22 degrees Celsius.'
	}
] as const;
export type Proposal = (typeof proposals)[number];
