/**
 * One fictional product voice for every generative section, so any composition reads as one site.
 * Copy is fixed: levers choose how much of it shows and how it is laid out, never what it says.
 */
export const brand = {
	name: 'Meridian',
	tagline: 'Plan the work. Ship the plan.',
	pitch:
		'Meridian keeps roadmaps, decisions, and delivery in one calm place, so teams spend less time syncing and more time shipping.',
	short: 'Roadmaps, decisions, and delivery in one calm place.'
};

export const navLinks = ['Product', 'Solutions', 'Pricing', 'Customers', 'Changelog'];

export const heroCopy = {
	eyebrow: 'New · Meridian 3.0 is here',
	title: 'Plan the work. Ship the plan.',
	body: 'Roadmaps, decisions, and delivery in one calm place — so your team spends less time syncing and more time shipping.',
	primary: 'Start free',
	secondary: 'Book a demo'
};

export const logoNames = [
	'Northwind',
	'Lumen',
	'Kestrel',
	'Atlas&Co',
	'Fieldnote',
	'Halcyon',
	'Parallel',
	'Orbitly',
	'Saltwater',
	'Cobalt',
	'Waypoint',
	'Brightline'
];

export const features = [
	{
		title: 'Living roadmaps',
		body: 'Drag a milestone and every dependent date, owner, and status updates with it.'
	},
	{
		title: 'Decision log',
		body: 'Capture why, not just what. Every decision links back to the work it shaped.'
	},
	{
		title: 'Calm notifications',
		body: 'One digest a day, tuned to what you own. Nothing urgent gets buried.'
	},
	{
		title: 'Shared rituals',
		body: 'Stand-ups, reviews, and retros run from templates your team actually keeps.'
	},
	{
		title: 'Instant reporting',
		body: 'Progress rolls up from real work. Status meetings become optional.'
	},
	{
		title: 'Guest access',
		body: 'Invite clients to a single project without exposing the rest of your workspace.'
	},
	{
		title: 'Two-way sync',
		body: 'Issues, pull requests, and docs stay current across the tools you already use.'
	},
	{
		title: 'Audit trail',
		body: 'Every change is versioned, attributed, and reversible in a click.'
	}
];

export const stats = [
	{ value: '38%', label: 'fewer status meetings', trend: '+12 pts this year' },
	{ value: '2.4×', label: 'faster planning cycles', trend: 'Median across teams' },
	{ value: '9,800', label: 'teams shipping weekly', trend: '+1,200 this quarter' },
	{ value: '99.98%', label: 'uptime over 12 months', trend: 'Independently audited' }
];

export const testimonials = [
	{
		quote:
			'Meridian replaced three tools and a weekly meeting. Our roadmap finally matches what we actually ship.',
		name: 'Maya Chen',
		role: 'VP Product, Northwind'
	},
	{
		quote:
			'The decision log alone saved us a quarter of rework. New hires read it like the history of the product.',
		name: 'Theo Park',
		role: 'Engineering Lead, Kestrel'
	},
	{
		quote: 'Planning used to take a week. Now it takes an afternoon, and nobody dreads it.',
		name: 'Nora Ellis',
		role: 'Head of Delivery, Lumen'
	},
	{
		quote:
			'Our clients see exactly what they need and nothing else. Guest access is quietly brilliant.',
		name: 'Idris Okafor',
		role: 'Founder, Fieldnote Studio'
	},
	{
		quote: 'It is the first planning tool our designers open without being asked.',
		name: 'Lena Marsh',
		role: 'Design Director, Halcyon'
	},
	{
		quote: 'We rolled it out to 400 people in two weeks. The defaults are that good.',
		name: 'Ravi Shah',
		role: 'COO, Parallel'
	}
];

export const plans = [
	{
		name: 'Starter',
		price: '$0',
		cadence: 'forever',
		yearly: '$0',
		description: 'For small teams finding their rhythm.',
		features: [
			'Up to 5 members',
			'Unlimited projects',
			'Roadmaps and boards',
			'7-day history',
			'Community support'
		],
		cta: 'Start free'
	},
	{
		name: 'Team',
		price: '$12',
		cadence: 'per member / month',
		yearly: '$10',
		description: 'For teams that plan and ship together.',
		features: [
			'Unlimited members',
			'Decision log',
			'Guest access',
			'Two-way sync',
			'Priority support'
		],
		cta: 'Start a trial'
	},
	{
		name: 'Enterprise',
		price: 'Custom',
		cadence: 'annual agreement',
		yearly: 'Custom',
		description: 'For organisations with many teams.',
		features: [
			'SSO and SCIM',
			'Audit trail',
			'Data residency',
			'Custom contracts',
			'Dedicated success'
		],
		cta: 'Talk to sales'
	}
];

