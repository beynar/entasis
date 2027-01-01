<script lang="ts" module>
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';
	import type { FieldState, FieldValidatorResult } from '../Field/field.state.svelte.js';
	import { JSON_EDITOR_I18N } from './jsonEditor.messages.js';
	import type { JsonEditorMode, JsonEditorProps } from './jsonEditor.props.js';
	import type { JsonValue } from './jsonEditor.schema.js';

	export type JsonEditorCheck = (value: JsonValue) => FieldValidatorResult;

	/** What the frame of the editor hands to what it holds: the toolbar, the rows, the JSON text. */
	export type JsonEditorBodyProps = Pick<
		JsonEditorProps,
		| 'api'
		| 'schema'
		| 'onIssuesChange'
		| 'validationMode'
		| 'size'
		| 'density'
		| 'controls'
		| 'typeIcons'
		| 'expandDepth'
		| 'descriptions'
		| 'keyWidth'
		| 'i18n'
		| 'theme'
		| 'tool'
		| 'label'
		| 'onValidate'
	> & {
		id: string;
		field: FieldState<'json'>;
		mode: JsonEditorMode;
		onModeChange: (mode: JsonEditorMode) => void;
		/** What a submit asks of the value: the schema first, then the app's own rule. */
		check: JsonEditorCheck;
	};
</script>

