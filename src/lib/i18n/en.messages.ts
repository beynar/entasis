// The entasis i18n message catalog (English source of truth).
//
// Atomic words are composed in component markup via template literals, e.g.
// `${t.previous} ${t.page}` -> "Previous page". Leading-position atoms are capitalized,
// trailing-position atoms are lowercase. Parameterized / idiomatic strings are
// self-contained functions so every locale owns the full phrase (word order, agreement).
// Messages is derived from these exports, so every locale must supply the same keys.
//
// One export per message, so a component imports only the ones it shows and a bundler leaves the
// others out: `import * as en from '$lib/i18n/en.messages.js'`, a module-level object of its keys,
// and `useScopedI18n`. `en.ts` gathers them all for `entasis/i18n`.

/** BCP-47 tag of this catalog; date/number-formatting components default to it. */
export const locale = 'en';
export const filterField = 'Field';
export const filterOperator = 'Operator';
export const filterValue = 'Value';
export const filterContains = 'contains';
export const filterStartsWith = 'starts with';
export const filterEmpty = 'is empty';
export const filterNotEmpty = 'is not empty';
export const filterYes = 'Yes';
export const filterNo = 'No';
export const filterOr = 'or';
export const filterGroup = 'Group';
export const filterAddGroup = 'Add group';
export const filterAddRule = 'Add filter';
export const filterLocked = 'Locked filter';
export const filterApply = 'Apply';
export const filterSaveView = 'Save view';
export const filterViewName = 'View name';
export const filterViews = 'Saved views';
export const filterModified = 'Custom view';
export const filterChangeJoin = (label: string) => `Switch to ${label}`;
export const transferAvailable = 'Available';
export const transferAssigned = 'Selected';
export const transferInto = (label: string) => `Move to ${label}`;
export const transferMoved = (count: number, label: string) => `Moved ${count} to ${label}`;
export const transferHint =
	'Space selects. Enter or the arrow towards the other list moves the selection.';
export const suggestions = 'Suggestions';
export const suggestionsLoadFailed = 'Could not load suggestions.';
export const cropLabel = 'Crop image';
export const cropMove = 'Move crop';
export const cropKeys = 'Use arrows to move or resize, Shift for larger steps and + or − to zoom.';
export const cropLoadFailed = 'Could not load the image.';
export const cropTop = 'Resize top';
export const cropBottom = 'Resize bottom';
export const cropLeft = 'Resize left';
export const cropRight = 'Resize right';
export const cropTopLeft = 'Resize top left';
export const cropBottomLeft = 'Resize bottom left';
export const cropTopRight = 'Resize top right';
export const cropBottomRight = 'Resize bottom right';
export const commentResolved = 'Resolved';
export const commentUnread = 'Unread comments';
export const tracePending = 'Pending';
export const traceRunning = 'Running';
export const traceSuccess = 'Completed';
export const traceError = 'Failed';
export const traceSkipped = 'Skipped';
export const traceOperation = 'Operation';
export const traceDuration = 'Duration';
export const traceLabel = 'Execution steps';
export const previous = 'Previous';
export const next = 'Next';
export const page = 'page';
export const match = 'match';
export const slide = 'slide';
export const close = 'Close';
export const open = 'Open';
export const toggle = 'Toggle';
export const clear = 'Clear';
/** BeforeAfter: each side's name, the divider's name and its value as read aloud. */
export const beforeAfterBefore = 'Before';
export const beforeAfterAfter = 'After';
export const beforeAfterLabel = 'Before and after comparison';
export const beforeAfterValueText = (
	before: string,
	beforeShare: string | number,
	after: string,
	afterShare: string | number
) => `${before} ${beforeShare}%, ${after} ${afterShare}%`;
/** VoiceIndicator: each state as its accessible name, and what a press does as a button. */
export const voiceIndicatorIdle = 'Voice assistant idle';
export const voiceIndicatorConnecting = 'Voice assistant connecting';
export const voiceIndicatorListening = 'Voice assistant listening';
export const voiceIndicatorThinking = 'Voice assistant thinking';
export const voiceIndicatorSpeaking = 'Voice assistant speaking';
export const voiceIndicatorError = 'Voice assistant error';
export const voiceIndicatorStart = 'Start voice session';
export const voiceIndicatorStop = 'Stop voice session';
/** ThinkingOrb: each state as its accessible name. */
export const thinkingOrbWorking = 'Working…';
export const thinkingOrbSearching = 'Searching…';
export const thinkingOrbSolving = 'Solving…';
export const thinkingOrbListening = 'Listening…';
export const thinkingOrbConnecting = 'Connecting…';
export const thinkingOrbWeaving = 'Weaving…';
export const thinkingOrbComposing = 'Composing…';
export const thinkingOrbBreathing = 'Thinking…';
export const thinkingOrbShaping = 'Shaping…';
/** MaskedInput: a value that leaves required slots of its mask empty. */
export const maskedInputIncomplete = 'Enter the complete value';
/** Tour step popup: buttons, progress (`2 of 5`) and the step announced to screen readers. */
export const tourNext = 'Next';
export const tourPrevious = 'Back';
export const tourDone = 'Done';
export const tourSkip = 'Skip tour';
export const tourClose = 'Close tour';
export const tourProgress = (current: string | number, total: string | number) =>
	`${current} of ${total}`;
export const tourStepAnnouncement = (
	current: string | number,
	total: string | number,
	title: string
) => `Step ${current} of ${total}: ${title}`;
/** Date granularity: week names, the week-number column, and month/year grid paging. */
export const calendarWeekLabel = (week: string | number, year: string | number) =>
	`Week ${week}, ${year}`;
export const calendarWeekShort = (week: string | number) => `W${week}`;
export const calendarWeekColumn = 'Wk';
export const calendarWeekNumber = 'Week number';
export const calendarPreviousYear = 'Previous year';
export const calendarNextYear = 'Next year';
export const calendarPreviousDecade = 'Previous decade';
export const calendarNextDecade = 'Next decade';
export const selection = 'selection';
export const search = 'Search';
export const loading = 'Loading';
export const loadingEllipsis = 'Loading...';
export const options = 'Options';
export const zoom = 'Zoom';
const in_ = 'in';
export { in_ as in };
export const out = 'out';
export const rotate = 'Rotate';
export const clockwise = 'clockwise';
export const counterclockwise = 'counterclockwise';
export const download = 'Download';
export const print = 'Print';
export const dismiss = 'Dismiss';
export const notification = 'notification';
export const notifications = 'Notifications';
/** Default title, confirm and cancel labels of `confirmation()` and `popconfirm()`. */
export const confirmationTitle = 'Are you sure?';
export const confirmationConfirm = 'Confirm';
export const confirmationCancel = 'Cancel';
export const more = 'More';
export const back = 'Back';
export const sidebar = 'Sidebar';
export const submenu = 'submenu';
export const document = 'document';
export const map = 'Map';
export const controls = 'controls';
export const diagram = 'diagram';
export const value = 'value';
export const add = 'Add';
export const keyLabel = 'Key';
export const valueLabel = 'Value';
export const date = 'date';
export const time = 'time';
export const first = 'first';
export const last = 'last';
export const countries = 'Countries';
export const country = 'country';
export const commands = 'Commands';
export const actions = 'actions';
export const show = 'Show';
export const hide = 'Hide';
export const password = 'password';
export const month = 'month';
export const decrease = 'Decrease';
export const increase = 'Increase';
export const fit = 'Fit';
export const width = 'width';
export const choose = 'Choose';
export const change = 'Change';
export const goTo = 'Go to';
export const navigation = 'navigation';
export const minimum = 'minimum';
export const maximum = 'maximum';
export const file = 'file';
export const files = 'files';
export const markers = 'markers';
export const marker = 'marker';
export const reset = 'Reset';
export const view = 'view';
export const user = 'User';
export const location = 'location';
export const fullscreen = 'Fullscreen';
export const exit = 'Exit';
export const panel = 'panel';
export const panels = 'panels';
export const expand = 'Expand';
export const resize = 'Resize';
export const hour = 'Hour';
export const minute = 'Minute';
export const second = 'Second';
export const copy = 'Copy';
export const copied = 'Copied';
export const copyFailed = 'Copy failed';
export const and = 'and';
export const of = 'of';
export const rating = 'Rating';
export const trueLabel = 'True';
export const falseLabel = 'False';
export const showLess = 'Show less';
export const showMoreItems = (count: string | number) => `Show ${count} more`;
export const carousel = 'carousel';
export const breadcrumbs = 'Breadcrumbs';
export const pagination = 'Pagination';
export const scrollableContent = 'Scrollable content';
export const textLanguage = 'Text';
export const commandPalette = 'Command palette';
export const commandPlaceholder = 'Type a command or search...';
export const noResults = 'No results found.';
export const noOptions = 'No options found';
export const failedToLoadOptions = 'Failed to load options';
export const noCountries = 'No countries found';
export const selectOption = 'Select an option';
export const fileDropzone = 'Click or drag files here';
export const phoneNumber = 'Phone number';
export const invalidPhoneNumber = 'Invalid phone number';
export const timePicker = 'Time picker';
export const mermaidDiagram = 'Mermaid diagram';
export const qrCode = 'QR Code';
export const loadingMap = 'Loading map';
export const searchEllipsis = 'Search…';
export const submit = 'Submit';
export const sliderInstructionsRange =
	'Use arrow keys to adjust the active thumb. Shift plus arrow keys move by a larger step.';
