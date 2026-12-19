import { isSet } from './isSet.js';

export function warnAboutFlags(flags, flagLabel) {
	if (isSet(flags.default) && isSet(flags.nonInteractive)) {
		console.warn(`Warning: ${flagLabel('nonInteractive')} is redundant when ${flagLabel('default')} is used. Running with -D.`);
	}
}
