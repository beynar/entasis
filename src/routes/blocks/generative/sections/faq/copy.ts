/**
 * FAQ copy beyond the shared deck: questions sorted into categories for the categorised FAQ, and
 * the support channels the support FAQ closes on. Same Meridian voice as `faqs` in content.ts.
 */
export type FaqEntry = {
	id: string;
	title: string;
	content: string;
};

export interface FaqCategory {
	id: string;
	label: string;
	questions: FaqEntry[];
}

export const faqCategories: FaqCategory[] = [
	{
		id: 'getting-started',
		label: 'Getting started',
		questions: [
			{
				id: 'trial',
				title: 'Is there a free trial?',
				content:
					'Every paid plan starts with a 14-day trial. No card required, and you keep your data.'
			},
			{
				id: 'import',
				title: 'Can we import from our current tool?',
				content:
					'Yes. Importers cover the common trackers and spreadsheets, with a preview before anything moves.'
			},
			{
				id: 'setup',
				title: 'How long does setup take?',
				content:
					'Most teams plan their first quarter on the afternoon they sign up. Templates do the heavy lifting.'
			},
			{
				id: 'training',
				title: 'Do you offer onboarding?',
				content:
					'Team and Enterprise plans include a guided session; everyone gets the video course and templates.'
			}
		]
	},
	{
		id: 'billing',
		label: 'Billing',
		questions: [
			{
				id: 'guests',
				title: 'Do guests count as members?',
				content: 'No. Guests are free and see only the projects you share with them.'
			},
			{
				id: 'seats',
				title: 'What happens when we add people mid-cycle?',
				content:
					'New members are prorated to the day. Removing someone credits the unused time to your next invoice.'
			},
			{
				id: 'invoices',
				title: 'Can we pay by invoice?',
				content:
					'Yearly plans can pay by invoice and bank transfer, in USD, EUR or GBP, with your PO on every invoice.'
			},
			{
				id: 'cancel',
				title: 'What happens if we cancel?',
				content: 'Your workspace becomes read-only and exportable. Nothing is deleted for 90 days.'
			}
		]
	},
	{
		id: 'security',
		label: 'Security',
		questions: [
			{
				id: 'security',
				title: 'How is our data protected?',
				content:
					'Data is encrypted in transit and at rest, with SOC 2 reports available on request.'
			},
			{
				id: 'sso',
				title: 'Do you support single sign-on?',
				content:
					'SAML single sign-on and SCIM provisioning are included in Business and Enterprise.'
			},
			{
				id: 'residency',
				title: 'Where is our data stored?',
				content:
					'In the EU or the US, your choice at signup. Enterprise can pin backups to the same region.'
			},
			{
				id: 'audit',
				title: 'Can we see who changed what?',
				content:
					'Every change is versioned and attributed, and admins can export the full audit trail.'
			}
		]
	},
	{
		id: 'integrations',
		label: 'Integrations',
		questions: [
			{
				id: 'sync',
				title: 'Which tools does Meridian sync with?',
				content:
					'Issue trackers, code hosts, docs and chat, in both directions, with conflicts resolved for you.'
			},
			{
				id: 'api',
				title: 'Is there an API?',
				content:
					'A public REST and webhook API covers everything the interface can do, on every plan.'
			},
			{
				id: 'calendar',
				title: 'Do milestones show up in our calendars?',
				content: 'Yes. Subscribe to any roadmap and its milestones appear in your calendar app.'
			},
			{
				id: 'custom',
				title: 'Can we build our own integration?',
				content:
					'Yes. Apps you build with the API can be shared privately with your workspace or listed publicly.'
			}
		]
	}
];

export const supportChannels = [
	{
		title: 'Read the guides',
		body: 'Step-by-step answers for every feature, kept current with each release.',
		action: 'Browse guides'
	},
	{
		title: 'Ask the community',
		body: 'Four thousand planners trading templates, rituals, and workarounds.',
		action: 'Join the forum'
	},
	{
		title: 'Talk to a person',
		body: 'Real people, every weekday, with a median first reply under two hours.',
		action: 'Contact support'
	}
];
