import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type { Slot } from '$lib/components/Slot/slot.js';
import type { MenuItem } from '$lib/components/Menu/menu.props.js';
import type { PopoverProps } from '$lib/components/Popover/popover.props.js';
import type { WithAttachments } from '$lib/types/props.js';
import type { Colors, Density, DisclosureIndicator, Sizes } from '$lib/types/theme.js';
import type { SidebarThemeProps } from './sidebar.theme.js';
import type { WebMCPToolProp } from '$lib/utils/webmcp/webmcp.types.js';

export type SidebarDisplayState = 'expanded' | 'collapsed' | 'hidden';
export type SidebarState = SidebarDisplayState;
export type SidebarSide = 'left' | 'right';
/**
 * Sidebar geometry. `admin`, `floating`, `inset` and `split` sit on the canvas; `framed` is the
 * admin geometry for a sidebar hosted inside a raised card (AppShell `variant="framed"`), whose
 * well is `surface-recessed` so it reads as an inset of that card rather than as the canvas.
 */
export type SidebarVariant = 'admin' | 'floating' | 'inset' | 'split' | 'framed';
export type SidebarSize = Sizes;
export type SidebarDensity = Density;
export type SidebarCollapsible = 'offcanvas' | 'icon' | 'none';
export type SidebarMode = 'layout' | 'panel';
export type SidebarFrame = 'viewport' | 'contained';
export type SidebarMenuButtonVariant = 'default' | 'outline';
export type SidebarMenuButtonSize = Sizes;
export type SidebarTooltipMode = 'auto' | 'always';
export type SidebarRail = boolean | 'line' | 'thumb';
/**
 * The side of its row a menu opens on: physical (`top`, `right`, `bottom`, `left`) or logical
 * (`inline-start` / `inline-end`, the start and end of the reading direction: `left` / `right` in
 * a left-to-right document, mirrored in a right-to-left one). Left out, a desktop menu opens
 * toward the page, at the `inline-end` of a `left` sidebar and the `inline-start` of a `right`
 * one, and a mobile one below its row.
 */
export type SidebarMenuSide = 'top' | 'right' | 'bottom' | 'left' | 'inline-start' | 'inline-end';
export type SidebarMenuAlign = 'start' | 'center' | 'end';
export type SidebarIcon = Slot | string;
/** How an active row is painted. Soft is the shared selected recipe, solid its loud counterpart. */
export type SidebarActiveVariant = 'soft' | 'outline' | 'solid';
/** How a menu entry's leading icon is drawn: bare glyph, or a tinted rounded square around it. */
export type SidebarIconVariant = 'bare' | 'tile';

export type SidebarWidthChangePayload = {
	/** The sidebar's expanded width after the change. */
	width: string;
	/** True when the width changed because of direct pointer or keyboard input. */
	isUserInteraction: boolean;
};

export type SidebarResizableOptions = {
	/** Minimum expanded width before the sidebar collapses to icons. */
	minWidth?: string | number;
	/** Maximum expanded width. */
	maxWidth?: string | number;
	/** Width below which dragging collapses the sidebar. Defaults to 75% past minWidth. */
	collapseThreshold?: string | number;
	/** Keyboard resize step in pixels. */
	keyboardStep?: number;
	/** Optional localStorage key used to persist the expanded width. */
	storageKey?: string;
	/**
	 * Fires on every expanded-width change: continuously while the user resizes
	 * (`isUserInteraction: true`) and once when a stored width is restored
	 * (`isUserInteraction: false`).
	 */
	onWidthChange?: (payload: SidebarWidthChangePayload) => void;
};

export type SidebarResizable = boolean | SidebarResizableOptions;

export type SidebarApi = {
	/** Desktop open state. */
	readonly open: boolean;
	/** Expanded or collapsed desktop state. */
	readonly state: SidebarState;
	/** Semantic desktop display state, with offcanvas collapse reported as hidden. */
	readonly displayState: SidebarDisplayState;
	/** True while a hover peek renders the collapsed panel at full width over the page. */
	readonly isPeeking: boolean;
	/** Whether the viewport is below the mobile breakpoint. */
	readonly isMobile: boolean;
	/** Mobile drawer open state. */
	readonly openMobile: boolean;
	/** Collapse behavior used by the sidebar. */
	readonly collapsible: SidebarCollapsible;
	/** Side the sidebar is anchored to. */
	readonly side: SidebarSide;
	/** Toggle the mobile drawer or desktop sidebar depending on viewport. */
	toggle: () => void;
	/** Set the desktop open state. */
	setOpen: (open: boolean) => void;
	/** Set the semantic desktop display state. */
	setDisplayState: (state: SidebarDisplayState) => void;
	/** Set the mobile drawer open state. */
	setOpenMobile: (open: boolean) => void;
	/** The view on screen when `views` is set, undefined otherwise. */
	readonly view: string | undefined;
	/** Show another view. Its depth against the current one picks the slide direction. */
	setView: (view: string) => void;
};

