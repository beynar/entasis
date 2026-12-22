export const transferListDescription = `
# TransferList

Assign items between two searchable lists by dragging, using the transfer buttons or pressing Enter.

## Usage

\`\`\`svelte
<script lang="ts">
  import { TransferList } from 'entasis/transfer-list';
  const people = [
    { value: 'ana', label: 'Ana', description: 'Design' },
    { value: 'ben', label: 'Ben', description: 'Engineering' }
  ];
  let members = $state(['ana']);
</script>

<TransferList label="Reviewers" name="reviewers" items={people} bind:value={members} />
\`\`\`

## Props

- items contain a unique string value, label and optional description, keywords and disabled flag. An item snippet receives the original row. Keep its content non-interactive.
- value contains the assigned ids. defaultValue initializes the assignment. onValueChange receives one array per transfer. A check only marks a row for the next transfer. Both panes follow the order of items.
- sourceLabel and targetLabel name the two panes. variant is 'outline' or 'soft'. searchable and draggable both default to true. A positive pageSize paginates each side independently. Searching covers the full pane. Check all affects just the visible rows. Selections survive searches and page changes.
- Space checks the focused row. Enter or the arrow toward the other list transfers it along with the other checked rows on that side. Drag a checked row to move the group. On touch screens use the grip. Escape cancels a drag. Reduced motion skips the animated transfer.
- Standard field props include label, name, form, required, errors, messages, disabled and readOnly. Native forms submit one entry per enabled assigned item. Disabled items stay fixed and are omitted from native form submission. A readOnly list remains focusable and submittable.
- size accepts 'small', 'normal' and 'large'. density follows theme spacing unless set to 'compact', 'normal' or 'comfortable'. color accepts a semantic role and inherits the default theme color. Pass theme to style individual parts and i18n to override the active locale.

## Styling hooks

The typed maps transferListDataAttributes and transferListCssVariables document the styling hooks. Rows and panes expose data-side, data-disabled, data-readonly, data-selected, data-highlighted and data-dragging. Set --transfer-list-height on an ancestor to change the height of both scrollports.
`;
