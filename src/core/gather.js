import fs from 'node:fs';
import path from 'node:path';
import { readTextFile, specialFileHandler } from '../helpers/index.js';
import { IgnoreResolver } from '../ignore/index.js';
import { binaryExtensions } from '../shared/binaryExtensions.js';
import { binaryPlaceholder } from '../shared/constants.js';

async function gather(dirPath, flags, configuration, rootDirPath = dirPath, onlyPaths) {
	async function gatherProcess(dirPath, currentDepth = 1) {
		if (currentDepth > flags.depth) return {};
		
        let items = await fs.promises.readdir(dirPath, { withFileTypes: true });
		const result = {};

		for (let i = 0; i < items.length; i++) {
			const item = items[i];
			const itemName = item.name;
			const itemPath = path.join(dirPath, itemName);
			const relativePath = path.relative(rootDirPath, itemPath).split(path.sep).join('/');

			if (ignored.isIgnored(relativePath, itemName)) continue;

			if (item.isDirectory()) {
				result[itemName] = {
					isFolder: true,
					children: await gatherProcess(itemPath, currentDepth + 1),
				};
				continue;
			}

			if (onlyPaths && !onlyPaths.has(relativePath)) continue;

			const extension = path.extname(itemName).slice(1);

			let itemContent = binaryExtensions.has(extension.toLowerCase()) ? null : await readTextFile(itemPath);

			if (itemContent === null) {
				result[itemName] = {
					isFolder: false,
					path: itemPath,
					relativePath: relativePath,
					content: binaryPlaceholder,
					isBinary: true,
					extension,
				};
				continue;
			}

			const specialHandler = specialFileHandler(itemName);
			if (specialHandler) {
				itemContent = specialHandler(itemContent);
			}

			result[itemName] = {
				isFolder: false,
				path: itemPath,
				relativePath: relativePath,
				content: itemContent,
				extension,
			};
		}

		return result;
	}

	let ignored = new IgnoreResolver(flags, configuration, 'content');
	
	return await gatherProcess(dirPath);
}

export { gather };