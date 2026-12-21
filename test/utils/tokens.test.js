import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { countTokens } from '../../src/utils/tokens.js';

describe('countTokens', () => {
	// cl100k_base counts 37 tokens for this text, so a wrong default encoding fails the exact count.
	const TEXT = 'Hello, world!\nThe quick brown fox 🦊 jumps over the lazy dog.\nمرحبا بالعالم، هذا اختبار.';
	const TEXT_TOKEN_COUNT = 25;

	it('returns 0 for an empty string', () => {
		assert.equal(countTokens(''), 0);
	});

	it('counts the exact number of o200k_base tokens of a multi-line text with an emoji and Arabic', () => {
		assert.equal(countTokens(TEXT), TEXT_TOKEN_COUNT);
	});

	it('counts the same tokens when o200k_base is passed explicitly as when it is left out', () => {
		assert.equal(countTokens(TEXT, 'o200k_base'), countTokens(TEXT));
	});

	it('counts with a different encoding when another encoding name is passed', () => {
		assert.notEqual(countTokens(TEXT, 'cl100k_base'), countTokens(TEXT, 'o200k_base'));
	});

	it('returns the same count when the same text is counted twice', () => {
		assert.equal(countTokens(TEXT), countTokens(TEXT));
	});

	it('throws every time when the encoding name is unknown', () => {
		assert.throws(() => countTokens(TEXT, 'not-a-real-encoding'));
		assert.throws(() => countTokens(TEXT, 'not-a-real-encoding'));
	});

	it('throws when given a non-string value', () => {
		assert.throws(() => countTokens(42), /expected "string"/);
		assert.throws(() => countTokens(null), /expected "string"/);
		assert.throws(() => countTokens(undefined), /expected "string"/);
		assert.throws(() => countTokens({}), /expected "string"/);
	});
});
