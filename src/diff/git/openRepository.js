import { simpleGit } from 'simple-git';

export async function openRepository(dirPath) {
	const git = simpleGit({ baseDir: dirPath, config: ['core.quotePath=false'] });

	const { installed } = await git.version();
	if (!installed) throw new Error('Diff mode needs Git, but it was not found on this machine.');

	try {
		await git.revparse(['--verify', 'HEAD']);
	} catch {
		throw new Error(`Diff mode needs a Git repository with at least one commit:\n\n"${dirPath}"`);
	}

	return git;
}
