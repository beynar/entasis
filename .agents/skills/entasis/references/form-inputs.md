# Entasis Form Inputs Reference

All form inputs extend the **Field** component, inheriting: `label`, `description`, `error`, `required`, `disabled`, `readOnly`, `messages`, `size` (`'small' | 'normal' | 'large'`), `density`, `prefix`, `suffix`, `class`, `theme`. Do not repeat these in each component usage.

**Field validation (every input):**

- `onValidate: (value) => FieldValidatorResult` -- return a message, a list of messages or `true` to mark the value invalid, and `false`/`null`/`undefined` to accept it. It may return a **promise**: while it is pending the field is neither valid nor invalid (`field.validating` is `true`), submit waits for it, a result for an older value is dropped, and a rejected promise marks the field invalid with the generic message.
- `validationMode: 'submit' | 'blur' | 'change'` -- when the field validates by itself. `'submit'` (default) waits for the first submit attempt, then re-validates each edit; a field that shows an error always re-validates as it is edited. Overrides the Form's `validationMode`.
- `validationDebounce: number` -- milliseconds an edit waits before the validation it triggers, so an async `onValidate` is not called on every keystroke. Submit and blur validate at once.
- `disabled` fields skip validation and are left out of Form values (as in a native form); `readOnly` fields stay focusable, validate and submit, but refuse edits.
- **FieldState** (the `snippet` argument of a Form `type: 'field'` entry, and what custom controls compose): `value`, `setValue(value)` for accepted edits (refused while disabled or read-only), `validate()` (synchronous), `validateAsync()` (waits for a pending async validator), `settle()` (resolves once no async validation is pending), `validating`, `isValid`, `dirty`, `touched`, `reset(value?)`, `focusControl()`.

Import pattern: `import { ComponentName } from 'entasis/kebab-case-name'`
Global theme setter: `import { setComponentNameTheme } from 'entasis/kebab-case-name'` (shape: `{ slot: { base, variantName: { value: classes } } }`, see theming.md)

---

## Table of Contents

