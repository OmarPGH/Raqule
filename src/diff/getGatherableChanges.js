import { IgnoreResolver } from '../ignore/index.js';
import { getChangedFiles } from './getChangedFiles.js';

export async function getGatherableChanges(dirPath, flags, configuration) {
	const resolvers = ['changes', 'content'].map((scope) => new IgnoreResolver(flags, configuration, scope));
	const changes = await getChangedFiles(dirPath);

	return changes.filter(({ relativePath }) => {
		const parts = relativePath.split('/');
		if (parts.length > flags.depth) return false;
		return resolvers.some((ignored) => !parts.some((name, i) => ignored.isIgnored(parts.slice(0, i + 1).join('/'), name)));
	});
}
