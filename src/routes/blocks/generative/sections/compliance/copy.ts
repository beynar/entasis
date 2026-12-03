import type { Snippet } from 'svelte';
import { certificateIconFill } from 'entasis/icons/certificate';
import { fingerprintIconFill } from 'entasis/icons/fingerprint';
import { globeHemisphereEastIconFill } from 'entasis/icons/globeHemisphereEast';
import { heartbeatIconFill } from 'entasis/icons/heartbeat';
import { scalesIconFill } from 'entasis/icons/scales';
import { shieldCheckIconFill } from 'entasis/icons/shieldCheck';

/**
 * The frameworks Meridian is audited against, and the practices behind them, for the compliance
 * and trust sections. Statuses and dates are illustrative and stay consistent across sections.
 */
export interface Framework {
	id: string;
	/** What a seal sets large. */
	code: string;
	/** The line under it on a seal. */
	sub: string;
	name: string;
	/** Who audits or defines it. */
	body: string;
	description: string;
	status: 'certified' | 'compliant' | 'in-progress';
	/** Last audit, or progress towards the first one. */
	detail: string;
	progress?: number;
	icon: Snippet;
}

export const frameworks: Framework[] = [
	{
		id: 'soc2',
		code: 'SOC 2',
		sub: 'Type II',
		name: 'SOC 2 Type II',
		body: 'AICPA',
		description: 'Security, availability and confidentiality controls, audited over twelve months.',
		status: 'certified',
		detail: 'Audited March 2026',
		icon: shieldCheckIconFill
	},
	{
		id: 'iso27001',
		code: 'ISO',
		sub: '27001',
		name: 'ISO/IEC 27001',
		body: 'ISO',
		description: 'An information security management system certified across every team.',
		status: 'certified',
		detail: 'Renewed January 2026',
		icon: certificateIconFill
	},
	{
		id: 'gdpr',
		code: 'GDPR',
		sub: 'Ready',
		name: 'GDPR',
		body: 'European Union',
		description: 'A signed DPA, EU data residency, and deletion on request within 30 days.',
		status: 'compliant',
		detail: 'DPA available',
		icon: globeHemisphereEastIconFill
	},
	{
		id: 'hipaa',
		code: 'HIPAA',
		sub: 'Compliant',
		name: 'HIPAA',
		body: 'HHS',
		description: 'Safeguards for health teams, with a business associate agreement on Enterprise.',
		status: 'compliant',
		detail: 'BAA on Enterprise',
		icon: heartbeatIconFill
	},
	{
		id: 'iso27701',
		code: 'ISO',
		sub: '27701',
		name: 'ISO/IEC 27701',
		body: 'ISO',
		description: 'Privacy information management layered on our ISO 27001 system.',
		status: 'certified',
		detail: 'Added February 2026',
		icon: fingerprintIconFill
	},
	{
		id: 'ccpa',
		code: 'CCPA',
		sub: 'Compliant',
		name: 'CCPA',
		body: 'California',
		description: 'Californian residents see, export and delete their data from settings.',
		status: 'compliant',
		detail: 'Reviewed yearly',
		icon: scalesIconFill
	}
];

/** A framework still on its way: shown by the status overview with its progress. */
export const upcoming: Framework = {
	id: 'iso42001',
	code: 'ISO',
	sub: '42001',
	name: 'ISO/IEC 42001',
	body: 'ISO',
	description: 'An AI management system for the assistant that drafts plans and summaries.',
	status: 'in-progress',
	detail: 'Audit scheduled for Q3',
	progress: 70,
	icon: certificateIconFill
};

export const statusLabels: Record<Framework['status'], string> = {
	certified: 'Certified',
	compliant: 'Compliant',
	'in-progress': 'In progress'
};

export const complianceCopy = {
	eyebrow: 'Security',
	title: 'Enterprise-grade security, audited every year.',
	body: 'Your roadmaps hold your strategy. We protect them with the controls the largest teams ask for, and we show our work.',
	docs: 'Request the SOC 2 report',
	trustCenter: 'Visit the Trust Center',
	contact: 'Talk to security'
};

/** The practices behind the badges, as pillars. */
export const pillarCopy = [
	{
		title: 'Encrypted everywhere',
		body: 'AES-256 at rest and TLS 1.3 in transit, with keys rotated every 90 days.',
		points: ['Customer-managed keys on Enterprise', 'Encrypted backups, every hour']
	},
	{
		title: 'Access you control',
		body: 'SAML single sign-on, SCIM provisioning and roles down to a single roadmap.',
		points: ['Enforced two-factor', 'Audit log of every change']
	},
	{
		title: 'Your data, your region',
		body: 'Choose EU or US hosting; your plans never leave the region you pick.',
		points: ['Deletion within 30 days', 'Export everything, any time']
	},
	{
		title: 'Watched around the clock',
		body: 'Continuous monitoring, annual penetration tests and a public bug bounty.',
		points: ['On-call security team', 'Incidents disclosed within 72 h']
	}
];

/** What the security pack contains. */
export const securityPack = {
	title: 'The security pack',
	body: 'Everything your review needs, in one download under NDA.',
	items: [
		'SOC 2 Type II report',
		'ISO 27001 certificate',
		'Penetration test summary',
		'Data processing agreement',
		'Sub-processor list',
		'Completed CAIQ questionnaire'
	],
	action: 'Download the pack'
};

/** Live posture for the overview vignette. */
export const posture = {
	controls: { passing: 142, total: 142 },
	checks: [
		{ label: 'Encryption at rest', state: 'Passing' },
		{ label: 'SSO enforced', state: 'Passing' },
		{ label: 'Access reviews', state: 'Passing' },
		{ label: 'Vendor reviews', state: 'Due in 12 days' }
	],
	uptime: '99.98%'
};
