import { captureProcess } from './captureProcess.js';
import { binRunTimeoutMs } from './constants.js';

const binUrl = new URL('../../bin/cli.js', import.meta.url).href;
let runCount = 0;

async function waitUntil(condition) {
	const deadline = Date.now() + binRunTimeoutMs;

	while (!condition()) {
		if (Date.now() > deadline) throw new Error('bin/cli.js did not finish in time');
		await new Promise((resolve) => setImmediate(resolve));
	}
}

export async function runBin(args, cwd) {
	const previousCwd = process.cwd();
	const previousArgv = process.argv;

	process.chdir(cwd);
	process.argv = ['node', 'rql', ...args];

	try {
		return await captureProcess(async ({ exitCodes }) => {
			await import(`${binUrl}?run=${++runCount}`);
			await waitUntil(() => exitCodes.length > 0);
		}, { exitThrows: false });
	} finally {
		process.chdir(previousCwd);
		process.argv = previousArgv;
	}
}