export type SidebarActivityBarItem = {
	/** Stable identity used as the render key. Defaults to the label and index. */
	id?: string;
	/** Icon rendered inside the square. Required: the row has no visible label. */
	icon: Slot | string;
	/** Accessible name, and the default tooltip text. */
	label: string;
	/** Link href. Renders an anchor instead of a button. */
	href?: string;
	/** Anchor target, used only with href. */
	target?: string;
	/** Anchor rel, used only with href. */
	rel?: string;
	/** Native click handler. */
	onclick?: (event: MouseEvent) => void;
	/** Whether this item represents the current page. Adds aria-current="page". */
	isActive?: boolean;
	/**
	 * Badge rendered at the outer top corner. An empty string renders a bare dot; any other
	 * value renders as the badge content. A string or number badge joins the accessible name;
	 * a dot is decorative, so put its meaning in `label`.
	 */
	badge?: Slot | string | number;
	/** Disable interaction. */
	disabled?: boolean;
	/** Tooltip text. Defaults to label; set false to suppress the tooltip. */
	tooltip?: string | false;
	/**
	 * Makes the square the trigger of a Popover rendered with these props, its panel in
	 * `children`: the square carries `aria-haspopup`, `aria-expanded` and `aria-controls`, toggles
	 * the panel, gets focus back when it closes, and hides its tooltip while it is open. `open` and
	 * `onOpenChange` keep it controlled. `onclick` runs first; `event.preventDefault()` there keeps
	 * it from toggling. The item renders a button, so `href` is ignored.
	 */
	popover?: Omit<PopoverProps, 'trigger'>;
};

export type SidebarActivityBarSelectPayload = {
	/** The activated item. */
	item: SidebarActivityBarItem;
	/** Position in the rendered column, counting items then footerItems. */
	index: number;
};

export type SidebarActivityBar = {
	/** Items rendered from the top of the column. */
	items: SidebarActivityBarItem[];
	/** Items pinned to the end of the column. */
	footerItems?: SidebarActivityBarItem[];
	/** Custom content rendered before the first item. */
	header?: Snippet;
	/** Custom content rendered after the pinned items. */
	footer?: Snippet;
	/** Column thickness. Defaults to '3rem'. */
	width?: string;
	/** Accessible name for the column landmark. */
	label?: string;
	/** Fires when an item is activated, with the item and its position in one payload. */
	onSelect?: (payload: SidebarActivityBarSelectPayload) => void;
};

export type SidebarMenuActionDescriptor = {
	/** Trigger icon. Defaults to the horizontal dots icon. */
	icon?: SidebarIcon;
	/** Accessible label for the trigger. */
	label?: string;
	/** Icon-only ghost button scale. Defaults to the Sidebar size, so the trigger matches the row. */
	size?: Sizes;
	/** Menu items rendered in a PopupMenu. */
	menu?: MenuItem[];
	/** Native click handler for a plain action button, with the Sidebar API beside the event. */
	onclick?: (event: MouseEvent, api: SidebarApi) => void;
	/** Classes applied to the popup menu surface. */
	menuClass?: string;
	/**
	 * Preferred popup side, physical or logical (`inline-end`). Defaults to the side facing the
	 * page on desktop (logical, so it follows the reading direction) and `bottom` on mobile.
	 */
	menuSide?: SidebarMenuSide;
	/** Preferred popup alignment. */
	menuAlign?: SidebarMenuAlign;
};

