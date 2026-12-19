export function isSet(value) {
	return Array.isArray(value) ? value.length > 0 : Boolean(value);
}