export const sliderInstructionsSingle =
	'Use arrow keys to adjust the value. Shift plus arrow keys move by a larger step.';
export const pdfPasswordProtected = 'This document is password-protected.';
export const pdfInvalid = 'This file is not a valid PDF.';
export const pdfNotFound = 'The document could not be found.';
export const pdfLoadError = 'The document could not be loaded.';
export const switchToSinglePage = 'Switch to single page';
export const switchToContinuousScroll = 'Switch to continuous scroll';
export const switchToHorizontalLayout = 'Switch to horizontal layout';
export const switchToVerticalLayout = 'Switch to vertical layout';
export const minimumValue = 'Minimum value';
export const maximumValue = 'Maximum value';
export const carouselProgress = 'Carousel progress';
export const slideIndex = (index: string | number) => `Slide ${index}`;
export const slideOf = (index: string | number, total: string | number) =>
	`Slide ${index} of ${total}`;
export const addMoreFiles = (count: string | number, max: string | number) =>
	`Add more files (${count}/${max})`;
export const inputTypeNotSupported = (type: string | number) => `Input type not supported: ${type}`;
export const remove = (label: string | number) => `Remove ${label}`;
export const addValue = (value: string | number) => `Add: ${value}`;
export const changeCountry = (name: string | number, dialCode: string | number) =>
	`Change country, ${name} +${dialCode}`;
export const sliderThumbGroupMin = (groupLabel: string | number) => `${groupLabel} minimum`;
export const sliderThumbGroupMax = (groupLabel: string | number) => `${groupLabel} maximum`;
export const sliderThumbGroupValue = (groupLabel: string | number, index: string | number) =>
	`${groupLabel} value ${index}`;
export const sliderThumbValue = (index: string | number) => `Value ${index}`;
export const clusterOfMarkers = (count: string | number) => `Cluster of ${count} markers`;
export const openMarker = (label: string | number) => `Open marker ${label}`;
export const mapMarker = (label: string | number) => `Map marker ${label}`;
export const linkTo = (url: string | number) => `Link to ${url}`;
export const pageRenderError = (pageNumber: string | number) =>
	`Could not render page ${pageNumber}`;
export const paginationSummary = (
	startItem: string | number,
	endItem: string | number,
	totalItems: string | number
) => `${startItem}–${endItem} of ${totalItems}`;
export const pageOf = (page: string | number, count: string | number) => `Page ${page} of ${count}`;
export const currentPage = (page: string | number) => `Page ${page}, current page`;
export const goToPage = (page: string | number) => `Go to page ${page}`;
export const expandPanel = (index: string | number) => `Expand panel ${index}`;
export const resizePanels = (indexA: string | number, indexB: string | number) =>
	`Resize panels ${indexA} and ${indexB}`;
export const color = 'Color';
export const hue = 'Hue';
export const saturation = 'Saturation';
export const brightness = 'brightness';
export const alpha = 'Alpha';
export const format = 'format';
export const percentage = 'percentage';
export const pickColorFromScreen = 'Pick a color from the screen';
export const dragToReorder = 'Drag to reorder';
export const dragInstructions =
	'Press Space or Enter to pick up. Use the arrow keys to move, Space or Enter to drop, and Escape to cancel.';
export const dragPickedUp = (item: string | number) => `Picked up ${item}.`;
export const dragDropped = (item: string | number) => `Dropped ${item}.`;
export const dragCancelled = (item: string | number) => `Move cancelled. ${item} is back in place.`;
export const dragCannotMove = (item: string | number) => `${item} cannot be moved.`;
export const dragPosition = (position: string | number, total: string | number) =>
	`Position ${position} of ${total}.`;
export const monthLabel = 'Month';
export const yearLabel = 'Year';
export const minimumLabel = 'Minimum';
export const maximumLabel = 'Maximum';
export const from = 'From';
export const to = 'To';
export const filter = 'Filter';
export const filterValues = 'Filter values';
export const allValues = 'All values';
export const chooseMonthAndYear = 'Choose month and year';
export const chooseDates = 'Choose dates';
export const presetDates = 'Preset dates';
export const questions = 'Questions';
export const goToQuestion = (index: string | number) => `Go to question ${index}`;
export const askedBy = (requester: string | number) => `Asked by ${requester}`;
export const linkUrl = 'Link URL';
export const pasteLink = 'Paste link';
export const removeLink = 'Remove link';
export const applyLink = 'Apply link';
export const cancelLinkEdit = 'Cancel link edit';
export const searchDocument = 'Search document';
export const documentThumbnails = 'Document thumbnails';
export const documentThumbnailPages = 'Document thumbnail pages';
export const workbookSheets = 'Workbook sheets';
export const documentPasswordIncorrect =
	'This document is password-protected or the supplied password is incorrect.';
export const threadMinimap = 'Thread minimap';
export const threadMinimapEntries = 'Thread minimap entries';
export const zoomImage = 'Zoom image';
export const closeImageZoom = 'Close image zoom';
export const openImageGallery = 'Open image gallery';
export const closeImageGallery = 'Close image gallery';
export const previousImage = 'Previous image';
export const nextImage = 'Next image';
export const toggleMaximize = 'Toggle maximize';
export const playVideo = 'Play video';
export const imageLoadError = 'The image could not be loaded';
export const dataTableLabel = 'Data table';
export const dataTableLoadingRows = 'Loading rows';
export const dataTableErrorTitle = 'Could not load data';
export const dataTableErrorDescription = 'The data could not be loaded.';
export const dataTableNoMatchesTitle = 'No matching rows';
export const dataTableNoMatchesDescription = 'Adjust or clear the active filters.';
export const dataTableClearFilters = 'Clear filters';
export const dataTableEmptyTitle = 'No data';
export const dataTableEmptyDescription = 'There are no rows to display.';
export const aiThreadEmptyTitle = 'Start a conversation';
export const aiThreadEmptyDescription = 'Messages will appear here.';
export const aiChatErrorTitle = 'Conversation error';
export const aiChatErrorDescription = 'The conversation encountered an error.';
export const eventCalendarLabel = 'Event calendar';
export const eventCalendarToday = 'Today';
export const eventCalendarPrevious = 'Previous period';
export const eventCalendarNext = 'Next period';
export const eventCalendarChooseDate = 'Choose date';
export const eventCalendarViewSwitcher = 'Calendar view';
export const eventCalendarViewMenu = 'Choose calendar view';
export const eventCalendarEmpty = 'No events in this range';
export const eventCalendarLoading = 'Loading calendar';
export const eventCalendarMonthView = 'Month';
export const eventCalendarWeekView = 'Week';
export const eventCalendarDayView = 'Day';
export const eventCalendarDaysView = 'Days';
export const eventCalendarAgendaView = 'Agenda';
export const eventCalendarResourceView = 'Resources';
export const eventCalendarUnassignedResource = 'Unassigned';
export const eventCalendarResourceMoveAnnouncement = (resource: string | number) =>
	`Move event to ${resource}`;
export const eventCalendarMore = (count: string | number) => `+${count} more`;
export const eventCalendarWeekNumber = (week: string | number) => `Week ${week}`;
export const eventCalendarAllDay = 'All day';
export const eventCalendarEventCount = (count: string | number) =>
	`${count} ${Number(count) === 1 ? 'event' : 'events'}`;
export const eventCalendarDetails = (title: string | number) => `Details for ${title}`;
export const eventCalendarRangeAnnouncement = (title: string | number) => `Showing ${title}`;
export const eventCalendarViewAnnouncement = (view: string | number) => `${view} view selected`;
export const eventCalendarRecurringEvent = 'Recurring event';
export const eventCalendarTimeZone = (timeZone: string | number) => `Time zone: ${timeZone}`;
export const eventCalendarMoveGesture = 'Move event';
export const eventCalendarResizeStartGesture = 'Resize event start';
export const eventCalendarResizeEndGesture = 'Resize event end';
export const eventCalendarSelectRangeGesture = 'Select calendar range';
export const eventCalendarValidTarget = 'Valid target';
export const eventCalendarInvalidTarget = 'Invalid target';
export const eventCalendarMoveAction = 'Move';
export const eventCalendarResizeStartAction = 'Resize start';
export const eventCalendarResizeEndAction = 'Resize end';
export const eventCalendarKeyboardInstructions =
	'Press M to move, S to resize the start, or E to resize the end. Use arrows to adjust, Enter to commit, and Escape to cancel.';
