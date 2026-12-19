import { diffModes, flagConflicts } from '../shared/index.js';
import { isSet } from './isSet.js';

const diffModeValues = diffModes.map(({ value }) => value);

export function validateConflicts(flags, flagLabel) {
	for (const [flag, conflictingFlags] of Object.entries(flagConflicts)) {
		const conflict = isSet(flags[flag]) && conflictingFlags.find((other) => isSet(flags[other]));

		if (conflict) {
			throw new Error(`${flagLabel(flag)} cannot be used with ${flagLabel(conflict)}.`);
		}
	}
}

export function validateSkipSave(flags, flagLabel) {
	if (isSet(flags.skipSave) && !isSet(flags.copy) && !isSet(flags.print)) {
		throw new Error(`${flagLabel('skipSave')} requires ${flagLabel('copy')} or ${flagLabel('print')}, otherwise the result has nowhere to go.`);
	}
}

export function validateDiff(flags, flagLabel) {
	const isValid = flags.diff === undefined || typeof flags.diff === 'boolean' || diffModeValues.includes(flags.diff);

	if (!isValid) {
		throw new Error(`Invalid value "${flags.diff}" for ${flagLabel('diff')}. Allowed choices are ${diffModeValues.join(', ')}.`);
	}
}
