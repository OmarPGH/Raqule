import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { validateConfig } from '../../src/config/validation.js';

describe('validateConfig', () => {
	describe('valid configurations', () => {
		it('returns the same configuration when it has an empty ignore list', async () => {
			const configuration = { ignore: [], defaultOptions: {} };

			const result = await validateConfig(configuration, '.');

			assert.equal(result, configuration);
		});

		it('returns the same configuration when the ignore list has patterns', async () => {
			const configuration = { ignore: ['dist', '*.log'], defaultOptions: {} };

			const result = await validateConfig(configuration, '.');

			assert.deepEqual(result, { ignore: ['dist', '*.log'], defaultOptions: {} });
		});

		it('keeps unknown keys instead of rejecting them', async () => {
			const configuration = { ignore: [], defaultOptions: {}, extra: 1 };

			const result = await validateConfig(configuration, '.');

			assert.deepEqual(result, { ignore: [], defaultOptions: {}, extra: 1 });
		});

		it('keeps the values inside defaultOptions', async () => {
			const configuration = { ignore: [], defaultOptions: { print: true, depth: 2 } };

			const result = await validateConfig(configuration, '.');

			assert.deepEqual(result, { ignore: [], defaultOptions: { print: true, depth: 2 } });
		});
	});

	describe('broken configuration', () => {
		it('throws a syntax error saying the config file is broken when the configuration is "broken"', async () => {
			await assert.rejects(validateConfig('broken', '.'), /Syntax Error: You have a broken config file/);
		});

		it('tells the user how to recover from a broken file', async () => {
			await assert.rejects(validateConfig('broken', '.'), /delete it/);
		});
	});

	describe('invalid configurations', () => {
		for (const [description, configuration] of [
			['ignore is missing', {}],
			['ignore is a string', { ignore: 'dist' }],
			['ignore is an object', { ignore: { dist: true } }],
			['ignore holds a number', { ignore: [1] }],
			['defaultOptions is missing', { ignore: [] }],
			['defaultOptions is a string', { ignore: [], defaultOptions: 'print' }],
			['defaultOptions is a list', { ignore: [], defaultOptions: ['print'] }],
			['the configuration is null', null],
			['the configuration is a string', 'ignore'],
		]) {
			it(`throws a config error when ${description}`, async () => {
				await assert.rejects(validateConfig(configuration, '.'), /^Error: Config error at:/);
			});
		}

		it('points to defaultOptions in the error when it is missing', async () => {
			await assert.rejects(validateConfig({ ignore: [] }, '.'), /\[defaultOptions\]/);
		});

		it('points to the path of the wrong item in the error', async () => {
			await assert.rejects(validateConfig({ ignore: ['dist', 2], defaultOptions: {} }, '.'), /\[ignore\.1\]/);
		});

		it('reports every wrong item, not only the first one', async () => {
			await assert.rejects(validateConfig({ ignore: [1, 'dist', 3], defaultOptions: {} }, '.'), (error) => {
				assert.match(error.message, /\[ignore\.0\]/);
				assert.match(error.message, /\[ignore\.2\]/);

				return true;
			});
		});
	});
});