export const eventCalendarKeyboardMode = (operation: string | number, title: string | number) =>
	`${operation} mode for ${title}. Use arrow keys to adjust, Enter to commit, and Escape to cancel.`;
export const eventCalendarPointerMode = (operation: string | number, title: string | number) =>
	`${operation} mode for ${title}. Choose a calendar destination or cancel.`;
export const eventCalendarProposedPlacement = (placement: string | number) =>
	`Proposed placement: ${placement}`;
export const eventCalendarMutationInvalid = () => 'Invalid target';
export const eventCalendarMutationCommitted = (title: string | number) =>
	`Changes committed for ${title}`;
export const eventCalendarMutationCancelled = (title: string | number) =>
	`Changes cancelled for ${title}`;
export const eventCalendarMutationReverted = (title: string | number) =>
	`Changes reverted for ${title}`;
export const eventCalendarFocusRestored = (title: string | number) => `Focus restored to ${title}`;
export const ganttChartLabel = 'Gantt chart';
export const ganttChartToday = 'Today';
export const ganttChartFitProject = 'Fit project';
export const ganttChartZoomIn = 'Zoom in';
export const ganttChartZoomOut = 'Zoom out';
export const ganttChartZoomLevel = 'Zoom level';
export const ganttChartHourZoom = 'Hour';
export const ganttChartDayZoom = 'Day';
export const ganttChartWeekZoom = 'Week';
export const ganttChartMonthZoom = 'Month';
export const ganttChartQuarterZoom = 'Quarter';
export const ganttChartYearZoom = 'Year';
export const ganttChartGrid = 'Task grid';
export const ganttChartTimeline = 'Project timeline';
export const ganttChartResizePanels = 'Resize task grid and project timeline';
export const ganttChartScrollableContent = 'Scrollable Gantt chart content';
export const ganttChartEmpty = 'No tasks in this project';
export const ganttChartLoading = 'Loading project schedule';
export const ganttChartColumnWbs = 'WBS';
export const ganttChartColumnTitle = 'Task';
export const ganttChartColumnStart = 'Start';
export const ganttChartColumnEnd = 'End';
export const ganttChartColumnDuration = 'Duration';
export const ganttChartColumnProgress = 'Progress';
export const ganttChartColumnResources = 'Resources';
export const ganttChartExpandTask = (title: string | number) => `Expand ${title}`;
export const ganttChartCollapseTask = (title: string | number) => `Collapse ${title}`;
export const ganttChartTaskLabel = (title: string | number, wbs: string | number) =>
	`${wbs}, ${title}`;
export const ganttChartUnscheduled = 'Unscheduled';
export const ganttChartSummary = 'Summary task';
export const ganttChartMilestone = 'Milestone';
export const ganttChartCritical = 'Critical';
export const ganttChartConstraint = 'Constraint';
export const ganttChartScheduleViolation = 'Schedule violation';
export const ganttChartTotalSlack = (minutes: string | number) => `Total slack: ${minutes} minutes`;
export const ganttChartFreeSlack = (minutes: string | number) => `Free slack: ${minutes} minutes`;
export const ganttChartOverAllocated = (resource: string | number) =>
	`${resource} is over allocated`;
export const ganttChartWorkload = 'Resource workload';
export const ganttChartAssignedUnits = (units: string | number) => `Assigned units: ${units}`;
export const ganttChartCapacity = (capacity: string | number) => `Capacity: ${capacity}`;
export const ganttChartMoveAction = 'Move task';
export const ganttChartResizeStartAction = 'Resize task start';
export const ganttChartResizeEndAction = 'Resize task end';
export const ganttChartProgressAction = 'Change task progress';
export const ganttChartDependencyAction = 'Create dependency';
export const ganttChartDependencyType = 'Dependency type';
export const ganttChartDependencyLag = 'Lag';
export const ganttChartDependencyLagUnit = 'Lag unit';
export const ganttChartApply = 'Apply';
export const ganttChartCancel = 'Cancel';
export const ganttChartRangeAction = 'Select project range';
export const ganttChartReorderAction = 'Reorder task';
export const ganttChartIndentAction = 'Indent task';
export const ganttChartOutdentAction = 'Outdent task';
export const ganttChartDeleteAction = 'Delete selection';
export const ganttChartValidTarget = 'Valid target';
export const ganttChartInvalidTarget = (reason: string | number) => `Invalid target: ${reason}`;
export const ganttChartKeyboardInstructions =
	'Use arrows to navigate. Enter commits an operation and Escape cancels it.';
export const ganttChartKeyboardMode = (operation: string | number, title: string | number) =>
	`${operation} mode for ${title}. Use arrows to adjust, Enter to commit, and Escape to cancel.`;
export const ganttChartProposedSchedule = (
	title: string | number,
	start: string | number,
	end: string | number,
	progress: string | number
) => `${title}: ${start} to ${end}, ${progress} progress`;
export const ganttChartMutationCommitted = (title: string | number) =>
	`Changes committed for ${title}`;
export const ganttChartCopiedTask = (title: string | number, omitted: string | number) =>
	Number(omitted) > 0
		? `Copied ${title}. ${omitted} external dependencies were omitted.`
		: `Copied ${title}.`;
export const ganttChartMutationCancelled = (title: string | number) =>
	`Changes cancelled for ${title}`;
export const ganttChartMutationReverted = (title: string | number) =>
	`Changes reverted for ${title}`;
export const ganttChartFocusRestored = (title: string | number) => `Focus restored to ${title}`;
export const ganttChartSchedulePropagated = (count: string | number) =>
	`Schedule propagated to ${count} dependent tasks`;
export const ganttChartDependencyDescription = (
	from: string | number,
	to: string | number,
	type: string | number
) => `${type} dependency from ${from} to ${to}`;
// Generic actions and labels
export const retry = (label: string | number) => `Retry ${label}`;
export const zoomIn = 'Zoom in';
export const zoomOut = 'Zoom out';
export const zoomToFit = 'Zoom to fit';
export const fitToWidth = 'Fit to width';
export const exitFullscreen = 'Exit fullscreen';
export const downloadSvg = 'Download SVG';
export const formEditorFailed = 'The editor could not be loaded.';
export const formStep = (index: string | number) => `Step ${index}`;
export const progress = 'Progress';
export const settings = 'Settings';
export const sheet = 'sheet';
export const flow = 'flow';
export const pageIndex = (index: string | number) => `Page ${index}`;
export const moreTools = 'More tools';
export const moreActions = 'More actions';
export const segmentedControl = 'Segmented control';
export const tableOfContents = 'Table of contents';
export const promptSuggestions = 'Prompt suggestions';
export const messageFiles = 'Message files';
export const calendar = 'Calendar';
export const calendarShowDaysFor = (month: string | number) => `Show days for ${month}`;
export const calendarChooseMonthAndYear = (month: string | number) =>
	`Choose month and year, currently ${month}`;
