import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { warnAboutFlags } from '../../src/validation/warnAboutFlags.js';

const flagLabel = (key) => `[${key}]`;

describe('warnAboutFlags', () => {
	it('warns that -n is redundant when -D is also used', (t) => {
		const warn = t.mock.method(console, 'warn', () => {});

		warnAboutFlags({ default: true, nonInteractive: true }, flagLabel);

		assert.equal(warn.mock.callCount(), 1);
		assert.match(warn.mock.calls[0].arguments[0], /\[nonInteractive\] is redundant when \[default\] is used/);
	});

	for (const flags of [{ nonInteractive: true }, { default: true }, {}]) {
		it(`does not warn for ${JSON.stringify(flags)}`, (t) => {
			const warn = t.mock.method(console, 'warn', () => {});

			warnAboutFlags(flags, flagLabel);

			assert.equal(warn.mock.callCount(), 0);
		});
	}
});
