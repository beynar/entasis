export interface PackageConditions {
	types?: string;
	svelte?: string;
	default: string;
}

export interface ComponentDocumentation {
	id: string;
	route: string;
	category: string;
	label: string;
}

export interface McpDescription {
	source: string;
	exportName: string;
}

export type ExportedSymbols = string[] | { pattern: string[]; modules: Record<string, string[]> };

export interface ComponentContractEntry {
	id: string;
	subpath: string | null;
	sourceIndex: string;
	exportedSymbols: ExportedSymbols;
	exports: string | PackageConditions | null;
	docs: ComponentDocumentation[];
	mcp: McpDescription | null;
	capabilities: string[];
	relatedComponents: string[];
	visibility: 'public' | 'internal';
}

interface ComponentOptions {
	docs?: false | ComponentDocumentation[];
	mcp?: false;
	related?: string[];
	visibility?: ComponentContractEntry['visibility'];
}

const toCamelCase = (value: string) =>
	value.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());

const packageConditions = (sourceIndex: string, hasSvelteCondition = true): PackageConditions => {
	const output = `./dist/${sourceIndex.replace(/^src\/lib\//, '').replace(/\.ts$/, '.js')}`;
	const types = output.replace(/\.js$/, '.d.ts');
	return hasSvelteCondition
		? { types, svelte: output, default: output }
		: { types, default: output };
};

const component = (
	id: string,
	sourceDirectory: string,
	category: string,
	label: string,
	options: ComponentOptions = {}
): Omit<ComponentContractEntry, 'exportedSymbols'> => {
	const sourceIndex = `src/lib/${sourceDirectory}/index.ts`;
	const descriptionName = toCamelCase(id);
	const docs =
		options.docs === false
			? []
			: (options.docs ?? [
					{
						id,
						route: `${category === 'Utilities' ? '/utilities' : '/components'}/${id}`,
						category,
						label
					}
				]);

	return {
		id,
		subpath: `./${id}`,
		sourceIndex,
		exports: packageConditions(sourceIndex),
		docs,
		mcp:
			options.mcp === false
				? null
				: {
						source: `${sourceDirectory}/${descriptionName}.mcp.js`,
						exportName: `${descriptionName}Description`
					},
		capabilities: ['svelte', 'component', toCamelCase(category.toLowerCase().replaceAll(' ', '-'))],
		relatedComponents: options.related ?? [],
		visibility: options.visibility ?? 'public'
	};
};

const docs = (
	id: string,
	route: string,
	category: string,
	label: string
): ComponentDocumentation => ({ id, route, category, label });

