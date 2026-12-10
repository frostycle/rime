function owningForm(element: HTMLElement): HTMLFormElement | null {
	const owner = 'form' in element && element.form instanceof HTMLFormElement ? element.form : null;
	return owner ?? element.closest('form');
}

// The owner is resolved when the reset fires, not at mount: a `form` attribute can change, or name a form
// that renders later. The root's capture listener sees the reset before any form handler can stop it, then
// adds a listener on the form itself: added mid-dispatch, it runs after the form's own handlers, so it sees a
// `preventDefault` there. A microtask instead would run too early on a user's click of a reset button.
export function watchFormReset(element: HTMLElement, restore: () => void): () => void {
	const root = element.getRootNode();
	let pending: { form: HTMLFormElement; listener: (event: Event) => void } | undefined;

	const stopPending = () => {
		pending?.form.removeEventListener('reset', pending.listener);
		pending = undefined;
	};

	const onReset = (event: Event) => {
		const form = owningForm(element);
		if (!form || event.target !== form) return;
		stopPending();
		const listener = (resetEvent: Event) => {
			stopPending();
			if (!resetEvent.defaultPrevented) restore();
		};
		form.addEventListener('reset', listener);
		pending = { form, listener };
	};

	root.addEventListener('reset', onReset, true);
	return () => {
		root.removeEventListener('reset', onReset, true);
		stopPending();
	};
}
