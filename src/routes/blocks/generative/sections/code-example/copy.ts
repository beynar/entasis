/**
 * Meridian's developer surface: one API, shown as the snippets a docs page would carry. Every
 * snippet is complete and runnable against the fictional API, so a copy button copies something
 * that reads as real.
 */

export const tabsHeader = {
	eyebrow: 'API',
	title: 'Your plan, one request away.',
	body: 'Create milestones, move dates and listen for changes from any language. Every write is idempotent and every webhook is signed.'
};

export const explorerHeader = {
	eyebrow: 'SDK',
	title: 'Wire Meridian into your own tools.',
	body: 'A typed client, sync helpers and React hooks. Pick a file or an operation to see how little code it takes.'
};

export const apiPoints = [
	{ title: 'Typed SDKs', body: 'TypeScript, Python and Go, generated from one schema.' },
	{ title: 'Idempotent writes', body: 'Retry any request safely with an idempotency key.' },
	{ title: 'Signed webhooks', body: 'Every delivery carries a signature and a retry schedule.' }
];

export interface Snippet {
	label: string;
	language: string;
	file: string;
	code: string;
}

const restTs = `import { Meridian } from '@meridian/sdk';

const meridian = new Meridian({
  apiKey: process.env.MERIDIAN_KEY
});

const milestone = await meridian.milestones.create({
  project: 'prj_q3_launch',
  title: 'Public beta',
  due: '2026-05-12',
  owner: 'maya@northwind.com'
});

console.log(milestone.id); // ms_8f2k1c`;

const restPython = `from meridian import Meridian

meridian = Meridian(api_key=os.environ["MERIDIAN_KEY"])

milestone = meridian.milestones.create(
    project="prj_q3_launch",
    title="Public beta",
    due="2026-05-12",
    owner="maya@northwind.com",
)

print(milestone.id)  # ms_8f2k1c`;

const restGo = `key := os.Getenv("MERIDIAN_KEY")
client := meridian.NewClient(key)

params := &meridian.MilestoneParams{
	Project: "prj_q3_launch",
	Title:   "Public beta",
	Due:     "2026-05-12",
	Owner:   "maya@northwind.com",
}
milestone, err := client.Milestones.Create(ctx, params)
if err != nil {
	log.Fatal(err)
}
fmt.Println(milestone.ID) // ms_8f2k1c`;

const restCurl = `curl https://api.meridian.app/v1/milestones \\
  -H "Authorization: Bearer $MERIDIAN_KEY" \\
  -H "Idempotency-Key: 4c1f-public-beta" \\
  -d project=prj_q3_launch \\
  -d title="Public beta" \\
  -d due=2026-05-12 \\
  -d owner=maya@northwind.com`;

const graphqlQuery = `mutation CreateMilestone {
  createMilestone(input: {
    project: "prj_q3_launch"
    title: "Public beta"
    due: "2026-05-12"
    owner: "maya@northwind.com"
  }) {
    milestone { id title due status }
  }
}`;

const graphqlTs = `const { data } = await meridian.graphql(\`
  mutation {
    createMilestone(input: {
      project: "prj_q3_launch"
      title: "Public beta"
      due: "2026-05-12"
    }) {
      milestone { id status }
    }
  }
\`);

const { milestone } = data.createMilestone;
console.log(milestone.id); // ms_8f2k1c`;

const graphqlPython = `result = meridian.graphql("""
  mutation {
    createMilestone(input: {
      project: "prj_q3_launch"
      title: "Public beta"
      due: "2026-05-12"
    }) {
      milestone { id status }
    }
  }
""")

milestone = result["createMilestone"]["milestone"]
print(milestone["id"])  # ms_8f2k1c`;

const graphqlCurl = `curl https://api.meridian.app/graphql \\
  -H "Authorization: Bearer $MERIDIAN_KEY" \\
  -H "Content-Type: application/json" \\
  -d @create-milestone.json`;

const webhookTs = `import { verifyWebhook } from '@meridian/sdk';

export async function POST(request: Request) {
  const secret = process.env.MERIDIAN_SECRET;
  const event = await verifyWebhook(request, secret);

  if (event.type === 'milestone.moved') {
    const { milestone, previousDue } = event.data;
    await notifyOwners(milestone, previousDue);
  }
  return new Response(null, { status: 204 });
}`;

