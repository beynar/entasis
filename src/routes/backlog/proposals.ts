export const proposals = [
	{
		id: 'data-list',
		name: 'DataList',
		description:
			'Group records into sections with selection and row actions. A team directory could show names, roles and availability without a full table.',
		alt: 'A design team list with one selected person, availability indicators and a menu on each row.'
	},
	{
		id: 'color-scale',
		name: 'ColorScale',
		description:
			'Read a color against a continuous or stepped scale. A map legend could mark the current temperature alongside reference points.',
		alt: 'A blue to red temperature scale with a marker at 22 degrees Celsius.'
	}
] as const;
export type Proposal = (typeof proposals)[number];
