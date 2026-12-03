/**
 * Pricing copy beyond the shared deck: the four plans the comparison matrix can show, the feature
 * groups it compares them on, and the tiers, single-plan list and add-ons the plan cards price.
 * Same voice and the same numbers as `plans` in content.ts.
 */
export interface ComparePlan {
	name: string;
	price: string;
	cadence: string;
	cta: string;
	description: string;
}

export const comparePlans: ComparePlan[] = [
	{
		name: 'Starter',
		price: '$0',
		cadence: 'forever',
		cta: 'Start free',
		description: 'For small teams finding their rhythm.'
	},
	{
		name: 'Team',
		price: '$12',
		cadence: 'per member / month',
		cta: 'Start a trial',
		description: 'For teams that plan and ship together.'
	},
	{
		name: 'Business',
		price: '$24',
		cadence: 'per member / month',
		cta: 'Start a trial',
		description: 'For several teams sharing one roadmap.'
	},
	{
		name: 'Enterprise',
		price: 'Custom',
		cadence: 'annual agreement',
		cta: 'Talk to sales',
		description: 'For organisations with many teams.'
	}
];

/** Which plans a matrix of three shows: the free tier, the team tier, and the contract. */
export const threePlans = [0, 1, 3];

/**
 * A cell is `true` (included), `false` (not included) or a short value. `values` follow
 * `comparePlans`, so a three-plan matrix picks indices from `threePlans`.
 */
export interface CompareRow {
	feature: string;
	/** One line under the feature name, shown where the row gives it room. */
	hint?: string;
	values: (string | boolean)[];
}

export interface CompareGroup {
	title: string;
	rows: CompareRow[];
}

export const compareGroups: CompareGroup[] = [
	{
		title: 'Planning',
		rows: [
			{ feature: 'Projects', values: ['Unlimited', 'Unlimited', 'Unlimited', 'Unlimited'] },
			{ feature: 'Roadmaps and boards', values: [true, true, true, true] },
			{
				feature: 'Living dependencies',
				hint: 'Dates move when a milestone moves.',
				values: [false, true, true, true]
			},
			{ feature: 'Portfolio view', values: [false, false, true, true] }
		]
	},
	{
		title: 'Collaboration',
		rows: [
			{ feature: 'Members', values: ['Up to 5', 'Unlimited', 'Unlimited', 'Unlimited'] },
			{
				feature: 'Decision log',
				hint: 'Every decision linked to its work.',
				values: [false, true, true, true]
			},
			{ feature: 'Guest access', values: [false, '3 per project', 'Unlimited', 'Unlimited'] },
			{ feature: 'Two-way sync', values: [false, true, true, true] }
		]
	},
	{
		title: 'Security and admin',
		rows: [
			{ feature: 'History', values: ['7 days', '1 year', 'Unlimited', 'Unlimited'] },
			{ feature: 'SSO and SCIM', values: [false, false, true, true] },
			{ feature: 'Audit trail', values: [false, false, true, true] },
			{ feature: 'Data residency', values: [false, false, false, true] }
		]
	},
	{
		title: 'Support',
		rows: [
			{ feature: 'Help centre', values: [true, true, true, true] },
			{
				feature: 'Support',
				values: ['Community', 'Priority', 'Priority', 'Dedicated']
			},
			{ feature: 'Uptime commitment', values: [false, false, '99.9%', '99.98%'] }
		]
	}
];

/**
 * The plan cards' tiers. Prices are per member and month, `null` for a contract; yearly billing
 * takes two months off. A later plan lists what it adds to the one before it, so lines an earlier
 * shown plan already has drop from its list.
 */
export interface TierPlan {
	name: string;
	monthly: number | null;
	yearly: number | null;
	description: string;
	cta: string;
	/** The recommended plan, highlighted whatever the count. */
	featured?: boolean;
	features: string[];
}

export const tierPlans: TierPlan[] = [
	{
		name: 'Starter',
		monthly: 0,
		yearly: 0,
		description: 'For small teams finding their rhythm.',
		cta: 'Start free',
		features: [
			'Up to 5 members',
			'Unlimited projects',
			'Roadmaps and boards',
			'7-day history',
			'Community support'
		]
	},
	{
		name: 'Team',
		monthly: 12,
		yearly: 10,
		description: 'For teams that plan and ship together.',
		cta: 'Start a trial',
		featured: true,
		features: [
			'Unlimited members',
			'Decision log',
			'Guest access',
			'Two-way sync',
			'Priority support'
		]
	},
	{
		name: 'Business',
		monthly: 24,
		yearly: 20,
		description: 'For several teams sharing one roadmap.',
		cta: 'Start a trial',
		features: [
			'Portfolio view',
			'SSO and SCIM',
			'Audit trail',
			'Unlimited history',
			'99.9% uptime commitment'
		]
	},
	{
		name: 'Enterprise',
		monthly: null,
		yearly: null,
		description: 'For organisations with many teams.',
		cta: 'Talk to sales',
		features: [
			'SSO and SCIM',
			'Audit trail',
			'Data residency',
			'Custom contracts',
			'Dedicated success',
			'Security reviews',
			'99.98% uptime commitment'
		]
	}
];

/** Which tiers a count shows: one plan is Team; two start free; three skip Business. */
export const planSets: Record<number, number[]> = {
	1: [1],
	2: [0, 1],
	3: [0, 1, 3],
	4: [0, 1, 2, 3]
};

/** Everything the single plan includes, listed beside or inside its card. */
export const singleIncludes = [
	'Unlimited members',
	'Unlimited projects',
	'Roadmaps and boards',
	'Decision log',
	'Guest access, free',
	'Two-way sync',
	'One year of history',
	'Priority support'
];

/** Add-ons a team switches on per paid seat; the plans' prices follow. */
export const planAddons = [
	{
		id: 'insights',
		title: 'Portfolio insights',
		body: 'Roll-ups across every roadmap, refreshed hourly.',
		price: 4
	},
	{
		id: 'digest',
		title: 'Decision digests',
		body: 'A weekly written summary of what changed, and why.',
		price: 3
	},
	{
		id: 'history',
		title: 'Unlimited history',
		body: 'Every version of every plan, kept for good.',
		price: 2
	}
];