const webhookPython = `from meridian import verify_webhook

@app.post("/hooks/meridian")
def meridian_hook(request):
    secret = os.environ["MERIDIAN_SECRET"]
    event = verify_webhook(request, secret)

    if event.type == "milestone.moved":
        data = event.data
        notify_owners(data.milestone, data.previous_due)
    return Response(status=204)`;

const webhookCurl = `curl https://api.meridian.app/v1/webhooks \\
  -H "Authorization: Bearer $MERIDIAN_KEY" \\
  -d url=https://example.com/hooks/meridian \\
  -d "events[]=milestone.moved" \\
  -d "events[]=decision.recorded"`;

const webhookPayload = `{
  "id": "evt_3n9x2q",
  "type": "milestone.moved",
  "created": "2026-04-28T09:14:00Z",
  "data": {
    "milestone": {
      "id": "ms_8f2k1c",
      "title": "Public beta",
      "due": "2026-05-19"
    },
    "previousDue": "2026-05-12",
    "movedBy": "maya@northwind.com"
  }
}`;

/** The same request in every language the language tabs offer. */
export const languageSnippets: Snippet[] = [
	{ label: 'TypeScript', language: 'ts', file: 'create-milestone.ts', code: restTs },
	{ label: 'Python', language: 'python', file: 'create_milestone.py', code: restPython },
	{ label: 'Go', language: 'go', file: 'main.go', code: restGo },
	{ label: 'cURL', language: 'bash', file: 'create-milestone.sh', code: restCurl }
];

/** One snippet per protocol, each in the form a protocol is usually shown in. */
export const protocolSnippets: Snippet[] = [
	{ label: 'REST', language: 'bash', file: 'create-milestone.sh', code: restCurl },
	{ label: 'GraphQL', language: 'graphql', file: 'create-milestone.graphql', code: graphqlQuery },
	{ label: 'Webhook', language: 'json', file: 'milestone.moved.json', code: webhookPayload }
];

export const bothProtocols = ['REST', 'GraphQL', 'Webhooks'] as const;
export const bothLanguages = ['TypeScript', 'Python', 'cURL'] as const;

/** Protocol × language, for a protocol switch above language tabs. */
export const matrixSnippets: Record<(typeof bothProtocols)[number], Snippet[]> = {
	REST: [
		{ label: 'TypeScript', language: 'ts', file: 'create-milestone.ts', code: restTs },
		{ label: 'Python', language: 'python', file: 'create_milestone.py', code: restPython },
		{ label: 'cURL', language: 'bash', file: 'create-milestone.sh', code: restCurl }
	],
	GraphQL: [
		{ label: 'TypeScript', language: 'ts', file: 'graphql.ts', code: graphqlTs },
		{ label: 'Python', language: 'python', file: 'graphql.py', code: graphqlPython },
		{ label: 'cURL', language: 'bash', file: 'graphql.sh', code: graphqlCurl }
	],
	Webhooks: [
		{ label: 'TypeScript', language: 'ts', file: 'hooks/meridian.ts', code: webhookTs },
		{ label: 'Python', language: 'python', file: 'hooks.py', code: webhookPython },
		{ label: 'cURL', language: 'bash', file: 'subscribe.sh', code: webhookCurl }
	]
};

export const milestoneResponse = `{
  "id": "ms_8f2k1c",
  "object": "milestone",
  "title": "Public beta",
  "due": "2026-05-12",
  "status": "on_track",
  "owner": "maya@northwind.com",
  "project": "prj_q3_launch"
}`;

export const webhookResponse = webhookPayload;

/** Files of a small SDK project, for the file tree. */
export interface ExplorerFile {
	path: string;
	folder: string | null;
	name: string;
	language: string;
	code: string;
	output: string[];
}

