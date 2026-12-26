# Common mistakes

What people and agents write out of habit, from shadcn-svelte, Bits UI, React or Svelte 4, and
what entasis expects instead. Read the first two tables before writing a screen, and run the
[final check](#the-final-check) on your changes before you call it done.

## Contents

- [Components with another name](#components-with-another-name)
- [Props and values with another name](#props-and-values-with-another-name)
- [Markup where data goes](#markup-where-data-goes)
- [Colors and classes](#colors-and-classes)
- [It compiles, and it is still wrong](#it-compiles-and-it-is-still-wrong)
- [The final check](#the-final-check)

## Components with another name

| You look for                            | In entasis                                                                              |
| --------------------------------------- | --------------------------------------------------------------------------------------- |
| `Input`, `InputGroup`                   | `TextInput` (`entasis/text-input`), with `prefix` / `suffix`                            |
| `Textarea`                              | `TextArea` (`entasis/text-area`)                                                        |
| `Label`, `FormMessage`                  | The control's own `label`, `description` and `error` props                              |
| `RadioGroup`                            | `RadioInput` (`entasis/radio-input`)                                                    |
| Several `Checkbox` for one list         | `CheckboxesInput` (`entasis/checkboxes-input`)                                          |
| `InputOTP`                              | `PinInput` (`entasis/pin-input`)                                                        |
| `DatePicker` (Popover + Calendar)       | `DateInput` (`entasis/date-input`), `DateSelector` (`entasis/date-selector`)            |
| `Badge`, `Tag`                          | `Chip` (`entasis/chip`)                                                                 |
| `Sheet`, `Drawer`                       | `Dialog` with `type="drawerRight"`, `"drawerLeft"`, `"drawerBottom"` or `"drawerTop"`   |
| `AlertDialog`, `window.confirm()`       | `await confirmation({ … })` (`entasis/confirmation`)                                    |
| `window.prompt()`, a small modal form   | `await ask({ … })` (`entasis/ask`)                                                      |
| `DropdownMenu`                          | `PopupMenu` (`entasis/popup-menu`); right click is `ContextMenu`                        |
| `Toggle`, `ToggleGroup`                 | `ToggleButton`, `ToggleButtonGroup`; one choice always on is `SegmentedControl`         |
| `Sonner`, `Toaster`                     | `toast` (`entasis/toast`); `<Theme>` already hosts the toasts                           |
| `Typography`, a styled `<h2>`           | `Heading` (`entasis/heading`)                                                           |
| `Breadcrumb`                            | `Breadcrumbs` (`entasis/breadcrumbs`)                                                   |
| `Table` + TanStack Table                | `DataTable` (`entasis/data-table`): sorting, filters, search and pages are built in     |
| "Nothing here yet" in a centred `div`   | `Empty` (`entasis/empty`)                                                               |
| A document icon picked per file type    | `FileFormat` (`entasis/file-format`)                                                    |
| `lucide-svelte`, an inline `<svg>` icon | `entasis/icons/<name>`, one snippet per icon, with Phosphor names in camel case (below) |

Icon names that differ from Lucide's: search is `magnifyingGlass`, settings is `gear`, chevron
down is `caretDown`, more is `dotsThree`, close is `x`, edit is `pencilSimple`, delete is `trash`,
log out is `signOut`, external link is `arrowSquareOut`, filter is `funnel`, home is `house`.

## Props and values with another name

| You write                                     | entasis takes                                                                      |
| --------------------------------------------- | ---------------------------------------------------------------------------------- |
| `size="sm"`, `"md"`, `"lg"`, `"default"`      | `size="small"`, `"normal"`, `"large"`                                              |
| `size="icon"`                                 | `squared`, and `label` for the name (a Button with only a `prefix` squares itself) |
| `variant="destructive"`                       | `color="danger"`                                                                   |
| `variant="default"`, `"primary"`              | `variant="solid"` with `color="primary"`                                           |
| `variant="secondary"`                         | `variant="soft"` or `"outline"`                                                    |
| `density="small"`, `"large"`                  | `density="compact"`, `"comfortable"`                                               |
| `gap={4}`, `gap="4"`                          | `gap="md"` (`none`, `xs`, `sm`, `md`, `lg`, `xl`)                                  |
| `bind:checked`, `onCheckedChange`             | `bind:value`, `onValueChange` (Checkbox and Switch hold a boolean `value`)         |
| `bind:pressed`, `onPressedChange`             | `bind:value`, `onValueChange` on ToggleButton                                      |
| `onChange`, `on:change`                       | `onValueChange`                                                                    |
| `onClick`, `on:click`                         | `onclick`                                                                          |
| `readonly`                                    | `readOnly`                                                                         |
| `aria-label="Close"` on a component           | `label="Close"`                                                                    |
| `className`                                   | `class`                                                                            |
| `toast('Saved')`, `toast.error('Failed')`     | `toast.success({ title: 'Saved' })`, `toast.danger({ title: 'Failed' })`           |
| `<SelectItem value="a">A</SelectItem>`        | `items={[{ value: 'a', label: 'A' }]}`                                             |
| `asChild`, `child` or `builders` on a trigger | `trigger={{ content: 'Open', variant: 'outline' }}`, or a `trigger` snippet        |

## Markup where data goes

A component that shows a list takes the list. There is no `TabsTrigger`, `SelectItem`,
`DropdownMenuItem`, `CardHeader` or `DialogFooter` to import, and nothing to assemble:

```svelte
<script lang="ts">
	import { Card } from 'entasis/card';
	import { Dialog } from 'entasis/dialog';
	import { trashIcon } from 'entasis/icons/trash';
	import { pencilSimpleIcon } from 'entasis/icons/pencilSimple';
	import { PopupMenu } from 'entasis/popup-menu';
	import { Select } from 'entasis/select';
	import { Tooltip } from 'entasis/tooltip';

	let plan = $state('team');
	let renaming = $state(false);
</script>

<Card title="Plan" description="Billed every month.">
	<Select
		label="Plan"
		bind:value={plan}
		items={[
			{ value: 'solo', label: 'Solo' },
			{ value: 'team', label: 'Team' }
		]}
	/>
</Card>

<PopupMenu
	trigger={{ content: 'Actions', variant: 'outline' }}
	menu={{
		items: [
			{
				type: 'option',
				title: 'Rename',
				prefix: pencilSimpleIcon,
				onclick: () => (renaming = true)
			},
			{ type: 'separator' },
			{ type: 'option', title: 'Delete', prefix: trashIcon, color: 'danger' }
		]
	}}
/>

<Dialog bind:open={renaming} title="Rename" trigger={{ content: 'Rename' }}>…</Dialog>

<Tooltip content="Copies the link" trigger={{ content: 'Copy', variant: 'ghost' }} />
```

## Colors and classes

The shadcn token names do not exist here. A class built on one paints nothing, and no tool says so.

| You write                               | In entasis                                                      |
| --------------------------------------- | --------------------------------------------------------------- |
| `bg-background`                         | `bg-surface`                                                    |
| `bg-card`, `bg-popover`                 | `bg-surface-raised`, `bg-surface-floating`                      |
| `bg-muted`                              | `bg-surface-recessed`                                           |
| `text-foreground`                       | `text-neutral`                                                  |
| `text-muted-foreground`                 | `text-neutral/70`                                               |
| `border-border`, `border-input`         | `border-neutral-muted`                                          |
| `text-destructive`                      | `text-danger-readable`                                          |
| `text-primary` on a page                | `text-primary-readable`, corrected for contrast on every theme  |
| `bg-primary text-primary-foreground`    | `bg-primary text-primary-contrast`                              |
| `hover:bg-accent`, `hover:bg-muted`     | `state-layer`, which tints hover and press on any surface       |
| `bg-white dark:bg-zinc-900`             | One token, `bg-surface`: each theme gives it its own value      |
| `text-gray-500`, `bg-[#f5f5f5]`         | A token from this table                                         |
| `` `bg-${color}` ``                     | Whole class names in a map: Tailwind only sees complete strings |
| `space-y-4`, `mb-4` between components  | `<Stack gap="md">`                                              |
| `rounded-2xl` on a card, `h-10` buttons | Nothing: radius and heights come from the theme and from `size` |

`dark:` follows the operating system, not the theme the person picked in your app, so a page that
uses it can end up half light, half dark.

## It compiles, and it is still wrong

- **An overlay inside `{#if open}`.** The block removes the Dialog before it can leave: no exit
  animation, and `onAfterClose` never runs. Keep it mounted and use `bind:open`.
- **A Card inside a Card, or a border around a component that has one.** Group with a Stack and a
  Heading; use one surface per level.
- **Two primary buttons side by side.** One per view: the others take `variant="outline"` or
  `"ghost"`, and the one that destroys takes `color="danger"`.
- **A `saving` state held by hand for a Button.** Return the promise from `onclick`: the button loads
  until it settles. A value passed to `loading`, `false` included, turns that off.
- **A loading toast without `duration: false`.** It leaves after four seconds while the work goes
  on. Keep the handle and `remove()` it, or use `toast.promise`.
- **A control placed in a Form as `type: 'custom'`.** It shows and is never submitted. An entry
  that holds a value is `type: 'field'`.
- **`disabled` on a value that must be sent.** Disabled fields are left out of the submitted value;
  use `readOnly`.
- **A DataTable in a parent without a height.** Pass `height`, give the parent one, or
  `virtualize={false}` for a table that follows its content.
- **Reading `open` inside `onOpenChange`.** It still holds the previous state there: use the first
  argument.
- **`bind:api` read while rendering.** It is set in the browser only: read it in a handler or an
  effect.
- **`orientation={{ md: 'horizontal' }}` expected to follow the window.** On Stack and Grid it
  follows the width of the container.
- **An icon-only Button without `label`.** Nothing is announced to a screen reader, and an agent
  cannot find it.

## The final check

Run this from the project's root, in the shell, before the last step of
[When you're done](../SKILL.md#when-youre-done). It reads only the files you changed or added.
Every line it prints is something to fix, or to be able to explain: a native `<input type="hidden">`
is fine, a native `<select>` is not.

```bash
changed() {
  git diff --relative --name-only -z --diff-filter=d HEAD -- '*.svelte' '*.ts' '*.css'
  git ls-files -z --others --exclude-standard -- '*.svelte' '*.ts' '*.css'
}
look() { echo "== $1"; changed | xargs -0 grep -nE "$2" /dev/null; }

look 'Imports that are not public entrypoints' "from ['\"](entasis|entasis/dist/[^'\"]*|bits-ui|lucide-svelte|@lucide/svelte|svelte-sonner|[^'\"]*components/ui[^'\"]*)['\"]"
look 'Native controls and hand-made roles' '<(button|input|select|textarea|dialog)([ >]|$)|role="(dialog|menu|listbox|combobox|tablist|switch)"'
look 'Sizes and variants from another library' '(size|density)="(xs|sm|md|lg|xl|icon|default)"|density="(small|large)"|variant="(default|destructive|primary|secondary)"'
look 'React and Svelte 4 names' ' on:[a-z]+|onChange=|onClick=|className=|asChild|bind:checked|onCheckedChange|<slot[ />]|export let '
look 'Hand-written ARIA on a component' '<[A-Z][A-Za-z]*[^>]* aria-[a-z]+='
look 'Colors that are not tokens' '[ :"`](bg|text|border|ring|fill|stroke|from|to|divide)-(white|black|(slate|gray|zinc|stone|red|orange|amber|yellow|green|emerald|blue|indigo|violet|purple|pink|rose)-[0-9]+|\[#|(muted|card|popover|accent|primary|secondary)-foreground|foreground|background|muted|card|popover|accent|destructive|input|border)([^a-z-]|$)|[ "`]dark:'
look 'Bound state without a starting value' '\$state(<[^>]*>)?\(\)'
look 'Lists keyed by index' '\{#each .*\((i|idx|index)\)\}'
```

Then look at the screen itself, which no search does for you:

1. **Light and dark**, in each theme the app ships.
2. **Narrow**, at 375 px: nothing scrolls sideways, every action is still reachable.
3. **Keyboard only**: Tab reaches every control in order, the focus ring shows, Escape closes what
   opened and gives the focus back.
4. **The four states** of anything loaded: loading, empty, failed, and full with long names.
5. **One obvious action** per view, and every destructive one asks first or can be undone.
