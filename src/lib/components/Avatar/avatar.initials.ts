/** Text shown by Avatar when a profile photo is unavailable. */
export const avatarInitials = (name?: string) =>
	name
		?.split(' ')
		.map((word) => word[0])
		.join('') ?? '';
