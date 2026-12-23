import type { Slot } from '$lib/components/Slot/slot.js';
import type { WithAttachments } from '$lib/types/props.js';
import type { Colors, Density } from '$lib/types/theme.js';
import type { HTMLAttributes } from 'svelte/elements';
import type { AIMarkerVariant } from '$lib/components/AIMarker/aiMarker.props.js';
import type {
	AIAskAnswers,
	AIAskQuestion,
	AIAskUserQuestionAnswer
} from '$lib/components/AIAskUserQuestion/aiAskUserQuestion.props.js';
import type { AIComposerAttachment } from '$lib/components/AIComposer/aiComposer.props.js';
import type { AIToolCall, AIToolProps, AIToolStatus } from '$lib/components/AITool/aiTool.props.js';
import type {
	AIMessageActionHandler,
	AIMessageActionSnippet,
	AIMessageActionVisibility
} from '$lib/components/AIMessageActions/aiMessageActions.props.js';
import type { AIMessageSize, AIMessageVariant } from '$lib/components/AIMessage/aiMessage.props.js';
import type { AIThreadTocThemeProps } from '$lib/components/AIThreadToc/aiThreadToc.theme.js';
import type { AIThreadThemeProps } from './aiThread.theme.js';

export type AIThreadMessageKey = string | number | bigint;
export type AIThreadRole = 'user' | 'assistant' | 'system' | 'tool' | (string & {});

export type AIFileSource =
	| File
	| {
			id?: AIThreadMessageKey;
			name: string;
			size?: number;
			type?: string;
			previewUrl?: string;
	  };

export type AIThreadToolPart = {
	type: 'dynamic-tool' | `tool-${string}`;
	toolName?: string;
	toolCallId?: string;
	state?: string;
	input?: unknown;
	output?: unknown;
	structuredContent?: unknown;
	result?: unknown;
	error?: unknown;
	errorText?: string;
	/** AI SDK approval record; `approved: false` renders the call as denied. */
	approval?: AIThreadToolApproval;
	_meta?: Record<string, unknown>;
};

export type AIThreadToolApproval = { id?: string; approved?: boolean; reason?: string };

/**
 * A cited source from an AI SDK `source-url` or `source-document` part. `url` is set only for
 * http(s) links.
 */
export type AIThreadSource = { id: string; title: string; url?: string };

export type AIThreadPart = {
	type?: string;
	text?: string;
	tool?: AIToolCall;
	content?: string;
	variant?: AIMarkerVariant;
	toolName?: string;
	toolCallId?: string;
	state?: string;
	input?: unknown;
	output?: unknown;
	structuredContent?: unknown;
	result?: unknown;
	error?: unknown;
	errorText?: string;
	approval?: AIThreadToolApproval;
	/** `source-url` and `file` parts. */
	url?: string;
	/** `source-url` and `source-document` parts. */
	title?: string;
	sourceId?: string;
	/** `file` and `source-document` parts. */
	mediaType?: string;
	filename?: string;
	_meta?: Record<string, unknown>;
	[key: string]: unknown;
};

export type AIThreadItem = {
	id?: AIThreadMessageKey;
	role?: AIThreadRole;
	type?: 'message' | 'marker' | 'context' | 'tool' | (string & {});
	name?: string;
	content?: string;
	files?: AIFileSource[];
	attachments?: AIComposerAttachment[];
	markerVariant?: AIMarkerVariant;
	parts?: AIThreadPart[];
	tool?: AIToolCall;
	tools?: AIToolCall[];
	toolName?: string;
	status?: AIToolStatus;
	input?: unknown;
	output?: unknown;
	error?: unknown;
};

export type AIThreadAskUserQuestionState = 'pending' | 'completed' | 'discarded';
export type AIThreadAskUserQuestion<TMessage extends AIThreadItem = AIThreadItem> = {
	key: string;
	message: TMessage;
	messageIndex: number;
	tool: AIToolCall;
	toolIndex?: number;
	state?: AIThreadAskUserQuestionState;
	questions: readonly AIAskQuestion[];
	value?: AIAskAnswers;
	title?: string;
	requester?: string;
	context?: string;
	submitLabel?: string;
	submittingLabel?: string;
	nextLabel?: string;
	previousLabel?: string;
	discardLabel?: string;
	/** Free-text "Other…" on choice questions; unset keeps AIAskUserQuestion's default (on). */
	showOther?: boolean;
};
export type AIThreadAskUserQuestionStateChange<TMessage extends AIThreadItem = AIThreadItem> = {
	request: AIThreadAskUserQuestion<TMessage>;
	state: Exclude<AIThreadAskUserQuestionState, 'pending'>;
	detail?: { answers: AIAskUserQuestionAnswer[]; values: AIAskAnswers };
};

export type AIThreadRenderPayload<TMessage extends AIThreadItem = AIThreadItem> = {
	message: TMessage;
	index: number;
};

export type AIThreadMessageRenderPayload<TMessage extends AIThreadItem = AIThreadItem> =
	AIThreadRenderPayload<TMessage> & {
		/** Visibility resolved by the thread for this message's action region. */
		actionsVisibility: AIMessageActionVisibility;
	};

