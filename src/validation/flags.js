import { parseDepth, parseMax } from './parseFlagValues.js';
import { validateConflicts, validateSkipSave, validateDiff } from './flagRules.js';

export function validateFlags(flags, flagLabel) {
	const validated = { ...flags };

	if (flags.depth !== undefined) validated.depth = parseDepth(flags.depth);
	if (flags.max !== undefined) validated.max = parseMax(flags.max);

	validateConflicts(validated, flagLabel);
	validateSkipSave(validated, flagLabel);
	validateDiff(validated, flagLabel);

	return validated;
}