const entries: Omit<ComponentContractEntry, 'exportedSymbols'>[] = [
	{
		id: 'package-json',
		subpath: './package.json',
		sourceIndex: 'package.json',
		exports: './package.json',
		docs: [],
		mcp: null,
		capabilities: ['package-metadata'],
		relatedComponents: [],
		visibility: 'public'
	},

	component('ai-conversation', 'components/AIConversation', 'AI', 'Conversation', {
		related: ['ai-thread', 'ai-composer', 'ai-message']
	}),
	component('ai-ask-user-question', 'components/AIAskUserQuestion', 'AI', 'Ask user question', {
		related: ['ai-chat', 'ai-message']
	}),
	component('ai-chat', 'components/AIChat', 'AI', 'Chat', {
		related: ['ai-conversation', 'ai-thread', 'ai-composer']
	}),
	component('ai-context', 'components/AIContext', 'AI', 'Context', {
		related: ['ai-chat', 'ai-conversation']
	}),
	component('ai-thread', 'components/AIThread', 'AI', 'Thread', {
		related: ['ai-thread-toc', 'ai-conversation', 'ai-message', 'ai-tool']
	}),
	component('ai-thread-toc', 'components/AIThreadToc', 'AI', 'Thread TOC', {
		related: ['ai-thread', 'scroll-area', 'hover-card']
	}),
	component('ai-message', 'components/AIMessage', 'AI', 'Message', {
		related: ['ai-message-actions', 'ai-marker', 'ai-tool']
	}),
	component('ai-message-actions', 'components/AIMessageActions', 'AI', 'Message actions', {
		related: ['ai-message']
	}),
	component('ai-marker', 'components/AIMarker', 'AI', 'Marker', {
		related: ['ai-message', 'ai-thread']
	}),
	component('ai-model-selector', 'components/AIModelSelector', 'AI', 'Model selector', {
		related: ['ai-composer', 'ai-chat']
	}),
	component('ai-composer', 'components/AIComposer', 'AI', 'Composer', {
		related: ['ai-suggestion', 'ai-model-selector', 'ai-chat']
	}),
	component('ai-reasoning', 'components/AIReasoning', 'AI', 'Reasoning', {
		related: ['ai-message', 'ai-tool']
	}),
	component('ai-suggestion', 'components/AISuggestion', 'AI', 'Suggestion', {
		related: ['ai-composer', 'ai-chat']
	}),
	component('ai-tool', 'components/AITool', 'AI', 'Tool', {
		related: ['ai-message']
	}),
	component('ai-file-preview', 'components/AIFilePreview', 'AI', 'File preview', {
		docs: false,
		related: ['ai-message', 'document-viewer']
	}),

	component('aspect-ratio', 'components/AspectRatio', 'Layout', 'Aspect ratio'),
	component('card', 'components/Card', 'Layout', 'Card', {
		related: ['stack', 'grid']
	}),
	component('grid', 'components/Grid', 'Layout', 'Grid', {
		docs: [
			docs('grid', '/components/grid', 'Layout', 'Grid'),
			docs('grid-span', '/components/grid-span', 'Layout', 'Grid span')
		],
		related: ['stack', 'card']
	}),
	component('dnd-grid', 'components/DndGrid', 'Layout', 'Drag and drop grid', {
		related: ['grid', 'kanban', 'resizable']
	}),
	component('heading', 'components/Heading', 'Layout', 'Heading'),
	component('resizable', 'components/Resizable', 'Layout', 'Resizable'),
	component('scroll-area', 'components/ScrollArea', 'Layout', 'Scroll area'),
	component('separator', 'components/Separator', 'Layout', 'Separator'),
	component('stack', 'components/Stack', 'Layout', 'Stack', {
		related: ['grid', 'card']
	}),
	component('theme-scope', 'components/ThemeScope', 'Layout', 'Theme scope', {
		related: ['theme', 'card', 'stack']
	}),

	component('app-shell', 'components/AppShell', 'Shells', 'App shell', {
		related: ['page-shell', 'sidebar']
	}),
	component('page-shell', 'components/PageShell', 'Shells', 'Page shell', {
		related: ['app-shell', 'sidebar']
	}),
	component('sidebar', 'components/Sidebar', 'Shells', 'Sidebar', {
		related: ['app-shell', 'page-shell']
	}),

	component('button', 'components/Button', 'Actions', 'Button', {
		related: ['button-group', 'toggle-button']
	}),
	component('button-group', 'components/ButtonGroup', 'Actions', 'Button group', {
		related: ['button', 'segmented-control']
	}),
	component('segmented-control', 'components/SegmentedControl', 'Actions', 'Segmented control', {
		related: ['toggle-button-group', 'button-group']
	}),
	component('toggle-button', 'components/ToggleButton', 'Actions', 'Toggle button', {
		related: ['toggle-button-group', 'button']
	}),
	component('toggle-button-group', 'components/ToggleButtonGroup', 'Actions', 'Toggle group', {
		related: ['toggle-button', 'segmented-control']
	}),
	component('toggle-menu', 'components/ToggleMenu', 'Actions', 'Toggle menu', {
		related: ['selection-menu', 'menu']
	}),
	component('selection-menu', 'components/SelectionMenu', 'Actions', 'Selection menu', {
		related: ['toggle-menu', 'select']
	}),

	component('ask', 'components/Form/Ask', 'Forms', 'Ask', { docs: false }),
	component('field', 'components/Form/Field', 'Forms', 'Field', {
		docs: false,
		related: ['form']
	}),
	component('address-input', 'components/Form/AddressInput', 'Forms', 'Address input', {
		related: ['address', 'autocomplete']
	}),
	component('autocomplete', 'components/Form/Autocomplete', 'Forms', 'Autocomplete', {
		related: ['combobox', 'text-input', 'tags-input']
	}),
	component('calendar', 'components/Form/Calendar', 'Forms', 'Calendar', {
		related: ['date-input', 'date-selector', 'mini-calendar']
	}),
	component('checkbox', 'components/Form/Checkbox', 'Forms', 'Checkbox'),
	component('checkboxes-input', 'components/Form/CheckboxesInput', 'Forms', 'Checkboxes', {
		docs: [docs('checkboxes-input', '/components/checkboxes', 'Forms', 'Checkboxes')],
		related: ['checkbox', 'radio-input']
	}),
	component('color-input', 'components/Form/ColorInput', 'Forms', 'Color input', {
		related: ['color-picker']
	}),
	component('color-picker', 'components/Form/ColorPicker', 'Forms', 'Color picker', {
		related: ['color-input']
	}),
	component('combobox', 'components/Form/Combobox', 'Forms', 'Combobox', {
		related: ['select', 'tags-input', 'autocomplete']
	}),
	component('date-input', 'components/Form/DateInput', 'Forms', 'Date input', {
		related: ['date-selector', 'calendar']
	}),
	component('date-selector', 'components/Form/DateSelector', 'Forms', 'Date selector', {
		related: ['date-input', 'calendar']
	}),
	component('file-input', 'components/Form/File', 'Forms', 'File', {
		docs: [docs('file-input', '/components/file', 'Forms', 'File')]
	}),
	component('form', 'components/Form/Form', 'Forms', 'Form', {
		related: ['multi-step-form']
	}),
	component('json-editor', 'components/Form/JsonEditor', 'Forms', 'JSON editor'),
	component('key-value-input', 'components/Form/KeyValueInput', 'Forms', 'Key value input'),
	component('masked-input', 'components/Form/MaskedInput', 'Forms', 'Masked input', {
		related: ['text-input', 'pin-input', 'phone-input']
	}),
	component('multi-step-form', 'components/Form/MultiStepForm', 'Forms', 'Multi-step form', {
		related: ['form', 'stepper']
	}),
	component('number-input', 'components/Form/NumberInput', 'Forms', 'Number input', {
		related: ['slider', 'text-input']
	}),
	component('password-input', 'components/Form/PasswordInput', 'Forms', 'Password', {
		docs: [docs('password-input', '/components/password', 'Forms', 'Password')],
		related: ['text-input']
	}),
	component('phone-input', 'components/Form/PhoneInput', 'Forms', 'Phone', {
		docs: [docs('phone-input', '/components/phone', 'Forms', 'Phone')],
		related: ['text-input']
	}),
	component('pin-input', 'components/Form/PinInput', 'Forms', 'Pin input', {
		related: ['text-input']
	}),
	component('radio-input', 'components/Form/RadioInput', 'Forms', 'Radios', {
		docs: [docs('radio-input', '/components/radios', 'Forms', 'Radios')],
		related: ['checkboxes-input', 'select']
	}),
	component('rating-input', 'components/Form/RatingInput', 'Forms', 'Rating input', {
		related: ['rating']
	}),
	component('rich-text-input', 'components/RichTextInput', 'Forms', 'Rich text input', {
		related: ['text-area', 'markdown']
	}),
	component('select', 'components/Form/Select', 'Forms', 'Select', {
		related: ['combobox', 'selection-menu']
	}),
	component('signature-input', 'components/Form/SignatureInput', 'Forms', 'Signature input', {
		related: ['voice-input', 'file-input']
	}),
	component('slider', 'components/Form/Slider', 'Forms', 'Slider', {
		related: ['number-input']
	}),
	component('switch', 'components/Form/Switch', 'Forms', 'Switch', {
		related: ['checkbox', 'toggle-button']
	}),
	component('tag-group', 'components/Form/TagGroup', 'Forms', 'Tag group', {
		related: ['tags-input', 'chip']
	}),
	component('tags-input', 'components/Form/TagsInput', 'Forms', 'Tags input', {
		related: ['tag-group', 'combobox']
	}),
	component('text-input', 'components/Form/TextInput', 'Forms', 'Text input', {
		docs: [docs('text-input', '/components/textinput', 'Forms', 'Text input')],
		related: ['text-area', 'number-input']
	}),
	component('text-area', 'components/Form/TextArea', 'Forms', 'Textarea', {
		docs: [docs('text-area', '/components/textarea', 'Forms', 'Textarea')],
		related: ['text-input', 'rich-text-input']
	}),
	component('time-input', 'components/Form/TimeInput', 'Forms', 'Time input', {
		related: ['date-input', 'wheel-picker']
	}),
	component('transfer-list', 'components/TransferList', 'Forms', 'Transfer list', {
		related: ['checkboxes-input', 'sortable-list', 'select']
	}),
	component('upload-list', 'components/UploadList', 'Forms', 'Upload list', {
		related: ['file-input', 'file-format', 'progress']
	}),
	component('voice-input', 'components/Form/VoiceInput', 'Forms', 'Voice input', {
		related: ['text-input', 'ai-composer']
	}),
	component('wheel-picker', 'components/Form/WheelPicker', 'Forms', 'Wheel picker', {
		related: ['time-input', 'select', 'slider']
	}),

	component('address', 'components/Address', 'Data display', 'Address', {
		related: ['address-input']
	}),
	component('animated-number', 'components/AnimatedNumber', 'Data display', 'Animated number', {
		related: ['number-ticker', 'stat', 'countdown', 'meter']
	}),
	component('avatar', 'components/Avatar', 'Data display', 'Avatar', {
		docs: [
			docs('avatar', '/components/avatar', 'Data display', 'Avatar'),
			docs('avatar-group', '/components/avatar-group', 'Data display', 'Avatar group')
		]
	}),
	component('bullet-chart', 'components/BulletChart', 'Data display', 'Bullet chart', {
		related: ['gauge', 'meter', 'stat']
	}),
	component('chart', 'components/Chart', 'Data display', 'Chart'),
	component('chip', 'components/Chip', 'Data display', 'Chip', {
		related: ['tag-group']
	}),
	component('countdown', 'components/Countdown', 'Data display', 'Countdown', {
		related: ['stat', 'progress']
	}),
	component('event-calendar', 'components/EventCalendar', 'Data display', 'Event calendar', {
		related: ['calendar', 'gantt-chart']
	}),
	component('filter-bar', 'components/FilterBar', 'Data display', 'Filter bar', {
		related: ['data-table', 'kanban', 'combobox']
	}),
	component('funnel', 'components/Funnel', 'Data display', 'Funnel', {
		related: ['waterfall', 'bullet-chart', 'chart']
	}),
	component('gantt-chart', 'components/GanttChart', 'Data display', 'Gantt chart', {
		related: ['event-calendar', 'timeline']
	}),
	component('heat-map', 'components/HeatMap', 'Data display', 'Heat map', {
		related: ['chart', 'sparkline']
	}),
	component('kanban', 'components/Kanban', 'Data display', 'Kanban', {
		related: ['sortable-list']
	}),
	component('kbd', 'components/Kbd', 'Data display', 'Kbd'),
	component('metadata-list', 'components/MetadataList', 'Data display', 'Metadata list'),
	component('mini-calendar', 'components/MiniCalendar', 'Data display', 'Mini calendar', {
		related: ['calendar', 'date-input']
	}),
	component('number-ticker', 'components/NumberTicker', 'Data display', 'Number ticker', {
		related: ['animated-number', 'countdown', 'stat']
	}),
	component('radial-bar', 'components/RadialBar', 'Data display', 'Radial bar', {
		related: ['gauge', 'progress-circle', 'chart']
	}),
	component('rating', 'components/Rating', 'Data display', 'Rating', {
		related: ['rating-input']
	}),
	component('resource-list', 'components/ResourceList', 'Data display', 'Resource list', {
		related: ['data-table', 'metadata-list', 'sortable-list']
	}),
	component('sortable-list', 'components/SortableList', 'Data display', 'Sortable list', {
		related: ['kanban']
	}),
	component('sparkline', 'components/Sparkline', 'Data display', 'Sparkline', {
		related: ['stat', 'chart', 'animated-number']
	}),
	component('stat', 'components/Stat', 'Data display', 'Stat', {
		related: ['animated-number', 'sparkline']
	}),
	component('table', 'components/Table', 'Data display', 'Table', {
		related: ['data-table']
	}),
	component('data-table', 'components/DataTable', 'Data display', 'Data table', {
		related: ['table']
	}),
	component('timeline', 'components/Timeline', 'Data display', 'Timeline', {
		related: ['gantt-chart']
	}),
	component('trace', 'components/Trace', 'Data display', 'Trace', {
		related: ['timeline', 'gantt-chart', 'progress']
	}),
	component('tree', 'components/Tree', 'Data display', 'Tree'),
	component('waterfall', 'components/Waterfall', 'Data display', 'Waterfall', {
		related: ['funnel', 'bullet-chart', 'chart']
	}),

	component('alert', 'components/Alert', 'Feedback', 'Alert', {
		related: ['toast', 'confirmation']
	}),
	component('confirmation', 'components/Confirmation', 'Feedback', 'Confirmation', {
		related: ['dialog', 'alert']
	}),
	component('empty', 'components/Empty', 'Feedback', 'Empty'),
	component('gauge', 'components/Gauge', 'Feedback', 'Gauge', {
		related: ['meter', 'progress-circle', 'sparkline']
	}),
	component('meter', 'components/Meter', 'Feedback', 'Meter', {
		related: ['gauge', 'progress', 'progress-circle']
	}),
	component('network-indicator', 'components/NetworkIndicator', 'Feedback', 'Network indicator', {
		related: ['alert', 'toast']
	}),
	component('progress', 'components/Progress', 'Feedback', 'Progress', {
		related: ['progress-circle', 'meter', 'spinner']
	}),
	component('progress-circle', 'components/ProgressCircle', 'Feedback', 'Progress circle', {
		related: ['progress', 'meter', 'spinner']
	}),
	component('skeleton', 'components/Skeleton', 'Feedback', 'Skeleton', {
		related: ['spinner']
	}),
	component('spinner', 'components/Spinner', 'Feedback', 'Spinner', {
		related: ['spinner-text', 'skeleton']
	}),
	component('spinner-text', 'components/SpinnerText', 'Feedback', 'Spinner text', {
		related: ['spinner']
	}),
	component('thinking-orb', 'components/ThinkingOrb', 'Feedback', 'Thinking orb', {
		related: ['spinner', 'spinner-text', 'voice-indicator', 'ai-reasoning']
	}),
	component('toast', 'components/Toast', 'Feedback', 'Toast', {
		related: ['alert', 'confirmation']
	}),
	component('voice-indicator', 'components/VoiceIndicator', 'Feedback', 'Voice indicator', {
		related: ['voice-input', 'ai-composer', 'spinner']
	}),

	component('accordion', 'components/Accordion', 'Disclosure', 'Accordion', {
		related: ['collapsible']
	}),
	component('collapsible', 'components/Collapsible', 'Disclosure', 'Collapsible', {
		related: ['accordion']
	}),

	component('breadcrumbs', 'components/Breadcrumbs', 'Navigation', 'Breadcrumbs'),
	component('command', 'components/Command', 'Navigation', 'Command', {
		related: ['menu', 'dialog']
	}),
	component('navigation-menu', 'components/NavigationMenu', 'Navigation', 'Navigation menu', {
		related: ['menu-bar', 'tabbar', 'popover']
	}),
	component('pagination', 'components/Pagination', 'Navigation', 'Pagination'),
	component('stepper', 'components/Stepper', 'Navigation', 'Stepper', {
		related: ['multi-step-form']
	}),
	component('tabbar', 'components/Tabbar', 'Navigation', 'Tabbar', {
		related: ['tabs']
	}),
	component('table-of-contents', 'components/TableOfContents', 'Navigation', 'Table of contents', {
		related: ['sidebar']
	}),
	component('tabs', 'components/Tabs', 'Navigation', 'Tabs', {
		related: ['tabbar']
	}),

	component('context-menu', 'components/ContextMenu', 'Menus', 'Context menu', {
		related: ['menu', 'popup-menu']
	}),
	component('menu', 'components/Menu', 'Menus', 'Menu', {
		related: ['menu-option', 'popup-menu']
	}),
	component('menu-bar', 'components/MenuBar', 'Menus', 'Menu bar', {
		related: ['menu']
	}),
	component('menu-option', 'components/MenuOption', 'Menus', 'Menu option', {
		related: ['menu']
	}),
	component('popup-menu', 'components/PopupMenu', 'Menus', 'Popup menu', {
		related: ['menu', 'context-menu']
	}),

	component('comment-pin', 'components/CommentPin', 'Overlays', 'Comment pin', {
		related: ['popover', 'dialog', 'avatar']
	}),
	component('dialog', 'components/Dialog', 'Overlays', 'Dialog', {
		related: ['popover', 'overlay']
	}),
	component('floating-window', 'components/FloatingWindow', 'Overlays', 'Floating window', {
		related: ['dialog', 'overlay']
	}),
	component('hover-card', 'components/HoverCard', 'Overlays', 'Hover card', {
		related: ['popover', 'tooltip']
	}),
	component('link-preview', 'components/LinkPreview', 'Overlays', 'Link preview', {
		related: ['hover-card']
	}),
	component('overlay', 'components/Overlay', 'Overlays', 'Overlay', {
		related: ['dialog', 'popover']
	}),
	component('popover', 'components/Popover', 'Overlays', 'Popover', {
		related: ['dialog', 'tooltip']
	}),
	component('tour', 'components/Tour', 'Overlays', 'Tour', {
		related: ['popover', 'dialog']
	}),
	component('tooltip', 'components/Tooltip', 'Overlays', 'Tooltip', {
		related: ['popover', 'hover-card']
	}),

	component('audio-player', 'components/AudioPlayer', 'Media', 'Audio player', {
		related: ['media-volume', 'video-player']
	}),
	component('background', 'components/Background', 'Media', 'Background', {
		related: ['card', 'page-shell', 'aspect-ratio']
	}),
	component('before-after', 'components/BeforeAfter', 'Media', 'Before / after', {
		related: ['slider', 'aspect-ratio', 'image-zoom']
	}),
	component('carousel', 'components/Carousel', 'Media', 'Carousel', {
		related: ['image-gallery']
	}),
	component('image-gallery', 'components/ImageGallery', 'Media', 'Image gallery', {
		related: ['image-zoom', 'carousel']
	}),
	component('image-cropper', 'components/ImageCropper', 'Media', 'Image cropper', {
		related: ['file-input', 'image-zoom', 'avatar']
	}),
	component('image-zoom', 'components/ImageZoom', 'Media', 'Image zoom', {
		related: ['image-gallery']
	}),
	component('media-volume', 'components/MediaVolume', 'Media', 'Media volume', {
		related: ['audio-player', 'video-player']
	}),
	component('document-viewer', 'components/DocumentViewer', 'Media', 'Document viewer', {
		related: ['ai-file-preview']
	}),
	component('video-player', 'components/VideoPlayer', 'Media', 'Video player', {
		related: ['audio-player', 'media-volume']
	}),

	component('annotation', 'components/Annotation', 'Content & graphics', 'Annotation', {
		related: ['tour', 'tooltip', 'kbd']
	}),
	component('code', 'components/Code', 'Content & graphics', 'Code', {
		related: ['diff', 'markdown']
	}),
	component('diff', 'components/Diff', 'Content & graphics', 'Diff', {
		related: ['code']
	}),
	component(
		'document-editor',
		'components/DocumentEditor',
		'Content & graphics',
		'Document editor',
		{
			related: ['rich-text-input', 'markdown', 'command']
		}
	),
	component('file-format', 'components/FileFormat', 'Content & graphics', 'File format', {
		related: ['file-input', 'upload-list', 'ai-file-preview', 'document-viewer']
	}),
	component('globe', 'components/Globe', 'Content & graphics', 'Globe', {
		related: ['map']
	}),
	component('map', 'components/Map', 'Content & graphics', 'Map', {
		related: ['globe']
	}),
	component('markdown', 'components/Markdown', 'Content & graphics', 'Markdown', {
		related: ['code', 'rich-text-input']
	}),
	component('marquee', 'components/Marquee', 'Content & graphics', 'Marquee'),
	component('mermaid', 'components/Mermaid', 'Content & graphics', 'Mermaid', {
		related: ['markdown', 'code']
	}),
	component('qr-code', 'components/QRCode', 'Content & graphics', 'QR code'),

	component('hitbox', 'components/Hitbox', 'Utilities', 'Hitbox'),
	component('slot', 'components/Slot', 'Utilities', 'Slot', { docs: false }),

	component('theme', 'components/Theme', 'Configuration', 'Theme', { docs: false }),
	{
		id: 'i18n',
		subpath: './i18n',
		sourceIndex: 'src/lib/i18n/index.ts',
		exports: packageConditions('src/lib/i18n/index.ts'),
		docs: [],
		mcp: { source: 'i18n/i18n.mcp.js', exportName: 'i18nDescription' },
		capabilities: ['svelte', 'localization'],
		relatedComponents: ['theme'],
		visibility: 'public'
	},
	{
		id: 'tailwind-plugin',
		subpath: './tailwind-plugin',
		sourceIndex: 'src/lib/tailwind/index.ts',
		exports: packageConditions('src/lib/tailwind/index.ts', false),
		docs: [],
		mcp: { source: 'tailwind/index.mcp.js', exportName: 'tailwindPluginDescription' },
		capabilities: ['tailwind', 'theme-configuration'],
		relatedComponents: ['theme'],
		visibility: 'public'
	},
	{
		id: 'theme-tailwind-plugin',
		subpath: './tailwind-plugin/theme',
		sourceIndex: 'src/lib/tailwind/theme.ts',
		exports: packageConditions('src/lib/tailwind/theme.ts', false),
		docs: [],
		mcp: { source: 'tailwind/theme.mcp.js', exportName: 'themePluginDescription' },
		capabilities: ['tailwind', 'theme-configuration', 'color-palettes'],
		relatedComponents: ['theme', 'tailwind-plugin'],
		visibility: 'public'
	},
	{
		id: 'color-palette',
		subpath: './color-palette',
		sourceIndex: 'src/lib/tailwind/palette.ts',
		exports: packageConditions('src/lib/tailwind/palette.ts', false),
		docs: [],
		mcp: { source: 'tailwind/palette.mcp.js', exportName: 'colorPaletteDescription' },
		capabilities: ['theme-configuration', 'color-palettes'],
		relatedComponents: ['theme', 'tailwind-plugin'],
		visibility: 'public'
	},
	{
		id: 'types',
		subpath: './types',
		sourceIndex: 'src/lib/types/index.ts',
		exports: packageConditions('src/lib/types/index.ts', false),
		docs: [],
		mcp: { source: 'types/types.mcp.js', exportName: 'typesDescription' },
		capabilities: ['typescript', 'utility'],
		relatedComponents: [],
		visibility: 'public'
	},
	{
		id: 'cva',
		subpath: './cva',
		sourceIndex: 'src/lib/utils/cva/index.ts',
		exports: packageConditions('src/lib/utils/cva/index.ts', false),
		docs: [],
		mcp: { source: 'utils/cva/cva.mcp.js', exportName: 'cvaDescription' },
		capabilities: ['styling', 'utility'],
		relatedComponents: ['theme'],
		visibility: 'public'
	},
	{
		// Internal for now: the motion engine ships with the library and is consumed by
		// component themes. Promote to `public` (with an MCP description and a docs route)
		// when the component migration lands.
		id: 'motion',
		subpath: './motion',
		sourceIndex: 'src/lib/utils/motion/index.ts',
		exports: packageConditions('src/lib/utils/motion/index.ts', false),
		docs: [],
		mcp: null,
		capabilities: ['motion', 'transition', 'utility'],
		relatedComponents: ['theme'],
		visibility: 'internal'
	},
	{
		id: 'scheduling',
		subpath: './scheduling',
		sourceIndex: 'src/lib/utils/scheduling/index.ts',
		exports: packageConditions('src/lib/utils/scheduling/index.ts', false),
		docs: [],
		mcp: { source: 'utils/scheduling/scheduling.mcp.js', exportName: 'schedulingDescription' },
		capabilities: ['scheduling', 'utility'],
		relatedComponents: ['event-calendar', 'gantt-chart'],
		visibility: 'public'
	},
	{
		id: 'border-beam',
		subpath: './border-beam',
		sourceIndex: 'src/lib/attachments/borderBeam.svelte.ts',
		exports: packageConditions('src/lib/attachments/borderBeam.svelte.ts'),
		docs: [docs('border-beam', '/utilities/border-beam', 'Utilities', 'Border beam')],
		mcp: { source: 'attachments/borderBeam.mcp.js', exportName: 'borderBeamDescription' },
		capabilities: ['attachment', 'animation', 'utility'],
		relatedComponents: ['card', 'button'],
		visibility: 'public'
	},
	{
		id: 'transition-size',
		subpath: './transition-size',
		sourceIndex: 'src/lib/attachments/transitionSize.ts',
		exports: packageConditions('src/lib/attachments/transitionSize.ts'),
		docs: [docs('transition-size', '/utilities/transition-size', 'Utilities', 'Transition size')],
		mcp: { source: 'attachments/transitionSize.mcp.js', exportName: 'transitionSizeDescription' },
		capabilities: ['attachment', 'animation', 'utility'],
		relatedComponents: ['stepper', 'tabs', 'collapsible'],
		visibility: 'public'
	},
	{
		id: 'glimm',
		subpath: './glimm',
		sourceIndex: 'src/lib/utils/glimm/index.ts',
		exports: packageConditions('src/lib/utils/glimm/index.ts', false),
		docs: [],
		mcp: { source: 'utils/glimm/glimm.mcp.js', exportName: 'glimmDescription' },
		capabilities: ['animation', 'transition', 'webgl', 'utility'],
		relatedComponents: [],
		visibility: 'public'
	},
	{
		id: 'icons',
		subpath: './icons/*',
		sourceIndex: 'src/lib/components/Icons/*.ts',
		exports: {
			types: './dist/components/Icons/*.d.ts',
			default: './dist/components/Icons/*.js'
		},
		docs: [],
		mcp: {
			source: 'components/Icons/icons.mcp.js',
			exportName: 'iconsDescription'
		},
		capabilities: ['icons', 'snippet', 'wildcard-export'],
		relatedComponents: [],
		visibility: 'public'
	},
	{
		id: 'spinner-overlay',
		subpath: './spinner-overlay',
		sourceIndex: 'src/lib/attachments/spinnerOverlay.svelte.ts',
		exports: {
			types: './dist/attachments/spinnerOverlay.svelte.d.ts',
			svelte: './dist/attachments/spinnerOverlay.svelte.js',
			default: './dist/attachments/spinnerOverlay.svelte.js'
		},
		docs: [],
		mcp: { source: 'attachments/spinnerOverlay.mcp.js', exportName: 'spinnerOverlayDescription' },
		capabilities: ['attachment', 'feedback'],
		relatedComponents: ['spinner'],
		visibility: 'public'
	},
	{
		id: 'webmcp',
		subpath: './webmcp',
		sourceIndex: 'src/lib/utils/webmcp/index.ts',
		exports: packageConditions('src/lib/utils/webmcp/index.ts'),
		docs: [],
		mcp: { source: 'utils/webmcp/webmcp.mcp.js', exportName: 'webmcpDescription' },
		capabilities: ['svelte', 'webmcp', 'ai-agents', 'utility'],
		relatedComponents: ['theme', 'form', 'ask'],
		visibility: 'public'
	}
];