export const explorerFiles: ExplorerFile[] = [
	{
		path: 'meridian.config.ts',
		folder: null,
		name: 'meridian.config.ts',
		language: 'ts',
		code: `import { defineConfig } from '@meridian/sdk';

export default defineConfig({
  workspace: 'northwind',
  projects: ['q3-launch', 'billing-v2'],
  sync: {
    github: { repo: 'northwind/app', closeOnMerge: true },
    slack: { channel: '#launch', digest: 'daily' }
  }
});`,
		output: ['✓ Loaded workspace northwind', '✓ 2 projects, 2 sync targets']
	},
	{
		path: 'src/client.ts',
		folder: 'src',
		name: 'client.ts',
		language: 'ts',
		code: `import { Meridian } from '@meridian/sdk';
import config from '../meridian.config';

export const meridian = new Meridian({
  apiKey: process.env.MERIDIAN_KEY,
  ...config
});

export const roadmap = meridian.project('q3-launch');`,
		output: ['✓ Authenticated as maya@northwind.com', '✓ Connected to q3-launch']
	},
	{
		path: 'src/sync.ts',
		folder: 'src',
		name: 'sync.ts',
		language: 'ts',
		code: `import { roadmap } from './client';

roadmap.on('milestone.moved', async (event) => {
  const { milestone, previousDue } = event;
  const dependents = await milestone.dependents();
  for (const item of dependents) {
    await item.shift(milestone.due);
  }
  await roadmap.notify(milestone.owner, {
    moved: previousDue
  });
});`,
		output: [
			'→ milestone.moved  Public beta  May 12 → May 19',
			'✓ 3 dependents re-dated',
			'✓ 1 owner notified'
		]
	},
	{
		path: 'src/hooks/useRoadmap.ts',
		folder: 'src/hooks',
		name: 'useRoadmap.ts',
		language: 'ts',
		code: `import { useLiveQuery } from '@meridian/react';
import { roadmap } from '../client';

export function useRoadmap() {
  const milestones = useLiveQuery(() =>
    roadmap.milestones.list({ status: 'open' })
  );
  const atRisk = milestones.filter(
    (item) => item.status === 'at_risk'
  );
  return { milestones, atRisk };
}`,
		output: ['✓ 12 open milestones', '! 2 at risk: Billing v2, SSO rollout']
	}
];

/** Operations, for the accordion and the mode switch. */
export interface Operation {
	id: string;
	title: string;
	body: string;
	language: string;
	file: string;
	code: string;
	output: string[];
}

export const operations: Operation[] = [
	{
		id: 'create',
		title: 'Create a project',
		body: 'Start a project from a template, with owners and a first milestone.',
		language: 'ts',
		file: 'create-project.ts',
		code: `const project = await meridian.projects.create({
  name: 'Q3 launch',
  template: 'product-launch',
  owners: ['maya@northwind.com'],
  milestones: [{ title: 'Public beta', due: '2026-05-12' }]
});`,
		output: ['✓ Created project Q3 launch (prj_q3_launch)', '✓ 1 milestone, 6 tasks from template']
	},
	{
		id: 'move',
		title: 'Move a milestone',
		body: 'Shift a date and let every dependent re-date itself.',
		language: 'ts',
		file: 'move-milestone.ts',
		code: `await meridian.milestones.update('ms_8f2k1c', {
  due: '2026-05-19',
  reason: 'Waiting on the billing review'
});
// Dependents shift with it; owners get one notice.`,
		output: ['✓ Public beta moved to May 19', '✓ 3 dependents re-dated, 1 owner notified']
	},
	{
		id: 'decide',
		title: 'Record a decision',
		body: 'Log a call and link it to the work it shaped.',
		language: 'ts',
		file: 'record-decision.ts',
		code: `await meridian.decisions.create({
  title: 'Ship the beta without SSO',
  context: 'SSO needs a review we cannot finish by May.',
  links: ['ms_8f2k1c', 'ms_sso_rollout'],
  decidedBy: 'nora@northwind.com'
});`,
		output: ['✓ Decision dc_41a recorded', '✓ Linked to 2 milestones']
	},
	{
		id: 'subscribe',
		title: 'Subscribe to changes',
		body: 'Stream every change on a project to your own service.',
		language: 'ts',
		file: 'subscribe.ts',
		code: `const stream = meridian.projects.stream('prj_q3_launch');

for await (const change of stream) {
  console.log(change.type, change.target.title);
}`,
		output: ['→ milestone.moved  Public beta', '→ decision.recorded  Ship the beta without SSO']
	}
];