/**
 * When default message actions show. `latest` keeps the final assistant turn's bar visible and
 * reveals the others on hover or focus; touch screens, which cannot hover, always show them.
 */
export type AIThreadMessageActionsVisibility = AIMessageActionVisibility | 'latest';

export type AIThreadScrollBehavior = 'auto' | 'smooth' | 'instant';
export type AIThreadScrollButtonPosition = 'left' | 'center' | 'right';
export type AIThreadDensity = Density;
export type AIThreadTocSide = 'left' | 'right';
export type AIThreadTocPreviewSide = 'left' | 'right';
export type AIThreadTocPreviewAlign = 'start' | 'center' | 'end';

export type AIThreadTocEntry<TMessage extends AIThreadItem = AIThreadItem> = {
	key: string;
	index: number;
	messageIndex: number;
	message: TMessage;
	role?: AIThreadRole;
	name?: string;
	/** Normalized user prompt shown as the preview's first line. */
	title: string;
	/** Latest assistant response before the next user turn. */
	excerpt: string;
	fileCount: number;
	files: readonly AIFileSource[];
	attachments: readonly AIComposerAttachment[];
	offset: number;
	size: number;
};

export type AIThreadTocRange = {
	startOffset: number;
	endOffset: number;
	totalSize: number;
};

export type AIThreadTocState<TMessage extends AIThreadItem = AIThreadItem> = {
	entries: readonly AIThreadTocEntry<TMessage>[];
	range: AIThreadTocRange;
	activeIndex?: number;
	visibleStartOffset: number;
	visibleEndOffset: number;
	scrollToIndex: (index: number) => void;
	scrollToOffset: (offset: number) => void;
};

export type AIThreadTocPin<TMessage extends AIThreadItem = AIThreadItem> = {
	key: string;
	entry: AIThreadTocEntry<TMessage>;
	entryIndex: number;
	isBucket: boolean;
};

export type AIThreadTocPinPayload<TMessage extends AIThreadItem = AIThreadItem> = {
	entry: AIThreadTocEntry<TMessage>;
	active: boolean;
};

type AIThreadRootAttributes = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class' | 'role'>;

