import { depthInfinityAliases } from '../shared/index.js';

const depthAliasesText = depthInfinityAliases.map((alias) => `"${alias}"`).join('/');

function parsePositiveInteger(value, errorMessage) {
	const parsed = typeof value === 'number' || typeof value === 'string' ? Number(value) : NaN;

	if (!Number.isInteger(parsed) || parsed < 1) {
		throw new Error(errorMessage);
	}

	return parsed;
}

export function parseDepth(value) {
	if (value === Infinity || (typeof value === 'string' && depthInfinityAliases.includes(value.toLowerCase()))) {
		return Infinity;
	}

	return parsePositiveInteger(value, `Depth must be a whole number of 1 or greater, or ${depthAliasesText}.`);
}

export function parseMax(value) {
	return parsePositiveInteger(value, 'Max must be a whole number of 1 or greater.');
}
