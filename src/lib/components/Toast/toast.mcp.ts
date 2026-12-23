export const toastDescription = `
The toast function displays non-blocking notification messages to the user. It provides color-based methods (primary, secondary, success, warning, danger, info, neutral) that each return a Toast instance.


**Usage:**
\`\`\`typescript
import { toast } from 'entasis/toast';

// Basic toast with a color variant
toast.success({
  title: 'Success!',
  description: 'Your changes have been saved.',
  duration: 4000
});

// Toast with custom position
toast.danger({
  title: 'Error',
  description: 'Something went wrong.',
  position: 'top-center',
  duration: 5000
});

// Toast with loading state
toast.info({
  title: 'Processing',
  description: 'Please wait...',
  loading: true,
  duration: false // Don't auto-close
});

// Toast with callbacks
toast.warning({
  title: 'Warning',
  description: 'This action cannot be undone.',
  duration: 6000,
  onAfterOpen: (payload) => console.log('Toast opened:', payload.id),
  onDismiss: (payload) => console.log('Toast dismissed:', payload.id),
  onAutoDismiss: (payload) => console.log('Toast timed out:', payload.id)
});
\`\`\`

**Available Color Methods:**
- \`toast.primary(options)\` - Primary color variant
- \`toast.secondary(options)\` - Secondary color variant
- \`toast.success(options)\` - Success/green variant
- \`toast.warning(options)\` - Warning/yellow variant
- \`toast.danger(options)\` - Danger/red variant
- \`toast.info(options)\` - Info/blue variant
- \`toast.neutral(options)\` - Neutral color variant

**Parameters (all optional):**
- \`title\` (Slot or string): The toast title text
- \`description\` (Slot or string) optional: The toast description/message text
- \`position\` (ToastPosition, optional): Position on screen. Options: \`'top-left'\`, \`'top-right'\`, \`'top-center'\`, \`'bottom-left'\`, \`'bottom-right'\`, \`'bottom-center'\`, plus \`'banner-top'\` / \`'banner-bottom'\` which render a full screen-width bar flush to the top/bottom edge. Default: \`'bottom-right'\`. Swipe axis follows the anchor: left/right corners swipe horizontally, center + banner positions swipe vertically.
- \`duration\` (number | false, optional): Time in milliseconds before auto-closing. Set to \`false\` to disable auto-close. Default: 4000ms
- \`closeOnClick\` (boolean, optional): If true, clicking the toast closes it. Default: inherited from Toaster
- \`showCloseIcon\` (boolean, optional): If true, shows a close button. Default: inherited from Toaster
- \`dismissible\` (boolean, optional): If false, prevents user from dismissing. Default: inherited from Toaster
- \`richColors\` (boolean, optional): If true, uses richer color variants. Default: inherited from Toaster
- \`loading\` (boolean, optional): If true, shows a loading spinner using Theme's global \`spinnerVariant\`
- \`progress\` (boolean, optional): If true, shows a bar counting down the remaining duration (pauses on hover, keyboard focus, a press or swipe, and while the window is inactive). Only appears when the toast has a finite \`duration\`. Can also be set on \`<Toaster progress />\` as a default.
- \`swipeToDismiss\` (boolean, optional, default true): Drag the toast toward its anchored screen edge (down for bottom-*, up for top-*) past a threshold, or flick it that way, to dismiss it; dragging the other way rubber-bands. Only the primary button drags, and only from the toast's surface: a press on an action button, the close button, a link or any \`[data-swipe-ignore]\` element never starts a drag. A press that travels mostly across the swipe axis never moves the toast, so the page keeps scrolling along that direction (a swipeable toast sets \`touch-action\` to \`pan-y\` when it swipes sideways and \`pan-x\` when it swipes vertically, so a touch drag along the swipe axis of a center or banner toast swipes it instead of scrolling the page); the stack stays expanded and its timers paused while a toast is dragged; a cancelled touch snaps it back, and a mouse released outside the window ends the drag where the button was last held (it dismisses or snaps back by the same rule as a normal release); and the click that ends a drag is not a \`closeOnClick\` press. A manual dismiss fires \`onDismiss\`, not \`onAutoDismiss\`.
- \`closeOnClick\` (boolean, optional, default false): Dismiss when the toast body is clicked. Off by default now that swipe-to-dismiss exists; the close icon and swipe are the primary dismiss affordances.
- \`size\` (Sizes, optional): Size of the toast — scales padding, corner radius, type and icon. Options: \`'small'\`, \`'normal'\`, \`'large'\` (default \`'normal'\`). Can be defaulted for all toasts with \`<Toaster size="..." />\`.
- \`prefix\` (Slot | false, optional): Content before the text. \`false\` hides the default icon
- \`suffix\` (Slot, optional): Content to display after the toast text
- \`actions\` (ToastAction[], optional): Buttons rendered inside the toast. \`ToastAction\` is full Button props plus \`content\` (the label) and \`dismiss\` (default true — clicking dismisses the toast). Each button's \`onclick\` runs with the native MouseEvent, then the toast fires \`onDismiss\`.
- \`closeIcon\` (Slot, optional): Custom close button component
- \`icon\` (string, optional): Icon name to display before the toast text
- \`important\` (boolean, optional): Announced through the assertive live region instead of the polite one, so screen readers interrupt for it
- \`transition\` (FSOProps, optional): Enter/exit transition override for this toast
- \`theme\` (ToastThemeProps, optional): Theme overrides for this toast alone, layered over the \`<Toaster theme>\` object (\`base\` classes are appended, so the per-toast ones win)
- \`dedupe\` (boolean, optional, default true): Without an \`id\`, a toast whose color, title and description match one still on screen updates that toast (its countdown restarts) instead of stacking a duplicate, so a repeated submission shows once. It compares plain-text titles and descriptions only; a snippet, or a toast with no text, is always added. Pass \`false\` to opt out. An explicit \`id\` always wins
- \`id\` (string, optional): Custom ID for the toast. Auto-generated if not provided. Calling a creator again with an id that is still on screen updates that toast instead of adding another (see Updating by id)
- \`onAfterOpen\` (function, optional): Called once the toast finishes entering: \`(payload: Toast) => void\`
- \`onDismiss\` (function, optional): Called on manual dismiss (close button, an action, or \`toast.remove()\`). Not called on timeout: \`(payload: Toast) => void\`
- \`onAutoDismiss\` (function, optional): Called only when the toast times out after \`duration\`. Put deferred irreversible work here; it never runs if the toast is dismissed first: \`(payload: Toast) => void\`

### Undo / deferred-commit pattern

Remove the item from the UI immediately, defer the real irreversible action to \`onAutoDismiss\`, and offer an \`Undo\` action. Undo dismisses the toast manually, so \`onAutoDismiss\` never fires:

\`\`\`ts
function deleteItemWithUndo(item) {
  removeFromUI(item);                       // optimistic
  toast.neutral({
    title: \`Deleted "\${item.name}"\`,
    duration: 5000,
    actions: [{ content: 'Undo', onclick: () => restore(item) }],
    onAutoDismiss: () => commitDelete(item)   // runs only if not undone
  });
}
\`\`\`

**Updating by id:** a creator called with the \`id\` of a toast that is still on screen updates that toast in place and returns the same \`Toast\` handle. The new options merge over the previous ones (keys you leave out keep their value; pass \`undefined\` to clear one), the color follows the creator you call, and the auto-dismiss timer restarts from the full \`duration\`. A toast with that id that is still animating out, or that was removed earlier in the same tick, is replaced by a new \`Toast\`: it takes the leaving toast's place a microtask later, plays its entry transition from wherever the exit had reached, and fires its own \`onAfterOpen\`. The old handle no longer controls it. Toasts queued before a \`<Toaster />\` mounts merge by id the same way.

\`\`\`ts
toast.primary({ id: 'save', title: 'Saving…', loading: true, duration: false });
// later — same id, so the toast updates in place:
toast.success({ id: 'save', title: 'Saved', loading: false, duration: 3000 });
\`\`\`

**Styling a toast**

The list item exposes \`data-color\`, \`data-update-key\`, and \`data-paused\`. A timed toast sets
\`--toast-duration\` to the full duration, for example \`4000ms\`. A paused timer keeps its duration.
Persistent toasts omit both timer hooks. Import \`toastDataAttributes\`, \`toastCssVariables\`,
\`ToastDataAttribute\` and \`ToastCssVariable\` from \`entasis/toast\`.

An action keeps keyboard focus across updates by its \`id\` or label. Give repeated actions distinct
ids when their order can change. Removing a focused action moves focus to an available action or
to the toast itself. A user who has moved outside the toast keeps focus there.

**Changing a toast: \`toast.update\`, \`toast.dismiss\`, \`toast.promise\`**

\`update\`, \`dismiss\` and \`promise\` are reserved names, not colors.

- \`toast.update(id, patch)\` changes the toast with that id that is on screen and returns its \`Toast\` handle (\`undefined\` when there is none). \`patch\` is an options object, or a function that receives the toast's current options (Toaster defaults included) and returns one. Keys left out keep their value, the timer restarts from the full \`duration\`, and the toast's \`data-update-key\` attribute changes. The handle has the same method: \`handle.update(patch)\`. A toast that was dismissed stays dismissed: updating it does nothing, so a result that arrives after the user closed the toast never brings it back.
- \`toast.dismiss(id?)\` dismisses one toast, or every toast on screen (and any still waiting for a Toaster) when called without an id. Each fires \`onDismiss\` once.
- \`toast.promise(promise, { loading, success, error, id? })\` shows a loading toast (a spinner, no timeout, color \`primary\`), then turns it into the success toast (color \`success\`) or error toast (color \`danger\`) when the promise settles. Each stage is a title string, an options object, or, for \`success\` and \`error\`, a function of the result or the rejection that returns either. The text and actions of the loading stage never carry over to the result. It returns the original promise, so it can be awaited, and a rejection still rejects for the caller.

\`\`\`ts
import { toast } from 'entasis/toast';

async function save(saveRows: () => Promise<number>) {
  const rows = await toast.promise(saveRows(), {
    loading: { title: 'Saving…', description: 'Hold on' },
    success: (count) => ({ title: \`Saved \${count} rows\` }),
    error: (error) => ({ title: 'Save failed', description: (error as Error).message })
  });
  return rows;
}

toast.update('batch', (current) => ({ title: current.title + '!' }));
toast.dismiss(); // closes every toast
\`\`\`

**Mounting order:** \`toast()\` never throws when no \`<Toaster />\` is mounted yet — the toast is queued and shown by the first Toaster that mounts. In development, a single \`console.warn\` reports a queue that is still waiting a tick later. Dismissing a queued toast drops it from the queue, and a \`toast()\` call made during SSR is discarded instead of queued.

**Returns:**
A \`Toast\` instance that you can use to programmatically control the root:
- \`toast.remove()\` - Remove the toast manually
- \`toast.update(patch)\` - Update the toast in place (see Changing a toast); ignored once the toast was dismissed
- \`toast.updateKey\` - Number of updates received, rendered as \`data-update-key\`
- \`toast.dismissed\` - Whether the toast was dismissed
- \`toast.id\` - Unique identifier
- \`toast.opts\` - Toast options

**Notes:**
- Toasts are non-blocking and don't prevent user interaction
- The toaster is a \`role="region"\` landmark named "Notifications" (not a \`<dialog>\`), always rendered and empty while no toast shows; pressing F6 anywhere moves focus into it, and Tab then reaches the toasts. Toasts are announced through two live regions inside it that exist before the first toast: a polite one, and an assertive one for \`important\` toasts. The text announced is the toast's rendered title and description, again whenever the toast is updated. Each toast is a labelled \`role="group"\` (named by its title, described by its description), not a live region of its own
- When the focused toast is dismissed, or is pushed past \`visibleToasts\` and turns inert, focus moves to the nearest toast that stays visible, else back to the element that was focused before F6, else to the region, instead of dropping to the page
- Toasts stacked away behind the front one are \`inert\` (rather than \`aria-hidden\`), so they take no clicks or tab stops until they surface
- Multiple toasts can be displayed simultaneously and will stack based on position
- Toasts pause their auto-close timer while the pointer is over their stack (a touch tap is not a hover), while keyboard focus (\`:focus-visible\`) is on the stack (a mouse click or tap that focuses a toast does not pause anything), while a press or swipe is on one of its toasts, and while the browser window is blurred or its tab is hidden. The timers resume only when none of these holds them, with the time they had left. A toast shown while any of them applies starts paused
- A \`danger\` toast pushed past \`visibleToasts\` stops counting down until it is visible again, so an error is never timed out before anyone could see it. The other colors keep counting while they are out of view
- Toasts can be dismissed by clicking the close icon, clicking the toast (if \`closeOnClick\` is true), or automatically after the duration expires

## Toaster props

- \`direction\` (\`'ltr' | 'rtl'\`, optional): sets \`dir\` on the notification region, so the toasts' text and layout follow it. Inherited from the page when omitted. Positions stay physical: \`left\` and \`right\` are screen sides.

## Theme Customization

The Toast component uses a theme object that can be customized using the \`theme\` prop in toast options or by setting a global theme.

### Theme Structure

The theme object contains the following parts:
- **motion**: Enter/exit transition preset, keyed by \`position\` (each toast flies in from the
  edge it is pinned to). Takes \`in\` / \`out\` FSO params plus a \`duration\` / \`easing\` motion
  token; overrides ladder \`<Theme components={{ toast }}>\` → \`setToastTheme\` → \`theme.motion\`
  → the Toaster's \`transition\` prop → a toast's own \`transition\`
- **root**: Main toast container styles
- **prefix**: Prefix icon/content styles
- **suffix**: Suffix content styles
- **content**: Content wrapper styles
- **closeIcon**: Close button icon styles
- **title**: Title text styles
- **description**: Description text styles

### Available Variants

**root**:
- base: Base classes for toast container
- Variants:
  - richColors: boolean - Rich color variant styling
  - color: Color variants
  - size: 'small' | 'normal' | 'large' - Toast size

**prefix**:
- base: Base classes for prefix content
- Variants:
  - size: 'small' | 'normal' | 'large' - Icon size
  - color: Color variants
  - richColors: boolean - Rich color variant styling

**suffix**:
- base: Base classes for suffix content
- Variants:
  - size: 'small' | 'normal' | 'large' - Content size
  - color: Color variants
  - richColors: boolean - Rich color variant styling

**content**:
- base: Base classes for content wrapper
- Variants:
  - size: 'small' | 'normal' | 'large' - Content size
  - color: Color variants
  - richColors: boolean - Rich color variant styling

**closeIcon**:
- base: Base classes for close button
- Variants:
  - richColors: boolean - Rich color variant styling
  - color: Color variants

**title**:
- base: Base classes for title text
- Variants:
  - size: 'small' | 'normal' | 'large' - Text size
  - color: Color variants
  - richColors: boolean - Rich color variant styling

**description**:
- base: Base classes for description text
- Variants:
  - size: 'small' | 'normal' | 'large' - Text size
  - color: Color variants
  - richColors: boolean - Rich color variant styling

### Usage Examples

**Basic Theme Override**:
\`\`\`typescript
import { toast } from 'entasis/toast';

toast.success({
  title: 'Success',
  description: 'Operation completed',
  theme: {
    root: {
      base: 'rounded-xl raised-5',
      size: {
        normal: 'px-4 py-3'
      }
    }
  }
});
\`\`\`

**Custom Toast Styling**:
\`\`\`typescript
toast.danger({
  title: 'Error',
  description: 'Something went wrong',
  theme: {
    root: {
      base: 'border-2 border-red-500',
      richColors: {
        true: 'bg-red-50 border-red-500'
      }
    },
    title: {
      base: 'font-bold text-red-900'
    }
  }
});
\`\`\`

**Global Theme Setting**:
\`\`\`svelte
<script>
  import { setToastTheme } from 'entasis/toast';
  
  setToastTheme({
    root: {
      base: 'rounded-lg raised-4',
      size: {
        normal: 'px-3 py-2'
      }
    },
    title: {
      base: 'font-semibold'
    }
  });
</script>
\`\`\`
`;
