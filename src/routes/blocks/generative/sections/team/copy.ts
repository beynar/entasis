/**
 * Team copy beyond the shared deck: the whole company as a directory, sorted by department, the
 * people photographed for picture-led layouts, a line about each, and the founder's note. The first
 * names are the shared `team`, so a page reads as one company whichever team section it uses.
 */
export interface DirectoryPerson {
	name: string;
	role: string;
	location: string;
}

export interface Department {
	id: string;
	name: string;
	people: DirectoryPerson[];
}

export const departments: Department[] = [
	{
		id: 'leadership',
		name: 'Leadership',
		people: [
			{ name: 'Maya Chen', role: 'Co-founder, CEO', location: 'Lisbon' },
			{ name: 'Theo Park', role: 'Co-founder, CTO', location: 'Seoul' },
			{ name: 'Ravi Shah', role: 'Operations', location: 'London' }
		]
	},
	{
		id: 'product',
		name: 'Product and design',
		people: [
			{ name: 'Nora Ellis', role: 'Head of Design', location: 'Berlin' },
			{ name: 'Lena Marsh', role: 'Product', location: 'Toronto' },
			{ name: 'Sami Haddad', role: 'Product Design', location: 'Lisbon' },
			{ name: 'Iris Novak', role: 'Research', location: 'Prague' }
		]
	},
	{
		id: 'engineering',
		name: 'Engineering',
		people: [
			{ name: 'Idris Okafor', role: 'Search and import', location: 'Lagos' },
			{ name: 'Jonas Berg', role: 'API and integrations', location: 'Stockholm' },
			{ name: 'Mei Tanaka', role: 'Sync engine', location: 'Tokyo' },
			{ name: 'Leo Duarte', role: 'Infrastructure', location: 'Porto' },
			{ name: 'Clara Weiss', role: 'Interface', location: 'Vienna' }
		]
	},
	{
		id: 'customers',
		name: 'Customers',
		people: [
			{ name: 'Ana Ruiz', role: 'Customer Success', location: 'Madrid' },
			{ name: 'Owen Price', role: 'Support', location: 'Dublin' },
			{ name: 'Zara Malik', role: 'Solutions', location: 'New York' }
		]
	}
];

/** One line about each person, shown where a layout gives them the room. */
export const bios: Record<string, string> = {
	'Maya Chen': 'Ran planning for three product orgs before starting Meridian.',
	'Theo Park': 'Built the sync engine and still reviews every migration.',
	'Nora Ellis': 'Keeps the interface calm, one careful default at a time.',
	'Idris Okafor': 'Works on importers, search, and anything that has to be fast.',
	'Lena Marsh': 'Talks to teams every week and turns it into the roadmap.',
	'Ravi Shah': 'Runs hiring, finance, and the yearly offsite.',
	'Ana Ruiz': 'Moves teams in, usually in a single afternoon.',
	'Jonas Berg': 'Owns the API and the integrations built on it.'
};

export interface Member {
	name: string;
	role: string;
	/** Index into `photoSets.portrait`, for the people a picture-led layout shows. */
	photo?: number;
	/** Where the face sits in a wide shot, as an `object-position`. */
	focus?: string;
}

/**
 * The team in the order grids show it. The first six have portraits (the photo set holds six), so
 * picture-led layouts never repeat a face; the last two only ever appear as initials.
 */
export const members: Member[] = [
	{ name: 'Maya Chen', role: 'Co-founder, CEO', photo: 0 },
	{ name: 'Theo Park', role: 'Co-founder, CTO', photo: 1 },
	{ name: 'Nora Ellis', role: 'Head of Design', photo: 4, focus: '60% 30%' },
	{ name: 'Ravi Shah', role: 'Operations', photo: 3 },
	{ name: 'Lena Marsh', role: 'Product', photo: 5, focus: '88% 30%' },
	{ name: 'Ana Ruiz', role: 'Customer Success', photo: 2 },
	{ name: 'Idris Okafor', role: 'Engineering' },
	{ name: 'Jonas Berg', role: 'Engineering' }
];

export const founder = {
	name: 'Maya Chen',
	role: 'Co-founder, CEO',
	photo: 0,
	quote: 'We write decisions down, so nobody has to be in the room to know why.',
	note: 'Maya ran planning for three product orgs before starting Meridian with Theo in 2021. She still reads every support thread on Fridays.'
};

export const hiring = {
	title: 'We are hiring',
	body: 'Four open roles across engineering, design, and customers.',
	action: 'See open roles'
};
