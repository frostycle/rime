export function watchFormReset(element: HTMLElement, restore: () => void): () => void {
	const owner = 'form' in element && element.form instanceof HTMLFormElement ? element.form : null;
	const form = owner ?? element.closest('form');
	if (!form) return () => {};
	form.addEventListener('reset', restore);
	return () => form.removeEventListener('reset', restore);
}