export type SidebarMenuSubEntry = {
	/** Visible label. */
	label: string;
	/** Link href. */
	href?: string;
	/** Native click handler. */
	onclick?: (event: MouseEvent) => void;
	/** Leading icon. */
	icon?: SidebarIcon;
	/**
	 * Leading media in place of `icon` (a face, an avatar, a logo), in a box at the Sidebar's
	 * media size (`iconSize` scales it). An `svg` or `img` placed directly inside fills the box.
	 * The row takes the two-line height.
	 */
	media?: Snippet<[SidebarApi, SidebarMenuSubEntry]>;
	/**
	 * Second line under the label: a preview, a path, a status. Lighter, and truncated to one
	 * line. The row takes the two-line height.
	 */
	description?: string | Snippet;
	/**
	 * Short text at the end of the label's line: a time, « Hier ». The label truncates before it.
	 */
	meta?: string | Snippet;
	/** Whether this entry represents the current page. */
	isActive?: boolean;
	/** Disable interaction. */
	disabled?: boolean;
	/** Submenu row geometry scale. Defaults to the Sidebar size. */
	size?: Sizes;
	/** Role tint applied to the leading icon, through `data-color`. */
	iconColor?: Colors;
	/** Leading icon treatment. 'tile' paints a tinted rounded square around the glyph. */
	iconVariant?: SidebarIconVariant;
	/** Trailing badge. */
	badge?: string | number;
	/**
	 * Tooltip text. An inline submenu row always shows its label, so it shows its tooltip whenever
	 * one is set (never on mobile). The collapsed row's flyout lists only each entry's label, icon,
	 * destination or handler, and active and disabled state: no tooltip, badge or action.
	 */
	tooltip?: string;
	/** Classes applied to the row button. */
	class?: string;
	/**
	 * Secondary action pinned to the row's end, like a top-level entry's: shown on hover or focus
	 * from `md` up and while its menu is open, always on touch-sized screens.
	 */
	action?: Snippet<[SidebarApi]> | SidebarMenuActionDescriptor;
	/**
	 * Content rendered at the row's end, beside the label: a count, a Chip, an icon, a status dot,
	 * its own menu trigger. It sits beside the row's link or button, never inside it, so it may hold
	 * controls; the row's link is described by it. It stays visible before the `action`, and is
	 * hidden in icon-collapsed mode. It receives the row's entry, so one snippet can serve every
	 * row (`{#snippet suffix(api, entry)}`) and tell them apart by `entry.href`.
	 */
	suffix?: Snippet<[SidebarApi, SidebarMenuSubEntry]>;
};

type SidebarMenuEntryBase = {
	/** Visible label. */
	label: string;
	/** Leading icon. */
	icon?: SidebarIcon;
	/**
	 * Leading media in place of `icon` (a face, an avatar, a logo), in a box at the Sidebar's
	 * media size (`iconSize` scales it). An `svg` or `img` placed directly inside fills the box.
	 * It stays visible when the Sidebar collapses to icons, as an icon does.
	 */
	media?: Snippet<[SidebarApi, SidebarMenuEntry]>;
	/**
	 * Second line under the label: a preview, a path, a status. Lighter, and truncated to one
	 * line. The row then takes the large height (`size: 'large'` geometry) unless `size` is set.
	 */
	description?: string | Snippet;
	/**
	 * Short text at the end of the label's line: a time, « Hier ». The label truncates before it.
	 * Hidden in icon-collapsed mode, like `badge`.
	 */
	meta?: string | Snippet;
	/** Role tint applied to the leading icon, through `data-color`. */
	iconColor?: Colors;
	/** Leading icon treatment. 'tile' paints a tinted rounded square around the glyph. */
	iconVariant?: SidebarIconVariant;
	/** Whether this entry represents the current page. */
	isActive?: boolean;
	/** Trailing badge hidden in icon-collapsed mode. */
	badge?: string | number;
	/** Tooltip text for icon-collapsed mode. Defaults to label. */
	tooltip?: string;
	/** Disable interaction. */
	disabled?: boolean;
	/** Button style. */
	variant?: SidebarMenuButtonVariant;
	/** Button size. */
	size?: SidebarMenuButtonSize;
	/** Classes applied to the row button. */
	class?: string;
	/** Nested entries rendered as an inline submenu. */
	items?: SidebarMenuSubEntry[];
	/** Classes applied to the popup menu surface. */
	menuClass?: string;
	/**
	 * Preferred popup side, physical or logical (`inline-end`). Defaults to the side facing the
	 * page on desktop (logical, so it follows the reading direction) and `bottom` on mobile.
	 */
	menuSide?: SidebarMenuSide;
	/** Preferred popup alignment. */
	menuAlign?: SidebarMenuAlign;
	/** Set false to render nested items as an always-open submenu. */
	collapsible?: boolean;
	/** Classes applied to this entry's submenu. */
	subClass?: string;
	/** Whether the submenu starts open. */
	defaultOpen?: boolean;
	/** Secondary action pinned to the row edge. */
	action?: Snippet<[SidebarApi]> | SidebarMenuActionDescriptor;
	/**
	 * Content rendered at the row's end, beside the label: a count, a Chip, an icon, a status dot,
	 * its own menu trigger. It sits beside the row's link or button, never inside it, so it may hold
	 * controls; the row's link is described by it. It stays visible before the `action`, and is
	 * hidden in icon-collapsed mode. It receives the row's entry, so one snippet can serve every
	 * row (`{#snippet suffix(api, entry)}`) and tell them apart by `entry.href`.
	 */
	suffix?: Snippet<[SidebarApi, SidebarMenuEntry]>;
};

