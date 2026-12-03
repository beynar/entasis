<script lang="ts">
	// Lab page: the same composition as the Polaris web-components specimen, built with Entasis,
	// so a brand preset can be compared side by side with the real library. Not linked anywhere.
	import { Alert } from 'entasis/alert';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { Checkbox } from 'entasis/checkbox';
	import { Chip } from 'entasis/chip';
	import { Select } from 'entasis/select';
	import { Stack } from 'entasis/stack';
	import { Switch } from 'entasis/switch';
	import { Table } from 'entasis/table';
	import { TextInput } from 'entasis/text-input';

	let title = $state('Hello');
	let choice = $state('a');
	let checked = $state(true);
	let on = $state(false);
</script>

<div class="bg-surface-canvas text-neutral min-h-screen">
	<Stack gap="lg" class="py-lg mx-auto w-full max-w-[966px] px-0">
		<h1 class="text-xl font-semibold">Products</h1>
		<Card title="Card">
			<Stack gap="lg">
				<p class="text-sm">Body text secondary</p>
				<div class="gap-sm flex flex-wrap items-center">
					<Button>Primary</Button>
					<Button variant="outline">Secondary</Button>
					<Button variant="ghost">Tertiary</Button>
					<Button color="danger">Delete</Button>
					<Button variant="outline" size="large">Large</Button>
				</div>
				<TextInput label="Title" bind:value={title} />
				<Select label="Sel" bind:value={choice} items={[{ value: 'a', label: 'A' }]} />
				<Checkbox label="Check" bind:value={checked} />
				<Switch label="sw" bind:value={on} />
				<div class="gap-sm flex flex-wrap items-center">
					<Chip color="success" variant="soft">Active</Chip>
					<Chip color="neutral" variant="soft">Draft</Chip>
					<Chip color="danger" variant="soft">Err</Chip>
				</div>
				<Alert color="info" variant="soft" title="Info" description="Banner" />
			</Stack>
		</Card>
		<div class="flex items-center justify-between">
			<h2 class="text-xl font-semibold">Orders</h2>
			<Button>Create</Button>
		</div>
		<Card>
			<Table
				header={{ order: 'Order', status: 'Status' }}
				items={[
					{ cells: { order: '#1001', status: 'Pending' } },
					{ cells: { order: '#1002', status: 'Paid' } }
				]}
			/>
		</Card>
	</Stack>
</div>