export const addMoreFilesUnbounded = 'Add more files';
// Map controls
export const fitMarkers = 'Fit markers';
export const showUserLocation = 'Show user location';
export const resetMapView = 'Reset map view';
// Pagination
export const goToFirstPage = 'Go to first page';
export const goToPreviousPage = 'Go to previous page';
export const goToNextPage = 'Go to next page';
export const goToLastPage = 'Go to last page';
// Document viewer
export const showPageThumbnails = 'Show page thumbnails';
export const hidePageThumbnails = 'Hide page thumbnails';
export const switchToSingleUnit = (unit: string | number) => `Switch to single ${unit}`;
export const documentSlides = 'Document slides';
export const documentPages = 'Document pages';
export const spreadsheetGrid = 'Spreadsheet grid';
// Floating window
export const minimizeWindow = 'Minimize window';
export const closeWindow = 'Close window';
export const restoreWindow = 'Restore window';
export const minimizedWindow = 'Minimized window';
export const windowContent = 'Window content';
export const resizeWindowEdge = (direction: string | number) => `Resize window ${direction} edge`;
// Link preview
export const linkPreviewLoading = 'Loading link preview';
export const linkPreviewUnavailable = 'Preview unavailable';
// Media players
export const play = 'Play';
export const pause = 'Pause';
export const seek = 'Seek';
export const seekTitle = (title: string | number) => `Seek ${title}`;
export const mediaRewind = (seconds: string | number) => `Rewind ${seconds} seconds`;
export const mediaBack = (seconds: string | number) => `Back ${seconds} seconds`;
export const mediaForward = (seconds: string | number) => `Forward ${seconds} seconds`;
export const mediaSpeed = (rate: string | number) => `Speed ${rate}x`;
export const mediaSpeedLabel = 'Speed';
export const mediaNormalSpeed = 'Normal';
export const loop = 'Loop';
export const enableLoop = 'Enable loop';
export const disableLoop = 'Disable loop';
export const captions = 'Captions';
export const captionsOff = 'Off';
export const enableCaptions = 'Enable captions';
export const disableCaptions = 'Disable captions';
export const mediaTrack = (index: string | number) => `Track ${index}`;
export const pictureInPicture = 'Picture-in-Picture';
export const exitPictureInPicture = 'Exit Picture-in-Picture';
export const volume = 'Volume';
export const mute = 'Mute';
export const unmute = 'Unmute';
export const videoPlayer = 'Video player';
export const audioPlayer = 'Audio player';
export const untitledAudio = 'Untitled audio';
// Voice input
export const voiceInputStart = 'Start voice recording';
export const voiceInputStop = 'Stop recording';
export const voiceInputPlay = 'Play recording';
export const voiceInputPause = 'Pause recording';
export const voiceInputSeek = 'Seek recording';
export const voiceInputClear = 'Clear recording';
export const signatureInput = 'Signature';
export const signatureInputPlaceholder = 'Sign here';
export const signatureInputClear = 'Clear signature';
export const signatureInputUndo = 'Undo last stroke';
export const signatureInputEmpty = 'No signature yet. Draw it with a mouse, a finger or a pen.';
export const signatureInputSigned = 'Signed.';
export const addressInput = 'Address';
export const addressSearch = 'Search for an address';
export const addressSearchPlaceholder = 'Start typing an address';
export const addressEnterManually = 'Enter the address manually';
export const addressLookupFailed = 'This address could not be loaded. Fill it in by hand.';
export const addressLine1 = 'Street address';
export const addressLine2 = 'Apartment, suite, building';
export const addressPostalCode = 'Postal code';
export const addressCity = 'City';
export const addressRegion = 'State or region';
export const addressCountry = 'Country';
export const addressPartRequired = (part: string) => `Required: ${part}`;
export const voiceInputProcessing = 'Processing voice input';
export const voiceInputWaitingForMicrophone = 'Waiting for microphone access';
export const voiceInputStatusRequesting = 'Waiting for microphone permission.';
export const voiceInputStatusRecording = 'Recording in progress.';
export const voiceInputStatusFinishing = 'Finishing recording.';
export const voiceInputStatusPlaying = 'Playing recording.';
export const voiceInputStatusReady = (duration: string | number) => `Recording ready, ${duration}.`;
export const voiceInputStatusIdle = 'Ready to record.';
export const voiceInputMinDuration = (seconds: string | number) =>
	`Record at least ${seconds} ${Number(seconds) === 1 ? 'second' : 'seconds'}.`;
export const voiceInputMaxDuration = (seconds: string | number) =>
	`Record no longer than ${seconds} ${Number(seconds) === 1 ? 'second' : 'seconds'}.`;
export const voiceInputErrorUnsupportedContext =
	'Microphone access requires a secure context and a supported browser.';
export const voiceInputErrorUnsupportedRecorder =
	'Audio recording is not supported by this browser.';
export const voiceInputErrorUnsupportedAudio =
	'Live microphone visualization requires Web Audio API.';
export const voiceInputErrorStopped = 'The microphone recorder stopped unexpectedly.';
export const voiceInputErrorPlayback = 'The recording could not be played.';
export const voiceInputErrorFailed = 'Audio recording failed.';
export const voiceInputErrorStart = 'Could not start microphone recording.';
export const voiceInputErrorDenied = 'Microphone access was denied.';
export const voiceInputErrorNotFound = 'No microphone was found.';
export const voiceInputErrorUnavailable = 'The microphone is already in use or unavailable.';
// Rich text formatting
export const richTextParagraph = 'Paragraph';
export const richTextHeading = (level: string | number) => `Heading ${level}`;
export const richTextBlockQuote = 'Block quote';
export const richTextBold = 'Bold';
export const richTextItalic = 'Italic';
export const richTextInlineCode = 'Inline code';
export const richTextStrikethrough = 'Strikethrough';
export const richTextHighlight = 'Highlight';
export const richTextLink = 'Link';
export const richTextBulletList = 'Unordered list';
export const richTextOrderedList = 'Ordered list';
export const richTextBlockStyle = 'Block style';
export const richTextInlineFormatting = 'Inline formatting';
export const richTextLists = 'Lists';
export const richTextDismissToolbar = 'Dismiss formatting toolbar';
export const richTextFormatting = 'Rich text formatting';
// Chart tooltips
export const chartGroup = 'Group';
export const chartShare = 'Share';
export const chartSamples = 'Samples';
export const chartMedian = 'Median';
export const chartQuartiles = 'Quartiles';
export const chartWhiskers = 'Whiskers';
export const chartMean = 'Mean';
export const chartInterval = 'Interval';
export const chartLegend = 'Chart legend';
export const chartSeriesVisibility = 'Series visibility';
export const chartResetZoom = 'Reset zoom';
export const chartZoomed = 'Chart zoomed on the x axis.';
export const chartZoomRange = 'Chart zoom range';
export const chartZoomStart = 'Zoom range start';
export const chartZoomEnd = 'Zoom range end';
export const chartWeek = 'Week';
export const chartDay = 'Day';
export const chartIntervalUnavailable = 'Interval unavailable';
export const chartObservations = (count: number) => `${count} observation${count === 1 ? '' : 's'}`;
export const chartStandardDeviations = (count: number) =>
	`${count} standard deviation${count === 1 ? '' : 's'}`;
export const chartStandardErrors = (count: number) =>
	`${count} standard error${count === 1 ? '' : 's'}`;
export const chartConfidenceInterval = (level: string) => `${level} normal confidence interval`;
// Data table
export const dataTableSearchRows = 'Search rows';
export const dataTableChooseColumns = 'Choose visible columns';
export const dataTableColumns = 'Columns';
export const dataTablePinLeft = 'Pin left';
export const dataTablePinRight = 'Pin right';
export const dataTableUnpin = 'Unpin';
export const dataTableGroupByColumn = 'Group by this column';
export const dataTableStopGrouping = 'Stop grouping';
export const dataTableSortAscending = 'Sort ascending';
export const dataTableSortDescending = 'Sort descending';
export const dataTablePin = 'Pin column';
export const dataTablePinnedLeft = 'Left';
export const dataTablePinnedRight = 'Right';
export const dataTableNotPinned = 'Not pinned';
export const dataTableClearFilter = 'Clear filter';
export const dataTableResetWidth = 'Reset width';
export const dataTableHideColumn = 'Hide column';
export const dataTableSort = (name: string | number) => `Sort ${name}`;
export const dataTableSortedAscending = (name: string | number) => `${name}, sorted ascending`;
export const dataTableSortedDescending = (name: string | number) => `${name}, sorted descending`;
export const dataTableSortPriority = (label: string | number, priority: string | number) =>
	`${label}, priority ${priority}`;
export const dataTableReorderColumn = (name: string | number) =>
	`Reorder ${name} with left and right arrow keys`;
export const dataTableColumnOptions = (name: string | number) => `Column options for ${name}`;
export const dataTableColumnOptionsFiltered = (name: string | number) =>
	`Column options for ${name}, filter active`;
export const dataTableExpandGroup = 'Expand group';
export const dataTableCollapseGroup = 'Collapse group';
export const dataTableExpandRow = 'Expand row';
export const dataTableCollapseRow = 'Collapse row';
export const dataTableActions = 'Actions';
export const dataTableSelection = 'Selection';
export const dataTableSelectPage = 'Select current page';
export const dataTableSelectRow = (index: string | number) => `Select row ${index}`;
export const dataTableMoveRow = (index: string | number) =>
	`Move row ${index} with the up and down arrow keys`;
export const dataTableRowMoved = (position: string | number, total: string | number) =>
	`Row moved to position ${position} of ${total}`;
export const dataTableReorderRows = 'Reorder rows';
export const dataTableRowReorderPaused = 'Clear sorting, filters and grouping to reorder rows';
export const dataTableEditColumn = (column: string | number) => `Edit ${column}`;
export const dataTableRowsPerPage = 'Rows per page';
// Kanban, diff, and markdown task lists
export const kanbanBoard = 'Kanban board';
export const kanbanPickedUpCards = (count: string | number) => `Picked up ${count} cards.`;
export const kanbanDroppedCards = (count: string | number) => `Dropped ${count} cards.`;
export const kanbanPlace = (
	column: string | number,
	position: string | number,
	total: string | number
) => `${column}, position ${position} of ${total}.`;
export const kanbanPlaceInLane = (
	column: string | number,
	lane: string | number,
	position: string | number,
	total: string | number
) => `${column}, ${lane}, position ${position} of ${total}.`;
export const kanbanColumnFull = (column: string | number) => `${column} is full.`;
export const kanbanTargetRefused = (column: string | number) =>
	`${column} does not take this card.`;
export const kanbanCellLabel = (column: string | number, lane: string | number) =>
	`${column}, ${lane}`;
export const kanbanSelectedCount = (count: string | number) =>
	Number(count) === 0
		? 'No cards selected.'
		: Number(count) === 1
			? '1 card selected.'
			: `${count} cards selected.`;
