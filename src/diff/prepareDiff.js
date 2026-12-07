import { generateTree } from '../core/index.js';
import { diffModes } from '../shared/constants.js';
import { getGatherableChanges } from './getGatherableChanges.js';
import { buildChangesTree } from './buildChangesTree.js';

export async function prepareDiff(dirPath, flags, configuration, askAbout) {
	const changes = await getGatherableChanges(dirPath, flags, configuration);
	if (!changes.length) return null;

	const diffMode = flags.tree ? undefined : await askAbout.diffMode();
	const showFullTree = diffModes.some(({ value, fullTree }) => value === diffMode && fullTree);

	return {
		treeStr: showFullTree ? await generateTree(dirPath, flags, configuration) : buildChangesTree(dirPath, changes),
		onlyPaths: new Set(changes.map(({ relativePath }) => relativePath)),
	};
}