type SidebarMenuEntryNavigation = SidebarMenuEntryBase & {
	/** Link href. Mutually exclusive with menu and view. */
	href?: string;
	/**
	 * Native click handler. Mutually exclusive with menu. On a row with `items` and no `href`, it
	 * runs before the submenu toggles, inline or in the collapsed flyout; `event.preventDefault()`
	 * skips the toggle.
	 */
	onclick?: (event: MouseEvent) => void;
	/**
	 * Key of the `views` entry this row opens, sliding it in. Mutually exclusive with href, menu,
	 * and items.
	 */
	view?: string;
	/** Popup menu rows own the whole trigger, so they cannot also navigate. */
	menu?: never;
};

type SidebarMenuEntryMenu = SidebarMenuEntryBase & {
	/** Popup menu items rendered from the whole row. Mutually exclusive with href/onclick. */
	menu: MenuItem[];
	href?: never;
	onclick?: never;
	view?: never;
};

export type SidebarMenuEntry = SidebarMenuEntryNavigation | SidebarMenuEntryMenu;

export type SidebarSearch = {
	/** Input placeholder. */
	placeholder?: string;
	/** Accessible label. */
	label?: string;
	/** Controlled input value. */
	value?: string;
	/** Native input handler. */
	oninput?: (event: Event & { currentTarget: HTMLInputElement }) => void;
	/** Extra classes for the input. */
	class?: string;
};

export type SidebarTreeNode = {
	/** Visible name. */
	label: string;
	/** Icon override. */
	icon?: SidebarIcon;
	/** Leaf href. */
	href?: string;
	/** Native click handler. */
	onclick?: (event: MouseEvent) => void;
	/** Whether this node represents the current page. */
	isActive?: boolean;
	/** Whether this folder starts open. */
	defaultOpen?: boolean;
	/** Child nodes. */
	children?: SidebarTreeNode[];
};

/**
 * One panel content in `views`. Header and footer props left undefined come from the parent view,
 * then from the Sidebar's props; `null` removes an inherited one.
 */
export type SidebarView = {
	/** The view's name, shown on the back row of the views nested under it. */
	label?: string;
	/**
	 * Key of the view this one is nested under. A nested view opens with a back row to it, and
	 * on mobile a swipe toward the inline end goes back. A view without a parent is a top-level
	 * section.
	 */
	parent?: string;
	/** Groups rendered in the scrollable body. */
	items?: SidebarGroup[];
	/** Custom scrollable body. Overrides items. */
	content?: Snippet<[SidebarApi]>;
	/** Sticky top large menu row. */
	headerButton?: SidebarMenuButtonItem | null;
	/** Search box rendered in the header. */
	search?: SidebarSearch | null;
	/** Pinned menu rendered in the header. */
	headerMenu?: SidebarMenuEntry[] | null;
	/** Sticky top custom content. */
	header?: Snippet<[SidebarApi]> | null;
	/** Sticky bottom large menu row. */
	footerButton?: SidebarMenuButtonItem | null;
	/** Pinned menu rendered in the footer. */
	footerMenu?: SidebarMenuEntry[] | null;
	/** Sticky bottom custom content. */
	footer?: Snippet<[SidebarApi]> | null;
};

