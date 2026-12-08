import fs from 'node:fs';
import path from 'node:path';
import { simpleGit } from 'simple-git';
import { createTempProject } from './tempProject.js';

export async function createTempRepo(files) {
	const repoDir = createTempProject(files);
	const git = simpleGit(repoDir);

	await git.init();
	await git.addConfig('user.name', 'test');
	await git.addConfig('user.email', 'test@test.com');
	await git.add('.');
	await git.commit('first', { '--no-gpg-sign': null });

	return repoDir;
}

export function writeFiles(rootDir, files) {
	for (const [relativePath, content] of Object.entries(files)) {
		const targetPath = path.join(rootDir, relativePath);

		fs.mkdirSync(path.dirname(targetPath), { recursive: true });
		fs.writeFileSync(targetPath, content);
	}
}