// DndGrid
export const dndGridLabel = 'Grid layout';
export const dndGridInstructions =
	'Press Space or Enter to pick up. Use the arrow keys to move, Shift and the arrow keys to resize, Space or Enter to drop, and Escape to cancel.';
export const dndGridPlace = (
	column: string | number,
	row: string | number,
	width: string | number,
	height: string | number
) => `Column ${column}, row ${row}, ${width} by ${height}.`;
export const dndGridNoRoom = 'There is no room there.';
export const dndGridCannotResize = (label: string | number) => `${label} cannot be resized.`;
export const diffFileContent = (file: string | number) => `Diff of ${file}`;
export const taskComplete = 'Task complete';
export const taskIncomplete = 'Task incomplete';
export const markdownTable = 'Table';
export const markdownCopyTable = 'Copy table';
export const markdownDownloadTable = 'Download table';
export const markdownNote = 'Note';
export const markdownTip = 'Tip';
export const markdownImportant = 'Important';
export const markdownWarning = 'Warning';
export const markdownCaution = 'Caution';
export const markdownBlockedUrl = 'Blocked address';
export const markdownLinkBlocked = 'blocked';
export const markdownImageBlocked = 'Image blocked';
export const markdownImageNoDescription = 'no description';
export const markdownPreviousSource = 'Previous source';
export const markdownNextSource = 'Next source';
export const markdownFootnote = (label: string) => `Footnote ${label}`;
// AI composer
export const aiComposerPlaceholder = 'Ask anything...';
export const aiComposerSend = 'Send message';
export const aiComposerStop = 'Stop response';
export const aiComposerAttach = 'Attach files';
export const aiComposerDrop = 'Drop files to attach';
export const aiComposerDropInvalid = 'These files cannot be attached';
export const aiComposerAttachedFiles = 'Attached files';
export const aiComposerFilesOnly = 'Files only';
export const aiComposerEditingQueued = (preview: string | number) =>
	`Editing queued message: ${preview}`;
export const aiComposerCancelQueuedEdit = 'Cancel queued message edit';
export const aiComposerSteerQueued = (preview: string | number) =>
	`Steer queued message: ${preview}`;
export const aiComposerEditQueued = (preview: string | number) => `Edit queued message: ${preview}`;
export const aiComposerCancelQueued = (preview: string | number) =>
	`Cancel queued message: ${preview}`;
export const aiComposerCommands = 'AI commands';
export const aiComposerNoCommands = 'No commands found.';
export const aiComposerSkills = 'Skills';
export const aiComposerNoSkills = 'No skills found.';
export const aiComposerMentions = 'Mentions and references';
export const aiComposerFiles = 'Files';
export const aiComposerReferences = 'References';
// AIComposer chrome and file notices
export const aiComposerQueue = 'Queue message';
export const aiComposerSteering = 'Steering';
export const aiComposerQueuedFiles = (count: string | number) =>
	`${count} ${Number(count) === 1 ? 'file' : 'files'}`;
export const aiComposerSubmitFailed = 'Unable to send the message.';
export const aiComposerStopFailed = 'Unable to stop the response.';
export const aiComposerUploadFailed = (name: string | number) => `Unable to upload ${name}.`;
export const aiComposerVoiceFailed = 'Voice input processing failed.';
export const aiComposerFileUnsupported = (name: string | number, types: string | number) =>
	`${name} isn't supported — use ${types}`;
export const aiComposerFilesUnsupported = (count: string | number, types: string | number) =>
	`${count} files aren't supported — use ${types}`;
export const aiComposerFileTooLarge = (name: string | number, size: string | number) =>
	`${name} is too large — the limit is ${size}`;
export const aiComposerFileDuplicate = (name: string | number) => `${name} is already attached`;
export const aiComposerFileLimit = (max: string | number) =>
	`You can attach up to ${max} ${Number(max) === 1 ? 'file' : 'files'}`;
export const aiComposerFilesRejected = (count: string | number) =>
	`${count} files couldn't be attached`;
export const aiComposerFileTypeImages = 'images';
export const aiComposerFileTypeVideos = 'videos';
export const aiComposerFileTypeAudio = 'audio';
export const aiComposerFileTypeText = 'text files';
/** FileFormat: the accessible name of a file icon, with its format (`PDF`) or without one. */
export const fileFormat = (format: string | number) => `${format} file`;
export const fileFormatUnknown = 'File';
/** Unit words of a file size, from bytes to terabytes, in base 1024. */
export const fileSizeUnits = ['B', 'KB', 'MB', 'GB', 'TB'] as readonly string[];
export const aiFileStatusPending = 'Pending';
export const aiFileStatusUploading = 'Uploading';
export const aiFileStatusUploaded = 'Uploaded';
export const aiFileStatusFailed = 'Failed';
export const uploadList = 'Uploads';
export const uploadCancel = (name: string | number) => `Cancel the upload of ${name}`;
// AI model selector
export const aiModelSelectorPlaceholder = 'Select model';
export const aiModelSelectorSearch = 'Search models...';
export const aiModelSelectorEmpty = 'No models found';
export const aiModelSelectorProviders = 'Models';
// AI messages and threads
export const aiMessageEdit = 'Edit message';
export const aiMessageRetry = 'Retry response';
export const aiThreadTranscript = 'Conversation transcript';
export const aiThreadScrollToLatest = 'Scroll to latest message';
export const aiChatConnecting = 'Connecting chat';
// AI thread rows, follow-ups and message action errors
export const aiThreadGreeting = 'How can I help you today?';
export const aiThreadRetry = 'Retry';
export const aiThreadSources = 'Sources';
export const aiThreadFollowUps = 'Suggested follow-ups';
export const aiThreadQuestionFailed = 'Unable to resolve the question request.';
export const aiMessageCopyFailed = 'Unable to copy this message.';
export const aiMessageCopyCallbackFailed = 'The message was copied, but the copy action failed.';
export const aiMessageEditFailed = 'Unable to edit this message.';
export const aiMessageRetryFailed = 'Unable to retry this message.';
// AI ask-user question
export const aiAskTitle = 'Answer request';
export const aiAskSubmitting = 'Submitting...';
export const aiAskPrevious = 'Previous question';
export const aiAskNext = 'Continue';
export const aiAskEmptyDescription = 'There is nothing to answer right now.';
export const aiAskRequired = 'Answer required.';
export const aiAskNoQuestions = 'No questions';
export const aiAskClarify = 'Clarify before continuing';
// AI tool calls
export const aiToolCall = 'Tool call';
export const aiToolCalls = (count: string | number) => `${count} tool calls`;
export const aiToolInput = 'Input';
export const aiToolOutput = 'Output';
export const aiToolError = 'Error';
export const aiToolEmpty = 'No input or output yet.';
// AI reasoning
export const aiReasoningThinking = 'Thinking…';
export const aiReasoningFewSeconds = 'Thought for a few seconds';
export const aiReasoningDuration = (seconds: string | number) =>
	`Thought for ${seconds} second${Number(seconds) === 1 ? '' : 's'}`;
// AI rich transcript blocks (tool status, values, elapsed time, questions, thread TOC)
export const aiToolStatusPending = 'Pending';
export const aiToolStatusRunning = 'Running';
export const aiToolStatusStreaming = 'Preparing';
export const aiToolStatusSuccess = 'Done';
export const aiToolStatusError = 'Failed';
export const aiToolStatusCancelled = 'Cancelled';
export const aiToolStatusAwaitingApproval = 'Awaiting approval';
export const aiToolStatusApproved = 'Approved';
export const aiToolStatusDenied = 'Denied';
export const aiToolApprove = 'Approve';
export const aiToolDeny = 'Deny';
export const aiToolGroupSummary = (titles: string, count: string | number) =>
	`${titles} · ${count} call${Number(count) === 1 ? '' : 's'}`;
export const aiToolMoreTools = (count: string | number) => `+${count} more`;
export const aiToolShowAll = 'Show all';
export const aiToolShowLess = 'Show less';
export const aiToolValueItems = (count: string | number) =>
	`${count} item${Number(count) === 1 ? '' : 's'}`;
export const aiToolValueKeys = (count: string | number) =>
	`${count} key${Number(count) === 1 ? '' : 's'}`;
export const aiToolValueMore = (count: string | number) => `${count} more`;
export const aiToolValueEmptyArray = 'Empty array';
export const aiToolValueEmptyObject = 'Empty object';
export const aiToolValueCircular = 'Circular reference';
export const aiToolValueMaxDepth = 'Max depth reached';
export const aiToolValueInvalidDate = 'Invalid date';
export const aiToolValueUnreadable = 'Unreadable value';
export const aiElapsedUnderSecond = '<1s';
export const aiElapsedSeconds = (seconds: string | number) => `${seconds}s`;
export const aiElapsedMinutes = (minutes: string | number, seconds: string | number) =>
	`${minutes}m ${seconds}s`;
export const aiElapsedHours = (hours: string | number, minutes: string | number) =>
	`${hours}h ${minutes}m`;
