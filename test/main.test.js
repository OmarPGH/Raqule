import { describe, it, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import clipboard from 'clipboardy';
import { outputFileName, configFileName } from '../src/shared/constants.js';
import { createTempProject, removeTempProject } from './support/tempProject.js';
import { runMain, useMainRun } from './support/runMain.js';

const packageInfo = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

const sampleFiles = {
	'README.md': '# Sample',
	'src/app.js': "console.log('app');",
	'node_modules/lib/index.js': 'module.exports = 1;',
};

describe('main', () => {
	const printed = useMainRun(['-D', '-s', '-p'], sampleFiles);
	const savedByDefault = useMainRun(['-D'], sampleFiles);
	const treeOnly = useMainRun(['-D', '-p', '-t'], sampleFiles);

	function outputFileIn(directory) {
		return path.join(directory, outputFileName);
	}

	function estimatedTokensOf(result) {
		return Number(result.stdout.match(/Estimated Total Tokens: ([\d,]+)/)[1].replaceAll(',', ''));
	}

	describe('printing the result', () => {
		it('prints the project tree and the content of every file with -p', () => {
			assert.equal(printed.status, 0);
			assert.match(printed.stdout, /Project Tree:/);
			assert.match(printed.stdout, /README\.md Content :/);
			assert.match(printed.stdout, /src\/app\.js Content :/);
			assert.match(printed.stdout, /console\.log\('app'\);/);
		});

		it('tells the user the result is above after printing it', () => {
			assert.match(printed.stdout, /The Result is Above/);
		});

		it('prints only the tree without file contents with -t', () => {
			assert.equal(treeOnly.status, 0);
			assert.match(treeOnly.stdout, /└── app\.js/);
			assert.doesNotMatch(treeOnly.stdout, /Content :/);
		});

		it('prints nothing of the result when -p is not passed', () => {
			assert.equal(savedByDefault.status, 0);
			assert.doesNotMatch(savedByDefault.stdout, /Project Tree:/);
			assert.doesNotMatch(savedByDefault.stdout, /The Result is Above/);
		});
	});

	describe('saving the result', () => {
		it('saves the output file in the current folder by default and tells where it is', () => {
			assert.equal(savedByDefault.status, 0);
			assert.ok(fs.existsSync(outputFileIn(savedByDefault.projectDir)));
			assert.match(savedByDefault.stdout, new RegExp(`You'll find ${outputFileName} file at`));
		});

		it('saves the tree and the file contents in the output file', () => {
			const saved = fs.readFileSync(outputFileIn(savedByDefault.projectDir), 'utf8');

			assert.match(saved, /Project Tree:/);
			assert.match(saved, /src\/app\.js Content :/);
		});

		it('saves only the tree in the output file with -t', () => {
			const saved = fs.readFileSync(outputFileIn(treeOnly.projectDir), 'utf8');

			assert.match(saved, /Project Tree:/);
			assert.doesNotMatch(saved, /Content :/);
		});
	});

	describe('counting tokens', () => {
		const counted = useMainRun(['-D', '-s', '-p', '-T'], sampleFiles);
		const belowMax = useMainRun(['-D', '-s', '-p', '--max', '1000000'], sampleFiles);
		const aboveMax = useMainRun(['-D', '--max', '1'], sampleFiles);

		it('prints the estimated total tokens with -T', () => {
			assert.equal(counted.status, 0);
			assert.match(counted.stdout, /Estimated Total Tokens: [\d,]+/);
		});

		it('prints no token count when neither -T nor --max is passed', () => {
			assert.equal(savedByDefault.status, 0);
			assert.doesNotMatch(savedByDefault.stdout, /Estimated Total Tokens/);
		});

		it('prints the token count and that it is below the limit when --max is not exceeded', () => {
			assert.equal(belowMax.status, 0);
			assert.match(belowMax.stdout, /Below the maximum allowed number of tokens \(1000000\)/);
			assert.match(belowMax.stdout, /Estimated Total Tokens: [\d,]+/);
		});

		it('fails with the limit in the message when --max is exceeded', () => {
			assert.equal(aboveMax.status, 1);
			assert.match(aboveMax.stderr, /exceeds the specified maximum limit \(1\)/);
		});

		it('saves no file when --max is exceeded', () => {
			assert.equal(fs.existsSync(outputFileIn(aboveMax.projectDir)), false);
		});

		it('accepts a result whose token count equals --max exactly', async () => {
			const exactCount = estimatedTokensOf(counted);

			const atLimit = await runMain(['-D', '-s', '-p', '--max', String(exactCount)], counted.projectDir);
			const belowLimit = await runMain(['-D', '-s', '-p', '--max', String(exactCount - 1)], counted.projectDir);

			assert.equal(atLimit.status, 0);
			assert.equal(belowLimit.status, 1);
		});
	});

	describe('applying flags to the gathered project', () => {
		const withAll = useMainRun(['-D', '-s', '-p', '-a'], sampleFiles);
		const withExclude = useMainRun(['-D', '-s', '-p', '-e', 'README.md'], sampleFiles);
		const withDepth = useMainRun(['-D', '-s', '-p', '-d', '1'], sampleFiles);

		it('skips the default ignore list entries such as node_modules in the contents', () => {
			assert.match(printed.stdout, /src\/app\.js Content :/);
			assert.doesNotMatch(printed.stdout, /node_modules\/lib\/index\.js Content :/);
		});

		it('includes the default ignored entries with -a', () => {
			assert.equal(withAll.status, 0);
			assert.match(withAll.stdout, /node_modules\/lib\/index\.js Content :/);
		});

		it('leaves out the content of files matched by -e', () => {
			assert.equal(withExclude.status, 0);
			assert.doesNotMatch(withExclude.stdout, /README\.md Content :/);
			assert.match(withExclude.stdout, /src\/app\.js Content :/);
		});

		it('leaves out files deeper than -d', () => {
			assert.equal(withDepth.status, 0);
			assert.match(withDepth.stdout, /README\.md Content :/);
			assert.doesNotMatch(withDepth.stdout, /src\/app\.js Content :/);
		});
	});

	describe('using the config file', () => {
		const withIgnoreList = useMainRun(['-D', '-s', '-p'], { ...sampleFiles, [configFileName]: 'ignore = ["README.md"]\n\n[defaultOptions]\n' });
		const withBrokenToml = useMainRun(['-D'], { ...sampleFiles, [configFileName]: 'ignore = [unclosed' });
		const withWrongSchema = useMainRun(['-D'], { ...sampleFiles, [configFileName]: 'ignore = "README.md"\n' });

		it('leaves out the entries listed in the ignore list of the config file', () => {
			assert.equal(withIgnoreList.status, 0);
			assert.doesNotMatch(withIgnoreList.stdout, /README\.md Content :/);
			assert.match(withIgnoreList.stdout, /src\/app\.js Content :/);
		});

		it('fails with a syntax error when the config file is not valid TOML', () => {
			assert.equal(withBrokenToml.status, 1);
			assert.match(withBrokenToml.stderr, /Syntax Error/);
		});

		it('fails with a config error when the config file does not match the schema', () => {
			assert.equal(withWrongSchema.status, 1);
			assert.match(withWrongSchema.stderr, /Config error at:/);
		});
	});

	describe('using defaultOptions from the config file', () => {
		const configWith = (options) => ({ ...sampleFiles, [configFileName]: `ignore = []\n\n[defaultOptions]\n${options}` });
		const withPrintAndSkipSave = useMainRun(['-n'], configWith('print = true\nskipSave = true\n'));
		const withDepthNumber = useMainRun(['-n', '-s', '-p'], configWith('depth = 1\n'));
		const withDepthWord = useMainRun(['-n', '-s', '-p'], configWith('depth = "inf"\n'));
		const overridingCliFlag = useMainRun(['-n', '-p'], configWith('print = false\n'));
		const withInvalidMax = useMainRun(['-n', '-s', '-p'], configWith('max = 0\n'));
		const conflictingWithCli = useMainRun(['-n', '-o', '.'], configWith('default = true\n'));

		it('applies the options from the config file without any flag', () => {
			assert.equal(withPrintAndSkipSave.status, 0);
			assert.match(withPrintAndSkipSave.stdout, /src\/app\.js Content :/);
			assert.equal(fs.existsSync(outputFileIn(withPrintAndSkipSave.projectDir)), false);
		});

		it('limits the depth with a depth number from the config file', () => {
			assert.equal(withDepthNumber.status, 0);
			assert.match(withDepthNumber.stdout, /README\.md Content :/);
			assert.doesNotMatch(withDepthNumber.stdout, /src\/app\.js Content :/);
		});

		it('accepts the no-limit depth words from the config file', () => {
			assert.equal(withDepthWord.status, 0);
			assert.match(withDepthWord.stdout, /src\/app\.js Content :/);
		});

		it('lets the config file override a flag passed on the command line', () => {
			assert.equal(overridingCliFlag.status, 0);
			assert.doesNotMatch(overridingCliFlag.stdout, /Content :/);
			assert.ok(fs.existsSync(outputFileIn(overridingCliFlag.projectDir)));
		});

		it('rejects an invalid value that comes from the config file', () => {
			assert.equal(withInvalidMax.status, 1);
			assert.match(withInvalidMax.stderr, /Max must be a whole number of 1 or greater/);
		});

		it('rejects a config file option that conflicts with a flag from the command line', () => {
			assert.equal(conflictingWithCli.status, 1);
			assert.match(conflictingWithCli.stderr, /-D\/--default cannot be used with -o\/--output/);
		});
	});

	describe('asking for the directory', () => {
		let projectDir;

		afterEach(() => removeTempProject(projectDir));

		it('gathers the --dp folder instead of the current one', async () => {
			projectDir = createTempProject({ 'target/inner.js': 'let inner = 1;' });

			const result = await runMain(['-n', '-s', '-p', '--dp', path.join(projectDir, 'target')], projectDir);

			assert.match(result.stdout, /inner\.js Content :/);
		});

		it('gathers a --dp folder whose name has spaces and unicode characters', async () => {
			projectDir = createTempProject({ 'my project ملف/inner.js': 'let inner = 1;' });

			const result = await runMain(['-n', '-s', '-p', '--dp', path.join(projectDir, 'my project ملف')], projectDir);

			assert.equal(result.status, 0);
			assert.match(result.stdout, /inner\.js Content :/);
		});

		it('tells which directory path was selected when a prompt is skipped', () => {
			assert.match(printed.stdout, /Your directory path :\n"\.\/" has been selected as the default/);
		});
	});

	describe('copying the result', () => {
		let projectDir;
		let write;

		beforeEach(() => {
			write = mock.method(clipboard, 'write', async () => {});
			projectDir = createTempProject(sampleFiles);
		});

		afterEach(() => {
			mock.restoreAll();
			removeTempProject(projectDir);
		});

		it('copies the whole result to the clipboard with -c and tells the user', async () => {
			const result = await runMain(['-D', '-s', '-c'], projectDir);

			assert.equal(result.status, 0);
			assert.equal(write.mock.callCount(), 1);
			assert.match(write.mock.calls[0].arguments[0], /src\/app\.js Content :/);
			assert.match(result.stdout, /Copied to your clipboard/);
		});

		it('does not touch the clipboard when -c is not passed', async () => {
			await runMain(['-D', '-s'], projectDir);

			assert.equal(write.mock.callCount(), 0);
		});
	});

	describe('showing help and version', () => {
		const versionRun = useMainRun(['--version'], sampleFiles);
		const helpRun = useMainRun(['--help'], sampleFiles);

		it('prints the package version and exits with code 0 for --version', () => {
			assert.equal(versionRun.status, 0);
			assert.equal(versionRun.stdout.trim(), packageInfo.version);
		});

		it('prints the usage and exits with code 0 for --help', () => {
			assert.equal(helpRun.status, 0);
			assert.match(helpRun.stdout, /Usage: \S+ \[options\]/);
		});
	});
});
