import path from 'node:path';
import { IgnoreResolver } from '../ignore/index.js';
import { fileStatus, treeSymbols } from '../shared/constants.js';

function nestPaths(changes, ignored) {
	const root = new Map();

	for (const { relativePath, status } of changes) {
		const folders = relativePath.split('/');
		const fileName = folders.pop();
		let current = root;

		let isHidden = false;

		for (const [i, folder] of folders.entries()) {
			const key = `${folder}/`;
			if (!current.has(key)) current.set(key, new Map());
			current = current.get(key);

			if (ignored.isIgnored(folders.slice(0, i + 1).join('/'), folder)) {
				isHidden = true;
				break;
			}
		}

		if (!isHidden) current.set(fileName, status);
	}

	return root;
}

function drawBranch(branch, indent = '') {
	const names = [...branch.keys()].sort();

	return names.map((name, i) => {
		const isLast = i === names.length - 1;
		const value = branch.get(name);
		const mark = value === fileStatus.deleted ? ` (${value})` : '';
		const line = `${indent}${isLast ? treeSymbols.last : treeSymbols.middle}${name}${mark}\n`;

		if (!(value instanceof Map)) return line;
		return line + drawBranch(value, indent + (isLast ? treeSymbols.space : treeSymbols.pipe));
	}).join('');
}

export function buildChangesTree(dirPath, changes, flags, configuration) {
	const ignored = new IgnoreResolver(flags, configuration, 'tree');
	return `${path.basename(dirPath)}\n${drawBranch(nestPaths(changes, ignored))}`;
}