export type SidebarGroup = {
	/** Group label. Hidden in icon-collapsed mode. */
	label?: string;
	/**
	 * Decorative icon before the label text, in the label's ink and styled by the `groupLabel`
	 * theme part. Hidden with the label in icon-collapsed mode; the label stays the accessible name.
	 */
	icon?: SidebarIcon;
	/** Group actions pinned to the top-right corner. Pass an array to pin several. */
	action?: Snippet<[SidebarApi]> | SidebarMenuActionDescriptor | SidebarMenuActionDescriptor[];
	/** Menu entries in this group. */
	items?: SidebarMenuEntry[];
	/** Recursive tree nodes rendered instead of items. */
	tree?: SidebarTreeNode[];
	/** Whether the group itself can collapse. */
	collapsible?: boolean;
	/** Whether a collapsible group starts open. */
	defaultOpen?: boolean;
	/** Render a separator before this group when it is not first. */
	separator?: boolean;
	/** Classes applied to the group wrapper. */
	class?: string;
};

type SidebarMenuButtonItemBase = {
	/** Leading logo icon. Mutually exclusive with avatar. */
	icon?: SidebarIcon;
	/** Leading avatar data. */
	avatar?: { src?: string; alt?: string; fallback?: string };
	/** Visual row style. */
	variant?: 'default' | 'brand' | 'compact';
	/** Primary line. */
	title: string;
	/** Secondary line. Ignored for compact variant. */
	subtitle?: string;
	/**
	 * Trailing content. An icon is decorative; an action descriptor renders its own icon-only
	 * ghost button beside the row, so the row and its trailing control stay separately clickable.
	 * Defaults to a chevron when a menu is set.
	 */
	trailing?: SidebarIcon | false | SidebarMenuActionDescriptor;
	/**
	 * Preferred popup side, physical or logical (`inline-end`). Defaults to the side facing the
	 * page on desktop (logical, so it follows the reading direction) and `bottom` on mobile.
	 */
	menuSide?: SidebarMenuSide;
	/** Preferred popup alignment. */
	menuAlign?: SidebarMenuAlign;
	/** Classes applied to the popup menu surface. */
	menuClass?: string;
	/** Classes applied to PopupMenu option icons. */
	menuIconClass?: string;
	/** Render an identity row above menu items. */
	menuShowLabel?: boolean;
	/** Open trigger background style. */
	openStyle?: 'accent' | 'muted';
	/** Classes applied to the button, link, or trigger. */
	class?: string;
	/** Classes applied to the leading media. */
	mediaClass?: string;
};

type SidebarMenuButtonLinkItem = SidebarMenuButtonItemBase & {
	/** Link href. Mutually exclusive with menu/onclick. */
	href: string;
	menu?: never;
	onclick?: never;
};

type SidebarMenuButtonActionItem = SidebarMenuButtonItemBase & {
	/** Native click handler, with the Sidebar API beside the event. Mutually exclusive with menu/href. */
	onclick?: (event: MouseEvent, api: SidebarApi) => void;
	href?: never;
	menu?: never;
};

type SidebarMenuButtonMenuItem = SidebarMenuButtonItemBase & {
	/** Popup menu items. Mutually exclusive with href/onclick. */
	menu: MenuItem[];
	href?: never;
	onclick?: never;
};

export type SidebarMenuButtonItem =
	SidebarMenuButtonLinkItem | SidebarMenuButtonActionItem | SidebarMenuButtonMenuItem;

