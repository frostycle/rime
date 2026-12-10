function owningForm(element: HTMLElement): HTMLFormElement | null {
	const owner = 'form' in element && element.form instanceof HTMLFormElement ? element.form : null;
	return owner ?? element.closest('form');
}

// The owner is resolved when the reset fires, not at mount: a `form` attribute can change, or name a form
// that renders later. Capture on the root, so a reset handler that stops propagation can't hide the reset.
export function watchFormReset(element: HTMLElement, restore: () => void): () => void {
	const root = element.getRootNode();
	const onReset = (event: Event) => {
		if (event.target === owningForm(element)) restore();
	};
	root.addEventListener('reset', onReset, true);
	return () => root.removeEventListener('reset', onReset, true);
}