<script lang="ts">
	import { useDefaultDensity } from '$lib/components/Theme/theme.state.svelte.js';
	import { BROWSER } from 'esm-env';
	import IconSwap from '$lib/transitions/IconSwap.svelte';
	import { tick, untrack } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { useClipboard } from '$lib/utils/useClipboard.svelte.js';
	import { useLiveAnnouncer } from '$lib/utils/useLiveAnnouncer.svelte.js';
	import { useWebMCPExposure } from '$lib/utils/webmcp/webmcp.exposure.svelte.js';
	import { tooltip } from '../../Tooltip/tooltip.attachment.svelte.js';
	import { arrowsInSimpleIcon } from '../../Icons/arrowsInSimple.js';
	import { arrowsOutSimpleIcon } from '../../Icons/arrowsOutSimple.js';
	import { checkIcon } from '../../Icons/check.js';
	import { copySimpleIcon } from '../../Icons/copySimple.js';
	import { warningCircleIcon } from '../../Icons/warningCircle.js';
	import PopupMenu from '../../PopupMenu/PopupMenu.svelte';
	import type { MenuItem } from '../../Menu/menu.props.js';
	import SegmentedControl from '../../SegmentedControl/SegmentedControl.svelte';
	import JsonEditorNode from './JsonEditorNode.svelte';
	import JsonEditorRaw from './JsonEditorRaw.svelte';
	import type { JsonEditorControl } from './jsonEditor.props.js';
	import {
		JsonEditorState,
		setJsonEditor,
		type JsonEditorMenu
	} from './jsonEditor.state.svelte.js';
	import { useJsonEditorTheme } from './jsonEditor.theme.js';
	import type { JsonEditorToolSource } from './jsonEditor.webmcp.js';

	let {
		id,
		field,
		label,
		onValidate,
		mode,
		onModeChange,
		api = $bindable(),
		check = $bindable(),
		schema,
		onIssuesChange,
		validationMode,
		size = 'small',
		density: densityProp,
		controls = true,
		typeIcons = true,
		expandDepth = 2,
		descriptions = 'inline',
		keyWidth,
		i18n,
		theme,
		tool
	}: JsonEditorBodyProps = $props();

	const density = $derived(useDefaultDensity(densityProp));
	const t = $derived(useScopedI18n(JSON_EDITOR_I18N, i18n));
	const classes = $derived(useJsonEditorTheme(theme));

	const locked = $derived(field.disabled || field.readOnly);

	let rootElement = $state<HTMLElement | null>(null);
	let menu = $state<JsonEditorMenu | null>(null);
	let menuOpen = $state(false);
	const announcer = useLiveAnnouncer(id);

	const editor: JsonEditorState = new JsonEditorState({
		get value() {
			// A free editor without a value is an empty object waiting for its first key.
			return field.value ?? (schema === undefined ? {} : undefined);
		},
		get schema() {
			return schema;
		},
		get t() {
			return t;
		},
		get messages() {
			return field.messages;
		},
		get classes() {
			return classes;
		},
		get size() {
			return size;
		},
		get density() {
			return density;
		},
		get typeIcons() {
			return typeIcons;
		},
		get descriptions() {
			return descriptions;
		},
		get expandDepth() {
			return expandDepth;
		},
		get keyWidth() {
			return keyWidth;
		},
		get locked() {
			return locked;
		},
		get showEveryIssue() {
			return validationMode === 'change';
		},
		get root() {
			return rootElement;
		},
		commit: (next) => field.setValue((next ?? null) as JsonValue | null),
		announce: (message) => announcer.announce(message),
		openMenu: (next) => {
			menu = next;
			menuOpen = false;
			void tick().then(() => (menuOpen = true));
		}
	});
	setJsonEditor(editor);

	useWebMCPExposure<JsonEditorToolSource>(
		() => import('./jsonEditor.webmcp.js'),
		{
			get tool() {
				return tool;
			},
			// Out of agents' reach while it sits in a `data-webmcp-off` zone.
			get root() {
				return rootElement;
			},
			get label() {
				return label;
			},
			get schema() {
				return schema;
			},
			get value() {
				return editor.value;
			},
			get disabled() {
				return field.disabled;
			},
			get readOnly() {
				return field.readOnly;
			},
			get issues() {
				return editor.issues;
			},
			replace: (next) => editor.replace(next)
		},
		// In a Form, the value is a field of the form's own tool.
		() => field.form === undefined
	);

	const checkValue: JsonEditorCheck = (next) => {
		editor.reveal();
		const count: number = editor.issues.length;
		if (count > 0) return t.jsonIssueCount(count);
		return onValidate?.(next);
	};

	const validate = () => {
		editor.reveal();
		field.validate();
		return editor.issues.length === 0 && !field.hasError;
	};

	if (BROWSER) {
		check = checkValue;
		api = {
			get issues() {
				return editor.issues;
			},
			validate,
			expandAll: () => editor.setAllOpen(true),
			collapseAll: () => editor.setAllOpen(false),
			focus: (path) => editor.focusPath(path)
		};
	}

	let lastIssues = '';
	$effect(() => {
		const issues = editor.issues;
		const signature = JSON.stringify(issues);
		if (signature === lastIssues) return;
		const first = lastIssues === '' && issues.length === 0;
		lastIssues = signature;
		if (!first) untrack(() => onIssuesChange?.(issues));
	});

	const onHistoryKey = (event: KeyboardEvent) => {
		if (event.defaultPrevented || event.isComposing || event.altKey || locked) return;
		if (!event.metaKey && !event.ctrlKey) return;
		const key = event.key.toLowerCase();
		const undo = key === 'z' && !event.shiftKey;
		const redo = (key === 'z' && event.shiftKey) || (key === 'y' && event.ctrlKey);
		if (!undo && !redo) return;
		// The JSON text and a key still being named are their own undo: nothing has reached the value.
		if (mode === 'json') return;
		if (event.target instanceof Element && event.target.closest('[data-json-key-draft]')) return;
		if (undo ? editor.undo() : editor.redo()) event.preventDefault();
	};

	const showControl = (control: JsonEditorControl) =>
		controls === true || (Array.isArray(controls) && controls.includes(control));
	const hasToolbar = $derived(controls !== false && (controls === true || controls.length > 0));

	const clipboard = useClipboard();
	const copyLabel = $derived(
		clipboard.failed ? t.copyFailed : clipboard.copied ? t.jsonCopied : t.jsonCopy
	);
	$effect(() => {
		if (clipboard.failed || clipboard.copied) announcer.announce(copyLabel);
	});
	const copyJson = () => {
		const current = field.value;
		clipboard.copy(
			current === null || current === undefined ? '' : JSON.stringify(current, null, 2)
		);
	};

	const modeItems = $derived([
		{ value: 'tree' as const, label: t.jsonViewTree },
		{ value: 'json' as const, label: t.jsonViewRaw }
	]);

	const iconSize = $derived(size === 'large' ? 16 : 14);
	const shownIssues = $derived(editor.shownIssues);

	const focusFirstIssue = () => {
		const first = shownIssues[0];
		if (first) void editor.focusPath(first.path);
	};

	const menuItems = $derived<MenuItem[]>(
		(menu?.items ?? []).map((item) => ({
			type: 'option',
			key: item.key,
			title: item.label,
			prefix: item.icon,
			suffix: item.checked ? checkIcon : undefined,
			color: item.danger ? 'danger' : undefined,
			disabled: item.disabled,
			onclick: item.action
		}))
	);

	$effect(() => {
		void field.value;
		clipboard.reset();
	});

	// Native forms take their data from the hidden input: the controls of the rows name nothing the
	// form should see, so they point at a form that does not exist.
	const detachedForm = `${id}-detached`;
	const detachControls: Attachment<HTMLElement> = (tree) => {
		const mark = () => {
			for (const control of tree.querySelectorAll('input, select, textarea')) {
				if (control.getAttribute('form') !== detachedForm) {
					control.setAttribute('form', detachedForm);
				}
			}
		};
		mark();
		const observer = new MutationObserver(mark);
		observer.observe(tree, { childList: true, subtree: true });
		return () => observer.disconnect();
	};
