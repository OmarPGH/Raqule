export function markStatuses(changes, filesTree) {
	const statuses = new Map(changes.map(({ relativePath, status }) => [relativePath, status]));

	function mark(entries) {
		return Object.values(entries).flatMap((entry) => {
			if (entry.isFolder) return mark(entry.children);

			entry.status = statuses.get(entry.relativePath);
			return [entry];
		});
	}

	return mark(filesTree);
}
