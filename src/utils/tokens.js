import { getEncoding } from 'js-tiktoken';

const encoders = new Map();

function getCachedEncoding(encoding) {
	if (!encoders.has(encoding)) encoders.set(encoding, getEncoding(encoding));

	return encoders.get(encoding);
}

export function countTokens(text, encoding = 'o200k_base') {
	if (typeof text !== 'string') throw new Error('countTokens received non-string text, expected "string"');
	if (!text) return 0;
	return getCachedEncoding(encoding).encode(text).length;
}