</script>

<!-- Focusable so that a press on an empty part of it, or an undone row going away, leaves the
     shortcuts reachable. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	bind:this={rootElement}
	data-slot="json-editor"
	data-mode={mode}
	data-size={size}
	tabindex="-1"
	onkeydown={onHistoryKey}
	class={classes.root({ disabled: field.disabled, invalid: field.hasError })}
>
	{#if hasToolbar}
		<div class={classes.toolbar({ size })} data-slot="json-editor-toolbar">
			<div class={classes.toolbarGroup()}>
				{#if showControl('expand') && mode === 'tree'}
					<button
						type="button"
						class={classes.toolbarButton({ size })}
						aria-label={t.jsonExpandAll}
						onclick={() => editor.setAllOpen(true)}
						{@attach tooltip({ content: t.jsonExpandAll, size: 'small' })}
					>
						{@render arrowsOutSimpleIcon({ size: iconSize })}
					</button>
					<button
						type="button"
						class={classes.toolbarButton({ size })}
						aria-label={t.jsonCollapseAll}
						onclick={() => editor.setAllOpen(false)}
						{@attach tooltip({ content: t.jsonCollapseAll, size: 'small' })}
					>
						{@render arrowsInSimpleIcon({ size: iconSize })}
					</button>
				{/if}
				{#if showControl('copy')}
					<button
						type="button"
						class={classes.toolbarButton({ size })}
						aria-label={copyLabel}
						onclick={copyJson}
						{@attach tooltip({
							content: copyLabel,
							size: 'small'
						})}
					>
						<IconSwap swapped={clipboard.copied || clipboard.failed} pulse>
							{#snippet from()}{@render copySimpleIcon({ size: iconSize })}{/snippet}
							{#snippet to()}
								{#if clipboard.failed}
									<span class="text-danger">{@render warningCircleIcon({ size: iconSize })}</span>
								{:else}{@render checkIcon({ size: iconSize })}{/if}
							{/snippet}
						</IconSwap>
					</button>
				{/if}
				{#if shownIssues.length > 0 && mode === 'tree'}
					<button type="button" class={classes.issueCount({ size })} onclick={focusFirstIssue}>
						{@render warningCircleIcon({ size: iconSize })}
						{t.jsonIssueCount(shownIssues.length)}
					</button>
				{/if}
			</div>
			{#if showControl('mode')}
				<SegmentedControl
					size="small"
					label={t.jsonViewLabel}
					items={modeItems}
					value={mode}
					onValueChange={onModeChange}
				/>
			{/if}
		</div>
	{/if}

	{#if mode === 'tree'}
		<div class={classes.tree({ size })} data-slot="json-editor-tree" {@attach detachControls}>
			<JsonEditorNode
				path={[]}
				value={editor.value as JsonValue | undefined}
				schema={editor.rootSchema}
				depth={0}
				rowId="{id}-root"
				name={typeof label === 'string' ? label : t.jsonViewRaw}
				kind="root"
			/>
		</div>
	{:else}
		<div {@attach detachControls}>
			<JsonEditorRaw />
		</div>
	{/if}
	<span class="sr-only" {...announcer.regionAttrs}>{announcer.message}</span>
</div>

{#if menu}
	<PopupMenu
		bind:open={menuOpen}
		ref={menu.anchor}
		trigger={false}
		tool={false}
		position="bottom-start"
		offset={4}
		fitTrigger={false}
		menu={{ items: menuItems, density: 'compact', focusOnMount: true }}
		onAfterClose={() => {
			const anchor = menu?.anchor;
			if (anchor?.isConnected) anchor.focus();
			menu = null;
		}}
	/>
{/if}