export const aiReasoningUnderSecond = 'Thought for less than a second';
export const aiReasoningDurationLong = (elapsed: string) => `Thought for ${elapsed}`;
export const aiAskPlaceholder = 'Type your answer…';
export const aiAskOther = 'Other…';
export const aiAskOtherPlaceholder = 'Describe your answer';
export const aiAskSkip = 'Skip';
export const aiAskRequiredMarker = 'Required';
export const aiAskSkipped = 'Skipped';
export const aiAskSummaryTitle = 'Your answers';
export const aiAskSubmitFailed = 'Unable to submit the answers.';
export const aiAskDiscardFailed = 'Unable to discard the questions.';
export const aiAskFileType = 'Some files do not match the accepted type.';
export const aiAskFileSize = 'Some files are larger than the allowed size.';
export const aiAskFileLimit = 'Too many files selected for this question.';
export const aiAskFileDuplicate = 'Some files were already selected.';
export const aiAskFileRejected = 'Some files could not be added.';
export const aiThreadTocTurn = (turn: string | number, total: string | number) =>
	`Turn ${turn} of ${total}`;
export const aiThreadTocMoreFiles = (count: string | number) => `+${count} more`;
export const aiThreadTocScrollTo = (title: string) => `Scroll to ${title}`;
export const aiThreadTocFiles = (count: string | number) =>
	`${count} ${Number(count) === 1 ? 'file' : 'files'}`;
// AI context window
export const aiContextTitle = 'Context window';
export const aiContextRemaining = (tokens: string | number) => `${tokens} tokens remaining`;
export const aiContextInput = 'Input';
export const aiContextOutput = 'Output';
export const aiContextReasoning = 'Reasoning';
export const aiContextCachedInput = 'Cached input';
export const aiContextUsed = 'Used';
export const aiContextUsage = (
	used: string | number,
	maximum: string | number,
	remaining: string | number
) => `Context usage: ${used} of ${maximum} tokens used. ${remaining} tokens remaining.`;
// Password input
export const passwordStrength = (level: string) => `Password strength: ${level}`;
export const passwordWeak = 'Weak';
export const passwordFair = 'Fair';
export const passwordGood = 'Good';
export const passwordStrong = 'Strong';
export const passwordTooShort = (min: string | number) =>
	`Password must be at least ${min} character${Number(min) === 1 ? '' : 's'}`;
// Meter
export const chartUnavailable = 'Unavailable';
export const chartAbove = (limit: string) => `above ${limit}`;
export const chartBelow = (limit: string) => `below ${limit}`;
export const chartRange = (share: string, min: string, max: string) =>
	`${share} of range ${min}–${max}`;
export const chartBalance = 'Balance';
export const chartChange = 'Change';
export const chartCompared = (name: string) => `Compared with ${name}`;
export const bulletChartTarget = 'Target';
export const meter = 'Meter';
export const meterSegment = (index: string | number, count: string | number) =>
	`Segment ${index} of ${count}`;
/** Sparkline: its accessible name when it has no value, and the summary of its values. */
export const sparklineEmpty = 'No data';
export const sparklineSummary = (
	count: string | number,
	first: string,
	last: string,
	lowest: string,
	highest: string,
	trend: 'up' | 'down' | 'neutral'
) =>
	`${count} values from ${first} to ${last}, lowest ${lowest}, highest ${highest}, ${trend === 'up' ? 'trending up' : trend === 'down' ? 'trending down' : 'stable'}`;
export const progressIndeterminate = 'Indeterminate progress';
// Field validation
export const fieldRequired = 'This field is required';
export const fieldMustBeChecked = 'Check this box to continue';
export const fieldMustBeOn = 'Turn this on to continue';
export const fieldInvalid = 'Enter a valid value';
export const fieldInvalidEmail = 'Enter a valid email address';
export const fieldInvalidUrl = 'Enter a valid URL';
export const fieldTooShort = (min: string | number) =>
	`Enter at least ${min} character${Number(min) === 1 ? '' : 's'}`;
export const fieldTooLong = (max: string | number) =>
	`Enter no more than ${max} character${Number(max) === 1 ? '' : 's'}`;
export const fieldRangeUnderflow = (min: string | number) => `Enter a value of ${min} or more`;
export const fieldRangeOverflow = (max: string | number) => `Enter a value of ${max} or less`;
export const fieldIncomplete = (length: string | number) =>
	`Enter all ${length} character${Number(length) === 1 ? '' : 's'}`;
// Combobox
export const resultsCount = (count: string | number) =>
	`${count} ${Number(count) === 1 ? 'result' : 'results'} available`;
export const tags = 'Tags';
// CheckboxesInput
export const selectAll = 'Select all';
// JsonEditor
export const jsonViewLabel = 'View';
export const jsonViewTree = 'Tree';
export const jsonViewRaw = 'JSON';
export const jsonExpandAll = 'Expand all';
export const jsonCollapseAll = 'Collapse all';
export const jsonCopy = 'Copy JSON';
export const jsonCopied = 'Copied';
export const jsonExpand = (label: string | number) => `Expand ${label}`;
export const jsonCollapse = (label: string | number) => `Collapse ${label}`;
export const jsonChangeType = (label: string | number, type: string) =>
	`Change the type of ${label}: ${type}`;
export const jsonPropertyName = 'Property name';
export const jsonAddProperty = 'Add property';
export const jsonAddItem = 'Add item';
export const jsonAddList = 'Add list';
export const jsonAddObject = 'Add object';
export const jsonUnset = 'Not set';
export const jsonClearValue = (label: string | number) => `Clear ${label}`;
export const jsonRemoveValue = (label: string | number) => `Remove ${label}`;
export const jsonRowActions = (index: string | number) => `Actions for item ${index}`;
export const jsonDuplicate = 'Duplicate';
export const jsonMoveUp = 'Move up';
export const jsonMoveDown = 'Move down';
export const jsonUndone = 'Undone';
export const jsonRedone = 'Redone';
export const jsonMoved = (position: string | number, total: string | number) =>
	`Moved to position ${position} of ${total}`;
export const jsonItemCount = (count: string | number) =>
	`${count} ${Number(count) === 1 ? 'item' : 'items'}`;
export const jsonPropertyCount = (count: string | number) =>
	`${count} ${Number(count) === 1 ? 'property' : 'properties'}`;
export const jsonEmptyArray = 'No items';
export const jsonEmptyObject = 'No properties';
export const jsonVariant = 'Variant';
export const jsonOption = (index: string | number) => `Option ${index}`;
export const jsonDatePart = (label: string | number) => `${label}, date`;
export const jsonTimePart = (label: string | number) => `${label}, time`;
export const jsonTypeString = 'Text';
export const jsonTypeNumber = 'Number';
export const jsonTypeInteger = 'Whole number';
export const jsonTypeBoolean = 'True or false';
export const jsonTypeObject = 'Object';
export const jsonTypeArray = 'List';
export const jsonTypeNull = 'Null';
export const jsonInvalidSyntax = 'This is not valid JSON';
export const jsonIssueCount = (count: string | number) =>
	`${count} ${Number(count) === 1 ? 'problem' : 'problems'}`;
export const jsonIssueType = (expected: string) => `Expected: ${expected}`;
export const jsonIssueEnum = 'Choose one of the allowed values';
export const jsonIssueConst = (expected: string | number) => `Must be ${expected}`;
export const jsonIssueFormat = 'This does not match the expected format';
export const jsonIssueAbove = (limit: string | number) => `Enter a value above ${limit}`;
export const jsonIssueBelow = (limit: string | number) => `Enter a value below ${limit}`;
export const jsonIssueMultipleOf = (limit: string | number) => `Enter a multiple of ${limit}`;
export const jsonIssueMinItems = (limit: string | number) =>
	`Add at least ${limit} ${Number(limit) === 1 ? 'item' : 'items'}`;
export const jsonIssueMaxItems = (limit: string | number) =>
	`Keep at most ${limit} ${Number(limit) === 1 ? 'item' : 'items'}`;
export const jsonIssueUnique = 'This item is a duplicate';
export const jsonIssueContains = 'The list is missing an expected item';
export const jsonIssueMinProperties = (limit: string | number) =>
	`Add at least ${limit} ${Number(limit) === 1 ? 'property' : 'properties'}`;
export const jsonIssueMaxProperties = (limit: string | number) =>
	`Keep at most ${limit} ${Number(limit) === 1 ? 'property' : 'properties'}`;
