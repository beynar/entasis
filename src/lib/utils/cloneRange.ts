/** A copy of a span of time whose dates are its own: a `Date` can be changed in place. */
export const cloneRange = (range: { readonly start: Date; readonly end: Date }) => ({
	start: new Date(range.start),
	end: new Date(range.end)
});
