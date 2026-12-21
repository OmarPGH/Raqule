import { before, after } from 'node:test';
import { main } from '../../src/main.js';
import { captureProcess } from './captureProcess.js';
import { createTempProject, removeTempProject } from './tempProject.js';

export async function runMain(args, cwd) {
	const previousCwd = process.cwd();

	process.chdir(cwd);

	try {
		return await captureProcess(() => main(['node', 'rql', ...args]));
	} finally {
		process.chdir(previousCwd);
	}
}

export function useMainRun(args, files) {
	const run = {};

	before(async () => {
		const projectDir = createTempProject(files);

		Object.assign(run, await runMain(args, projectDir), { projectDir });
	});

	after(() => removeTempProject(run.projectDir));

	return run;
}
