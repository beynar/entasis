/**
 * Customer outcomes for the logo sections: each one names a company from the copy deck, the
 * result it got with Meridian, the line its team would quote, what it does, when it joined, and
 * the customer award it took home. Figures stay consistent with the stats and testimonials
 * elsewhere in the deck.
 */
export const outcomes = [
	{
		company: 'Northwind',
		value: '38%',
		label: 'fewer status meetings',
		quote: 'Our roadmap finally matches what we actually ship.',
		sector: 'Logistics software',
		since: 2021,
		award: 'Planning team of the year'
	},
	{
		company: 'Kestrel',
		value: '2.4×',
		label: 'faster planning cycles',
		quote: 'The decision log saved us a quarter of rework.',
		sector: 'Developer tools',
		since: 2022,
		award: 'Best decision log'
	},
	{
		company: 'Lumen',
		value: '1 day',
		label: 'to plan a quarter, down from a week',
		quote: 'Planning takes an afternoon, and nobody dreads it.',
		sector: 'Energy analytics',
		since: 2021,
		award: 'Most improved delivery'
	},
	{
		company: 'Fieldnote',
		value: '0',
		label: 'client status calls since launch',
		quote: 'Clients see exactly what they need and nothing else.',
		sector: 'Design studio',
		since: 2023,
		award: 'Calmest client launch'
	},
	{
		company: 'Halcyon',
		value: '92%',
		label: 'of designers active every week',
		quote: 'The first planning tool our designers open unprompted.',
		sector: 'Consumer apps',
		since: 2022,
		award: 'Design partner of the year'
	},
	{
		company: 'Parallel',
		value: '400',
		label: 'people onboarded in two weeks',
		quote: 'We rolled it out company-wide. The defaults are that good.',
		sector: 'Fintech platform',
		since: 2024,
		award: 'Rollout of the year'
	},
	{
		company: 'Atlas&Co',
		value: '3 tools',
		label: 'retired in the first month',
		quote: 'One place for the plan, and everyone can find it.',
		sector: 'Retail operations',
		since: 2023,
		award: 'Fastest adoption'
	},
	{
		company: 'Orbitly',
		value: '11 h',
		label: 'saved per lead every sprint',
		quote: 'Leads spend Fridays building again, not reporting.',
		sector: 'Satellite data',
		since: 2024,
		award: 'Community champion'
	},
	{
		company: 'Saltwater',
		value: '6 weeks',
		label: 'from kickoff to a shipped redesign',
		quote: 'Every client sees the same plan we do.',
		sector: 'Brand agency',
		since: 2022,
		award: 'Clearest client portal'
	},
	{
		company: 'Cobalt',
		value: '4×',
		label: 'more decisions written down',
		quote: 'We stopped relitigating last quarter in standups.',
		sector: 'Security software',
		since: 2021,
		award: 'Decision culture award'
	},
	{
		company: 'Waypoint',
		value: '−30%',
		label: 'slipped milestones year over year',
		quote: 'The dates on the roadmap finally mean something.',
		sector: 'Travel marketplace',
		since: 2023,
		award: 'Steadiest roadmap'
	},
	{
		company: 'Brightline',
		value: '15 min',
		label: 'weekly update, down from an hour',
		quote: 'The update writes itself from the work we did.',
		sector: 'Health platform',
		since: 2024,
		award: 'Quietest Mondays'
	}
];

export type Outcome = (typeof outcomes)[number];

/** What a logo strip says about the roster it shows. */
export const stripCopy = {
	customers: {
		label: 'Trusted by 9,800 teams shipping every week',
		title: 'The teams that ship every week run on Meridian.',
		body: 'From four-person studios to product organisations of four hundred.'
	},
	backers: {
		label: 'Backed by investors who build for the long term',
		title: 'Backed by people who have built calm companies before.',
		body: 'Our Series B closed in March, led by Harbor Ventures, with every earlier backer returning.'
	},
	press: {
		label: 'As featured in',
		title: 'Written about where product teams read.',
		body: 'Coverage since Meridian 3.0, from launch reviews to long reads on planning.'
	}
};

export const wallCopy = {
	eyebrow: 'Customers',
	title: 'Trusted by teams who ship on schedule.',
	body: 'From ten-person studios to four-hundred-person product orgs, teams plan their work in Meridian.',
	more: 'And 9,800 more teams plan in Meridian.',
	explore: 'Explore customers',
	awards: 'Meridian Customer Awards 2026'
};