export type AIThreadProps<TMessage extends AIThreadItem = AIThreadItem> = WithAttachments<
	AIThreadRootAttributes & {
		/** Bindable reference to the thread root. */
		ref?: HTMLDivElement | null;
		/** Transcript items; falls back to the nearest conversation state. */
		messages?: readonly TMessage[];
		/** Returns a stable key when messages do not expose a unique `id`. */
		getMessageKey?: (message: TMessage, index: number) => AIThreadMessageKey | undefined;
		/** Text announced through the internal polite live region. */
		liveText?: string;
		/** Whether an assistant response is currently streaming. */
		streaming?: boolean;
		/** Transcript row and edge spacing. Inherits `Theme.defaultDensity`. */
		density?: AIThreadDensity;
		/** Size forwarded to default AIMessage rows. @default 'normal' */
		messageSize?: AIMessageSize;
		/** Presentation forwarded to default AIMessage rows. @default 'minimal' */
		messageVariant?: AIMessageVariant;
		/**
		 * User-bubble colour forwarded to default AIMessage rows. Neutral is a quiet grey bubble;
		 * any other role paints a solid bubble. Defaults to the theme's default colour.
		 */
		messageColor?: Colors;
		/**
		 * Maximum width of the centred reading column, as a CSS length (`48rem`) or pixels. Sets
		 * `--ai-thread-content-width`; when omitted, rows follow `--ai-chat-content-width` from an
		 * ancestor (AIChat sets it) and otherwise span the thread.
		 */
		contentWidth?: string | number;
		/** Follows appended output while the viewport remains pinned to the bottom. */
		followOutput?: boolean;
		/** Distance from the bottom, in pixels, considered pinned. */
		bottomThreshold?: number;
		/** Estimated virtual row height in pixels. */
		estimateSize?: number;
		/** Number of virtual rows rendered beyond the visible range. */
		overscan?: number;
		/** Shared vertical virtualizer padding in pixels. */
		padding?: number;
		/** Virtualizer padding before the first item. Overrides `padding`. */
		paddingStart?: number;
		/** Virtualizer padding after the final item. Overrides `padding`. */
		paddingEnd?: number;
		/**
		 * Scroll behavior of navigation the reader asks for: the TOC and the scroll-to-latest button.
		 * Following output is always instant, so new rows are in place on their first frame.
		 */
		scrollBehavior?: AIThreadScrollBehavior;
		/** Displays the floating scroll-to-latest action. */
		showScrollButton?: boolean;
		/** Horizontal alignment of the scroll-to-latest action. @default 'center' */
		scrollButtonPosition?: AIThreadScrollButtonPosition;
		/** Displays the user-turn minimap when multiple turns overflow the viewport. */
		showToc?: boolean;
		/** Side occupied by the default user-turn minimap. @default 'left' */
		tocSide?: AIThreadTocSide;
		/** Maximum visible minimap pins before compaction. */
		tocMaxPins?: number;
		/** Shows the minimap's rail and on-screen range bar beside its pins. @default false */
		tocShowRange?: boolean;
		/** Theme overrides forwarded to the default AIThreadToc. */
		tocTheme?: AIThreadTocThemeProps;
		/** Direct ask-user-question request. `null` explicitly suppresses auto-detection. */
		activeAskUserQuestion?: AIThreadAskUserQuestion<TMessage> | null;
		/** Renders detected ask-user-question tools as an interactive question flow. */
		renderAskUserQuestion?: boolean;
		/** Disables the active ask-user-question flow. */
		askUserQuestionDisabled?: boolean;
		/**
		 * Prompt suggestions: chips under the empty-state greeting, then follow-ups below the
		 * transcript after a finished assistant turn. Falls back to the nearest conversation.
		 */
		suggestions?: readonly string[];
		/** Shows `suggestions` as follow-ups after the last assistant turn. @default true */
		showFollowUps?: boolean;
		/** Handles selection from the empty-state suggestions and the follow-ups. */
		onSelect?: (suggestion: string) => void;
		/** Error shown as a row at the end of the transcript. Falls back to the nearest conversation. */
		error?: unknown;
		/** Shows `error` in the transcript. @default true */
		showError?: boolean;
		/**
		 * Retries after an error. Defaults to the conversation's `retry`, targeting the last
		 * message; without either, the error row has no Retry button.
		 */
		onErrorRetry?: () => void | Promise<void>;
		/** Content rendered above the virtual transcript. */
		header?: Slot;
		/** Content rendered below the virtual transcript. */
		footer?: Slot;
		/** Replaces the default user-turn minimap. */
		toc?: Slot<AIThreadTocState<TMessage>>;
		/** Replaces the default empty transcript state. */
		empty?: Slot;
		/** Custom message renderer. */
		message?: Slot<AIThreadMessageRenderPayload<TMessage>>;
		/** Custom action renderer shared by default message rows. */
		messageActions?: AIMessageActionSnippet<TMessage> | false;
		/**
		 * When default message actions show. `latest` keeps the final assistant turn's bar visible
		 * and reveals the rest on hover or focus (always on touch screens). @default 'latest'
		 */
		messageActionsVisibility?: AIThreadMessageActionsVisibility;
		/** Enables or disables copy actions. */
		messageCopyable?: boolean;
		/** Enables or disables edit actions. */
		messageEditable?: boolean;
		/** Enables or disables retry actions. */
		messageRetryable?: boolean;
		/** Handles message copy actions. */
		onMessageCopy?: AIMessageActionHandler<TMessage>;
		/** Handles message edit actions. */
		onMessageEdit?: AIMessageActionHandler<TMessage>;
		/** Handles message retry actions. */
		onMessageRetry?: AIMessageActionHandler<TMessage>;
		/** Custom renderer for grouped consecutive tool calls. */
		tool?: Slot<{ tools: readonly AIToolCall[]; message: TMessage; index: number }>;
		/** Custom icon renderer forwarded to default tool groups. */
		toolIcon?: AIToolProps['icon'];
		/** Custom title renderer forwarded to default tool groups. */
		toolTitle?: AIToolProps['title'];
		/** Custom input renderer forwarded to default tool groups. */
		toolInput?: AIToolProps['input'];
		/** Custom output renderer forwarded to default tool groups. */
		toolOutput?: AIToolProps['output'];
		/** Replaces the complete body of each default tool call. */
		toolContent?: AIToolProps['content'];
		/** Custom error renderer forwarded to default tool groups. */
		toolError?: AIToolProps['error'];
		/** Custom status renderer forwarded to default tool groups. */
		toolStatus?: AIToolProps['status'];
		/**
		 * Answers a tool call that waits for approval (AI SDK `approval-requested`), and shows its
		 * Approve and Deny buttons. `tool.approval.id` is the id `addToolApprovalResponse` expects.
		 */
		onToolApprovalResponse?: AIToolProps['onApprovalResponse'];
		/** Custom marker renderer. */
		marker?: Slot<AIThreadRenderPayload<TMessage>>;
		/** Custom icon rendered by the default marker. */
		markerIcon?: Slot<AIThreadRenderPayload<TMessage>>;
		/** Custom content rendered by the default marker. */
		markerContent?: Slot<AIThreadRenderPayload<TMessage>>;
		/** Handles completion or dismissal of an ask-user-question request. */
		onAskUserQuestionStateChange?: (
			payload: AIThreadAskUserQuestionStateChange<TMessage>
		) => void | Promise<void>;
		/** Class applied to the thread root. */
		class?: string;
		/** ARIA role applied to the thread root. */
		role?: HTMLAttributes<HTMLDivElement>['role'];
		/** Accessible label applied to the focusable transcript viewport. */
		viewportLabel?: string;
		/** Theme overrides for transcript rows and the minimap. */
		theme?: AIThreadThemeProps;
	}
>;