export const jsonIssueNotAllowed = 'This is not allowed here';
export const jsonIssueKeyInvalid = 'This name is not allowed';
export const jsonIssueKeyTaken = 'This name is already used';
export const jsonIssueDependent = (key: string | number) => `Required when ${key} is set`;
export const jsonIssueNoVariant = 'This does not match any allowed form';
// DocumentEditor: the editor, its review bar and its command palette
export const documentEditorLabel = 'Document';
export const documentEditorLoading = 'Loading the document…';
export const documentEditorReview = 'Review';
export const documentEditorEditing = 'Editing';
export const documentEditorSuggesting = 'Suggesting';
export const documentEditorAcceptAll = 'Accept all';
export const documentEditorRejectAll = 'Reject all';
export const documentEditorPaletteTitle = 'Document commands';
export const documentEditorPalettePlaceholder = 'Search commands, blocks and headings…';
export const documentEditorPaletteEmpty = 'No commands found';
export const documentEditorPaletteInsert = 'Insert';
export const documentEditorPaletteTurnInto = 'Turn into';
export const documentEditorPaletteHeadings = 'Go to heading';
export const documentEditorPaletteActions = 'Actions';
export const documentEditorPaletteFind = 'Find in document';
export const documentEditorPaletteComment = 'Comment on the selection';
export const documentEditorPaletteShowResolved = 'Show resolved comments';
export const documentEditorPaletteHideResolved = 'Hide resolved comments';
export const documentEditorPaletteStartSuggesting = 'Suggest changes';
export const documentEditorPaletteStopSuggesting = 'Edit directly';
export const documentEditorPaletteAcceptAll = 'Accept all suggestions';
export const documentEditorPaletteRejectAll = 'Reject all suggestions';
export const documentEditorPaletteUndo = 'Undo';
export const documentEditorPaletteRedo = 'Redo';
/** DocumentEditor version history: its panel, list, preview, restore and outcomes. */
export const documentEditorHistory = 'Version history';
export const documentEditorHistoryVersions = 'Versions';
export const documentEditorHistoryMorning = 'Morning';
export const documentEditorHistoryEvening = 'Evening';
export const documentEditorHistoryLoading = 'Loading versions…';
export const documentEditorHistoryEmpty = 'No versions yet.';
export const documentEditorHistoryNoEditors = 'No editors';
export const documentEditorHistoryEditors = (names: string, more: number) =>
	more ? `${names} +${more}` : names;
export const documentEditorHistorySaved = (time: string) => `Saved at ${time}`;
export const documentEditorHistoryBlocks = (count: number) =>
	count === 1 ? '1 block' : `${count} blocks`;
export const documentEditorHistoryPreview = 'Version preview';
export const documentEditorHistoryChoose = 'Choose a version to preview it.';
export const documentEditorHistoryHighlight = 'Highlight changes';
export const documentEditorHistoryAdded = (count: number) => `${count} added since`;
export const documentEditorHistoryRemoved = (count: number) => `${count} removed since`;
export const documentEditorHistoryChanged = (count: number) => `${count} changed since`;
export const documentEditorHistorySame = 'Same as the current document';
export const documentEditorHistoryRestore = 'Restore version';
export const documentEditorHistoryRestoring = 'Restoring…';
export const documentEditorHistoryUndo = 'Undo restore';
export const documentEditorHistoryConfirmTitle = 'Restore this version?';
export const documentEditorHistoryConfirmDescription =
	'The document becomes this version. Undo restore takes it back while this panel is open.';
export const documentEditorHistoryConfirm = 'Restore';
export const documentEditorHistoryRestored = 'Version restored.';
export const documentEditorHistoryUnchanged = 'The document already matches this version.';
export const documentEditorHistoryUnavailable = 'This version is no longer available.';
export const documentEditorHistoryUndone = 'Restore undone.';
export const documentEditorHistoryNothingToUndo = 'There is no restore to undo.';
export const documentEditorHistoryDenied = 'You do not have access to this history.';
export const documentEditorHistoryFailed = 'The history could not be reached.';
export const documentEditorUntitled = 'Untitled';
export const documentEditorNoResults = 'No results';
export const documentEditorSearching = 'Searching…';
/** DocumentEditor slash menu: its filter, list, footer and section headings. */
export const documentEditorSlashFilter = 'Type to filter…';
export const documentEditorSlashFilterLabel = 'Filter block commands';
export const documentEditorSlashList = 'Block commands';
export const documentEditorSlashClose = 'Close menu';
export const documentEditorSlashCloseKey = 'esc';
export const documentEditorGroupBasic = 'Basic blocks';
export const documentEditorGroupAdvanced = 'Advanced blocks';
export const documentEditorGroupMedia = 'Media';
export const documentEditorGroupLayout = 'Layout';
export const documentEditorGroupColor = 'Color';
export const documentEditorGroupInline = 'Inline';
/** DocumentEditor selection toolbar and link card. */
export const documentEditorToolbar = 'Text formatting';
export const documentEditorText = 'Text';
export const documentEditorTurnInto = 'Turn into';
export const documentEditorLink = 'Link';
export const documentEditorLinkUrl = 'Link URL';
export const documentEditorLinkPlaceholder = 'Paste link';
export const documentEditorApply = 'Apply';
export const documentEditorApplyLink = 'Apply link';
export const documentEditorRemove = 'Remove';
export const documentEditorRemoveLink = 'Remove link';
export const documentEditorColor = 'Color';
export const documentEditorTextColor = 'Text color';
export const documentEditorBackgroundColor = 'Background color';
export const documentEditorColorText = (color: string) => `${color} text`;
export const documentEditorColorBackground = (color: string) => `${color} background`;
export const documentEditorOpenLink = 'Open link in a new tab';
export const documentEditorEdit = 'Edit';
export const documentEditorEditLink = 'Edit link';
/** DocumentEditor colour names, for the text and background palettes and the block menu. */
export const documentEditorColorDefault = 'Default';
export const documentEditorColorGray = 'Gray';
export const documentEditorColorBrown = 'Brown';
export const documentEditorColorOrange = 'Orange';
export const documentEditorColorYellow = 'Yellow';
export const documentEditorColorGreen = 'Green';
export const documentEditorColorBlue = 'Blue';
export const documentEditorColorPurple = 'Purple';
export const documentEditorColorPink = 'Pink';
export const documentEditorColorRed = 'Red';
/** DocumentEditor block menu and block handles. */
export const documentEditorBlockSearch = 'Search actions…';
export const documentEditorBlockSearchLabel = 'Search actions';
export const documentEditorBlockMenu = 'Block actions';
export const documentEditorBlock = 'Block';
export const documentEditorCopyLink = 'Copy link to block';
export const documentEditorDuplicate = 'Duplicate';
export const documentEditorMoveUp = 'Move up';
export const documentEditorMoveDown = 'Move down';
export const documentEditorDelete = 'Delete';
export const documentEditorCtrl = 'Ctrl';
export const documentEditorShift = 'Shift';
export const documentEditorDeleteKey = 'Del';
export const documentEditorAddBlock = (kind: string) => `Add a block below ${kind} (Alt: above)`;
export const documentEditorAddBlockBeside = (kind: string) =>
	`Add a block below ${kind} (Alt: a column to the right)`;
export const documentEditorAddBlockHint = 'Click to add below\nAlt-click to add a block above';
export const documentEditorAddBlockBesideHint =
	'Click to add below\nAlt-click to add a column to the right';
export const documentEditorGrip = (kind: string) =>
	`${kind} block: drag to move, click for actions`;
/** DocumentEditor @ mentions and [[ page links menus. */
export const documentEditorSuggestions = 'Suggestions';
export const documentEditorPeople = 'People';
export const documentEditorPages = 'Pages';
/** DocumentEditor image and media blocks. */
export const documentEditorImage = 'Image';
export const documentEditorAddImage = 'Add an image';
export const documentEditorImageLink = 'Image link';
export const documentEditorImageLinkPlaceholder = 'Paste the image link…';
export const documentEditorEmbedImage = 'Embed image';
export const documentEditorUpload = 'Upload';
export const documentEditorUploading = 'Uploading…';
export const documentEditorImageTooLarge = (limit: string, upload: boolean) =>
	`Inline images are limited to ${limit}: ${upload ? 'upload the file instead' : 'host the image and paste its link'}.`;
