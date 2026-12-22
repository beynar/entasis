export const traceDescription = `
# Trace

Inspect a workflow as steps or as time intervals, including parallel and nested operations.

## Usage

\`\`\`svelte
<script lang="ts">
  import { Trace, type TraceItem } from 'entasis/trace';
  const items: TraceItem[] = [
    { id: 'build', label: 'Build', start: 0, end: 2400, children: [
      { id: 'web', label: 'Web', start: 200, end: 2000 },
      { id: 'api', label: 'API', start: 200, end: 2400 }
    ] },
    { id: 'test', label: 'Test', start: 2400, end: 3100, status: 'error', detail: 'One failed check' }
  ];
</script>

<Trace label="Deployment" view="timeline" {items} defaultValue="test" />
\`\`\`

## Props

- Each entry in items has a unique id, label and start. All times are milliseconds from the same origin, including children. The duration of parallel work is measured on that shared clock. Supply end, detail, color, children and status as needed. Status accepts 'pending', 'running', 'success', 'error' or 'skipped'. An item with no explicit status runs until it has an end.
- view is 'steps' by default. Switch to 'timeline' for a horizontal time scale. Use GanttChart for editable tasks tied to calendar dates.
- value is the inspected id or null. defaultValue supplies the initial id. onValueChange fires on inspection and dismissal. The detail snippet receives item, depth, status, start, end and duration. Use the projected status before revealing results during replay.
- Set elapsed to a playback position, or pass startedAt as epoch milliseconds to share a live clock across running operations. elapsed takes precedence. duration reserves space for the expected run time. formatDuration(ms) formats labels.
- label names the trace. Arrow keys move focus. Enter or Space toggles details. disabled removes row actions from focus.
- size accepts 'small', 'normal' and 'large'. density follows theme spacing unless set to 'compact', 'normal' or 'comfortable'. Pass theme to style individual parts and i18n to override the active locale.

## Styling hooks

The typed maps traceDataAttributes and traceCssVariables document the styling hooks. Use data-view, data-status, data-depth, data-disabled, data-highlighted and data-selected. The layout publishes --trace-depth, --trace-start and --trace-width.
`;
