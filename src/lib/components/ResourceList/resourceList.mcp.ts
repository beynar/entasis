export const resourceListDescription = `
# ResourceList

Group interactive records into optional collapsible sections with single or multi-row selection, keyboard navigation, bulk actions, and row action menus — ideal for team directories, inboxes, member lists, and master-detail panels without the weight of a full DataTable.

## Usage

\`\`\`svelte
<script lang="ts">
	import { ResourceList } from 'entasis/resource-list';

	let selected = $state<string[]>(['mina']);
</script>

<ResourceList
	label="Design team"
	selectionMode="multiple"
	bind:value={selected}
	sections={[
		{
			id: 'design',
			label: 'Design',
			items: [
				{
					id: 'jules',
					label: 'Jules Allen',
					description: 'Lead',
					status: { color: 'success', label: 'Available' }
				},
				{
					id: 'mina',
					label: 'Mina Kim',
					description: 'Designer',
					status: { color: 'success', label: 'Available' }
				},
				{
					id: 'sam',
					label: 'Sam Rivera',
					description: 'Designer',
					status: { color: 'warning', label: 'Away' }
				}
			]
		}
	]}
/>
\`\`\`

## Props

- \`items\` renders a flat list of records; \`sections\` renders named groups (\`{ id, label, description?, count?, collapsible?, defaultOpen?, items, actions? }\`) and takes precedence over \`items\`. Every item requires a stable \`id\` and \`label\`.
- \`selectionMode\` is \`'none'\` (default), \`'single'\`, or \`'multiple'\`. Bind \`value\` (selected item IDs array), pass \`defaultValue\` for uncontrolled initial selection, and listen to \`onValueChange\`.
- \`multiple\` mode supports Shift+Click and Shift+Arrow range selection across open sections, Cmd/Ctrl+A to select all visible enabled items, section header checkboxes with indeterminate state, and a bulk selection bar driven by \`bulkActions\` or a custom \`bulkBar\` snippet.
- \`activeId\` highlights the currently inspected record (\`aria-current="true"\`, \`data-active\`). \`onActivate\` fires on row click or Enter without firing when clicking checkboxes, row action menus (\`⋯\`), or nested controls. Safe \`href\` links render as anchors while refusing unsafe URL schemes (such as \`javascript:\`, \`vbscript:\`, and HTML/SVG \`data:\` URLs).
- \`size\` (\`'small' | 'normal' | 'large'\`), \`density\` (\`'compact' | 'normal' | 'comfortable'\`, inherits \`Theme.defaultDensity\`), \`color\` (inherits \`Theme.defaultColor\`), \`variant\` (\`'plain' | 'surface' | 'bordered'\`), \`dividers\`, \`showSectionCounts\`, \`disabled\`, \`loading\`, and \`loadingRows\`.
- Snippets: \`item\`, \`leading\`, \`trailing\`, \`sectionHeader\`, \`bulkBar\`, and \`empty\`.
- \`label\` sets the accessible name of the grid. \`i18n\` overrides localized labels and live announcements. \`tool\` configures WebMCP exposure under \`<Theme webmcp>\`.

## Keyboard & Accessibility

- Single roving tab stop (\`role="grid"\` / \`role="rowgroup"\` / \`role="row"\` / \`role="gridcell"\`) surviving insertions, removals, reorders, and section collapses (Law 7).
- \`ArrowUp\` / \`ArrowDown\` / \`Home\` / \`End\` and typeahead move focus across section headers (including collapsed, empty, or all-disabled sections) and visible enabled rows; \`Space\` toggles selection; \`Enter\` activates; \`Shift+Arrow\` extends range selection; \`Cmd/Ctrl+A\` selects all visible enabled rows.
- \`ArrowRight\` (LTR) / \`ArrowLeft\` (RTL) enters a row's trailing action controls (\`⋯\`) or moves across section header controls; the opposite arrow enters section header controls from a row or returns focus to the row; \`Escape\` returns to the row.

## Styling Hooks

Exported as \`resourceListDataAttributes\` and \`resourceListCssVariables\`:
- \`data-color\`, \`data-size\`, \`data-density\`, \`data-variant\`, \`data-selection-mode\`, \`data-modality\`, \`data-loading\`, \`data-disabled\` on the root.
- \`data-section\`, \`data-collapsed\`, \`data-indeterminate\` on sections; \`data-open\`, \`data-closed\`, \`data-entering\`, \`data-exiting\` on section items panels.
- \`data-row-id\`, \`data-selected\`, \`data-highlighted\`, \`data-active\`, \`data-disabled\` on rows and options.
`;