export const documentEditorUploadFailed = 'The upload failed: try again or paste a link.';
export const documentEditorImageInvalid = "That doesn't look like an image link or upload.";
export const documentEditorAlignLeft = 'Align left';
export const documentEditorAlignCenter = 'Align center';
export const documentEditorAlignRight = 'Align right';
export const documentEditorAltText = 'Alt text';
export const documentEditorAltPlaceholder = 'Describe the image…';
export const documentEditorPasteLinkPlaceholder = 'Paste the link…';
export const documentEditorEmbed = 'Embed';
export const documentEditorEmbedAdd = 'Embed a link';
export const documentEditorEmbedLink = 'Embed link';
export const documentEditorEmbedInvalid = 'No embed provider plays that link.';
export const documentEditorBookmark = 'Web bookmark';
export const documentEditorBookmarkAdd = 'Add a web bookmark';
export const documentEditorBookmarkSubmit = 'Create bookmark';
export const documentEditorBookmarkInvalid = "That doesn't look like a web link.";
export const documentEditorFile = 'File';
export const documentEditorFileAdd = 'Embed a file';
export const documentEditorFileAddOrUpload = 'Upload or embed a file';
export const documentEditorFilePlaceholder = 'Paste the file link…';
export const documentEditorFileInvalid = "That doesn't look like a file link or upload.";
export const documentEditorVideo = 'Video';
export const documentEditorVideoAdd = 'Embed a video';
export const documentEditorVideoPlaceholder = 'Paste the video link…';
export const documentEditorVideoSubmit = 'Embed video';
export const documentEditorVideoInvalid = "That doesn't look like a video link or upload.";
export const documentEditorAudio = 'Audio';
export const documentEditorAudioAdd = 'Embed audio';
export const documentEditorAudioPlaceholder = 'Paste the audio link…';
export const documentEditorAudioSubmit = 'Embed audio';
export const documentEditorAudioInvalid = "That doesn't look like an audio link or upload.";
export const documentEditorPasteAs = 'Paste as';
export const documentEditorPasteBookmark = 'Bookmark';
/** DocumentEditor code blocks, callouts and equations. */
export const documentEditorCode = 'Code';
export const documentEditorCodeLanguage = 'Code language';
export const documentEditorCodeSearch = 'Search for a language…';
export const documentEditorCopy = 'Copy';
export const documentEditorCopied = 'Copied';
export const documentEditorCalloutIcons = 'Callout icons';
export const documentEditorRemoveIcon = 'Remove icon';
export const documentEditorChangeIcon = 'Change icon';
export const documentEditorAddIcon = 'Add icon';
export const documentEditorEquation = 'Equation';
export const documentEditorEquationPlaceholder = 'E = mc^2';
export const documentEditorDone = 'Done';
export const documentEditorBlockEquation = 'Block equation';
export const documentEditorInlineEquation = 'Inline equation';
export const documentEditorBlockEquationPlaceholder = 'Add a TeX equation';
export const documentEditorInlineEquationPlaceholder = 'New equation';
export const documentEditorInvalidEquation = 'Invalid equation';
/** DocumentEditor find and replace bar. */
export const documentEditorFind = 'Find in page';
export const documentEditorFindQuery = 'Find';
export const documentEditorFindCount = (current: string | number, total: string | number) =>
	`${current}/${total}`;
export const documentEditorMatchCase = 'Match case';
export const documentEditorPreviousMatch = 'Previous match';
export const documentEditorPreviousMatchHint = 'Previous match (Shift+Enter)';
export const documentEditorNextMatch = 'Next match';
export const documentEditorNextMatchHint = 'Next match (Enter)';
export const documentEditorCloseHint = 'Close (Escape)';
export const documentEditorReplaceWith = 'Replace with';
export const documentEditorReplace = 'Replace';
export const documentEditorReplaceAll = 'Replace all';
/** DocumentEditor suggestions and their bar. */
export const documentEditorSuggestion = 'Suggestion';
export const documentEditorWriting = (label: string) => `${label} is writing…`;
export const documentEditorAI = 'AI';
export const documentEditorAccept = 'Accept';
export const documentEditorDiscard = 'Discard';
export const documentEditorRetry = 'Try again';
export const documentEditorEscape = 'Esc';
export const documentEditorSuggestionAuthor = (name: string, via: string) => `${name} (${via})`;
export const documentEditorReject = 'Reject';
export const documentEditorWithdraw = 'Withdraw';
export const documentEditorSuggested = 'Suggested';
export const documentEditorNotSuggested = 'Only text and blocks can be suggested';
/** DocumentEditor comment cards. */
export const documentEditorComment = 'Comment';
export const documentEditorComments = 'Comments';
export const documentEditorCommentPlaceholder = 'Add a comment…';
export const documentEditorReply = 'Reply…';
export const documentEditorCancel = 'Cancel';
export const documentEditorResolve = 'Resolve';
export const documentEditorReopen = 'Re-open';
export const documentEditorResolvedBy = (name: string) => `Resolved by ${name}`;
export const documentEditorShowResolved = (count: string | number) => `Resolved (${count})`;
export const documentEditorHideResolved = 'Hide resolved';
export const documentEditorYou = 'You';
export const documentEditorCommentFailed = 'Could not save the comment. Try again.';
/** DocumentEditor tables. */
export const documentEditorTable = 'Table';
export const documentEditorInsertAbove = 'Insert above';
export const documentEditorInsertBelow = 'Insert below';
export const documentEditorInsertLeft = 'Insert left';
export const documentEditorInsertRight = 'Insert right';
export const documentEditorMoveLeft = 'Move left';
export const documentEditorMoveRight = 'Move right';
export const documentEditorDeleteRow = 'Delete row';
export const documentEditorDeleteColumn = 'Delete column';
export const documentEditorAddRow = 'Add a row';
export const documentEditorAddColumn = 'Add a column';
export const documentEditorRowMenu = 'Row options';
export const documentEditorColumnMenu = 'Column options';
export const documentEditorHeaderRow = 'Header row';
export const documentEditorHeaderColumn = 'Header column';
export const documentEditorFullWidth = 'Full width';
export const documentEditorInsertRowAbove = 'Insert row above';
export const documentEditorInsertRowBelow = 'Insert row below';
export const documentEditorInsertColumnLeft = 'Insert column left';
export const documentEditorInsertColumnRight = 'Insert column right';
export const documentEditorDistributeColumns = 'Distribute columns';
export const documentEditorResizeColumn = 'Resize column';
export const documentEditorEmptyCell = 'Empty cell';
/** DocumentEditor block kinds and marks, as the menus list and search them. */
export const documentEditorParagraph = 'Text';
export const documentEditorHeading = (level: string | number) => `Heading ${level}`;
export const documentEditorToggleHeading = (level: string | number) => `Toggle heading ${level}`;
export const documentEditorBulletedList = 'Bulleted list';
export const documentEditorNumberedList = 'Numbered list';
export const documentEditorTodoList = 'To-do list';
export const documentEditorToggleList = 'Toggle list';
export const documentEditorCallout = 'Callout';
export const documentEditorQuote = 'Quote';
export const documentEditorDivider = 'Divider';
export const documentEditorBold = 'Bold';
export const documentEditorItalic = 'Italic';
export const documentEditorUnderline = 'Underline';
export const documentEditorStrike = 'Strike';
export const documentEditorCheckboxDone = 'Done';
export const documentEditorEmptyBody = (kind: string) =>
	`Empty ${kind}. Click or drop blocks inside.`;
export const documentEditorToggleKind = 'toggle';
export const documentEditorCalloutKind = 'callout';
export const documentEditorListPlaceholder = 'List';
export const documentEditorTodoPlaceholder = 'To-do';
export const documentEditorTogglePlaceholder = 'Toggle';
export const documentEditorQuotePlaceholder = 'Empty quote';
export const documentEditorCalloutPlaceholder = 'Callout title';
export const documentEditorCaptionPlaceholder = 'Write a caption…';
export const documentEditorEmptyPlaceholder = "Type '/' for commands";
export const documentEditorColumns = (count: string | number) => `${count} columns`;
export const documentEditorResizeColumns = 'Resize columns';
export const documentEditorPage = 'Page';
export const documentEditorTableOfContents = 'Table of contents';
export const documentEditorTocEmpty = 'Add headings to create a table of contents.';
/** DocumentEditor announcements, read by screen readers after a block moves or goes. */
export const documentEditorBlockOf = (kind: string) => `${kind} block`;
export const documentEditorBlockCount = (count: string | number) => `${count} blocks`;
export const documentEditorMovedUp = (what: string) => `Moved ${what} up`;
export const documentEditorMovedDown = (what: string) => `Moved ${what} down`;
export const documentEditorIndented = (what: string) => `Indented ${what}`;
export const documentEditorOutdented = (what: string) => `Outdented ${what}`;
export const documentEditorMoved = (what: string) => `Moved ${what}`;
export const documentEditorDeleted = (what: string) => `Deleted ${what}`;
// PinInput
export const oneTimeCode = 'One-time code';
// ResourceList
export const resourceListLabel = 'Resource list';
export const resourceListEmpty = 'No items';
export const resourceListLoading = 'Loading items…';
export const resourceListBulkActions = 'Selection actions';
export const resourceListSelectedCount = (count: number) =>
	count === 1 ? '1 selected' : `${count} selected`;
export const resourceListSelectionCleared = 'Selection cleared';
export const resourceListClearSelection = 'Clear selection';
export const resourceListSelectSection = (label: string) => `Select all in ${label}`;
export const resourceListRowActions = (label: string) => `Actions for ${label}`;
export const resourceListSectionCollapsed = (label: string) => `${label} collapsed`;
export const resourceListSectionExpanded = (label: string) => `${label} expanded`;
export const resourceListStatus = (role: string) =>
	({
		success: 'Active',
		warning: 'Warning',
		danger: 'Alert',
		info: 'Info',
		primary: 'Highlighted',
		secondary: 'Secondary',
		neutral: 'Neutral'
	})[role] ?? role;
