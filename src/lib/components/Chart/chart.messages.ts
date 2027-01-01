import type { Messages } from '$lib/i18n/en.js';
import * as en from '$lib/i18n/en.messages.js';

/** The English words of a chart: its tooltip, legend, zoom and built-in scales. */
export const CHART_I18N = {
	chartSeriesVisibility: en.chartSeriesVisibility,
	chartLegend: en.chartLegend,
	chartGroup: en.chartGroup,
	chartInterval: en.chartInterval,
	chartMean: en.chartMean,
	chartMedian: en.chartMedian,
	chartQuartiles: en.chartQuartiles,
	chartSamples: en.chartSamples,
	chartShare: en.chartShare,
	chartWhiskers: en.chartWhiskers,
	chartResetZoom: en.chartResetZoom,
	chartZoomed: en.chartZoomed,
	chartZoomRange: en.chartZoomRange,
	chartZoomStart: en.chartZoomStart,
	chartZoomEnd: en.chartZoomEnd,
	chartWeek: en.chartWeek,
	chartDay: en.chartDay,
	chartIntervalUnavailable: en.chartIntervalUnavailable,
	chartObservations: en.chartObservations,
	chartStandardDeviations: en.chartStandardDeviations,
	chartStandardErrors: en.chartStandardErrors,
	chartConfidenceInterval: en.chartConfidenceInterval,
	calendarWeekShort: en.calendarWeekShort,
	locale: en.locale,
	valueLabel: en.valueLabel
};

export type ChartMessages = Pick<Messages, keyof typeof CHART_I18N>;