const exportedSymbols: Record<string, ExportedSymbols> = {
	'theme-tailwind-plugin': ['ThemeOptions', 'default'],
	'color-palette': ['ColorPalette', 'ColorPaletteOptions', 'ColorTheme', 'generateColorPalette'],
	'package-json': [],
	'ai-conversation': [
		'AIConversation',
		'AIConversationAskUserQuestionChangePayload',
		'AIConversationBindableState',
		'AIConversationErrorPayload',
		'AIConversationLabelOverrides',
		'AIConversationLabels',
		'AIConversationMessagePayload',
		'AIConversationMessageTarget',
		'AIConversationMessageUpdate',
		'AIConversationMessageUpdatePayload',
		'AIConversationProps',
		'AIConversationQueuedMessagePayload',
		'AIConversationRetryOptions',
		'AIConversationRetryPayload',
		'AIConversationState',
		'AIConversationStateEvents',
		'AIConversationStateOptions',
		'AIConversationStatus',
		'AIConversationStatusChangePayload',
		'AIConversationSubmitOptions',
		'AIConversationSubmitPayload',
		'AIConversationTheme',
		'AIConversationThemeProps',
		'AIConversationToolTarget',
		'AIConversationToolUpdate',
		'AIConversationToolUpdateChange',
		'AIConversationToolUpdatePayload',
		'AIConversationValueChangePayload',
		'AI_CONVERSATION_CONTEXT_KEY',
		'DEFAULT_AI_CONVERSATION_LABELS',
		'aiConversationTheme',
		'getAIConversation',
		'resolveAIConversationLabels',
		'setAIConversationTheme',
		'useAIConversation',
		'useAIConversationTheme'
	],
	'ai-ask-user-question': [
		'AIAskAnswer',
		'AIAskAnswers',
		'AIAskQuestion',
		'AIAskUserQuestion',
		'AIAskUserQuestionAnswer',
		'AIAskUserQuestionChoiceQuestion',
		'AIAskUserQuestionFileQuestion',
		'AIAskUserQuestionOption',
		'AIAskUserQuestionProps',
		'AIAskUserQuestionQuestion',
		'AIAskUserQuestionQuestionState',
		'AIAskUserQuestionTitleState',
		'AIAskUserQuestionState',
		'AIAskUserQuestionSubmitPayload',
		'AIAskUserQuestionSummary',
		'AIAskUserQuestionSummaryItem',
		'AIAskUserQuestionSummaryProps',
		'AIAskUserQuestionTextQuestion',
		'AIAskUserQuestionTheme',
		'AIAskUserQuestionThemeProps',
		'AIAskUserQuestionToolPayload',
		'AIAskUserQuestionType',
		'AIAskUserQuestionValue',
		'AIAskUserQuestionValues',
		'AIFileQuestion',
		'AIMultipleQuestion',
		'AIQuestionOption',
		'AISingleQuestion',
		'AITextQuestion',
		'aiAskAnswerSchema',
		'aiAskAnswersSchema',
		'aiAskQuestionSchema',
		'aiAskQuestionsSchema',
		'aiAskUserQuestionChoiceQuestionSchema',
		'aiAskUserQuestionFileQuestionSchema',
		'aiAskUserQuestionOptionSchema',
		'aiAskUserQuestionQuestionSchema',
		'aiAskUserQuestionTextQuestionSchema',
		'aiAskUserQuestionTheme',
		'aiAskUserQuestionToolInputSchema',
		'aiAskUserQuestionToolPayloadSchema',
		'aiAskUserQuestionToolStateSchema',
		'aiAskUserQuestionValueMapSchema',
		'aiFileQuestionSchema',
		'aiMultipleQuestionSchema',
		'aiQuestionOptionSchema',
		'aiSingleQuestionSchema',
		'aiTextQuestionSchema',
		'setAIAskUserQuestionTheme',
		'summarizeAIAskAnswers',
		'useAIAskUserQuestionTheme'
	],
	'ai-chat': [
		'AIChat',
		'AIChatProps',
		'AIChatSkeleton',
		'AIChatSkeletonProps',
		'AIChatState',
		'AIChatTheme',
		'AIChatThemeProps',
		'AIChatToolPayload',
		'AIMessageSize',
		'AIMessageVariant',
		'AIThreadDensity',
		'AIThreadMessageActionsVisibility',
		'aiChatTheme',
		'setAIChatTheme',
		'useAIChatTheme'
	],
	'ai-context': [
		'AIContext',
		'AIContextLabels',
		'AIContextProps',
		'AIContextState',
		'AIContextTheme',
		'AIContextThemeProps',
		'AIContextTone',
		'AIContextUsage',
		'aiContextTheme',
		'setAIContextTheme',
		'useAIContextTheme'
	],
	'ai-thread': [
		'AIFileSource',
		'AIMarkerVariant',
		'AIMessageActionHandler',
		'AIMessageActionSnippet',
		'AIMessageActionState',
		'AIMessageActionVisibility',
		'AIMessageSize',
		'AIMessageVariant',
		'AIThread',
		'AIThreadAskUserQuestion',
		'AIThreadAskUserQuestionState',
		'AIThreadAskUserQuestionStateChange',
		'AIThreadDensity',
		'AIThreadItem',
		'AIThreadMessageActionsVisibility',
		'AIThreadMessageKey',
		'AIThreadMessageRenderPayload',
		'AIThreadPart',
		'AIThreadProps',
		'AIThreadRenderPayload',
		'AIThreadRole',
		'AIThreadScrollBehavior',
		'AIThreadScrollButtonPosition',
		'AIThreadSource',
		'AIThreadTheme',
		'AIThreadThemeProps',
		'AIThreadToc',
		'AIThreadTocEntry',
		'AIThreadTocPin',
		'AIThreadTocPinPayload',
		'AIThreadTocPreviewAlign',
		'AIThreadTocPreviewSide',
		'AIThreadTocProps',
		'AIThreadTocRange',
		'AIThreadTocSide',
		'AIThreadTocState',
		'AIThreadTocTheme',
		'AIThreadTocThemeProps',
		'AIThreadToolApproval',
		'AIThreadToolPart',
		'AIToolCall',
		'AIToolSnippet',
		'AIToolStatus',
		'aiThreadTheme',
		'aiThreadTocTheme',
		'setAIThreadTheme',
		'setAIThreadTocTheme',
		'useAIThreadTheme',
		'useAIThreadTocTheme'
	],
	'ai-thread-toc': [
		'AIFileSource',
		'AIThreadItem',
		'AIThreadToc',
		'AIThreadTocEntry',
		'AIThreadTocPin',
		'AIThreadTocPinPayload',
		'AIThreadTocPreviewAlign',
		'AIThreadTocPreviewSide',
		'AIThreadTocProps',
		'AIThreadTocRange',
		'AIThreadTocSide',
		'AIThreadTocState',
		'AIThreadTocTheme',
		'AIThreadTocThemeProps',
		'aiThreadTocTheme',
		'setAIThreadTocTheme',
		'useAIThreadTocTheme'
	],
	'ai-message': [
		'AIMessage',
		'AIMessageActionHandler',
		'AIMessageActionSnippet',
		'AIMessageActionState',
		'AIMessageActionVisibility',
		'AIMessageFile',
		'AIMessageMarkdownProps',
		'AIMessageProps',
		'AIMessageRenderPayload',
		'AIMessageRole',
		'AIMessageSize',
		'AIMessageTheme',
		'AIMessageThemeProps',
		'AIMessageVariant',
		'aiMessageTheme',
		'setAIMessageTheme',
		'useAIMessageTheme'
	],
	'ai-message-actions': [
		'AIMessageActionHandler',
		'AIMessageActionSnippet',
		'AIMessageActionState',
		'AIMessageActionVisibility',
		'AIMessageActions',
		'AIMessageActionsProps',
		'AIMessageActionsTheme',
		'AIMessageActionsThemeProps',
		'aiMessageActionsTheme',
		'setAIMessageActionsTheme',
		'useAIMessageActionsTheme'
	],
	'ai-marker': [
		'AIMarker',
		'AIMarkerProps',
		'AIMarkerTheme',
		'AIMarkerThemeProps',
		'AIMarkerVariant',
		'aiMarkerTheme',
		'setAIMarkerTheme',
		'useAIMarkerTheme'
	],
	'ai-model-selector': [
		'AIModelSelector',
		'AIModelSelectorGroup',
		'AIModelSelectorLabels',
		'AIModelSelectorMenuItem',
		'AIModelSelectorModel',
		'AIModelSelectorProps',
		'AIModelSelectorState',
		'AIModelSelectorTheme',
		'AIModelSelectorThemeProps',
		'AIModelSelectorValueChangePayload',
		'aiModelSelectorTheme',
		'setAIModelSelectorTheme',
		'useAIModelSelectorTheme'
	],
	'ai-composer': [
		'AIComposer',
		'AIComposerAttachment',
		'AIComposerAttachmentStatus',
		'AIComposerCommand',
		'AIComposerCommandSearch',
		'AIComposerDropzoneState',
		'AIComposerHandle',
		'AIComposerMentionItem',
		'AIComposerMentionSearch',
		'AIComposerMentionSearchPayload',
		'AIComposerMentionSearchType',
		'AIComposerMentionType',
		'AIComposerProps',
		'AIComposerQueuedMessage',
		'AIComposerQueuedMessageEditPayload',
		'AIComposerQueuedMessagePayload',
		'AIComposerSearchResult',
		'AIComposerSkillItem',
		'AIComposerSkillSearch',
		'AIComposerSubmitEvent',
		'AIComposerSubmitMeta',
		'AIComposerSubmitPayload',
		'AIComposerSubmitShortcut',
		'AIComposerSubmitState',
		'AIComposerSubmitToken',
		'AIComposerSuggestionKind',
		'AIComposerSuggestionLifecycleCallback',
		'AIComposerSuggestionLifecycleState',
		'AIComposerSuggestionTrigger',
		'AIComposerTheme',
		'AIComposerThemeProps',
		'AIComposerTriggerSource',
		'AIComposerVoiceInputHandler',
		'AIComposerVoiceInputVariant',
		'aiComposerTheme',
		'setAIComposerTheme',
		'useAIComposerTheme'
	],
	'ai-reasoning': [
		'AIReasoning',
		'AIReasoningLabels',
		'AIReasoningProps',
		'AIReasoningState',
		'AIReasoningTheme',
		'AIReasoningThemeProps',
		'aiReasoningTheme',
		'setAIReasoningTheme',
		'useAIReasoningTheme'
	],
	'ai-suggestion': [
		'AISuggestion',
		'AISuggestionProps',
		'AISuggestionRenderPayload',
		'AISuggestionTheme',
		'AISuggestionThemeProps',
		'AISuggestions',
		'AISuggestionsProps',
		'aiSuggestionTheme',
		'setAISuggestionTheme',
		'useAISuggestionTheme'
	],
	'ai-tool': [
		'AITool',
		'AIToolApprovalResponse',
		'AIToolCall',
		'AIToolLabels',
		'AIToolProps',
		'AIToolRenderPayload',
		'AIToolSnippet',
		'AIToolStatus',
		'AIToolTheme',
		'AIToolThemeProps',
		'AIToolToggleIcon',
		'AIToolValueView',
		'AIToolVariant',
		'aiToolTheme',
		'getAIToolStatusFromState',
		'setAIToolTheme',
		'useAIToolTheme'
	],
	'ai-file-preview': [
		'AIFilePreview',
		'AIFilePreviewProps',
		'AIFilePreviewSource',
		'AIFilePreviewTheme',
		'AIFilePreviewThemeProps',
		'aiFilePreviewTheme',
		'setAIFilePreviewTheme',
		'useAIFilePreviewTheme'
	],
	'aspect-ratio': [
		'AspectRatio',
		'AspectRatioProps',
		'AspectRatioRatio',
		'AspectRatioTheme',
		'AspectRatioThemeProps',
		'aspectRatioTheme',
		'setAspectRatioTheme',
		'useAspectRatioTheme'
	],
	card: [
		'Card',
		'CardProps',
		'CardTheme',
		'CardThemeProps',
		'CardElevation',
		'CardVariant',
		'cardTheme',
		'setCardTheme',
		'useCardTheme'
	],
	'dnd-grid': [
		'DndGrid',
		'DndGridApi',
		'DndGridBreakpointEntry',
		'DndGridChangeDetails',
		'DndGridChangeReason',
		'DndGridCollision',
		'DndGridCompact',
		'DndGridConstraint',
		'DndGridConstraintContext',
		'DndGridCssVariable',
		'DndGridDataAttribute',
		'DndGridDeriveFn',
		'DndGridDragEndPayload',
		'DndGridDragPayload',
		'DndGridDropPayload',
		'DndGridGuideVariant',
		'DndGridHandle',
		'DndGridItem',
		'DndGridItemPayload',
		'DndGridNewItem',
		'DndGridOptimizeOptions',
		'DndGridOptimizeScore',
		'DndGridOptimizeStrategy',
		'DndGridOptimizeWeights',
		'DndGridPlaceholderPayload',
		'DndGridProps',
		'DndGridRect',
		'DndGridResizeEndPayload',
		'DndGridResizeHandlePayload',
		'DndGridResizePayload',
		'DndGridResponsiveValue',
		'DndGridSource',
		'DndGridTheme',
		'DndGridThemeProps',
		'dndGridAspectRatio',
		'dndGridCompact',
		'dndGridCssVariables',
		'dndGridDataAttributes',
		'dndGridFindSpace',
		'dndGridHandles',
		'dndGridOptimize',
		'dndGridRegion',
		'dndGridScore',
		'dndGridSnap',
		'dndGridTheme',
		'setDndGridTheme',
		'useDndGridTheme'
	],
	grid: [
		'Grid',
		'GridAlignment',
		'GridColumns',
		'GridProps',
		'GridRepeat',
		'GridSpan',
		'GridSpanColumns',
		'GridSpanProps',
		'GridSpanTheme',
		'GridSpanThemeProps',
		'GridTheme',
		'GridThemeProps',
		'LayoutSpacing',
		'gridDescription',
		'gridSpanTheme',
		'gridTheme',
		'setGridSpanTheme',
		'setGridTheme',
		'useGridSpanTheme',
		'useGridTheme'
	],
	heading: [
		'Heading',
		'HeadingProps',
		'HeadingTheme',
		'HeadingThemeProps',
		'headingTheme',
		'setHeadingTheme',
		'useHeadingTheme'
	],
	resizable: [
		'Resizable',
		'ResizableChangeMeta',
		'ResizableDir',
		'ResizableDirection',
		'ResizableDisabledHandles',
		'ResizableHandleAriaLabel',
		'ResizableHandlePayload',
		'ResizableHandleVariant',
		'ResizableLayoutCommitPayload',
		'ResizableOrientation',
		'ResizablePanelItem',
		'ResizablePanelPayload',
		'ResizableProps',
		'ResizableSizeValue',
		'ResizableTheme',
		'ResizableThemeProps',
		'ResizableVariant',
		'resizableDescription',
		'resizableTheme',
		'setResizableTheme',
		'useResizableTheme'
	],
	'scroll-area': [
		'ScrollArea',
		'ScrollAreaCssVariable',
		'ScrollAreaDataAttribute',
		'ScrollAreaProps',
		'ScrollAreaTheme',
		'ScrollAreaThemeProps',
		'ScrollAreaViewportAttributes',
		'scrollAreaCssVariables',
		'scrollAreaDataAttributes',
		'scrollAreaTheme',
		'setScrollAreaTheme',
		'useScrollAreaTheme'
	],
	separator: [
		'Separator',
		'SeparatorProps',
		'SeparatorTheme',
		'SeparatorThemeProps',
		'separatorTheme',
		'setSeparatorTheme',
		'useSeparatorTheme'
	],
	stack: [
		'LayoutSpacing',
		'Stack',
		'StackAlign',
		'StackElement',
		'StackJustify',
		'StackOrientation',
		'StackProps',
		'StackSizeValue',
		'StackTheme',
		'StackThemeProps',
		'StackWrap',
		'setStackTheme',
		'stackDescription',
		'stackTheme',
		'useStackTheme'
	],
	'app-shell': [
		'AppShell',
		'AppShellActions',
		'AppShellApi',
		'AppShellBack',
		'AppShellBreadcrumbs',
		'AppShellConfig',
		'AppShellProps',
		'AppShellRegion',
		'AppShellSidebarProps',
		'AppShellTheme',
		'AppShellThemeProps',
		'appShellDescription',
		'appShellTheme',
		'setAppShellTheme',
		'useAppShellTheme'
	],
	'page-shell': [
		'PageShell',
		'PageShellAction',
		'PageShellActionOverflow',
		'PageShellActions',
		'PageShellApi',
		'PageShellBack',
		'PageShellBreadcrumbs',
		'PageShellConfig',
		'PageShellContentPadding',
		'PageShellContentWidth',
		'PageShellFooter',
		'PageShellHeader',
		'PageShellMobileActionCount',
		'PageShellProps',
		'PageShellRegion',
		'PageShellRegistrationCleanup',
		'PageShellState',
		'PageShellTextRegion',
		'PageShellTheme',
		'PageShellThemeProps',
		'pageShellDescription',
		'pageShellTheme',
		'setPageShell',
		'setPageShellTheme',
		'usePageShell',
		'usePageShellTheme'
	],
	sidebar: [
		'Sidebar',
		'SidebarActiveVariant',
		'SidebarActivityBar',
		'SidebarActivityBarItem',
		'SidebarActivityBarSelectPayload',
		'SidebarApi',
		'SidebarCollapsible',
		'SidebarCssVariable',
		'SidebarDataAttribute',
		'SidebarDensity',
		'SidebarDisplayState',
		'SidebarFrame',
		'SidebarGroup',
		'SidebarIcon',
		'SidebarIconVariant',
		'SidebarMenuActionDescriptor',
		'SidebarMenuAlign',
		'SidebarMenuButton',
		'SidebarMenuButtonItem',
		'SidebarMenuButtonSize',
		'SidebarMenuButtonVariant',
		'SidebarMenuEntry',
		'SidebarMenuSide',
		'SidebarMenuSubEntry',
		'SidebarMode',
		'SidebarProps',
		'SidebarRail',
		'SidebarResizable',
		'SidebarResizableOptions',
		'SidebarSearch',
		'SidebarSide',
		'SidebarSize',
		'SidebarState',
		'SidebarTheme',
		'SidebarThemeProps',
		'SidebarTooltipMode',
		'SidebarTreeNode',
		'SidebarVariant',
		'SidebarView',
		'SidebarWidthChangePayload',
		'setSidebarTheme',
		'sidebarCssVariables',
		'sidebarDataAttributes',
		'sidebarDescription',
		'sidebarTheme',
		'useSidebarTheme'
	],
	button: [
		'Button',
		'ButtonPrimitiveProps',
		'ButtonProps',
		'ButtonTheme',
		'ButtonThemeProps',
		'ButtonToolOptions',
		'ButtonVariant',
		'buttonTheme',
		'setButtonTheme',
		'useButtonTheme'
	],
	'button-group': [
		'ButtonGroup',
		'ButtonGroupProps',
		'ButtonGroupTheme',
		'ButtonGroupThemeProps',
		'buttonGroupTheme',
		'setButtonGroupTheme',
		'useButtonGroupTheme'
	],
	'segmented-control': [
		'SegmentedControl',
		'SegmentedControlItem',
		'SegmentedControlProps',
		'SegmentedControlTheme',
		'SegmentedControlThemeProps',
		'SegmentedControlVariant',
		'segmentedControlTheme',
		'setSegmentedControlTheme',
		'useSegmentedControlTheme'
	],
	'toggle-button': [
		'ToggleButton',
		'ToggleButtonProps',
		'ToggleButtonTheme',
		'ToggleButtonThemeProps',
		'ToggleButtonVariant',
		'setToggleButtonTheme',
		'toggleButtonTheme',
		'useToggleButtonTheme'
	],
	'toggle-button-group': [
		'ToggleButtonGroup',
		'ToggleButtonGroupItem',
		'ToggleButtonGroupItems',
		'ToggleButtonGroupOrientation',
		'ToggleButtonGroupProps',
		'ToggleButtonGroupTheme',
		'ToggleButtonGroupThemeProps',
		'ToggleButtonGroupType',
		'ToggleButtonGroupValue',
		'setToggleButtonGroupTheme',
		'toggleButtonGroupTheme',
		'useToggleButtonGroupTheme'
	],
	'toggle-menu': [
		'ToggleMenu',
		'ToggleMenuCustomItem',
		'ToggleMenuCustomPayload',
		'ToggleMenuGroupButton',
		'ToggleMenuGroupButtons',
		'ToggleMenuGroupItem',
		'ToggleMenuItem',
		'ToggleMenuMenuItem',
		'ToggleMenuProps',
		'ToggleMenuRadioGroupButton',
		'ToggleMenuRadioGroupButtons',
		'ToggleMenuRadioGroupItem',
		'ToggleMenuTheme',
		'ToggleMenuThemeProps',
		'ToggleMenuToggleItem',
		'setToggleMenuTheme',
		'toggleMenuTheme',
		'useToggleMenuTheme'
	],
	'selection-menu': [
		'SelectionMenu',
		'SelectionMenuPayload',
		'SelectionMenuProps',
		'SelectionMenuSelection',
		'SelectionMenuTarget',
		'SelectionMenuTheme',
		'SelectionMenuThemeProps',
		'selectionMenuTheme',
		'setSelectionMenuTheme',
		'useSelectionMenuTheme'
	],
	ask: ['Ask', 'AskButton', 'AskDialogOptions', 'AskOptions', 'AskProps', 'AskResult', 'ask'],
	field: [
		'AddressInputType',
		'BooleanInputType',
		'CalendarInputType',
		'ColorInputType',
		'DateInputType',
		'Field',
		'FieldActionButton',
		'FieldAttributes',
		'FieldButtonAttributes',
		'FieldControlAttributes',
		'FieldHiddenInputOption',
		'FieldHiddenInputValue',
		'FieldHiddenInputs',
		'FieldHiddenInputsProps',
		'FieldLabelPosition',
		'FieldMessageOverrides',
		'FieldMessages',
		'FieldProps',
		'FieldState',
		'FieldTheme',
		'FieldThemeProps',
		'FieldValidationResult',
		'FieldValidatorResult',
		'FieldValue',
		'FileInputType',
		'InputProps',
		'InputType',
		'JsonInputType',
		'KeyValueInputType',
		'KeyValuePair',
		'MultipleChoiceInputType',
		'NumberInputType',
		'PinInputType',
		'RatingInputType',
		'RichTextInputType',
		'SignatureInputType',
		'SingleOptionInputType',
		'SliderRangeInputType',
		'TagGroupInputType',
		'TagInputType',
		'TextInputType',
		'TimeInputType',
		'ValidationMode',
		'VoiceInputType',
		'createFieldState',
		'fieldSchemas',
		'fieldStructure',
		'fieldTheme',
		'llmDescription',
		'setFieldTheme',
		'useFieldTheme'
	],
	'address-input': [
		'AddressFieldConfig',
		'AddressFieldItem',
		'AddressFieldRow',
		'AddressInput',
		'AddressInputLayout',
		'AddressInputProps',
		'AddressInputTheme',
		'AddressInputThemeProps',
		'addressInputTheme',
		'setAddressInputTheme',
		'useAddressInputTheme'
	],
	autocomplete: [
		'Autocomplete',
		'AutocompleteFilter',
		'AutocompleteHighlightChangePayload',
		'AutocompleteInputAttributes',
		'AutocompleteItem',
		'AutocompleteItemGroup',
		'AutocompleteItems',
		'AutocompleteItemsRequest',
		'AutocompleteItemsSource',
		'AutocompleteMode',
		'AutocompleteProps',
		'AutocompleteSelectPayload',
		'AutocompleteTheme',
		'AutocompleteThemeProps',
		'autocompleteTheme',
		'setAutocompleteTheme',
		'useAutocompleteTheme'
	],
	calendar: [
		'BaseCalendarProps',
		'CalendarGranularity',
		'CalendarInput',
		'CalendarInputProps',
		'CalendarPrimitive',
		'CalendarPrimitiveProps',
		'CalendarTheme',
		'CalendarThemeProps',
		'CalendarType',
		'CalendarValue',
		'Cell',
		'Event',
		'calendarTheme',
		'getIsoWeek',
		'getPeriodEnd',
		'getPeriodStart',
		'setCalendarInputTheme',
		'useCalendarInputTheme'
	],
	checkbox: [
		'Checkbox',
		'CheckboxProps',
		'CheckboxTheme',
		'CheckboxThemeProps',
		'checkboxTheme',
		'setCheckboxTheme',
		'useCheckboxTheme'
	],
	'checkboxes-input': [
		'CheckboxOption',
		'CheckboxesInput',
		'CheckboxesInputProps',
		'CheckboxesInputTheme',
		'CheckboxesInputThemeProps',
		'checkboxesInputTheme',
		'setCheckboxesInputTheme',
		'useCheckboxesInputTheme'
	],
	'color-input': [
		'ColorFormat',
		'ColorInput',
		'ColorInputProps',
		'ColorInputTheme',
		'ColorInputThemeProps',
		'colorInputTheme',
		'setColorInputTheme',
		'useColorInputTheme'
	],
	'color-picker': [
		'ColorFormat',
		'ColorPicker',
		'ColorPickerInput',
		'ColorPickerInputProps',
		'ColorPickerProps',
		'ColorPickerTheme',
		'ColorPickerThemeProps',
		'colorPickerTheme',
		'setColorPickerTheme',
		'useColorPickerTheme'
	],
	combobox: [
		'Combobox',
		'ComboboxCssVariable',
		'ComboboxDataAttribute',
		'ComboboxFilter',
		'ComboboxHighlightChangePayload',
		'ComboboxHighlightReason',
		'ComboboxItems',
		'ComboboxItemsRequest',
		'ComboboxItemsSource',
		'ComboboxOption',
		'ComboboxOptionGroup',
		'ComboboxProps',
		'ComboboxTheme',
		'ComboboxThemeProps',
		'ComboboxValueChangePayload',
		'comboboxCssVariables',
		'comboboxDataAttributes',
		'comboboxTheme',
		'setComboboxTheme',
		'useComboboxTheme'
	],
	'date-input': [
		'DateFormat',
		'DateInput',
		'DateInputProps',
		'DateInputTheme',
		'DateInputThemeProps',
		'dateInputTheme',
		'setDateInputTheme',
		'useDateInputTheme'
	],
	'date-selector': [
		'DateSelector',
		'DateSelectorInput',
		'DateSelectorInputMode',
		'DateSelectorInputProps',
		'DateSelectorMode',
		'DateSelectorPreset',
		'DateSelectorProps',
		'DateSelectorTheme',
		'DateSelectorThemeProps',
		'DateSelectorValue',
		'dateSelectorTheme',
		'setDateSelectorTheme',
		'useDateSelectorTheme'
	],
	'file-input': [
		'FileInput',
		'FileInputMode',
		'FileInputProps',
		'FileInputTheme',
		'FileInputThemeProps',
		'FileInputType',
		'FileInputValue',
		'fileInputTheme',
		'setFileInputTheme',
		'useFileInputTheme'
	],
	form: [
		'Ask',
		'AskButton',
		'AskDialogOptions',
		'AskOptions',
		'AskProps',
		'AskResult',
		'FieldLabelPosition',
		'FlattenFormInputs',
		'Form',
		'FormAction',
		'FormActionInput',
		'FormBoundary',
		'FormCustomInput',
		'FormEntryTool',
		'FormErrors',
		'FormFieldController',
		'FormFieldEntry',
		'FormFieldInput',
		'FormGroup',
		'FormGroupColumns',
		'FormGroupInputs',
		'FormInput',
		'FormInputAction',
		'FormInputComponentProps',
		'FormInputDefinition',
		'FormInputDefinitions',
		'FormInputRegistry',
		'FormInputState',
		'FormInputs',
		'FormInputsWithState',
		'FormLayout',
		'FormProps',
		'FormRegisteredInput',
		'FormRenderableInput',
		'FormState',
		'FormSubmitHandler',
		'FormTheme',
		'FormThemeProps',
		'FormToolOptions',
		'FormValidateOptions',
		'FormValueInput',
		'FormVariant',
		'InferFormValue',
		'LiveFormValue',
		'MaybePromise',
		'ValidationMode',
		'ask',
		'formTheme',
		'registerFormInputs',
		'setFormTheme',
		'useFormTheme'
	],
	'json-editor': [
		'JsonEditor',
		'JsonEditorApi',
		'JsonEditorControl',
		'JsonEditorDescriptions',
		'JsonEditorIssue',
		'JsonEditorMode',
		'JsonEditorProps',
		'JsonEditorTheme',
		'JsonEditorThemeProps',
		'JsonIssue',
		'JsonIssueCode',
		'JsonObject',
		'JsonPath',
		'JsonSchema',
		'JsonSchemaObject',
		'JsonType',
		'JsonValue',
		'inferJsonSchema',
		'jsonEditorTheme',
		'setJsonEditorTheme',
		'useJsonEditorTheme',
		'validateJson'
	],
	'key-value-input': [
		'KeyValueInput',
		'KeyValueInputProps',
		'KeyValueInputTheme',
		'KeyValueInputThemeProps',
		'keyValueInputTheme',
		'setKeyValueInputTheme',
		'useKeyValueInputTheme'
	],
	'masked-input': [
		'MASKED_INPUT_TOKENS',
		'MaskedInput',
		'MaskedInputAttributes',
		'MaskedInputMask',
		'MaskedInputProps',
		'MaskedInputShowMask',
		'MaskedInputTheme',
		'MaskedInputThemeProps',
		'MaskedInputToken',
		'MaskedInputTokens',
		'MaskedInputTransform',
		'MaskedInputValueDetails',
		'MaskedInputValueFormat',
		'maskedInputTheme',
		'setMaskedInputTheme',
		'useMaskedInputTheme'
	],
	'multi-step-form': [
		'FormStep',
		'MergedMultiStepFormInputs',
		'MultiStepForm',
		'MultiStepFormProps',
		'MultiStepFormState',
		'MultiStepFormTheme',
		'MultiStepFormThemeProps',
		'multiStepFormTheme',
		'setMultiStepFormTheme',
		'useMultiStepFormTheme'
	],
	'number-input': [
		'NumberInput',
		'NumberInputCommitDetail',
		'NumberInputCommitReason',
		'NumberInputInputAttributes',
		'NumberInputProps',
		'NumberInputTheme',
		'NumberInputThemeProps',
		'numberInputTheme',
		'setNumberInputTheme',
		'useNumberInputTheme'
	],
	'password-input': [
		'PasswordInput',
		'PasswordInputAttributes',
		'PasswordInputAutocomplete',
		'PasswordInputProps',
		'PasswordInputTheme',
		'PasswordInputThemeProps',
		'PasswordStrength',
		'getPasswordStrength',
		'passwordInputTheme',
		'setPasswordInputTheme',
		'usePasswordInputTheme'
	],
	'phone-input': [
		'PhoneInput',
		'PhoneInputProps',
		'PhoneInputTheme',
		'PhoneInputThemeProps',
		'phoneInputTheme',
		'setPhoneInputTheme',
		'usePhoneInputTheme'
	],
	'pin-input': [
		'PIN_INPUT_ALPHANUMERIC_PATTERN',
		'PIN_INPUT_CHARS_PATTERN',
		'PIN_INPUT_DIGITS_PATTERN',
		'PinInput',
		'PinInputCell',
		'PinInputPattern',
		'PinInputProps',
		'PinInputRejectDetail',
		'PinInputTheme',
		'PinInputThemeProps',
		'pinInputTheme',
		'setPinInputTheme',
		'usePinInputTheme'
	],
	'radio-input': [
		'RadioInput',
		'RadioInputProps',
		'RadioInputTheme',
		'RadioInputThemeProps',
		'RadioOption',
		'radioInputTheme',
		'setRadioInputTheme',
		'useRadioInputTheme'
	],
	'rating-input': [
		'RatingInput',
		'RatingInputProps',
		'RatingTheme',
		'RatingThemeProps',
		'ratingTheme',
		'setRatingTheme',
		'useRatingTheme'
	],
	'rich-text-input': [
		'RichTextInput',
		'RichTextInputChange',
		'RichTextInputFormat',
		'RichTextInputHandle',
		'RichTextInputItem',
		'RichTextInputItemContext',
		'RichTextInputMaxHeight',
		'RichTextInputProps',
		'RichTextInputSearchResult',
		'RichTextInputSubmitShortcut',
		'RichTextInputSuggestionLifecycleCallback',
		'RichTextInputSuggestionLifecycleState',
		'RichTextInputTheme',
		'RichTextInputThemeProps',
		'RichTextInputToken',
		'RichTextInputTokenKind',
		'RichTextInputToolbar',
		'RichTextInputTriggerConfig',
		'RichTextInputTriggerContext',
		'RichTextInputTriggers',
		'richTextInputDescription',
		'richTextInputTheme',
		'setRichTextInputTheme',
		'useRichTextInputTheme'
	],
	'signature-input': [
		'SignatureFormat',
		'SignatureImageInk',
		'SignatureInput',
		'SignatureInputProps',
		'SignatureInputTheme',
		'SignatureInputThemeProps',
		'SignaturePoint',
		'SignatureStroke',
		'setSignatureInputTheme',
		'signatureInputTheme',
		'useSignatureInputTheme'
	],
	select: [
		'Select',
		'SelectCssVariable',
		'SelectDataAttribute',
		'SelectFilterOptions',
		'SelectItems',
		'SelectOption',
		'SelectOptionGroup',
		'SelectProps',
		'SelectState',
		'SelectTheme',
		'SelectThemeProps',
		'SelectTriggerAttributes',
		'SelectValue',
		'selectCssVariables',
		'selectDataAttributes',
		'selectTheme',
		'setSelectTheme',
		'useSelectTheme'
	],
	slider: [
		'Slider',
		'SliderFormatValue',
		'SliderMark',
		'SliderMarkPayload',
		'SliderMode',
		'SliderOrientation',
		'SliderProps',
		'SliderRangeLabelPayload',
		'SliderRangePayload',
		'SliderState',
		'SliderTheme',
		'SliderThemeProps',
		'SliderThumbCollisionBehavior',
		'SliderValue',
		'SliderValuePayload',
		'SliderVariant',
		'setSliderTheme',
		'sliderTheme',
		'useSliderTheme'
	],
	switch: [
		'Switch',
		'SwitchProps',
		'SwitchTheme',
		'SwitchThemeProps',
		'setSwitchTheme',
		'switchTheme',
		'useSwitchTheme'
	],
	'tag-group': [
		'TagGroup',
		'TagGroupOption',
		'TagGroupProps',
		'TagGroupTheme',
		'TagGroupThemeProps',
		'TagGroupValue',
		'setTagGroupTheme',
		'tagGroupTheme',
		'useTagGroupTheme'
	],
	'tags-input': [
		'TagsInput',
		'TagsInputProps',
		'TagsInputTheme',
		'TagsInputThemeProps',
		'setTagsInputTheme',
		'tagsInputTheme',
		'useTagsInputTheme'
	],
	'text-input': [
		'TextInput',
		'TextInputAttributes',
		'TextInputProps',
		'TextInputTheme',
		'TextInputThemeProps',
		'setTextInputTheme',
		'textInputTheme',
		'useTextInputTheme'
	],
	'text-area': [
		'TextArea',
		'TextAreaAttributes',
		'TextAreaProps',
		'TextAreaTheme',
		'TextAreaThemeProps',
		'setTextAreaTheme',
		'textAreaTheme',
		'useTextAreaTheme'
	],
	'time-input': [
		'TimeInput',
		'TimeInputProps',
		'TimeInputTheme',
		'TimeInputThemeProps',
		'setTimeInputTheme',
		'timeInputTheme',
		'useTimeInputTheme'
	],
	'wheel-picker': [
		'WheelPicker',
		'WheelPickerCssVariable',
		'WheelPickerDataAttribute',
		'WheelPickerItem',
		'WheelPickerProps',
		'WheelPickerTheme',
		'WheelPickerThemeProps',
		'setWheelPickerTheme',
		'useWheelPickerTheme',
		'wheelPickerCssVariables',
		'wheelPickerDataAttributes',
		'wheelPickerTheme'
	],
	'theme-scope': ['ThemeScope', 'ThemeScopeProps'],
	'upload-list': [
		'UploadList',
		'UploadListItem',
		'UploadListProps',
		'UploadListTheme',
		'UploadListThemeProps',
		'UploadListVariant',
		'UploadStatus',
		'setUploadListTheme',
		'uploadListTheme',
		'useUploadListTheme'
	],
	'file-format': [
		'FileFormat',
		'FileFormatInfo',
		'FileFormatKind',
		'FileFormatProps',
		'FileFormatSource',
		'FileFormatTheme',
		'FileFormatThemeProps',
		'FileFormatVariant',
		'fileFormatTheme',
		'getFileFormat',
		'setFileFormatTheme',
		'useFileFormatTheme'
	],
	annotation: [
		'Annotation',
		'AnnotationColor',
		'AnnotationPlacement',
		'AnnotationProps',
		'AnnotationTheme',
		'AnnotationThemeProps',
		'annotationTheme',
		'setAnnotationTheme',
		'useAnnotationTheme'
	],
	'thinking-orb': [
		'ThinkingOrb',
		'ThinkingOrbColorScheme',
		'ThinkingOrbDot',
		'ThinkingOrbFrame',
		'ThinkingOrbFrameFunction',
		'ThinkingOrbLine',
		'ThinkingOrbOptions',
		'ThinkingOrbProps',
		'ThinkingOrbState',
		'ThinkingOrbTheme',
		'ThinkingOrbThemeProps',
		'ThinkingOrbTuning',
		'setThinkingOrbTheme',
		'thinkingOrbTheme',
		'useThinkingOrbTheme'
	],
	'voice-indicator': [
		'VoiceIndicator',
		'VoiceIndicatorAppearance',
		'VoiceIndicatorColor',
		'VoiceIndicatorColorScheme',
		'VoiceIndicatorCurve',
		'VoiceIndicatorMotion',
		'VoiceIndicatorProps',
		'VoiceIndicatorSource',
		'VoiceIndicatorState',
		'VoiceIndicatorTheme',
		'VoiceIndicatorThemeProps',
		'VoiceIndicatorTuning',
		'VoiceIndicatorVariant',
		'VoiceMicrophone',
		'VoiceMicrophoneStatus',
		'setVoiceIndicatorTheme',
		'useVoiceIndicatorTheme',
		'voiceIndicatorTheme'
	],
	'transfer-list': [
		'TransferList',
		'TransferListCssVariable',
		'TransferListDataAttribute',
		'TransferListItem',
		'TransferListProps',
		'TransferListTheme',
		'TransferListThemeProps',
		'TransferSide',
		'setTransferListTheme',
		'transferListCssVariables',
		'transferListDataAttributes',
		'transferListTheme',
		'useTransferListTheme'
	],
	'voice-input': [
		'VoiceInput',
		'VoiceInputProps',
		'VoiceInputResult',
		'VoiceInputStatus',
		'VoiceInputTheme',
		'VoiceInputThemeProps',
		'VoiceInputVariant',
		'setVoiceInputTheme',
		'useVoiceInputTheme',
		'voiceInputTheme'
	],
	address: [
		'ADDRESS_FIELDS',
		'Address',
		'AddressField',
		'AddressLayout',
		'AddressLocation',
		'AddressProps',
		'AddressProvider',
		'AddressProviderRequest',
		'AddressSuggestion',
		'AddressTheme',
		'AddressThemeProps',
		'AddressValue',
		'COUNTRY_CODES',
		'DEFAULT_ADDRESS_ENDPOINT',
		'FormatAddressOptions',
		'GooglePlace',
		'GooglePlaceAddressComponent',
		'GooglePlacesError',
		'GooglePlacesProviderOptions',
		'GooglePlacesProxyOptions',
		'addressCountryName',
		'addressTheme',
		'composeStreetLine',
		'countryName',
		'createGooglePlacesProvider',
		'createGooglePlacesProxy',
		'formatAddress',
		'formatAddressLine',
		'isAddressEmpty',
		'parseGooglePlace',
		'setAddressProvider',
		'setAddressTheme',
		'useAddressTheme'
	],
	'document-editor': [
		'DocumentEditor',
		'DocumentEditorApi',
		'DocumentEditorCollaboration',
		'DocumentEditorCssVariable',
		'DocumentEditorDataAttribute',
		'DocumentEditorFormat',
		'DocumentEditorHeading',
		'DocumentEditorInsertPosition',
		'DocumentEditorPage',
		'DocumentEditorPerson',
		'DocumentEditorPluginKey',
		'DocumentEditorPluginOptions',
		'DocumentEditorPlugins',
		'DocumentEditorProps',
		'DocumentEditorTheme',
		'DocumentEditorThemeProps',
		'DocumentEditorValue',
		'documentEditorCssVariables',
		'documentEditorDataAttributes',
		'documentEditorTheme',
		'setDocumentEditorTheme',
		'useDocumentEditorTheme'
	],
	background: [
		'Background',
		'BackgroundColor',
		'BackgroundEntrance',
		'BackgroundEntranceOptions',
		'BackgroundImageOptions',
		'BackgroundInteractiveOptions',
		'BackgroundProps',
		'BackgroundShape',
		'BackgroundTexture',
		'BackgroundTextureLayer',
		'BackgroundTheme',
		'BackgroundThemeProps',
		'backgroundTheme',
		'setBackgroundTheme',
		'useBackgroundTheme'
	],
	'before-after': [
		'BeforeAfter',
		'BeforeAfterContent',
		'BeforeAfterHandlePayload',
		'BeforeAfterHandleVariant',
		'BeforeAfterImage',
		'BeforeAfterLabelPosition',
		'BeforeAfterLabelVariant',
		'BeforeAfterLabels',
		'BeforeAfterLineVariant',
		'BeforeAfterOrientation',
		'BeforeAfterProps',
		'BeforeAfterTheme',
		'BeforeAfterThemeProps',
		'BeforeAfterVariant',
		'beforeAfterTheme',
		'setBeforeAfterTheme',
		'useBeforeAfterTheme'
	],
	'animated-number': [
		'AnimatedNumber',
		'AnimatedNumberProps',
		'AnimatedNumberTheme',
		'AnimatedNumberThemeProps',
		'AnimatedNumberTrend',
		'AnimatedNumberValue',
		'AnimatedNumberVariant',
		'animatedNumberTheme',
		'setAnimatedNumberTheme',
		'useAnimatedNumberTheme'
	],
	avatar: [
		'Avatar',
		'AvatarGroup',
		'AvatarGroupProps',
		'AvatarGroupTheme',
		'AvatarGroupThemeProps',
		'AvatarImageAttributes',
		'AvatarItem',
		'AvatarProps',
		'AvatarStatus',
		'AvatarTheme',
		'AvatarThemeProps',
		'avatarGroupTheme',
		'avatarTheme',
		'setAvatarGroupTheme',
		'setAvatarTheme',
		'useAvatarGroupTheme',
		'useAvatarTheme'
	],
	'bullet-chart': [
		'BulletChart',
		'BulletChartProps',
		'BulletChartThreshold',
		'BulletChartTheme',
		'BulletChartThemeProps',
		'bulletChartTheme',
		'setBulletChartTheme',
		'useBulletChartTheme'
	],
	chart: [
		'Chart',
		'ChartAnalysisScope',
		'ChartAnnotation',
		'ChartAnnotationTarget',
		'ChartArrowAnnotation',
		'ChartAxisDefinition',
		'ChartAxisTickLabels',
		'ChartAxisTicks',
		'ChartBandAnnotation',
		'ChartBandScale',
		'ChartBarAnalysis',
		'ChartBarMark',
		'ChartBasicStrokeStyle',
		'ChartChannel',
		'ChartColor',
		'ChartCurve',
		'ChartDataMarkProps',
		'ChartDistributionInterval',
		'ChartDistributionMark',
		'ChartDistributionReferenceAnalysis',
		'ChartDistributionVariant',
		'ChartFacetMark',
		'ChartFillStyle',
		'ChartFrameDefinition',
		'ChartKey',
		'ChartLabelAnnotation',
		'ChartLegend',
		'ChartLegendDefinition',
		'ChartLineOptions',
		'ChartLinearScale',
		'ChartLogScale',
		'ChartMargin',
		'ChartMark',
		'ChartMarkerAnnotation',
		'ChartMatrixColorScale',
		'ChartMatrixMark',
		'ChartMatrixVariant',
		'ChartNetworkRelationMark',
		'ChartNumericScaleDefinition',
		'ChartPalette',
		'ChartPointOptions',
		'ChartPointScale',
		'ChartPointShape',
		'ChartPolarMark',
		'ChartPolarVariant',
		'ChartPositionDefinition',
		'ChartPowerScale',
		'ChartProportionMark',
		'ChartProportionVariant',
		'ChartProps',
		'ChartReferenceAnalysis',
		'ChartRegressionAnalysis',
		'ChartRegressionInterval',
		'ChartRelationLabelOptions',
		'ChartRelationLink',
		'ChartRelationLinkStyle',
		'ChartRelationMark',
		'ChartRelationNodeStyle',
		'ChartRelationVariant',
		'ChartRequiredChannel',
		'ChartRollingAnalysis',
		'ChartRuleAnnotation',
		'ChartSankeyRelationMark',
		'ChartScaleDefinition',
		'ChartScatterAnalysis',
		'ChartScatterMark',
		'ChartScatterSizeScale',
		'ChartScatterSizeScaleShortcut',
		'ChartSeriesAnalysis',
		'ChartSeriesChannels',
		'ChartSeriesInterval',
		'ChartSeriesMark',
		'ChartSqrtScale',
		'ChartStackLayout',
		'ChartStrokeStyle',
		'ChartSurfaceColor',
		'ChartSymlogScale',
		'ChartTheme',
		'ChartThemeProps',
		'ChartTimeScale',
		'ChartTooltipDefinition',
		'ChartTooltipField',
		'ChartTooltipPlacement',
		'ChartTreeRelationMark',
		'ChartUtcScale',
		'ChartValue',
		'ChartValueFields',
		'ChartViewport',
		'ChartViewportDefinition',
		'ChartViewportTransition',
		'ChartVisual',
		'ChartWeightedRelationLink',
		'chartDescription',
		'chartTheme',
		'setChartTheme',
		'useChartTheme'
	],
	chip: [
		'Chip',
		'ChipProps',
		'ChipTheme',
		'ChipThemeProps',
		'chipTheme',
		'setChipTheme',
		'useChipTheme'
	],
	countdown: [
		'Countdown',
		'CountdownFormat',
		'CountdownInstant',
		'CountdownPayload',
		'CountdownProps',
		'CountdownTheme',
		'CountdownThemeProps',
		'countdownTheme',
		'setCountdownTheme',
		'useCountdownTheme'
	],
	'event-calendar': [
		'EventCalendar',
		'EventCalendarAgendaDetailsPayload',
		'EventCalendarAllDayConversionOptions',
		'EventCalendarAllDayPayload',
		'EventCalendarApi',
		'EventCalendarAvailabilityOptions',
		'EventCalendarBusinessHours',
		'EventCalendarCallbackProps',
		'EventCalendarChange',
		'EventCalendarColor',
		'EventCalendarCreateActivation',
		'EventCalendarDateOnly',
		'EventCalendarDayHeaderPayload',
		'EventCalendarDragPreviewPayload',
		'EventCalendarEmptyPayload',
		'EventCalendarError',
		'EventCalendarErrorCode',
		'EventCalendarExpandedOccurrence',
		'EventCalendarHeaderPayload',
		'EventCalendarInteractionBlockedInfo',
		'EventCalendarInteractionOptions',
		'EventCalendarInteractions',
		'EventCalendarItem',
		'EventCalendarItemClickPayload',
		'EventCalendarItemPayload',
		'EventCalendarItemTooltipPayload',
		'EventCalendarItemsChangePayload',
		'EventCalendarLoadingPayload',
		'EventCalendarMonthCellPayload',
		'EventCalendarMonthOptions',
		'EventCalendarMoreClickPayload',
		'EventCalendarMutationSource',
		'EventCalendarNowIndicatorPayload',
		'EventCalendarOccurrence',
		'EventCalendarOffDaysConfig',
		'EventCalendarOverflowContentPayload',
		'EventCalendarOverflowPayload',
		'EventCalendarOverlapPredicate',
		'EventCalendarProposedUpdate',
		'EventCalendarProps',
		'EventCalendarRange',
		'EventCalendarRangeChangeInfo',
		'EventCalendarRecurrenceExpander',
		'EventCalendarRecurrenceOptions',
		'EventCalendarRecurrenceRule',
		'EventCalendarResource',
		'EventCalendarResourceHeaderPayload',
		'EventCalendarScrollMode',
		'EventCalendarSegment',
		'EventCalendarSelection',
		'EventCalendarSlot',
		'EventCalendarSlotClickPayload',
		'EventCalendarSlotSelectInfo',
		'EventCalendarSlotSelectPayload',
		'EventCalendarSnapshot',
		'EventCalendarSnippetProps',
		'EventCalendarTheme',
		'EventCalendarThemeProps',
		'EventCalendarTimeGridOptions',
		'EventCalendarTimeGutterPayload',
		'EventCalendarUpdateAdjustment',
		'EventCalendarUpdateResult',
		'EventCalendarView',
		'EventCalendarViewPayload',
		'EventCalendarWeekday',
		'eventCalendarTheme',
		'externalEvent',
		'setEventCalendarTheme',
		'useEventCalendarTheme'
	],
	'filter-bar': [
		'FilterBar',
		'FilterBarCssVariable',
		'FilterBarDataAttribute',
		'FilterBarProps',
		'FilterBarTheme',
		'FilterBarThemeProps',
		'FilterField',
		'FilterGroup',
		'FilterOperator',
		'FilterPredicateOptions',
		'FilterQuery',
		'FilterRule',
		'FilterView',
		'createFilterPredicate',
		'filterBarCssVariables',
		'filterBarDataAttributes',
		'filterBarTheme',
		'setFilterBarTheme',
		'useFilterBarTheme'
	],
	funnel: [
		'Funnel',
		'FunnelProps',
		'FunnelItem',
		'FunnelTheme',
		'FunnelThemeProps',
		'funnelTheme',
		'setFunnelTheme',
		'useFunnelTheme'
	],
	'gantt-chart': [
		'GanttAssignment',
		'GanttAssignmentMutationKind',
		'GanttAssignmentProposal',
		'GanttAssignmentUpdateResult',
		'GanttAssignmentsChange',
		'GanttBaselinePayload',
		'GanttBuiltInColumnId',
		'GanttBuiltInZoomLevel',
		'GanttCalendar',
		'GanttCalendarException',
		'GanttChart',
		'GanttChartApi',
		'GanttChartClasses',
		'GanttChartError',
		'GanttChartErrorCode',
		'GanttChartProps',
		'GanttChartTheme',
		'GanttChartThemeProps',
		'GanttColor',
		'GanttColumnAlignment',
		'GanttColumnDefinition',
		'GanttColumnEditContext',
		'GanttColumnHeaderPayload',
		'GanttColumnId',
		'GanttConstraint',
		'GanttConstraintViolation',
		'GanttDateOnly',
		'GanttDeadlinePayload',
		'GanttDependenciesChange',
		'GanttDependency',
		'GanttDependencyClickPayload',
		'GanttDependencyCreationRequest',
		'GanttDependencyEndpoint',
		'GanttDependencyGeometry',
		'GanttDependencyMutationKind',
		'GanttDependencyProposal',
		'GanttDependencyTooltipPayload',
		'GanttDependencyUpdateResult',
		'GanttDisplayOptions',
		'GanttDragPreviewPayload',
		'GanttDuration',
		'GanttEmptyPayload',
		'GanttEventHandlers',
		'GanttGridHeaderPayload',
		'GanttGridOptions',
		'GanttHeaderPayload',
		'GanttHoliday',
		'GanttInteractionBlockedInfo',
		'GanttInteractionOptions',
		'GanttLag',
		'GanttLagUnit',
		'GanttLayoutOptions',
		'GanttLoadingPayload',
		'GanttMutationPolicy',
		'GanttMutationSource',
		'GanttNonWorkingTimePayload',
		'GanttPasteIdRequest',
		'GanttProgressPayload',
		'GanttRange',
		'GanttRangeProposal',
		'GanttRenderers',
		'GanttResolvedDependency',
		'GanttResolvedTaskNode',
		'GanttResource',
		'GanttResourceAssignmentsPayload',
		'GanttResourceView',
		'GanttScaleCell',
		'GanttScaleDefinition',
		'GanttScaleOption',
		'GanttScaleUnit',
		'GanttScheduleAnalysis',
		'GanttScheduleOptions',
		'GanttSchedulePropagation',
		'GanttScheduleViolationsPayload',
		'GanttScrollMode',
		'GanttSelection',
		'GanttSnapshot',
		'GanttSortDirection',
		'GanttTask',
		'GanttTaskBaseline',
		'GanttTaskClickPayload',
		'GanttTaskGeometry',
		'GanttTaskLabelPayload',
		'GanttTaskMutationKind',
		'GanttTaskPayload',
		'GanttTaskProposal',
		'GanttTaskRowPayload',
		'GanttTaskSegment',
		'GanttTaskTooltipPayload',
		'GanttTaskUpdateResult',
		'GanttTasksChange',
		'GanttTimeHeaderPayload',
		'GanttTimelineOptions',
		'GanttTouchActivation',
		'GanttTreeCellPayload',
		'GanttVisibleRangeInfo',
		'GanttWeekday',
		'GanttWorkingInterval',
		'GanttWorkloadBucket',
		'GanttWorkloadCellPayload',
		'GanttZoomLevel',
		'ganttChartDescription',
		'ganttChartTheme',
		'setGanttChartTheme',
		'useGanttChartTheme'
	],
	'heat-map': [
		'HeatMap',
		'HeatMapProps',
		'HeatMapThreshold',
		'HeatMapTheme',
		'HeatMapThemeProps',
		'heatMapTheme',
		'setHeatMapTheme',
		'useHeatMapTheme'
	],
	kanban: [
		'Kanban',
		'KanbanAcceptsPayload',
		'KanbanCard',
		'KanbanCardMove',
		'KanbanCardPayload',
		'KanbanCardPlace',
		'KanbanColumnContentPayload',
		'KanbanColumnData',
		'KanbanColumnMove',
		'KanbanColumnPayload',
		'KanbanCssVariable',
		'KanbanDataAttribute',
		'KanbanEmptyPayload',
		'KanbanLane',
		'KanbanLaneApi',
		'KanbanLaneOpenChange',
		'KanbanLanePayload',
		'KanbanMovedCard',
		'KanbanProps',
		'KanbanSelectionMode',
		'KanbanTheme',
		'KanbanThemeProps',
		'kanbanCssVariables',
		'kanbanDataAttributes',
		'kanbanTheme',
		'setKanbanTheme',
		'useKanbanTheme'
	],
	kbd: ['Kbd', 'KbdProps', 'KbdTheme', 'KbdThemeProps', 'kbdTheme', 'setKbdTheme', 'useKbdTheme'],
	'metadata-list': [
		'MetadataList',
		'MetadataListItem',
		'MetadataListItemPayload',
		'MetadataListItemType',
		'MetadataListProps',
		'MetadataListTheme',
		'MetadataListThemeProps',
		'MetadataListValue',
		'metadataListTheme',
		'setMetadataListTheme',
		'useMetadataListTheme'
	],
	'mini-calendar': [
		'MiniCalendar',
		'MiniCalendarDayPayload',
		'MiniCalendarProps',
		'MiniCalendarTheme',
		'MiniCalendarThemeProps',
		'miniCalendarTheme',
		'setMiniCalendarTheme',
		'useMiniCalendarTheme'
	],
	'number-ticker': [
		'NumberTicker',
		'NumberTickerProps',
		'NumberTickerTheme',
		'NumberTickerThemeProps',
		'numberTickerTheme',
		'setNumberTickerTheme',
		'useNumberTickerTheme'
	],
	'radial-bar': [
		'RadialBar',
		'RadialBarProps',
		'RadialBarItem',
		'RadialBarTheme',
		'RadialBarThemeProps',
		'radialBarTheme',
		'setRadialBarTheme',
		'useRadialBarTheme'
	],
	rating: [
		'Rating',
		'RatingProps',
		'RatingStarPayload',
		'RatingTheme',
		'RatingThemeProps',
		'ratingTheme',
		'setRatingTheme',
		'useRatingTheme'
	],
	'resource-list': [
		'ResourceList',
		'ResourceListAction',
		'ResourceListActivatePayload',
		'ResourceListBulkAction',
		'ResourceListBulkBarPayload',
		'ResourceListCssVariable',
		'ResourceListDataAttribute',
		'ResourceListItem',
		'ResourceListItemPayload',
		'ResourceListItemStatus',
		'ResourceListProps',
		'ResourceListSection',
		'ResourceListSectionPayload',
		'ResourceListSelectionMode',
		'ResourceListTheme',
		'ResourceListThemeProps',
		'ResourceListVariant',
		'resourceListCssVariables',
		'resourceListDataAttributes',
		'resourceListTheme',
		'setResourceListTheme',
		'useResourceListTheme'
	],
	'sortable-list': [
		'SortableList',
		'SortableListItemPayload',
		'SortableListProps',
		'SortableListReorderPayload',
		'SortableListTheme',
		'SortableListThemeProps',
		'setSortableListTheme',
		'sortableListTheme',
		'useSortableListTheme'
	],
	sparkline: [
		'Sparkline',
		'SparklineAnimation',
		'SparklineMarker',
		'SparklinePoint',
		'SparklineProps',
		'SparklineTheme',
		'SparklineThemeProps',
		'SparklineTrend',
		'SparklineVariant',
		'setSparklineTheme',
		'sparklineTheme',
		'sparklineTrend',
		'useSparklineTheme'
	],
	stat: [
		'Stat',
		'StatAnimatedNumber',
		'StatIndicatorVariant',
		'StatPart',
		'StatProps',
		'StatSparkline',
		'StatTheme',
		'StatThemeProps',
		'StatTrendDirection',
		'StatVariant',
		'setStatTheme',
		'statDefaultOrder',
		'statTheme',
		'useStatTheme'
	],
	table: [
		'Table',
		'TableCell',
		'TableCellValue',
		'TableProps',
		'TableRow',
		'TableTheme',
		'TableThemeProps',
		'setTableTheme',
		'tableTheme',
		'useTableTheme'
	],
	'data-table': [
		'DataTable',
		'DataTableAggregation',
		'DataTableAlignment',
		'DataTableApi',
		'DataTableBooleanFilter',
		'DataTableBuiltInEditor',
		'DataTableCellCommit',
		'DataTableCellPayload',
		'DataTableCellRenderPayload',
		'DataTableClasses',
		'DataTableColumn',
		'DataTableColumnFilter',
		'DataTableCustomEditor',
		'DataTableCustomFilter',
		'DataTableDateEditor',
		'DataTableDateFilter',
		'DataTableEditor',
		'DataTableEditorPayload',
		'DataTableFilter',
		'DataTableFilterPayload',
		'DataTableHeaderPayload',
		'DataTableHeaderRenderPayload',
		'DataTableInteractionMode',
		'DataTableNumberEditor',
		'DataTableNumberFilter',
		'DataTableOption',
		'DataTablePaginationConfig',
		'DataTablePaginationState',
		'DataTablePinning',
		'DataTableProcessingMode',
		'DataTableProps',
		'DataTableRowActivation',
		'DataTableRowMove',
		'DataTableRowPayload',
		'DataTableSearchConfig',
		'DataTableSelectEditor',
		'DataTableSelectFilter',
		'DataTableSelectionMode',
		'DataTableSorting',
		'DataTableState',
		'DataTableSwitchEditor',
		'DataTableTextEditor',
		'DataTableTextFilter',
		'DataTableTheme',
		'DataTableThemeProps',
		'DataTableToolbarPayload',
		'createDataTableColumnHelper',
		'createDataTableState',
		'dataTableDescription',
		'dataTableTheme',
		'setDataTableTheme',
		'useDataTableTheme'
	],
	timeline: [
		'Timeline',
		'TimelineItem',
		'TimelineItemPayload',
		'TimelineOrientation',
		'TimelinePlacement',
		'TimelineProgress',
		'TimelineProps',
		'TimelineSide',
		'TimelineTheme',
		'TimelineThemeProps',
		'TimelineValue',
		'TimelineValueChangePayload',
		'TimelineVariant',
		'setTimelineTheme',
		'timelineTheme',
		'useTimelineTheme'
	],
	trace: [
		'Trace',
		'TraceCssVariable',
		'TraceDataAttribute',
		'TraceItem',
		'TraceItemPayload',
		'TraceProps',
		'TraceStatus',
		'TraceTheme',
		'TraceThemeProps',
		'TraceView',
		'setTraceTheme',
		'traceCssVariables',
		'traceDataAttributes',
		'traceTheme',
		'useTraceTheme'
	],
	tree: [
		'FileTree',
		'FileTreeCompositionOptions',
		'FileTreeDensity',
		'FileTreeDragAndDropConfig',
		'FileTreeIcons',
		'FileTreeMutationEvent',
		'FileTreePreparedInput',
		'FileTreeRenamingConfig',
		'FileTreeRowDecorationRenderer',
		'FileTreeSearchBlurBehavior',
		'FileTreeSearchMode',
		'FileTreeSortComparator',
		'GitStatusEntry',
		'Tree',
		'TreeContextMenuSnippetData',
		'TreeContextMenuSurface',
		'TreeEventProps',
		'TreeInput',
		'TreeOptionProps',
		'TreeOptions',
		'TreeProps',
		'TreeSnippetProps',
		'TreeTheme',
		'TreeThemeProps',
		'TreeTuningProps',
		'createTreeOptions',
		'prepareFileTreeInput',
		'preparePresortedFileTreeInput',
		'setTreeTheme',
		'treeDescription',
		'treeTheme',
		'useTreeTheme'
	],
	waterfall: [
		'Waterfall',
		'WaterfallProps',
		'WaterfallItem',
		'WaterfallTheme',
		'WaterfallThemeProps',
		'waterfallTheme',
		'setWaterfallTheme',
		'useWaterfallTheme'
	],
	alert: [
		'Alert',
		'AlertProps',
		'AlertTheme',
		'AlertThemeProps',
		'AlertVariant',
		'alertTheme',
		'setAlertTheme',
		'useAlertTheme'
	],
	confirmation: [
		'Confirmation',
		'ConfirmationHost',
		'ConfirmationOutcome',
		'ConfirmationPayload',
		'ConfirmationProps',
		'ConfirmationTheme',
		'ConfirmationThemeProps',
		'PopconfirmHandler',
		'PopconfirmOptions',
		'confirmation',
		'confirmationTheme',
		'popconfirm',
		'setConfirmationTheme',
		'useConfirmationTheme'
	],
	empty: [
		'Empty',
		'EmptyAction',
		'EmptyMediaVariant',
		'EmptyMode',
		'EmptyProps',
		'EmptyTheme',
		'EmptyThemeProps',
		'emptyTheme',
		'setEmptyTheme',
		'useEmptyTheme'
	],
	gauge: [
		'Gauge',
		'GaugeProps',
		'GaugeThreshold',
		'GaugeTheme',
		'GaugeThemeProps',
		'gaugeTheme',
		'setGaugeTheme',
		'useGaugeTheme'
	],
	meter: [
		'Meter',
		'MeterProps',
		'MeterStep',
		'MeterTheme',
		'MeterThemeProps',
		'meterTheme',
		'setMeterTheme',
		'useMeterTheme'
	],
	'network-indicator': [
		'NetworkIndicator',
		'NetworkIndicatorProps',
		'NetworkIndicatorTheme',
		'NetworkIndicatorThemeProps',
		'NetworkIndicatorVariant',
		'hideNetworkIndicator',
		'networkIndicatorTheme',
		'setNetworkIndicatorTheme',
		'showNetworkIndicator',
		'toggleNetworkIndicator',
		'useNetworkIndicatorTheme'
	],
	progress: [
		'Progress',
		'ProgressProps',
		'ProgressSize',
		'ProgressTheme',
		'ProgressThemeProps',
		'ProgressValueState',
		'progressTheme',
		'setProgressTheme',
		'useProgressTheme'
	],
	'progress-circle': [
		'ProgressCircle',
		'ProgressCircleProps',
		'ProgressCircleSize',
		'ProgressCircleTheme',
		'ProgressCircleThemeProps',
		'progressCircleTheme',
		'setProgressCircleTheme',
		'useProgressCircleTheme'
	],
	skeleton: [
		'Skeleton',
		'SkeletonProps',
		'SkeletonTheme',
		'SkeletonThemeProps',
		'setSkeletonTheme',
		'skeletonTheme',
		'useSkeletonTheme'
	],
	spinner: [
		'Spinner',
		'SpinnerProps',
		'SpinnerTheme',
		'SpinnerThemeProps',
		'SpinnerVariant',
		'setSpinnerTheme',
		'spinnerTheme',
		'useSpinnerTheme'
	],
	'spinner-text': [
		'SpinnerText',
		'SpinnerTextProps',
		'SpinnerTextSpinnerPayload',
		'SpinnerTextTheme',
		'SpinnerTextThemeProps',
		'SpinnerTextTransition',
		'setSpinnerTextTheme',
		'spinnerTextTheme',
		'useSpinnerTextTheme'
	],
	toast: [
		'Toast',
		'ToastCssVariable',
		'ToastDataAttribute',
		'ToastProps',
		'ToastPromiseOptions',
		'ToastTheme',
		'ToastThemeProps',
		'ToastUpdate',
		'ToastUpdater',
		'Toaster',
		'ToasterProps',
		'setToastTheme',
		'toast',
		'toastCssVariables',
		'toastDataAttributes',
		'useToastTheme'
	],
	accordion: [
		'Accordion',
		'AccordionCssVariable',
		'AccordionDataAttribute',
		'AccordionProps',
		'AccordionTheme',
		'AccordionThemeProps',
		'ConditionalKeys',
		'accordionCssVariables',
		'accordionDataAttributes',
		'accordionTheme',
		'setAccordionTheme',
		'useAccordionTheme'
	],
	collapsible: [
		'Collapsible',
		'CollapsibleCssVariable',
		'CollapsibleDataAttribute',
		'CollapsibleProps',
		'CollapsibleTheme',
		'CollapsibleThemeProps',
		'collapsibleCssVariables',
		'collapsibleDataAttributes',
		'collapsibleTheme',
		'setCollapsibleTheme',
		'useCollapsibleTheme'
	],
	breadcrumbs: [
		'BreadcrumbItem',
		'BreadcrumbItemConfig',
		'Breadcrumbs',
		'BreadcrumbsProps',
		'BreadcrumbsTheme',
		'BreadcrumbsThemeProps',
		'breadcrumbsTheme',
		'setBreadcrumbsTheme',
		'useBreadcrumbsTheme'
	],
	command: [
		'Command',
		'CommandCssVariable',
		'CommandDataAttribute',
		'CommandGroup',
		'CommandItem',
		'CommandProps',
		'CommandSlotPayload',
		'CommandState',
		'CommandTheme',
		'CommandThemeProps',
		'commandCssVariables',
		'commandDataAttributes',
		'commandTheme',
		'setCommandTheme',
		'useCommandTheme'
	],
	'navigation-menu': [
		'NavigationMenu',
		'NavigationMenuCssVariable',
		'NavigationMenuDataAttribute',
		'NavigationMenuItem',
		'NavigationMenuLink',
		'NavigationMenuPanel',
		'NavigationMenuPanelApi',
		'NavigationMenuProps',
		'NavigationMenuTheme',
		'NavigationMenuThemeProps',
		'NavigationMenuValueChangePayload',
		'navigationMenuCssVariables',
		'navigationMenuDataAttributes',
		'navigationMenuTheme',
		'setNavigationMenuTheme',
		'useNavigationMenuTheme'
	],
	pagination: [
		'Pagination',
		'PaginationControlType',
		'PaginationControlVariant',
		'PaginationGap',
		'PaginationItem',
		'PaginationItemLabel',
		'PaginationPageItemPayload',
		'PaginationProps',
		'PaginationState',
		'PaginationSummaryPayload',
		'PaginationTheme',
		'PaginationThemeProps',
		'PaginationVariant',
		'paginationTheme',
		'setPaginationTheme',
		'usePaginationTheme'
	],
	stepper: [
		'Stepper',
		'StepperApi',
		'StepperFit',
		'StepperMount',
		'StepperPanelAriaLabel',
		'StepperPanelAriaLabelledby',
		'StepperProps',
		'StepperRenderPayload',
		'StepperState',
		'StepperTheme',
		'StepperThemeProps',
		'StepperValueChangePayload',
		'setStepperTheme',
		'stepperTheme',
		'useStepperTheme'
	],
	tabbar: [
		'TabAlignment',
		'TabItem',
		'TabOrientation',
		'Tabbar',
		'TabbarPosition',
		'TabbarProps',
		'TabbarTheme',
		'TabbarThemeProps',
		'TabbarValueChangePayload',
		'TabbarValueChangeReason',
		'setTabbarTheme',
		'tabbarTheme',
		'useTabbarTheme'
	],
	'table-of-contents': [
		'TableOfContents',
		'TableOfContentsActivationThresholds',
		'TableOfContentsDensity',
		'TableOfContentsItem',
		'TableOfContentsLevel',
		'TableOfContentsMarkerVisibility',
		'TableOfContentsProps',
		'TableOfContentsTarget',
		'TableOfContentsTheme',
		'TableOfContentsThemeProps',
		'setTableOfContentsTheme',
		'tableOfContentsTheme',
		'useTableOfContentsTheme'
	],
	tabs: [
		'Tabs',
		'TabsActivationDirection',
		'TabsApi',
		'TabsPanels',
		'TabsPlacement',
		'TabsProps',
		'TabsRenderPayload',
		'TabsTheme',
		'TabsThemeProps',
		'TabsValueChangePayload',
		'TabsValueChangeReason',
		'createTabsPanels',
		'setTabsTheme',
		'tabsTheme',
		'useTabsTheme'
	],
	'context-menu': [
		'ContextMenu',
		'ContextMenuProps',
		'ContextMenuTheme',
		'ContextMenuThemeProps',
		'contextMenuTheme',
		'setContextMenuTheme',
		'useContextMenuTheme'
	],
	menu: [
		'Menu',
		'MenuButtonItem',
		'MenuCheckboxItem',
		'MenuCssVariable',
		'MenuDataAttribute',
		'MenuFilter',
		'MenuFilterMatchItem',
		'MenuFilterOptions',
		'MenuGroupItem',
		'MenuItem',
		'MenuItemBase',
		'MenuOptionItem',
		'MenuProps',
		'MenuRadioGroupItem',
		'MenuRadioItem',
		'MenuSeparatorItem',
		'MenuSubmenuItem',
		'MenuSubmenuMode',
		'MenuTheme',
		'MenuThemeProps',
		'menuCssVariables',
		'menuDataAttributes',
		'menuTheme',
		'setMenuTheme',
		'useMenuTheme'
	],
	'menu-bar': [
		'MenuBar',
		'MenuBarMenu',
		'MenuBarProps',
		'MenuBarTheme',
		'MenuBarThemeProps',
		'menuBarTheme',
		'setMenuBarTheme',
		'useMenuBarTheme'
	],
	'menu-option': [
		'MenuOption',
		'MenuOptionProps',
		'MenuOptionTheme',
		'MenuOptionThemeProps',
		'menuOptionTheme',
		'setMenuOptionTheme',
		'useMenuOptionTheme'
	],
	'popup-menu': [
		'MenuItem',
		'PopupMenu',
		'PopupMenuProps',
		'PopupMenuTheme',
		'PopupMenuThemeProps',
		'popupMenuTheme',
		'setPopupMenuTheme',
		'usePopupMenuTheme'
	],
	'comment-pin': [
		'CommentPin',
		'CommentPinCssVariable',
		'CommentPinDataAttribute',
		'CommentPinItem',
		'CommentPinMovePayload',
		'CommentPinPayload',
		'CommentPinProps',
		'CommentPinTheme',
		'CommentPinThemeProps',
		'commentPinCssVariables',
		'commentPinDataAttributes',
		'commentPinTheme',
		'setCommentPinTheme',
		'useCommentPinTheme'
	],
	dialog: [
		'Dialog',
		'DialogApi',
		'DialogCssVariable',
		'DialogDataAttribute',
		'DialogProps',
		'DialogSnapPoint',
		'DialogTheme',
		'DialogThemeProps',
		'DialogType',
		'FocusOnClose',
		'dialogCssVariables',
		'dialogDataAttributes',
		'dialogTheme',
		'setDialogTheme',
		'useDialogTheme'
	],
	'floating-window': [
		'FloatingWindow',
		'FloatingWindowDimensionTuple',
		'FloatingWindowDimensions',
		'FloatingWindowDockPlacement',
		'FloatingWindowDragFrom',
		'FloatingWindowMovePayload',
		'FloatingWindowPayload',
		'FloatingWindowPosition',
		'FloatingWindowProps',
		'FloatingWindowResizeDirection',
		'FloatingWindowResizePayload',
		'FloatingWindowTheme',
		'FloatingWindowThemeProps',
		'floatingWindowDescription',
		'floatingWindowTheme',
		'setFloatingWindowTheme',
		'useFloatingWindowTheme'
	],
	'hover-card': [
		'HoverCard',
		'HoverCardCssVariable',
		'HoverCardDataAttribute',
		'HoverCardPayload',
		'HoverCardProps',
		'HoverCardTheme',
		'HoverCardThemeProps',
		'HoverCardTrigger',
		'hoverCardCssVariables',
		'hoverCardDataAttributes',
		'hoverCardTheme',
		'setHoverCardTheme',
		'useHoverCardTheme'
	],
	'link-preview': [
		'LinkPreview',
		'LinkPreviewFetch',
		'LinkPreviewHoverCardPayload',
		'LinkPreviewMetadata',
		'LinkPreviewMetadataEndpoint',
		'LinkPreviewPayload',
		'LinkPreviewPosition',
		'LinkPreviewProps',
		'LinkPreviewStatus',
		'LinkPreviewTheme',
		'LinkPreviewThemeProps',
		'linkPreviewTheme',
		'setLinkPreviewTheme',
		'useLinkPreviewTheme'
	],
	overlay: [
		'Overlay',
		'OverlayAction',
		'OverlayAlign',
		'OverlayDataAttribute',
		'OverlayPosition',
		'OverlayProps',
		'OverlayShowOn',
		'OverlayTheme',
		'OverlayThemeProps',
		'overlayDataAttributes',
		'overlayTheme',
		'setOverlayTheme',
		'useOverlayTheme'
	],
	popover: [
		'FocusOnClose',
		'Popover',
		'PopoverApi',
		'PopoverArrow',
		'PopoverCssVariable',
		'PopoverDataAttribute',
		'PopoverOpenReason',
		'PopoverPlacement',
		'PopoverPlacementState',
		'PopoverProps',
		'PopoverSide',
		'PopoverState',
		'PopoverTheme',
		'PopoverThemeProps',
		'popoverCssVariables',
		'popoverDataAttributes',
		'popoverTheme',
		'setPopoverTheme',
		'usePopoverContext',
		'usePopoverTheme'
	],
	tour: [
		'Tour',
		'TourApi',
		'TourBeforeContext',
		'TourCssVariable',
		'TourDataAttribute',
		'TourLabels',
		'TourMissingTarget',
		'TourNavigationInput',
		'TourProgress',
		'TourProps',
		'TourStatus',
		'TourStep',
		'TourStepChangeDetails',
		'TourStepChangeReason',
		'TourTarget',
		'TourTheme',
		'TourThemeProps',
		'setTourTheme',
		'tourCssVariables',
		'tourDataAttributes',
		'tourTarget',
		'tourTheme',
		'useTourTheme'
	],
	tooltip: [
		'Tooltip',
		'TooltipCssVariable',
		'TooltipDataAttribute',
		'TooltipHost',
		'TooltipOptions',
		'TooltipProps',
		'TooltipTheme',
		'TooltipThemeProps',
		'TooltipTrigger',
		'setTooltipTheme',
		'tooltip',
		'tooltipCssVariables',
		'tooltipDataAttributes',
		'tooltipTheme',
		'useTooltipTheme'
	],
	'audio-player': [
		'AUDIO_PLAYER_DEFAULT_CONTROLS',
		'AudioPlayer',
		'AudioPlayerControl',
		'AudioPlayerCrossOrigin',
		'AudioPlayerError',
		'AudioPlayerErrorPayload',
		'AudioPlayerLayout',
		'AudioPlayerPreload',
		'AudioPlayerProps',
		'AudioPlayerSnapshot',
		'AudioPlayerSource',
		'AudioPlayerState',
		'AudioPlayerStateMode',
		'AudioPlayerTheme',
		'AudioPlayerThemeProps',
		'AudioPlayerTimeVariant',
		'AudioPlayerVariant',
		'AudioPlayerWaveformVariant',
		'audioPlayerDescription',
		'audioPlayerTheme',
		'setAudioPlayerTheme',
		'useAudioPlayerTheme'
	],
	carousel: [
		'Carousel',
		'CarouselProps',
		'CarouselRenderPayload',
		'CarouselState',
		'CarouselTheme',
		'CarouselThemeProps',
		'carouselTheme',
		'setCarouselTheme',
		'useCarouselTheme'
	],
	'image-gallery': [
		'ImageGallery',
		'ImageGalleryCaption',
		'ImageGalleryImage',
		'ImageGalleryIndexChangePayload',
		'ImageGalleryPayload',
		'ImageGalleryProps',
		'ImageGalleryTheme',
		'ImageGalleryThemeProps',
		'imageGalleryTheme',
		'setImageGalleryTheme',
		'useImageGalleryTheme'
	],
	'image-cropper': [
		'CropExportOptions',
		'CropRotation',
		'CropShape',
		'ImageCrop',
		'ImageCropper',
		'ImageCropperCssVariable',
		'ImageCropperDataAttribute',
		'ImageCropperProps',
		'ImageCropperTheme',
		'ImageCropperThemeProps',
		'imageCropperCssVariables',
		'imageCropperDataAttributes',
		'imageCropperTheme',
		'setImageCropperTheme',
		'useImageCropperTheme'
	],
	'image-zoom': [
		'ImageZoom',
		'ImageZoomCaption',
		'ImageZoomIndicator',
		'ImageZoomIndicatorPosition',
		'ImageZoomPayload',
		'ImageZoomProps',
		'ImageZoomTheme',
		'ImageZoomThemeProps',
		'imageZoomTheme',
		'setImageZoomTheme',
		'useImageZoomTheme'
	],
	'media-volume': [
		'MediaVolumeControl',
		'MediaVolumeControlButtonPayload',
		'MediaVolumeControlMode',
		'MediaVolumeControlOrientation',
		'MediaVolumeControlProps',
		'MediaVolumeControlTheme',
		'MediaVolumeControlThemeProps',
		'MediaVolumeControlTriggerPayload',
		'MediaVolumeSnapshot',
		'MediaVolumeToggleOptions',
		'clampMediaVolume',
		'isMediaEffectivelyMuted',
		'mediaVolume',
		'mediaVolumeControlTheme',
		'setMediaVolumeControlTheme',
		'useMediaVolumeControlTheme'
	],
	'document-viewer': [
		'DocumentFitMode',
		'DocumentFormat',
		'DocumentOrientation',
		'DocumentSearchMatch',
		'DocumentSource',
		'DocumentToolbarPosition',
		'DocumentUnit',
		'DocumentViewMode',
		'DocumentViewer',
		'DocumentViewerAssets',
		'DocumentViewerAssetsOverride',
		'DocumentViewerCapabilities',
		'DocumentViewerControl',
		'DocumentViewerProps',
		'DocumentViewerState',
		'DocumentViewerTheme',
		'DocumentViewerThemeProps',
		'documentViewerAssets',
		'documentViewerTheme',
		'setDocumentViewerTheme',
		'useDocumentViewerTheme'
	],
	'video-player': [
		'VIDEO_PLAYER_DEFAULT_CONTROLS',
		'VIDEO_PLAYER_DEFAULT_PLAYBACK_RATES',
		'VideoPlayer',
		'VideoPlayerControl',
		'VideoPlayerCrossOrigin',
		'VideoPlayerError',
		'VideoPlayerErrorPayload',
		'VideoPlayerFullscreenState',
		'VideoPlayerOverlayPayload',
		'VideoPlayerPreload',
		'VideoPlayerProps',
		'VideoPlayerSnapshot',
		'VideoPlayerSource',
		'VideoPlayerState',
		'VideoPlayerStateMode',
		'VideoPlayerTheme',
		'VideoPlayerThemeProps',
		'VideoPlayerTimeVariant',
		'VideoPlayerTrack',
		'VideoPlayerTrackKind',
		'setVideoPlayerTheme',
		'useVideoPlayerTheme',
		'videoPlayerDescription',
		'videoPlayerTheme'
	],
	code: [
		'Code',
		'CodeHeaderPayload',
		'CodeLanguageInfo',
		'CodeProps',
		'CodeTheme',
		'CodeThemeProps',
		'bundledCodeLanguagesInfo',
		'codeTheme',
		'codeToHtml',
		'getLanguageLabel',
		'resolveLanguage',
		'setCodeTheme',
		'useCodeTheme'
	],
	diff: [
		'Diff',
		'DiffFiles',
		'DiffInput',
		'DiffLineAnnotation',
		'DiffOptionProps',
		'DiffPreload',
		'DiffPreloadOptions',
		'DiffProps',
		'DiffRenderItem',
		'DiffRenderState',
		'DiffTheme',
		'DiffThemeProps',
		'FileContents',
		'FileDiffOptions',
		'SelectedLineRange',
		'createDiffOptions',
		'createDiffRenderItems',
		'diffTheme',
		'preloadDiff',
		'registerDiffSyntaxTheme',
		'setDiffTheme',
		'useDiffTheme'
	],
	globe: [
		'Globe',
		'GlobeColor',
		'GlobeMarker',
		'GlobeProps',
		'GlobeScrollTo',
		'GlobeTheme',
		'GlobeThemeProps',
		'globeTheme',
		'setGlobeTheme',
		'useGlobeTheme'
	],
	map: [
		'Map',
		'MapBounds',
		'MapCircleShape',
		'MapClusterConfig',
		'MapClusterSnippetArg',
		'MapControlAction',
		'MapControlButtonSnippetArg',
		'MapControlPosition',
		'MapGeolocationConfig',
		'MapMarker',
		'MapMarkerPopupContentArg',
		'MapMarkerSnippetArg',
		'MapMarkerTooltipContentArg',
		'MapPolygonShape',
		'MapPolylineShape',
		'MapProps',
		'MapRectangleShape',
		'MapShape',
		'MapStyleOverrides',
		'MapStyleTheme',
		'MapTheme',
		'MapThemeProps',
		'MapUserLocation',
		'MapUserLocationSnippetArg',
		'MapViewChangeArg',
		'mapDescription',
		'mapTheme',
		'setMapTheme',
		'useMapTheme'
	],
	markdown: [
		'Markdown',
		'MarkdownMdxTag',
		'MarkdownProps',
		'MarkdownSize',
		'MarkdownTheme',
		'MarkdownThemeProps',
		'MdxAttributes',
		'buildMarkdownStreamdownTheme',
		'getMdxProps',
		'markdownCodeSizes',
		'markdownDescription',
		'markdownMermaidSizes',
		'markdownTheme',
		'setMarkdownTheme',
		'useMarkdownTheme'
	],
	marquee: [
		'Marquee',
		'MarqueeProps',
		'MarqueeTheme',
		'MarqueeThemeProps',
		'marqueeTheme',
		'setMarqueeTheme',
		'useMarqueeTheme'
	],
	mermaid: [
		'Mermaid',
		'MermaidConfig',
		'MermaidControls',
		'MermaidModule',
		'MermaidProps',
		'MermaidState',
		'MermaidTheme',
		'MermaidThemeProps',
		'mermaidTheme',
		'sanitizeMermaidCode',
		'setMermaidTheme',
		'useMermaidTheme'
	],
	'qr-code': [
		'BackgroundSettings',
		'DataModulesSettings',
		'DataModulesStyle',
		'DownloadFileFormat',
		'DownloadOptions',
		'ErrorCorrectionLevel',
		'FinderPatternInnerSettings',
		'FinderPatternInnerStyle',
		'FinderPatternOuterSettings',
		'FinderPatternOuterStyle',
		'GradientSettings',
		'GradientSettingsStop',
		'GradientSettingsType',
		'ImageSettings',
		'QRCode',
		'QRCodeProps',
		'QRCodeTheme',
		'QRCodeThemeProps',
		'qrCodeTheme',
		'setQRCodeTheme',
		'useQRCodeTheme'
	],
	hitbox: [
		'Hitbox',
		'HitboxProps',
		'HitboxTheme',
		'HitboxThemeProps',
		'hitboxTheme',
		'setHitboxTheme',
		'useHitboxTheme'
	],
	slot: ['Slot', 'SlotContent', 'slotDescription'],
	theme: [
		'Breakpoint',
		'ContainerBreakpoint',
		'ResponsiveProps',
		'Theme',
		'ThemeBrandLayout',
		'ThemeBrandPreset',
		'ThemeBrandPresetName',
		'ThemeColorRoleTokens',
		'ThemeColorTokens',
		'ThemeComponentTokens',
		'ThemeDesignTokenMap',
		'ThemeDesignTokens',
		'ThemeFontTokens',
		'ThemePreset',
		'ThemePresetName',
		'ThemePresetTokens',
		'ThemeProps',
		'ThemeRadius',
		'ThemeSpacing',
		'ThemeSpacingScale',
		'ThemeSpacingStep',
		'ThemeState',
		'ThemeTransition',
		'ThemeTransitionInput',
		'ThemeTransitionOptions',
		'TypeScaleOptions',
		'TypeScalePreset',
		'TypeScaleRatio',
		'breakpoints',
		'componentTokenVariables',
		'containerBreakpoints',
		'defaultThemeSpacingScale',
		'focusRing',
		'resolveContainerBreakpoint',
		'resolveResponsive',
		'resolveThemeTransition',
		'responsiveContainerClasses',
		'responsiveVariables',
		'selectedSoft',
		'selectedSolid',
		'themeBrandPresetNames',
		'themeBrandPresets',
		'themePresetNames',
		'themePresets',
		'themeTransitions',
		'typeScalePresets',
		'useDefaultColor',
		'useDefaultDensity',
		'useHasOpenLayer',
		'useTheme'
	],
	i18n: [
		'I18n',
		'I18nInput',
		'LocaleCode',
		'LocaleMeta',
		'Messages',
		'ar',
		'de',
		'en',
		'es',
		'fr',
		'ja',
		'localeList',
		'locales',
		'pt',
		'setI18n',
		'useI18n',
		'zh'
	],
	'tailwind-plugin': ['default'],
	types: [
		'ColorKeys',
		'ColorPath',
		'Colors',
		'Density',
		'DisclosureIndicator',
		'Easing',
		'FontSize',
		'OpenChangeDetails',
		'OpenChangeHandler',
		'OpenChangeInteraction',
		'OpenChangeReason',
		'Sizes',
		'Styles',
		'ThemeFunction',
		'ThemePaths',
		'deepMerge'
	],
	cva: [
		'BoundTheme',
		'ClassArray',
		'ClassDictionary',
		'ClassValue',
		'ComponentVariant',
		'InferComponentTheme',
		'SharedThemeProps',
		'VariantProps',
		'compose',
		'cva',
		'cx',
		'setComponentTheme',
		'useComponentTheme'
	],
	motion: [
		'AnyMotionResolver',
		'ComponentMotion',
		'ComponentMotionOverrides',
		'DeepPartial',
		'MotionConfig',
		'MotionDurationToken',
		'MotionEasingToken',
		'MotionOverride',
		'MotionResolveOptions',
		'MotionResolver',
		'MotionSide',
		'MotionSpec',
		'MotionTheme',
		'MotionTokens',
		'MotionVariantSchema',
		'MotionVariantShape',
		'ResolvedMotion',
		'defaultMotionTokens',
		'defaultRevealMotion',
		'motion',
		'resolveMotionTokens',
		'useComponentMotion',
		'useRevealSlide'
	],
	scheduling: [
		'SchedulingInterval',
		'SchedulingLaneInterval',
		'SchedulingLaneLayout',
		'SchedulingLanePlacement',
		'SchedulingOverlapLayout',
		'SchedulingOverlapPlacement',
		'packSchedulingLanes',
		'packSchedulingOverlaps'
	],
	'border-beam': [
		'BorderBeamColorScheme',
		'BorderBeamColors',
		'BorderBeamOptions',
		'BorderBeamVariant',
		'borderBeam',
		'setBorderBeamTheme',
		'useBorderBeamTheme'
	],
	'transition-size': ['TransitionSizeAxis', 'TransitionSizeOptions', 'transitionSize'],
	glimm: [
		'GlimmDirection',
		'GlimmHandle',
		'GlimmOptions',
		'GlimmOrigin',
		'GlimmPalette',
		'GlimmPaletteName',
		'GlimmPreset',
		'GlimmShape',
		'glimm',
		'glimmPresets'
	],
	icons: {
		pattern: [
			'{name}Icon',
			'{name}IconBold',
			'{name}IconDuotone',
			'{name}IconFill',
			'{name}IconLight',
			'{name}IconThin'
		],
		modules: {
			agent: ['agent'],
			bookOpenUser: ['bookOpenUserIcon'],
			'icons.mcp': ['iconsDescription'],
			'index.svelte': ['icon']
		}
	},
	webmcp: [
		'WebMCPJsonSchema',
		'WebMCPOptions',
		'WebMCPRegisterOptions',
		'WebMCPTool',
		'WebMCPToolAnnotations',
		'WebMCPToolHandle',
		'WebMCPToolOptions',
		'WebMCPToolProp',
		'isAgentAction',
		'registerWebMCPTool',
		'useWebMCPTool',
		'webmcpSupported'
	],
	'spinner-overlay': [
		'SpinnerOverlayOptions',
		'setSpinnerOverlayTheme',
		'spinnerOverlay',
		'useSpinnerOverlayTheme'
	]
};

export const componentContract: ComponentContractEntry[] = entries.map((entry) => ({
	...entry,
	exportedSymbols: exportedSymbols[entry.id]
}));
