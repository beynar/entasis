# Base UI release review for Entasis

Reviewed on 20 December 2026. The [release index](https://base-ui.com/react/overview/releases) lists six releases between May and December, inclusive. Entasis already addressed many of the same interactions in [0.12.0](CHANGELOG.md#0120--2026-10-19). This review uses the upstream reports as test cases for the Svelte implementation. It covers shared interaction risks and selected component improvements. React rendering internals and package-specific migrations are outside its scope.

## Findings by release

| Base UI release                                                             | Existing Entasis behavior checked                                                                                                                                              | Decision                                                                                                                                                            |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [1.5.0 · 19 May](https://base-ui.com/react/overview/releases/v1-5-0)        | Enter continues a form from a choice control. PinInput already normalizes Persian digits and handles paste, autofill and IME composition.                                      | Extend the shared number reader to Unicode decimal digits. A pasted Myanmar code now completes once as ASCII.                                                       |
| [1.6.0 · 18 June](https://base-ui.com/react/overview/releases/v1-6-0)       | Accordion leaves navigation keys to the page. A disabled radio cannot own the group's tab stop. Select typeahead skips disabled options.                                       | Preserve those rules in filtered lists. Typeahead now reads each option label directly during a scan.                                                               |
| [1.7.0 · 4 August](https://base-ui.com/react/overview/releases/v1-7-0)      | Form focuses the earliest invalid field in render order. Combobox already matches in the catalog locale. The open list owns scrolling and excludes separators from navigation. | Reuse the same matching and virtual focus code for Select. Keep the search and empty message outside the listbox.                                                   |
| [1.8.0 · 4 September](https://base-ui.com/react/overview/releases/v1-8-0)   | Select and Combobox allow read-only browsing. Form stays neutral while validation is pending. Toast accepts a function update.                                                 | Filtering a read-only Select changes only the view. Keep the selected values in native FormData and keep the query out of form and WebMCP fields.                   |
| [1.9.0 · 9 October](https://base-ui.com/react/overview/releases/v1-9-0)     | Menu already has a search field. Toast pauses survive overlapping holds. The drawer tracks velocity across a stationary final event.                                           | Allow a child to reserve just one swipe axis. Keep the existing opt-out for both axes. Test the first empty PinInput cell after a parent shortens a code.           |
| [1.10.0 · 18 December](https://base-ui.com/react/overview/releases/v1-10-0) | PasswordInput already provides a reveal action and password manager support. Selection, group labels and the keyboard cursor already have separate owners.                     | Add optional Select filtering. Fix reopening during an exit, composition keys, currency punctuation, decimal stepping and fractional or reversed scroll boundaries. |

## Reproductions and fixes

### Search and selection

[Select](src/lib/components/Form/Select/Select.svelte) accepts `filter` or `filter={{ placeholder, label, match }}`. A separate `search` binding can retain a query. Existing selects keep their trigger and alignment behavior. The [interactive example](src/routes/components/select/+page.svelte) uses a multiple selection of time zones.

- Select Paris, search for Tokyo, then press Enter. The selection includes both cities in item order. The query never becomes a submitted value. Clearing the search restores the full list.
- Refresh or reorder the results while navigating. The highlight follows the option value, moves to an enabled match if the old item disappears and clears if none are available.
- Select an item and reopen immediately with ArrowDown. The first browser test left the trigger focused because Svelte retained the outgoing panel. The overlay owner now tells the [focus scope](src/lib/utils/useFocusScope.svelte.ts) when it reopens. Uncovering a parent after a nested dialog closes leaves its previous focus intact.

Tests cover [filtered selection](src/lib/components/Form/Select/select.svelte.test.ts), [Tab, Shift+Tab and rapid reopening](src/lib/components/Form/Select/select.browser.test.ts), [stacked overlays](src/lib/utils/useFocusScope.svelte.test.ts) and [Form tools](src/lib/components/Form/Form/form.webmcp.svelte.test.ts).

### Input methods

The [upstream composition report](https://github.com/mui/base-ui/pull/5978) prompted checks on both sides of a composition. Entasis consumed Escape during composition and could select a row or advance a form on the commit key. [The shared guard](src/lib/utils/keyboard.ts) reads the current keyboard event, including the 229 fallback. It stores no composition flag that could outlive a lost compositionend event. The next ordinary Escape still dismisses the top layer.

Tests cover [layer dismissal](src/lib/utils/layers.svelte.test.ts), [form advancement](src/lib/components/Form/Form/form.advance.svelte.test.ts) and [Combobox navigation](src/lib/components/Form/Combobox/combobox.svelte.test.ts).

### International numbers and verification codes

[Grouping and stepping](https://github.com/mui/base-ui/pull/6432), [spaces between digits](https://github.com/mui/base-ui/pull/6453) and [localized input](https://github.com/mui/base-ui/pull/5973) exposed distinct failure modes.

- In an English field a paste of `1 234.56` failed character validation even though the parser understood the separator. Pasting grouped text now works when the display hides grouping too.
- In `en-BE`, a EUR field read `-12.345,67` as `-12.34567`. Plain input and currency-marked input now use their respective Intl separators.
- A step of `2.5e-7` became `2e-7`. The step calculation now counts the fractional coefficient and operates on scaled integers when the operands fit safely. The public value remains a JavaScript number.
- PinInput and NumberInput share the same digit conversion. Test cases include Myanmar, Khmer, Gurmukhi and mathematical digits.

Tests cover [number parsing](src/lib/utils/number.test.ts), [stepping](src/lib/components/Form/NumberInput/numberInput.svelte.test.ts), [native submission](src/lib/components/Form/NumberInput/numberInput.browser.test.ts) and [code entry](src/lib/components/Form/PinInput/pinInput.pipeline.svelte.test.ts).

### Drawer gestures

[Fractional and reversed scroll edges](https://github.com/mui/base-ui/pull/6559) reproduced when a scroller stopped half a pixel before the edge or used `row-reverse`. The drawer accounts for the direction of the flex axis and rounding of scroll dimensions. Children that can scroll farther keep the gesture. Use `data-no-swipe="x"` for a horizontal interaction, `data-no-swipe="y"` for a vertical one or the bare attribute to reserve both. The [drawer tests](src/lib/components/Dialog/dialog-swipe.svelte.test.ts) exercise real component handlers with simulated pointer events and scroll geometry.

## Follow-up candidates

1. **Mobile drawers.** Verify keyboard dismissal and the first tap on an action with physical iOS and Android keyboards. Desktop WebKit cannot reproduce the device viewport and system keyboard lifecycle reliably.
2. **Standalone Listbox.** Evaluate a persistent, inline selection surface when a consumer needs one. The present Select and Combobox both own a popup. An inline list needs a separate focus and selection contract.
3. **Large collections.** Benchmark opening, typing and replacing results on realistic grouped lists before adding windowing. Measure mounted option count as well as time to highlight, and keep the active descendant mounted.
