import type { Sizes, Colors } from '$lib/types/theme.js';
import type { WithSlot } from '$lib/components/Slot/slot.js';
import type { WithAttachments } from '$lib/types/props.js';
import type { ButtonThemeProps } from './button.theme.js';
import type { WebMCPToolOptions } from '$lib/utils/webmcp/webmcp.types.js';
import type {
	HTMLAnchorAttributes,
	HTMLButtonAttributes,
	MouseEventHandler,
	PointerEventHandler
} from 'svelte/elements';

export type ButtonVariant = 'solid' | 'outline' | 'soft' | 'ghost' | 'link';
type ButtonForwardedAttributes = Pick<
	HTMLButtonAttributes,
	'id' | 'type' | 'tabindex' | 'onpointermove'
>;
type ButtonEventAttributes = {
	/**
	 * Native click handler receiving the root element's MouseEvent. When it returns a promise, the
	 * button loads until that promise settles, unless `loading` is passed.
	 */
	onclick?: MouseEventHandler<HTMLElement> | null;
	/** Native pointer-enter handler receiving the root element's PointerEvent. */
	onpointerenter?: PointerEventHandler<HTMLElement> | null;
	/** Native pointer-leave handler receiving the root element's PointerEvent. */
	onpointerleave?: PointerEventHandler<HTMLElement> | null;
};
type ButtonForwardedAnchorAttributes = Pick<HTMLAnchorAttributes, 'download'>;
/**
 * How a Button appears to AI agents under `<Theme webmcp>`: its text is its name, and `consequential`
 * defaults to `color="danger"`.
 */
export type ButtonToolOptions = Pick<
	WebMCPToolOptions,
	'description' | 'consequential' | 'exposedTo'
>;

export type ButtonPrimitiveProps = WithAttachments<
	WithSlot<
		{
			/**
			 * Accessible name, applied as `aria-label` on the root element. A Button paints its
			 * visible text with `children`, so `label` is free to name an icon-only button (or to
			 * override the rendered text for assistive technology).
			 */
			label?: string;
			/**
			 * ARIA role override. Defaults to `button` (or `link` when `href` is set).
			 * Pass `menuitem` when the button is an item inside a `menu`.
			 */
			role?: string;
			/**
			 * Toggle state of a button that stays on or off — a bold button in a toolbar, a
			 * "show password" eye. Rendered as `aria-pressed`.
			 */
			pressed?: boolean;
			/**
			 * Chosen state of a button acting as one option among several — a tab, a listbox
			 * option. Rendered as `aria-selected`.
			 */
			selected?: boolean;
			/**
			 * Whether the surface this button opens is currently showing. Rendered as
			 * `aria-expanded`. A entasis surface (Popover, PopupMenu, Select, Combobox) sets this
			 * on its own trigger; pass it only for a surface you open yourself.
			 */
			expanded?: boolean;
			/**
			 * What the surface this button opens contains, when it is a trigger. Rendered as
			 * `aria-haspopup`. A entasis surface sets this on its own trigger.
			 */
			haspopup?: 'dialog' | 'menu' | 'listbox' | 'tree' | 'grid' | true;
			/**
			 * How the button appears to AI agents under `<Theme webmcp>`: its text is enough, options
			 * refine it, and `false` keeps it from agents.
			 */
			tool?: boolean | ButtonToolOptions;
			/**
			 * Bindable reference to the root button or anchor element.
			 */
			ref?: HTMLElement | null;
			/**
			 * When set, renders as an anchor link instead of a button.
			 */
			href?: string;
			/**
			 * When true, shows a spinner overlay and refuses activation while keeping the button
			 * focusable: it renders `aria-busy="true"` and `aria-disabled="true"`, and cancels clicks
			 * (pointer, Enter and Space) before any other listener sees them, including attachments
			 * such as `popover.trigger`, as well as the form submission of a `type="submit"` button
			 * and the navigation of an anchor. Unlike
			 * `disabled`, it never sets the native `disabled` attribute, so focus stays on the
			 * button while the work runs.
			 *
			 * Left out, it follows `onclick`: a handler that returns a promise keeps the button
			 * loading until that promise settles, whether it succeeds or fails, so the work cannot
			 * be started twice. An error it rejects with stays yours to handle. Any value, `false`
			 * included, takes that over: pass `loading={false}` when a second press has a meaning
			 * while the first one runs, such as Play then Stop.
			 */
			loading?: boolean;
			/**
			 * When true, applies square aspect-ratio padding.
			 */
			squared?: boolean;
			/**
			 * Theme color token applied to the button styling.
			 */
			color?: Colors;
			/**
			 * Visual style variant of the button.
			 */
			variant?: ButtonVariant;
			/**
			 * Size token controlling padding, typography, and icon spacing.
			 */
			size?: Sizes;
			/**
			 * When true, expands the button to full container width.
			 */
			fullWidth?: boolean;
			/**
			 * When true, prevents interaction and applies disabled styles. A `<button>` gets the
			 * native `disabled` attribute and leaves the tab order; an anchor drops its `href`,
			 * leaves the tab order and renders `aria-disabled="true"`. With `focusableWhenDisabled`
			 * the button stays in the tab order instead.
			 */
			disabled?: boolean;
			/**
			 * When true, a `disabled` button stays focusable: it renders `aria-disabled="true"`
			 * instead of the native `disabled` attribute, keeps its place in the tab order and still
			 * receives pointer events (so a tooltip can explain why it is unavailable), and refuses
			 * activation: clicks from the pointer, Enter and Space are cancelled before any other
			 * listener sees them, and a `type="submit"` button does not submit. An anchor drops its
			 * `href` and takes `tabindex="0"`. Has no effect without `disabled`.
			 * @default false
			 */
			focusableWhenDisabled?: boolean;
			/**
			 * The class name of the button. First element that the component outputs in the DOM.
			 */
			class?: string;
			/**
			 * Link target attribute when href is set.
			 */
			target?: string;
			/**
			 * Link rel attribute when href is set.
			 */
			rel?: string;
			/**
			 * Theme overrides for button parts such as prefix and suffix.
			 */
			theme?: ButtonThemeProps;
			/**
			 * Active state marker used by composed controls for styling.
			 */
			'data-active'?: 'true';
			/**
			 * Virtual-focus marker consumed by the shared state layer.
			 */
			'data-highlighted'?: 'true';
			/** Semantic part name used by composed components and theme tooling. */
			'data-slot'?: string;
		} & ButtonForwardedAttributes &
			ButtonForwardedAnchorAttributes &
			ButtonEventAttributes,
		'suffix' | 'prefix' | 'children'
	>
>;

export type ButtonProps = ButtonPrimitiveProps;

/**
 * Button props plus the id plumbing the library wires between a surface and its own trigger.
 * Deliberately absent from the package's public exports: `controls` is an element id the
 * consumer never has to know, because the surface that owns the trigger supplies it.
 */
export type ButtonInternalProps = ButtonPrimitiveProps & {
	/** DOM id of the surface this button controls while it is open; rendered as `aria-controls`. */
	controls?: string;
	/** Heard before the guard that refuses the clicks of a disabled or loading button. */
	onclickcapture?: HTMLButtonAttributes['onclickcapture'];
};