type SidebarOwnProps = {
	/** How this appears to AI agents under `<Theme webmcp>`: nothing to set for it to work, options to refine it, `false` to keep it from agents. */
	tool?: WebMCPToolProp;
	/** Bindable reference to the root wrapper or panel. */
	ref?: HTMLElement | null;
	/** Bindable desktop open state. */
	open?: boolean;
	/** Initial desktop open state when open is omitted. Defaults to true. */
	defaultOpen?: boolean;
	/** Fires once for each library-originated desktop open state change. */
	onOpenChange?: (open: boolean) => void;
	/** Bindable semantic desktop display state. */
	displayState?: SidebarDisplayState;
	/** Fires once for each library-originated semantic desktop display state change. */
	onDisplayStateChange?: (state: SidebarDisplayState) => void;
	/** Side the sidebar is anchored to. */
	side?: SidebarSide;
	/** Sidebar geometry and surface relationship. Inset uses an integrated navigation well; split uses detached surfaces. */
	variant?: SidebarVariant;
	/** Typography, icon, and item-height scale. */
	size?: SidebarSize;
	/** Icon and leading-media scale inside the panel, on its own. Defaults to `size`. */
	iconSize?: SidebarSize;
	/** How active rows are painted. Defaults to 'soft', the shared selected recipe. */
	activeVariant?: SidebarActiveVariant;
	/** Spacing density for section padding, gaps, and nested navigation. */
	density?: SidebarDensity;
	/** Collapse behavior. Icon mode falls back to offcanvas when a data-driven row has no icon. */
	collapsible?: SidebarCollapsible;
	/** Render a full resizing layout or only the visible navigation panel. */
	mode?: SidebarMode;
	/** Use viewport sizing/fixed positioning or contained sizing/absolute positioning. */
	frame?: SidebarFrame;
	/** Text direction forwarded to the mobile drawer. */
	dir?: 'ltr' | 'rtl';
	/** Expanded desktop width. */
	width?: string;
	/** Enable pointer and keyboard resizing for the expanded sidebar width. */
	resizable?: SidebarResizable;
	/** Width when collapsed to icons. */
	widthIcon?: string;
	/** Mobile drawer width. */
	widthMobile?: string;
	/** Ctrl/Cmd shortcut key. Set false to disable. */
	keyboardShortcut?: string | false;
	/** Render an edge rail that toggles the sidebar. True uses the thin line style. */
	rail?: SidebarRail;
	/** Open hidden offcanvas sidebars when the pointer reaches the screen edge. */
	edgeReveal?: boolean;
	/** Temporarily expand an icon-collapsed sidebar while the pointer or focus is inside it. */
	expandOnHover?: boolean;
	/** Icon rail pinned outside the sidebar panel, visible in every display state. Layout mode only. */
	activityBar?: SidebarActivityBar;
	/** Items rendered in the scrollable body. Each item is a labelled sidebar group. */
	items?: SidebarGroup[];
	/**
	 * Named panel contents, one on screen at a time, replacing `items` and `content`. Changing
	 * the view slides between them: deeper views push in, shallower ones slide back, sections at
	 * the same depth crossfade. Header and footer props a view leaves out come from its parent,
	 * then from the Sidebar's own props.
	 */
	views?: Record<string, SidebarView>;
	/** Bindable key of the view on screen. Defaults to `defaultView`, then the first view. */
	view?: string;
	/** Initial view when `view` is omitted. */
	defaultView?: string;
	/** Fires once for each library-originated view change: a view row, a back row, a swipe. */
	onViewChange?: (view: string) => void;
	/** Classes applied to the outer wrapper. */
	class?: string;
	/** Indicator style for collapsible menu items. */
	collapseIcon?: DisclosureIndicator;
	/** Tooltip behavior for icon rows. */
	tooltips?: SidebarTooltipMode;
	/** Sticky top large menu row. */
	headerButton?: SidebarMenuButtonItem;
	/** Search box rendered in the header. */
	search?: SidebarSearch;
	/** Pinned menu rendered in the header. */
	headerMenu?: SidebarMenuEntry[];
	/** Sticky top custom content. */
	header?: Snippet<[SidebarApi]>;
	/** Custom scrollable nav body. Overrides items. */
	content?: Snippet<[SidebarApi]>;
	/** Sticky bottom large menu row. */
	footerButton?: SidebarMenuButtonItem;
	/** Pinned menu rendered in the footer. */
	footerMenu?: SidebarMenuEntry[];
	/** Sticky bottom custom content. */
	footer?: Snippet<[SidebarApi]>;
	/** Main content rendered beside the sidebar in layout mode. */
	children?: Snippet<[SidebarApi]>;
	/** Full-width bar rendered above the sidebar row. */
	banner?: Snippet<[SidebarApi]>;
	/** Per-instance theme overrides. */
	theme?: SidebarThemeProps;
};

type SidebarRootAttributes = Partial<
	Pick<HTMLAttributes<HTMLDivElement>, 'id' | 'style' | 'title'>
> & {
	[dataAttribute: `data-${string}`]: string | number | boolean | null | undefined;
};

export type SidebarProps = WithAttachments<SidebarRootAttributes & SidebarOwnProps>;
