<script lang="ts">
	import Button from '$lib/components/Button/Button.svelte';
	import Card from '$lib/components/Card/Card.svelte';
	import Chip from '$lib/components/Chip/Chip.svelte';
	import DataTable from '$lib/components/DataTable/DataTable.svelte';
	import { createDataTableColumnHelper } from '$lib/components/DataTable/index.js';
	import Dialog from '$lib/components/Dialog/Dialog.svelte';
	import TextInput from '$lib/components/Form/TextInput/TextInput.svelte';
	import Select from '$lib/components/Form/Select/Select.svelte';
	import Grid from '$lib/components/Grid/Grid.svelte';
	import PopupMenu from '$lib/components/PopupMenu/PopupMenu.svelte';
	import Stack from '$lib/components/Stack/Stack.svelte';
	import { ThemeScope } from '$lib/components/ThemeScope/index.js';
	import type { ThemeRadius } from '$lib/components/Theme/index.js';
	import type { Density } from '$lib/types/theme.js';
	import ComponentCard from '../../ComponentCard.svelte';
	import DocPage from '../../DocPage.svelte';
	import { createComponentControls } from '../../componentControls.svelte.js';

	const radii = ['none', 'small', 'normal', 'large', 'round'] as const;
	const densities = ['compact', 'normal', 'comfortable'] as const;

	const controls = createComponentControls([
		{ name: 'radius', type: 'segmented', label: 'Radius', value: 'none', options: radii },
		{
			name: 'density',
			type: 'segmented',
			label: 'Density',
			value: 'compact',
			options: densities
		}
	]);

	type Invoice = { id: string; month: string; amount: string };
	const column = createDataTableColumnHelper<Invoice>();
	const columns = [
		column.accessor('month', { id: 'month', header: 'Month' }),
		column.accessor('amount', { id: 'amount', header: 'Amount' })
	];
	const invoices: Invoice[] = [
		{ id: '1', month: 'January', amount: '€120.00' },
		{ id: '2', month: 'February', amount: '€120.00' },
		{ id: '3', month: 'March', amount: '€140.00' }
	];
	const actions = {
		items: [
			{ type: 'option' as const, title: 'Download all' },
			{ type: 'option' as const, title: 'Send by email' },
			{ type: 'separator' as const },
			{ type: 'option' as const, title: 'Archive', color: 'danger' as const }
		]
	};
	const countries = [
		{ value: 'fr', label: 'France' },
		{ value: 'be', label: 'Belgium' }
	];
</script>

{#snippet invoiceCard()}
	<Card title="Invoices" description="What you paid this year.">
		<Stack gap="md">
			<DataTable
				items={invoices}
				{columns}
				getRowId={(row) => row.id}
				virtualize={false}
				pagination={false}
			/>
			<Stack orientation="horizontal" gap="sm" wrap="wrap">
				<PopupMenu
					trigger={{ content: 'Actions', variant: 'outline' }}
					position="bottom-start"
					menu={actions}
				/>
				<Dialog title="New invoice" trigger={{ content: 'New invoice' }}>
					<Stack gap="md">
						<TextInput label="Client" placeholder="Atelier Martin" />
						<TextInput label="Amount" placeholder="120.00" />
					</Stack>
				</Dialog>
			</Stack>
		</Stack>
	</Card>
{/snippet}

<DocPage
	title="ThemeScope"
	subtitle="One part of a page with its own corners and density, and everything it opens with it."
	component="ThemeScope"
	features={[
		'Same radius steps as the theme, or a number',
		'Density for every component that sets none',
		'Menus, dialogs and windows follow their scope',
		'Scopes nest, each keeping what it does not set',
		'Written by the server, without a flash'
	]}
>
	<ComponentCard
		{controls}
		description="The form keeps the look of the page. The invoices, their menu and their dialog have their own."
		class="mx-auto max-w-3xl"
		code={`<TextInput label="Company" />
<Select label="Country" items={countries} />

<ThemeScope radius="${controls.value.radius}" density="${controls.value.density}">
	<Card title="Invoices">
		<DataTable items={invoices} {columns} getRowId={(row) => row.id} />
		<PopupMenu trigger={{ content: 'Actions' }} menu={actions} />
	</Card>
</ThemeScope>`}
	>
		<Stack gap="xl" class="w-full">
			<Grid columns={{ xs: 1, md: 2 }} gap="md">
				<TextInput label="Company" value="Atelier Martin" />
				<Select label="Country" items={countries} value="fr" />
			</Grid>
			<ThemeScope
				radius={controls.value.radius as ThemeRadius}
				density={controls.value.density as Density}
			>
				{@render invoiceCard()}
			</ThemeScope>
		</Stack>
	</ComponentCard>

	{#snippet examples()}
		<ComponentCard
			title="Side by side"
			description="The same card in three scopes of one page. A chip stays a pill in all of them."
			class="mx-auto max-w-5xl"
			code={`<ThemeScope radius="none" density="compact">…</ThemeScope>
<ThemeScope>…</ThemeScope>
<ThemeScope radius="round" density="comfortable">…</ThemeScope>`}
		>
			<Grid columns={{ xs: 1, md: 3 }} gap="lg" class="w-full items-start">
				{#each [{ name: 'Square, compact', radius: 'none', density: 'compact' }, { name: 'As the page', radius: undefined, density: undefined }, { name: 'Round, comfortable', radius: 'round', density: 'comfortable' }] as const as scope (scope.name)}
					<ThemeScope radius={scope.radius} density={scope.density}>
						<Card title={scope.name} description="Billed every month.">
							<Stack gap="md">
								<div><Chip color="success" variant="soft">Active</Chip></div>
								<TextInput label="Seats" value="12" />
							</Stack>
							{#snippet footer()}
								<Button color="primary">Update</Button>
								<Button variant="outline">Cancel</Button>
							{/snippet}
						</Card>
					</ThemeScope>
				{/each}
			</Grid>
		</ComponentCard>

		<ComponentCard
			title="A scope in a scope"
			description="The inner one sets its density only and keeps the corners around it."
			class="mx-auto max-w-2xl"
			code={`<ThemeScope radius="round" density="comfortable">
	<Card title="Offer">…</Card>
	<ThemeScope density="compact">
		<Card title="Terms">…</Card>
	</ThemeScope>
</ThemeScope>`}
		>
			<ThemeScope radius="round" density="comfortable" class="w-full">
				<Stack gap="lg">
					<Card title="Offer" description="Round and comfortable.">
						<TextInput label="Code" placeholder="WINTER" />
					</Card>
					<ThemeScope density="compact">
						<Card title="Terms" description="As round, and tighter.">
							<TextInput label="Reference" placeholder="A-204" />
						</Card>
					</ThemeScope>
				</Stack>
			</ThemeScope>
		</ComponentCard>
	{/snippet}
</DocPage>
