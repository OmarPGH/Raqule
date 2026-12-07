import { openRepository } from './git/openRepository.js';
import { getTrackedChanges } from './git/getTrackedChanges.js';
import { getUntrackedFiles } from './git/getUntrackedFiles.js';

export async function getChangedFiles(dirPath) {
	const git = await openRepository(dirPath);
	const tracked = await getTrackedChanges(git);
	const untracked = await getUntrackedFiles(git);

	return [...tracked, ...untracked];
}
