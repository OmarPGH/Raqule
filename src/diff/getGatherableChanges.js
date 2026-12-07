import { IgnoreResolver } from '../ignore/index.js';
import { getChangedFiles } from './getChangedFiles.js';

export async function getGatherableChanges(dirPath, flags, configuration) {
	const ignored = new IgnoreResolver(flags, configuration, 'content');
	const changes = await getChangedFiles(dirPath);

	return changes.filter(({ relativePath }) => {
		const parts = relativePath.split('/');
		if (parts.length > flags.depth) return false;
		return !parts.some((name, i) => ignored.isIgnored(parts.slice(0, i + 1).join('/'), name));
	});
}