export const faqs = [
	{
		id: 'trial',
		title: 'Is there a free trial?',
		content: 'Every paid plan starts with a 14-day trial. No card required, and you keep your data.'
	},
	{
		id: 'import',
		title: 'Can we import from our current tool?',
		content:
			'Yes. Importers cover the common trackers and spreadsheets, with a preview before anything moves.'
	},
	{
		id: 'guests',
		title: 'Do guests count as members?',
		content: 'No. Guests are free and see only the projects you share with them.'
	},
	{
		id: 'security',
		title: 'How is our data protected?',
		content: 'Data is encrypted in transit and at rest, with SOC 2 reports available on request.'
	},
	{
		id: 'cancel',
		title: 'What happens if we cancel?',
		content: 'Your workspace becomes read-only and exportable. Nothing is deleted for 90 days.'
	},
	{
		id: 'support',
		title: 'What does support look like?',
		content: 'Real people, every weekday, with a median first reply under two hours.'
	}
];

export const team = [
	{ name: 'Maya Chen', role: 'Co-founder, CEO' },
	{ name: 'Theo Park', role: 'Co-founder, CTO' },
	{ name: 'Nora Ellis', role: 'Head of Design' },
	{ name: 'Idris Okafor', role: 'Engineering' },
	{ name: 'Lena Marsh', role: 'Product' },
	{ name: 'Ravi Shah', role: 'Operations' },
	{ name: 'Ana Ruiz', role: 'Customer Success' },
	{ name: 'Jonas Berg', role: 'Engineering' }
];

export const footerColumns = [
	{ title: 'Product', links: ['Roadmaps', 'Decision log', 'Reporting', 'Integrations'] },
	{ title: 'Company', links: ['About', 'Careers', 'Press', 'Contact'] },
	{ title: 'Resources', links: ['Guides', 'Templates', 'Changelog', 'Status'] },
	{ title: 'Legal', links: ['Privacy', 'Terms', 'Security', 'Cookies'] }
];

/** Photos already used by the Blocks catalog; media never reaches for anything new. */
export const photos = [
	'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=1100&q=80',
	'https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1100&q=80',
	'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1100&q=80',
	'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1100&q=80'
];

/** The landscapes alone, strongest first: picture-led sections (collages, reels, story cards) skip the house. */
export const scenicPhotos = [photos[3], photos[2], photos[0]];

const unsplash = (id: string, width = 1100) =>
	`https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=80`;

/**
 * Picture sets for picture-led sections (galleries, projects, bentos, about, blog covers), chosen
 * by subject so a section can ask for people, places or texture instead of an index. Every photo
 * was checked by eye; the house of `photos[1]` is not in any set.
 */
export const photoSets = {
	landscape: [
		photos[3],
		photos[2],
		photos[0],
		unsplash('photo-1465311530779-5241f5a29892'),
		unsplash('photo-1477322524744-0eece9e79640'),
		unsplash('photo-1507525428034-b723cf961d3e'),
		unsplash('photo-1610448721566-47369c768e70')
	],
	workplace: [
		unsplash('photo-1572021335469-31706a17aaef'),
		unsplash('photo-1556761175-b413da4baf72'),
		unsplash('photo-1758873268364-15bef4162221'),
		unsplash('photo-1559136555-9303baea8ebd'),
		unsplash('photo-1504384308090-c894fdcc538d')
	],
	desk: [
		unsplash('photo-1499750310107-5fef28a66643'),
		unsplash('photo-1505330622279-bf7d7fc918f4'),
		unsplash('photo-1758640920659-0bb864175983')
	],
	architecture: [
		unsplash('photo-1483366774565-c783b9f70e2c'),
		unsplash('photo-1520529890308-f503006340b4'),
		unsplash('photo-1612090078171-9e1e933e2bcc')
	],
	portrait: [
		unsplash('photo-1494790108377-be9c29b29330', 600),
		unsplash('photo-1500648767791-00dcc994a43e', 600),
		unsplash('photo-1573497019940-1c28c88b4f3e', 600),
		unsplash('photo-1507003211169-0a1dd7228f2d', 600),
		unsplash('photo-1573496359142-b8d87734a5a2', 600),
		unsplash('photo-1580894732444-8ecded7900cd', 600)
	],
	abstract: [
		unsplash('photo-1618005182384-a83a8bd57fbe'),
		unsplash('photo-1620641788421-7a1c342ea42e'),
		unsplash('photo-1579546929518-9e396f3cc809'),
		unsplash('photo-1635776062360-af423602aff3'),
		unsplash('photo-1557683316-973673baf926')
	]
};

export type PhotoSubject = keyof typeof photoSets;

/** A photo of a subject; any integer, wrapped, so levers and indices never run out. */
export const photoOf = (subject: PhotoSubject, index = 0) =>
	photoSets[subject][Math.abs(index) % photoSets[subject].length];