- [TextInput](#textinput)
- [TextArea](#textarea)
- [NumberInput](#numberinput)
- [RatingInput](#ratinginput)
- [PasswordInput](#passwordinput)
- [PhoneInput](#phoneinput)
- [DateInput](#dateinput)
- [TimeInput](#timeinput)
- [ColorInput](#colorinput)
- [ColorPicker](#colorpicker)
- [Select](#select)
- [Combobox](#combobox)
- [Autocomplete](#autocomplete)
- [TagsInput](#tagsinput)
- [KeyValueInput](#keyvalueinput)
- [JsonEditor](#jsoneditor)
- [Switch](#switch)
- [RadioInput](#radioinput)
- [CheckboxesInput](#checkboxesinput)
- [FileInput](#fileinput)
- [UploadList](#uploadlist)
- [Calendar](#calendar)
- [MiniCalendar](#minicalendar)
- [Form](#form)
- [MultiStepForm](#multistepform)

---

## TextInput

`import { TextInput } from 'entasis/text-input'`

**Unique props:** `type` (`'text' | 'email' | 'url'`, default `'text'`), `value: string` (bindable), `placeholder`

Auto-validates email/url formats. Supports `prefix` and `suffix` snippets.

**Theme parts:** `input`, `inputContainer` (variants: `size`, `disabled`)

```svelte
<script>
	import { TextInput } from 'entasis/text-input';

	let email = $state('');
</script>

<TextInput type="email" label="Email" placeholder="you@example.com" bind:value={email} required />
```

---

## TextArea

`import { TextArea } from 'entasis/text-area'`

**Unique props:** `value: string` (bindable), `placeholder`, `rows: number` (default 3), `maxLength: number`, `textareaAttrs` (extra native `<textarea>` attributes), `onPressEnter: (payload) => void`

When `maxLength` is set, a character counter is auto-displayed.

**Theme parts:** `input`, `inputContainer` (variants: `size`, `disabled`)

```svelte
<script>
	import { TextArea } from 'entasis/text-area';

	let bio = $state('');
</script>

<TextArea label="Bio" bind:value={bio} rows={4} maxLength={500} />
```

---

## NumberInput

`import { NumberInput } from 'entasis/number-input'`

**Unique props:** `value: number | null` (bindable), `min`, `max`, `step` (default 1), `largeStep` (default 10 x step), `smallStep` (default step / 10), `snapOnStep`, `wheelStep` (opt in; the wheel never steps otherwise), `showControls: boolean` (default true), `format` (`Intl.NumberFormatOptions`: currency, percent, unit, fraction digits), `locale` (default: the i18n locale), `onValueCommit({ value, reason })`, `inputAttrs`, `placeholder`, `readOnly`

A text input with `role="spinbutton"` that parses and formats by locale (`1 234,5` in `fr`, Arabic-Indic digits in any locale); `name` is posted by a hidden input as the plain number. Keyboard: ArrowUp/Down (step), Shift+Arrow and PageUp/Down (largeStep), Alt+Arrow (smallStep), Home/End (min/max). The +/- buttons repeat while held, keep focus in the input and are out of the tab order. Supports `prefix`/`suffix` for units.

**Theme parts:** `input`, `inputContainer` (variants: `size`, `disabled`)

```svelte
<script>
	import { NumberInput } from 'entasis/number-input';

	let price = $state(0);
</script>

<NumberInput label="Price" bind:value={price} min={0} step={0.01}>
	{#snippet prefix()}<span>$</span>{/snippet}
</NumberInput>
```

---

## RatingInput

`import { RatingInput } from 'entasis/rating-input'`

**Unique props:** `value: number | null` (bindable, default `null`), `max: number` (default 5, the star count and maximum value), `halfSteps: boolean` (default false, snaps to 0.5 increments), `readOnly: boolean` (default false; `readonly` is a deprecated alias kept for one minor), `clearable: boolean` (default true, click the current value to clear), `dir` (`'ltr' | 'rtl'`, inherits ambient direction when omitted), `color` (default `'warning'`, the gold star fill), `star` (snippet, custom icon -- see Rating in display.md)

Builds on the `Rating` display component (display.md) -- same star rendering and theme. `role="slider"`: ArrowRight/Up increase, ArrowLeft/Down decrease by the step (0.5 if `halfSteps`, else 1), Home clears, End sets `max`. In RTL the stars render and fill right-to-left, but the numeric value never flips (Right always increases).

**Theme parts:** shared with Rating -- `container`, `star`, `starBase`, `starFill` (variants: `size`, `color`, `disabled`, `interactive`); `setRatingTheme` themes both.

```svelte
<script>
	import { RatingInput } from 'entasis/rating-input';

	let rating = $state(null);
</script>

<RatingInput label="Rating" bind:value={rating} halfSteps max={5} />
```

---

## PasswordInput

`import { PasswordInput } from 'entasis/password-input'`

**Unique props:** `value: string` (bindable), `placeholder`, `autocomplete` (`'current-password' | 'new-password' | 'off'`), `minLength` (default 6, none for `current-password`), `strength` (`boolean | (password) => 'weak' | 'fair' | 'good' | 'strong' | undefined`), `inputAttrs`

Extends TextInput. Built-in visibility toggle (eye icon). Only `prefix` slot (suffix is the toggle). Password managers are not blocked: set `autocomplete="current-password"` on sign-in forms and `autocomplete="new-password"` on sign-up forms. A non-empty value shorter than `minLength` fails validation with the catalog's `passwordTooShort` message. On sign-up forms add `strength` for a meter under the field; it informs and never refuses, so refuse in `onValidate` with `getPasswordStrength` if you must.

**Theme parts:** `input`, `inputContainer` (same as TextInput)

```svelte
<script>
	import { PasswordInput } from 'entasis/password-input';
	import { lockIcon } from 'entasis/icons/lock';

	let password = $state('');
</script>

<PasswordInput label="Password" autocomplete="current-password" bind:value={password} required>
	{#snippet prefix()}{@render lockIcon()}{/snippet}
</PasswordInput>
```

---

## PhoneInput

`import { PhoneInput } from 'entasis/phone-input'`

**Unique props:** `value: string` (bindable), `country: string` (bindable ISO code, default `'fr'`), `strict: boolean`, `searchPlaceholder`, `placeholder`

Built-in country code selector with flags, auto-formatting per country. intl-tel-input is loaded from a CDN at runtime and never bundled.

**Theme parts:** `input`, `inputContainer` (variants: `size`, `disabled`)

```svelte
<script>
	import { PhoneInput } from 'entasis/phone-input';

	let phone = $state('');
</script>

<PhoneInput label="Phone" bind:value={phone} country="gb" required />
```

---

## DateInput

`import { DateInput } from 'entasis/date-input'`

**Unique props:** `value: Date | null` (bindable), `type` (`'date' | 'datetime'`, default `'date'`), `minDate`, `maxDate: Date`, `disabledDates: (Date | [Date, Date])[]`, `placeholder`, `format` (`'dd/mm/yyyy' | 'mm/dd/yyyy' | 'yyyy/mm/dd' | 'mm/yyyy' | 'yyyy/mm' | 'mm/yy' | 'yyyy'`), `locale`, `separator`, `presets`, `calendarView` (`'single' | 'double'`), `closeOnSelect`, `mobileSheet`

Opens a calendar picker.

**Theme parts:** `input`, `inputContainer` (variants: `size`, `disabled`)

```svelte
<script>
	import { DateInput } from 'entasis/date-input';

	let date = $state(null);
</script>

<DateInput type="datetime" label="Appointment" bind:value={date} minDate={new Date()} />
```

---

## TimeInput

`import { TimeInput } from 'entasis/time-input'`

**Unique props:** `value: number` (bindable, time as numeric value), `placeholder`, `as` (`'minuteSinceMidnight'` | `'secondSinceMidnight'` | `'millisecondSinceMidnight'`), `format` (MaskitoTimeParams mode), `maxValues`, `minValues`

**Theme parts:** `input`, `inputContainer` (variants: `size`, `disabled`)

```svelte
<script>
	import { TimeInput } from 'entasis/time-input';

	let time = $state(null);
</script>

<TimeInput label="Start Time" bind:value={time} />
```

---

## ColorInput

`import { ColorInput } from 'entasis/color-input'`

**Unique props:** `value: string | null` (bindable, canonical hex `#rrggbb` / `#rrggbbaa`; accepts any parseable CSS color as typed input and normalizes to hex), `format` (`'hex' | 'rgb' | 'hsl'`, default `'hex'`, bindable -- the input's text representation; the value stays hex), `placeholder`, `i18n: Partial<Messages>` (also forwarded to the picker)

Shows a color swatch and text input inside the shared Field frame; the swatch (or focusing the input) opens a full `ColorPicker` (see below) in a Popover. Typing any parseable CSS color commits it; clearing the input sets `null`; the popover stays open while picking (continuous) and closes on click-outside or Escape. The swatch renders the color over a checkerboard so alpha < 1 reads through, and is a neutral square when the value is `null`. Form type: `'color'` (value is a hex string). Global setter: `setColorInputTheme`.

**Theme parts:** `input`, `inputContainer` (variants: `size`, `disabled`), `popover`, `swatch` (variants: `size`, `empty`). Field theme parts (`label`, `error`, ...) are accepted on the same `theme` prop.

```svelte
<script>
	import { ColorInput } from 'entasis/color-input';

	let color = $state('#5f62ef');
</script>

<ColorInput label="Brand color" bind:value={color} />
<ColorInput label="Overlay" value="#00000080" format="rgb" />
```

---

## ColorPicker

`import { ColorPicker } from 'entasis/color-picker'`

Standalone color picker panel (not Field-based) -- a saturation/brightness square, hue and alpha sliders, an eyedropper, and a format-aware text input. Used inside `ColorInput` or standalone.

**Unique props:**

- `value: string` (bindable, default `'#000000'`) -- canonical hex output (`#rrggbb`, or `#rrggbbaa` when alpha < 1); accepts any parseable CSS color as input
- `format` (`'hex' | 'rgb' | 'hsl'`, default `'hex'`, bindable) -- the input's text representation only; the bound value stays hex
- `size` (`'small' | 'normal' | 'large'`), `disabled`
- `onValueChange: (value: string) => void` -- fires on every committed change, including continuously while dragging (receives hex)
- `i18n: Partial<Messages>`

The square and both sliders support click-to-jump and pointer drag; the area thumb and slider thumbs are focusable `role="slider"` controls (arrows adjust, Shift for a larger step, Home/End to min/max). The eyedropper uses `window.EyeDropper` and hides where unsupported (SSR-safe). Hue and saturation are preserved internally, so dragging a color to black/white never loses the chosen hue. Global setter: `setColorPickerTheme`.

**Theme parts:** `root`, `area`, `areaSaturation`, `areaValue`, `areaThumb`, `controls`, `eyedropperButton`, `sliders`, `hueTrack`, `alphaTrack`, `alphaGradient`, `sliderThumb`, `inputs`, `select`, `input`, `alphaField`, `alphaInput`, `alphaSuffix` (each with a `size` variant).

```svelte
<script>
	import { ColorPicker } from 'entasis/color-picker';

	let color = $state('#5f62ef');
</script>

<ColorPicker bind:value={color} />
<ColorPicker value="#22c55e80" format="rgb" size="large" />
```

---

## Select

`import { Select } from 'entasis/select'`

**Unique props:** `value: string | null` (bindable), `defaultValue`, `onValueChange`, `items: Array<{ value: string, label: string, disabled? } | { label?, items: SelectOption[] }>` (flat options or labelled groups), `placeholder`, `separators: boolean`, `alignItemWithTrigger: boolean` (default `true`)

- `multiple: boolean` -- `value` is a `string[]` in item order, the list stays open while options toggle, and `formatValue: (options) => string` sets the trigger text (default `Apple, Banana +2`)
- `clearable: boolean` -- a clear button sets `null` (or `[]`) and returns focus to the trigger
- `open` (bindable) / `defaultOpen` / `onOpenChange(open, details)`, `onAfterOpen`, `onAfterClose`
- `autocomplete` (an autofill token such as `country`; a hidden input the browser fills selects the matching option), `id` (for an external `<label for>`), `triggerAttrs`, `readOnly`

A custom select-only combobox (not a native `<select>`) with keyboard navigation and type-ahead.
A named Select submits through hidden inputs beside its Field (one per value when `multiple`);
a disabled one submits nothing, a read-only one still submits.
Like a native select, it opens over the trigger with the selected option (or the first, when
nothing is selected) on the value and its text lined up with the value's; a list taller than the
viewport is capped and pre-scrolled to keep the option there, and page scrolling is blocked while
it is open. `alignItemWithTrigger={false}` opens a dropdown below the trigger instead, and a
touch open always does, leaving page scroll alone. Clicking the label focuses the trigger without
opening the list.

**Theme parts:** `input`, `inputContainer` (variants: `size`, `disabled`)

```svelte
<script>
	import { Select } from 'entasis/select';

	let country = $state('');
</script>

<Select
	label="Country"
	bind:value={country}
	placeholder="Choose..."
	items={[
		{ value: 'us', label: 'United States' },
		{ value: 'uk', label: 'United Kingdom' }
	]}
/>
```

---

## Combobox

`import { Combobox } from 'entasis/combobox'`

Searchable dropdown with async support.

**Unique props:**

- `items`: `ComboboxOption[]`, `{ label?, items }` groups, or `(searchValue, { signal }) => MaybePromise<items>` (required; the signal aborts when newer text replaces the request)
- `value: string | null` (bindable), `searchValue: string` (bindable), `loading: boolean` (bindable)
- `openOnFocus` (`showAllOnFocus` is its deprecated alias), `getValueOption: (value) => MaybePromise<ComboboxOption>` (async pre-selected)
- `open` (bindable) / `defaultOpen` / `onOpenChange(open, details)`, `onAfterOpen`, `onAfterClose`
- `filter`, `limit`, `autoHighlight`, `loop`, `onHighlightChange`, `separators`, `item` snippet, `density`, `readOnly`
- `placeholder`, `loadingText`, `noOptionsText`
- `onValueChange: ({ value, option }) => void`, `onValidate`
- `prefix`: default magnifying glass, set `false` to hide
- `errors: string[] | boolean` (bindable), `focused: boolean` (bindable)

Option format: `{ value: string, label: string, description?: string }`. Static lists filter at
once, case- and accent-insensitively in the I18n locale; async sources are debounced 100ms.
Escape closes the list and keeps focus in the input, and a second Escape clears the text. A
hidden input beside the search box submits the selected value under `name`.

**Theme parts:** `input`, `inputContainer`, `loading`, `error`, `noOptions`

```svelte
<script lang="ts">
	import { Combobox, type ComboboxOption } from 'entasis/combobox';

	let val = $state<string | null>(null);
	const search = async (q?: string): Promise<ComboboxOption[]> =>
		fetch(`/api?q=${q ?? ''}`).then((r) => r.json());
</script>

<Combobox label="City" items={search} bind:value={val} />
```

---

## Autocomplete

`import { Autocomplete } from 'entasis/autocomplete'`

Free text with suggestions. The value is the text in the input (submitted natively under `name`); a suggestion is a shortcut for typing. Use Combobox when people must pick from the list.

**Unique props:**

- `items`: strings, `ComboboxOption`s, `{ label?, items }` groups, or `(query, { signal }) => MaybePromise<items>` (required; async calls are debounced 100ms and aborted by newer text)
- `value: string | null` (bindable), `defaultValue`, `onValueChange(value)`, `onSelect({ item, value, event })`
- `mode`: `'list'` (filter, default) | `'both'` (filter + inline completion) | `'inline'` (no filter + inline completion) | `'none'` (no filter, text never previewed)
- `autoHighlight`: `boolean | 'always'` (default `false`, so Enter keeps the typed text); use `true` with `mode="both"` to complete as you type
- `openOnFocus`, `open` (bindable) / `defaultOpen` / `onOpenChange(open, details)`, `shouldFilter`, `filter`, `limit`, `loop`
- `placeholder`, `emptyText`, `loadingText`, `autocomplete` (browser autofill hint, default `'off'`), `item` snippet, `inputAttrs`, `readOnly`

Inline completion previews the highlighted suggestion in the input while `value` stays the typed text: Escape restores it, blur restores it, Enter chooses the suggestion, Tab or ArrowLeft/Right/Home/End accept it as typed text.

**Theme parts:** `input`, `inputContainer`, `loading`, `error`, `noOptions`, `group`, `groupLabel`, `separator`

```svelte
<script lang="ts">
	import { Autocomplete } from 'entasis/autocomplete';

	let city = $state('');
	const search = async (query: string, { signal }: { signal: AbortSignal }) =>
		fetch(`/api/cities?q=${encodeURIComponent(query)}`, { signal }).then((r) => r.json());
</script>

<Autocomplete name="city" label="City" items={search} bind:value={city} />
```

---

## TagsInput

`import { TagsInput } from 'entasis/tags-input'`

Multi-tag input: free text, or restricted to a searchable option list (like Combobox but multi-value). Tags render as animated `Chip`s.

**Unique props:**

- `value: string[] | null` (bindable, default `null`), `searchValue: string` (bindable), `loading: boolean` (bindable)
- `items`: `ComboboxOption[]` or `(searchValue?) => MaybePromise<ComboboxOption[]>` (optional) -- when provided, behaves like Combobox (static lists filter at once, async sources are debounced 100ms; dropdown, loading/error/empty states)
- `customTags: boolean` (default `false`) -- with `items`, also allow Enter to add free text not in the list
- `maxTags: number` -- once reached, further adds are ignored
- `openOnFocus` (`showAllOnFocus` is its deprecated alias), `getValueOption: (value) => MaybePromise<ComboboxOption>` (resolve labels for initial values)
- `placeholder`, `loadingText`, `noOptionsText`
- `onValueChange: (value: string[]) => void`, `onValidate`
- `errors: string[] | boolean` (bindable), `focused: boolean` (bindable)

Option format: `{ value: string, label: string, description?: string }` (reused from Combobox). Without `items` it is a plain free-text tag input; with `items` it is restricted to the list (unless `customTags`). Duplicate tags are never added. Keyboard: Enter (add current search), Backspace on empty input (remove last tag), Arrow keys / Home / End / Enter to navigate the dropdown. Escape closes the list and keeps focus in the input; a second Escape clears the typed text. Removable tags form a toolbar with one tab stop: ArrowLeft at the start of the text steps into them, the arrows move between them, and Backspace or Delete removes the focused tag. With `customTags`, Enter adds the typed text rather than the first match.

**Theme parts:** `input`, `inputContainer` (flex-wrap layout), `tag` (animated wrapper), `loading`, `error`, `noOptions`

```svelte
<script>
	import { TagsInput } from 'entasis/tags-input';

	let tags = $state(null);
	const technologies = [
		{ value: 'svelte', label: 'Svelte' },
		{ value: 'tailwind', label: 'Tailwind' }
	];
</script>

<TagsInput placeholder="Add tags..." bind:value={tags} />
<TagsInput items={technologies} openOnFocus customTags bind:value={tags} />
```

---

## JsonEditor

`import { JsonEditor } from 'entasis/json-editor'`

Edits a JSON value through the right control for each field. With a JSON Schema, each type and format gets its input and the schema's limits become guards. Without one, the shape is inferred from the value and every type stays changeable. In a Form it is `type: 'json'`.

| Prop           | Type                                          | Description                                                                     |
| -------------- | --------------------------------------------- | ------------------------------------------------------------------------------- |
| `schema`       | `JsonSchema`                                  | The schema. Left out, the shape comes from the value                            |
| `value`        | `JsonValue \| null`                           | Bindable value; `defaultValue` and `onValueChange` as on every input            |
| `mode`         | `'tree' \| 'json'`                            | Controls or JSON text, bindable                                                 |
| `controls`     | `boolean \| ('expand' \| 'copy' \| 'mode')[]` | The toolbar                                                                     |
| `typeIcons`    | `boolean`                                     | Icons for value types; default `true`                                           |
| `expandDepth`  | `number`                                      | Levels that start open; closed rows are not mounted; default `2`                |
| `descriptions` | `'inline' \| 'tooltip' \| 'none'`             | Where a schema's `description` shows                                            |
| `keyWidth`     | `string`                                      | Width of the key column; default `38%`                                          |
| `size`         | `'small' \| 'normal' \| 'large'`              | Default `small`                                                                 |
| `api`          | `JsonEditorApi`                               | Bindable: `issues`, `validate()`, `expandAll()`, `collapseAll()`, `focus(path)` |

```svelte
<script lang="ts">
	import { JsonEditor, type JsonSchema, type JsonValue } from 'entasis/json-editor';

	const schema: JsonSchema = {
		type: 'object',
		required: ['name'],
		properties: {
			name: { type: 'string', title: 'Name', maxLength: 32 },
			replicas: { type: 'integer', minimum: 1, default: 2 },
			env: { type: 'array', items: { type: 'object', properties: { key: { type: 'string' } } } }
		}
	};
	let value = $state<JsonValue | null>({ name: 'api' });
</script>

<JsonEditor {schema} bind:value label="Deployment" />
<JsonEditor value={{ title: 'No schema: inferred from the value' }} />
```

## KeyValueInput

`import { KeyValueInput } from 'entasis/key-value-input'`

An editable list of key/value string pairs. Each row is `[key input] [value input] [remove x]`, with a full-width `Add` button below that appends an empty row. Rows animate on add/remove. No dropdown, async, or option list -- it is a plain pair editor.

**Unique props:**

- `value: KeyValuePair[] | null` (bindable, default `null`) -- `KeyValuePair` is `{ key: string; value: string }`. The value is an output mirror of the editor rows.
- `keyPlaceholder: string` -- key input placeholder (defaults to the localized "Key" label)
- `valuePlaceholder: string` -- value input placeholder (defaults to the localized "Value" label)
- `addLabel: string` -- text on the Add button (defaults to the localized "Add" label)
- `maxRows: number` -- once reached, the Add button is disabled
- `onValueChange: (value: KeyValuePair[]) => void`, `onValidate`
- `i18n: Partial<Messages>` -- override the add/key/value/remove strings
- `errors: string[] | boolean` (bindable), `focused: boolean` (bindable)

Rows are keyed by a stable per-row id (not the key string), so empty or duplicate keys while typing are safe. Enter inside a row does not submit the enclosing form. Programmatically replacing `value` after mount is not reconciled back into the editor rows -- seed the initial value instead. Convert to an object with `Object.fromEntries(value.map((p) => [p.key, p.value]))`.

**Theme parts:** `inputContainer` (vertical stack), `row` (animated flex wrapper), `input` (bordered key/value text input), `removeButton`, `addButton` (variants: `size`)

```svelte
<script>
	import { KeyValueInput } from 'entasis/key-value-input';

	let pairs = $state(null);
</script>

<KeyValueInput label="Headers" bind:value={pairs} />
<KeyValueInput maxRows={5} addLabel="Add field" bind:value={pairs} />
```

---

## Switch

`import { Switch } from 'entasis/switch'`

**State props:** `value: boolean | null` (bindable), `defaultValue: boolean | null`, `onValueChange: (value) => void`; the inherited `label` is painted beside the toggle and is also its accessible name

Label rendered beside the toggle. Global setter: `setSwitchInputTheme`.

**Theme parts:** `toggle` (variants: `checked`, `size`, `disabled`), `thumb` (variants: `checked`, `size`), `inputContainer`

```svelte
<script>
	import { Switch } from 'entasis/switch';

	let enabled = $state(false);
</script>

<Switch label="Enable notifications" bind:value={enabled} />
```

---

## RadioInput

`import { RadioInput } from 'entasis/radio-input'`

**Unique props:**

- `value: string` (bindable), `items: Array<{ value, label?, description?, icon?, disabled? }>` (required)
- `mode: 'normal' | 'card'` (default `'normal'`)

Layout is a single column; override `radiosInputContainer` (e.g. `grid-cols-2`) for other
arrangements. For a column count that responds, declare the container on the field
(`root: { base: '@container' }`) and query it on the grid
(`radiosInputContainer: { base: 'grid-cols-1 @md:grid-cols-3' }`), so the options follow the
field's host and not the device. Same pattern for `checkboxesInputContainer`. A bare
`md:grid-cols-3` here is rejected by `check-semantic-theme-tokens.mjs`, in `.mcp.ts` snippets too.

**Theme parts:** `root`, `radiosInputContainer`, `radiosInputItem`, `radiosInputItemTrack`, `radiosInputItemThumb`, `radiosInputItemLabel`, `radiosInputItemDescription`, `radiosInputItemIcon` (variants: `mode`, `checked`, `disabled`)

```svelte
<script>
	import { RadioInput } from 'entasis/radio-input';

	let plan = $state('free');
</script>

<RadioInput
	label="Plan"
	bind:value={plan}
	items={[
		{ value: 'free', label: 'Free' },
		{ value: 'pro', label: 'Pro', description: '$10/mo' }
	]}
/>
```

---

## CheckboxesInput

`import { CheckboxesInput } from 'entasis/checkboxes-input'`

**Unique props:**

- `value: string[]` (bindable), `items: Array<{ value, label?, description?, disabled? }>` (required)
- `mode: 'normal' | 'card'` (default `'normal'`), `onValidate: (value) => string[] | boolean`

Renders as `<fieldset>`. Card mode = elevated cards with selection ring. Global setter: `setCheckboxesInputTheme`.

Extra slots: `header`, `helper`, `footer`, `actions`, `errorsContainer`

**Theme parts:** `root`, `checkboxesInputContainer`, `checkboxesInputItem`, `checkboxesInputItemTrack`, `checkboxesInputItemThumb`, `checkboxesInputItemLabel`, `checkboxesInputItemDescription`, `checkboxesInputItemIcon`

```svelte
<script>
	import { CheckboxesInput } from 'entasis/checkboxes-input';

	let skills = $state([]);
</script>

<CheckboxesInput
	label="Skills"
	mode="card"
	bind:value={skills}
	items={[
		{ value: 'js', label: 'JavaScript' },
		{ value: 'py', label: 'Python' }
	]}
/>
```

---

## FileInput

`import { FileInput } from 'entasis/file-input'`

**Unique props:**

- `mode: 'single' | 'multiple'` (default `'single'`) -- `value: File | null` (bindable) in single mode, `File[] | null` in multiple mode
- `types: string[]` (MIME types or extensions), `maxSize: number` (bytes), `maxFiles: number`, `clickable: boolean`
- `placeholder`, `onValueChange: (value) => void`, `onReject: (rejections: FileRejection[]) => void`
- Slots: `fileList`, `file` (custom rendering of the selected files)

Drag-and-drop supported; rejected files (type, size, duplicate, count) are reported through `onReject`. Form type: `'file'` (single) or `'files'` (multiple).

**Theme parts:** `inputContainer` (variants: `size`, `state`), `placeholder`, `fileList`, `file`

```svelte
<script lang="ts">
	import { FileInput } from 'entasis/file-input';

	let avatar = $state<File | null>(null);
	let attachments = $state<File[] | null>(null);
</script>

<FileInput label="Avatar" bind:value={avatar} types={['image/*']} maxSize={2 * 1024 * 1024} />
<FileInput label="Attachments" mode="multiple" bind:value={attachments} maxFiles={5} />
```

---

## UploadList

`import { UploadList } from 'entasis/upload-list'`

Files on their way to a server: icon, name, size, progress, and the buttons to cancel, retry or remove each. It draws the state and reports what is asked; the app sends the files.

- `items: { id, file, status, progress?, error? }[]` -- `status` is `'pending' | 'uploading' | 'uploaded' | 'failed'`, `progress` goes from 0 to 100, `file` is a `File` or `{ name, size?, type? }`
- `onCancel(item)`, `onRetry(item)`, `onRemove(item)` -- a button shows only when its callback is given
- `variant: 'bordered' | 'plain'`, `size`, `density`, `label`, `icon` and `actions` snippets (`{ item }`)

Pair it with a FileInput that keeps no file, so that each choice goes to the list:

```svelte
<script lang="ts">
	import { FileInput } from 'entasis/file-input';
	import { UploadList, type UploadListItem } from 'entasis/upload-list';

	let uploads = $state<UploadListItem[]>([]);
	const add = (files: File[] | null) => {
		for (const file of files ?? []) {
			uploads.push({ id: crypto.randomUUID(), file, status: 'pending' });
		}
	};
	const remove = ({ id }: UploadListItem) => {
		uploads = uploads.filter((upload) => upload.id !== id);
	};
</script>

<FileInput
	label="Files"
	mode="multiple"
	types={[]}
	maxFiles={Infinity}
	showFiles={false}
	bind:value={() => [], add}
/>
<UploadList items={uploads} onCancel={remove} onRemove={remove} />
```

---

## Calendar

`import { CalendarInput, CalendarPrimitive } from 'entasis/calendar'`

`CalendarInput` is the Field-based calendar (label, errors, form integration); `CalendarPrimitive` is the bare grid used inside DateInput. Both share these props:

- `type: 'calendar' | 'calendar-range' | 'calendar-multiple'` (required) -- value is `Date | null`, `[Date | null, Date | null] | null`, or `Date[]`
- `value` (bindable), `defaultValue`, `onValueChange: (value) => void`
- `minDate`, `maxDate: Date`, `disabledDates: (Date | [Date, Date])[]`, `today: Date`
- `weekStartsOn: 0..6` (or `weekStartsOnMonday`), `weekdayLength: 'narrow' | 'short'`, `locale`, `view: 'single' | 'double'`
- `events: Event[]` (`{ start, end, ... }` markers), `cell` snippet, `todayBadge` (Chip props), `buttons` (nav ButtonProps), `onViewChange`

**Theme parts:** see `calendarTheme` (`setCalendarInputTheme`); `CalendarInput` also accepts Field parts under `theme.field`.

```svelte
<script lang="ts">
	import { CalendarInput, CalendarPrimitive } from 'entasis/calendar';

	let range = $state<[Date | null, Date | null] | null>(null);
	let day = $state<Date | null>(null);
</script>

<CalendarInput label="Stay" type="calendar-range" bind:value={range} minDate={new Date()} />
<CalendarPrimitive type="calendar" bind:value={day} view="double" />
```

---

## MiniCalendar

`import { MiniCalendar } from 'entasis/mini-calendar'`

Compact horizontal strip of N consecutive days (not Field-based) with a prev/next chevron on each side that shifts the range by N days. Each cell stacks a short month label over the day number; the selected day gets an elevated fill and today is subtly highlighted.

**Unique props:**

- `value: Date | null` (bindable, default `null`), `startDate: Date` (bindable, default today), `days: number` (default 5)
- `size` (`'small' | 'normal' | 'large'`), `color` (default `'primary'`, accent of the selected day), `disabled`
- `locale: string` (month labels + date aria-labels; defaults to the active i18n catalog's locale), `dir` (`'ltr' | 'rtl'`, inherits ambient direction when omitted)
- `onValueChange: (date) => void`, `onStartDateChange: (startDate) => void`

Dates are handled at noon and compared by year/month/day (timezone-resistant). Navigation is chronological in both directions; in RTL the strip and chevrons mirror. Range shifts are a directional push -- the old range slides out while the new slides in from the direction of travel (RTL-mirrored, reduced-motion aware). Custom cell content via the `day` snippet (payload `{ date, selected, today, monthLabel, dayNumber }`).

**Theme parts:** `root`, `navButton`, `days`, `track`, `day`, `dayMonth`, `dayNumber` (day variants: `size`, `color`, `selected`, `today`, `disabled`)

```svelte
<script>
	import { MiniCalendar } from 'entasis/mini-calendar';

	let date = $state(null);
</script>

<MiniCalendar bind:value={date} days={7} color="success" />
```

---

## Form

`import { Form } from 'entasis/form'`

Declarative form from config. Manages state, validation, layout.

**Unique props:**

- `inputs: FormInputs` (required) -- `{ fieldName: { type, ...fieldProps } }`
- `value` (bindable), `defaultValue`, `onValueChange`, `form: FormState` (bindable), `onSubmit: (value) => void | Promise`
- `actions: FormAction[]` (buttons rendered after the fields), `variant: 'plain' | 'sectioned' | 'card'`, `layout: 'vertical' | 'horizontal'`, `size`, `density`
- `disabled` -- disables every field (for example `disabled={form.loading}`); disabled fields skip validation and are left out of the submitted value
- `readOnly` -- makes every field read-only: focusable, validated and submitted, but not editable
- `validationMode: 'submit' | 'blur' | 'change'` (default `'submit'`) and `validationDebounce: number` -- defaults for every field; a field's own values win
- `errors: FormErrors` -- errors from outside the form (a server response such as a SvelteKit `ActionData`), keyed by field name; they show under their fields, survive validation, do not block a submit and clear when that field's value next changes

**Slots:** `children`, `header`, `title`, `description`, `footer` -- all receive the `FormState` instance.

**Types:** `text`, `email`, `url`, `password`, `textarea`, `phone`, `rich-text`, `number`, `slider`, `slider-range`, `rating`, `voice`, `tag`, `tag-group`, `keyvalue`, `pin`, `date`, `datetime`, `time`, `switch`, `checkbox`, `select`, `radio`, `combobox`, `checkboxes`, `file`, `files`, `calendar`, `calendar-range`, `color`

**App-defined types:** an app adds its own input types by name, so entries stay serializable
(`{ type: 'money', label: 'Price' }` from JSON, a tool call, a database) in every Form and
`ask()` dialog. Augment `FormInputRegistry` in `entasis/form` with each type's `value` and entry
`props`, and call `registerFormInputs({ money: { component, isEmpty?, validate? } })` at the top
level of a module the root layout imports. The component renders the control alone; Form wraps
it in Field and passes `field` (typed from the registry) plus the entry's non-Field props. Type
its props with `FormInputComponentProps<'money'>`. See the Form MCP doc for the full example.

```ts
// doc-fence: skip
declare module 'entasis/form' {
	interface FormInputRegistry {
		money: { value: { amount: number; currency: string }; props: { currencies?: string[] } };
	}
}
```

**Layout:** 2-column grid. `class: 'col-span-1'` for single column.

**Responsive layout is a container query on the form, not the viewport.** `layout="horizontal"`
(and `labelPosition="left"` on a Field) moves the label beside its control once the _field itself_
is at least 32rem wide, and stacks below that — a form in a 400px drawer stays stacked on a 27"
screen. Form group `columns` switch at 42rem (2), 56rem (3) and 72rem (4) of form width, stepping
down through 2 columns and then to 1 as the form narrows. The action row shares the field label
grid, so its label column lines up with every other label. `Ask`'s dialog footer is its own
container: Cancel and Confirm stack until the _footer_ clears 24rem (`@sm:`), whatever the screen
is doing. Size the form's host, not the browser window, to get a particular column count, and write
`@`-prefixed container variants (never `sm:` / `md:` / `lg:`) in Form, Field or Ask theme
overrides.

**FormState:** `value`, `loading`, `hasError`, `fields`, `dirty`, `touched`, `validating`, `submitCount`, and:

- `validate({ reveal? })` -- synchronous; returns the value or `false` after revealing the first invalid field. It does **not** wait for async validators.
- `validateAsync({ reveal? })` -- like `validate`, and waits for every async validator to settle. Pass `reveal: false` to check quietly (no scroll, no focus, no submit attempt).
- `validateField(name)` -- validates one field now; a field whose async validator is still pending reads as invalid.
- `submit()` -- waits for pending async validators (the form is `loading` meanwhile), then calls `onSubmit` with the validated value.
- `setErrors(errors)` -- the imperative form of the `errors` prop; `reset(value?)` -- restores initial values as the new baseline.

**Theme parts:** `root`, `formHeader`, `formTitle`, `formDescription`, `formGroup`, `formGroupLabel`, `formGroupDescription`, `formGroupFields`, `formItem`, `formActions`, `formAction`, `formCustom`, `formFooter`

```svelte
<script>
	import { Form } from 'entasis/form';
	import { Button } from 'entasis/button';

	const handleSubmit = async (value) => {
		console.log(value);
	};
</script>

<Form
	inputs={{
		name: { type: 'text', label: 'Name', required: true, class: 'col-span-1' },
		email: { type: 'email', label: 'Email', required: true, class: 'col-span-1' }
	}}
	onSubmit={handleSubmit}
>
	{#snippet footer(form)}
		<Button type="submit" loading={form.loading}>Submit</Button>
	{/snippet}
</Form>
```

---

## MultiStepForm

`import { MultiStepForm } from 'entasis/multi-step-form'`

**Unique props:**

- `items: Array<{ title?, description?, inputs }>` (required)
- `value` (bindable, merged values of all steps), `defaultValue`
- `onSubmitForm: (values) => void | Promise`, `onSubmitStep: ({ value, step, index }) => boolean | void | Promise` (return `false` to block navigation)
- `showMeter`, `meterColor`, `previousText`, `nextText`, `submitText`, `previousButtonProps`, `nextButtonProps`, `submitButtonProps`, `variant`

**Slots:** `children` receives the `MultiStepFormState` (`activeStep`, `isLastStep`, `loading`, `value`, `submit()`, `stepper`).

Uses Stepper for progress. Validates per step. Data persists across steps.

**Theme parts:** `root`, `multiStepFormHeader`, `multiStepFormContent`, `multiStepFormFooter`, plus `theme.form` for the inner Form

```svelte
<script>
	import { MultiStepForm } from 'entasis/multi-step-form';

	let data = $state({});
	const handleSubmit = async (value) => {
		console.log(value);
	};
</script>

<MultiStepForm
	items={[
		{ title: 'Account', inputs: { email: { type: 'email', label: 'Email', required: true } } },
		{ title: 'Profile', inputs: { name: { type: 'text', label: 'Name', required: true } } }
	]}
	bind:value={data}
	onSubmitForm={handleSubmit}
/>
```
