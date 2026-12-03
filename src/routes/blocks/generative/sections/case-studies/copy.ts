import { photoOf, type PhotoSubject } from '../content.js';
import { voices } from '../testimonial/copy.js';

export const casesHeader = {
	eyebrow: 'Customer stories',
	title: 'What changes when the plan is alive.',
	body: 'Six teams, six very different ways of working — and the numbers they measured after a quarter on Meridian.',
	more: 'All customer stories'
};

export const carouselHeader = {
	eyebrow: 'Case studies',
	title: 'Teams that plan in the open.',
	body: 'How product, agency, and platform teams run their quarter in Meridian — told by the people who run it.'
};

/** One story per customer: the company, what they measured, and who said it. */
export const cases: Array<{
	company: string;
	industry: string;
	title: string;
	metric: string;
	measure: string;
	/** A second number for the stat rows of the carousel and the metric cards. */
	metric2: string;
	measure2: string;
	quote: string;
	name: string;
	role: string;
	photo: { subject: PhotoSubject; index: number; alt: string };
}> = [
	{
		company: 'Northwind',
		industry: 'Logistics software',
		title: 'How Northwind made the weekly sync optional',
		metric: '38%',
		measure: 'fewer status meetings',
		metric2: '3 → 1',
		measure2: 'planning tools',
		quote: 'Our roadmap finally matches what we actually ship, so the weekly sync became optional.',
		name: 'Maya Chen',
		role: 'VP Product',
		photo: {
			subject: 'workplace',
			index: 0,
			alt: 'A product team reviewing a plan around a laptop'
		}
	},
	{
		company: 'Kestrel',
		industry: 'Developer tools',
		title: 'Kestrel’s decision log ended the relitigating',
		metric: '1 quarter',
		measure: 'of rework avoided',
		metric2: '2 days',
		measure2: 'to onboard an engineer',
		quote: 'New hires read the decision log like the history of the product. Nobody relitigates.',
		name: 'Theo Park',
		role: 'Engineering Lead',
		photo: {
			subject: 'workplace',
			index: 2,
			alt: 'Two engineers talking through a change at a desk'
		}
	},
	{
		company: 'Lumen',
		industry: 'Health platform',
		title: 'Lumen plans a quarter in an afternoon',
		metric: '5 days → 4 h',
		measure: 'to plan a quarter',
		metric2: '94%',
		measure2: 'of milestones on time',
		quote: 'Planning used to take a week. Now it takes an afternoon, and nobody dreads it.',
		name: 'Nora Ellis',
		role: 'Head of Delivery',
		photo: {
			subject: 'architecture',
			index: 0,
			alt: 'The curved white facade of a modern building'
		}
	},
	{
		company: 'Fieldnote',
		industry: 'Design agency',
		title: 'Fieldnote gives every client a window, not a report',
		metric: '0',
		measure: 'weekly status emails',
		metric2: '40',
		measure2: 'client workspaces',
		quote: 'Clients see exactly what they need and nothing else. They stopped asking for updates.',
		name: 'Idris Okafor',
		role: 'Founder',
		photo: {
			subject: 'workplace',
			index: 1,
			alt: 'An open studio with people working at long desks'
		}
	},
	{
		company: 'Halcyon',
		industry: 'Consumer apps',
		title: 'Halcyon’s designers open the roadmap first',
		metric: '2.4×',
		measure: 'faster design reviews',
		metric2: '120',
		measure2: 'decisions logged a month',
		quote: 'It is the first planning tool our designers open without being asked.',
		name: 'Lena Marsh',
		role: 'Design Director',
		photo: {
			subject: 'architecture',
			index: 1,
			alt: 'A white stairway rising through a bright atrium'
		}
	},
	{
		company: 'Parallel',
		industry: 'Fintech',
		title: 'Parallel rolled Meridian out to 400 people in two weeks',
		metric: '400',
		measure: 'people live in two weeks',
		metric2: '99.98%',
		measure2: 'uptime through rollout',
		quote: 'We rolled it out to 400 people in two weeks. The defaults are that good.',
		name: 'Ravi Shah',
		role: 'COO',
		photo: {
			subject: 'workplace',
			index: 4,
			alt: 'A large office floor with rows of teams at work'
		}
	}
];

/** The speaker's portrait, the same one the testimonial sections show; initials when none exists. */
export const portraitOf = (name: string) => {
	const index = voices.find((voice) => voice.name === name)?.portrait;
	return index === undefined ? undefined : photoOf('portrait', index);
};
