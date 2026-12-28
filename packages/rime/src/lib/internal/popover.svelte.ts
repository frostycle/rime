import { autoUpdate, computePosition, flip, offset, shift, size, type Placement } from '@floating-ui/dom';
import { createAttachmentKey } from 'svelte/attachments';
import { interactionProps, isComposing } from './interaction.js';

export type CloseReason =
	| 'commit'
	| 'escape'
	| 'outside'
	| 'focus-left'
	| 'toggle'
	| 'cancel'
	| 'programmatic';

export type PopoverOptions = {
	animated?: () => boolean;
	role?: 'dialog' | 'menu' | 'listbox';
	placement?: () => Placement;
	/** Gap in px between trigger and popup, on whichever side the popup ends up. */
	offset?: () => number;
	/** Lets the popup consume Escape, e.g. to step back a view; return true to keep it open. */
	onEscape?: () => boolean;
};

const PHASE_ATTRIBUTES = ['data-closed', 'data-enter', 'data-leave'];

// Popups can nest, and each listens on document, so Escape must go to the newest one only.
const openPopovers: Popover[] = [];

function removeFromOpen(popover: Popover): void {
	const position = openPopovers.indexOf(popover);
	if (position !== -1) openPopovers.splice(position, 1);
}

async function settleAnimations(element: HTMLElement): Promise<void> {
	await Promise.allSettled(element.getAnimations({ subtree: true }).map(({ finished }) => finished));
}

export class Popover {
	#id: string;
	#onClose: (reason: CloseReason) => void;
	#animated: () => boolean;
	#role: 'dialog' | 'menu' | 'listbox';
	#placement: () => Placement;
	#offset: () => number;
	#onEscape: () => boolean;
	#triggerKey = createAttachmentKey();
	#contentKey = createAttachmentKey();
	#partKey = createAttachmentKey();
	#partElements = new Set<HTMLElement>();
	#triggerElement: HTMLElement | null = null;
	#contentElement: HTMLElement | null = null;
	#openAtPointerDown: boolean | null = null;
	#transitionRun = 0;

	open = $state(false);
	mounted = $state(false);
	/**
	 * The popup carries its size variables. Scrolling inside it before then is lost, since a popup
	 * capped at the available height only becomes scrollable once it has that height.
	 */
	measured = $state(false);

	constructor(id: string, onClose: (reason: CloseReason) => void, options: PopoverOptions = {}) {
		this.#id = id;
		this.#onClose = onClose;
		this.#animated = options.animated ?? (() => false);
		this.#role = options.role ?? 'dialog';
		this.#placement = options.placement ?? (() => 'bottom-start');
		this.#offset = options.offset ?? (() => 0);
		this.#onEscape = options.onEscape ?? (() => false);
	}

	get triggerProps(): Record<string | symbol, unknown> {
		return {
			...this.anchorProps,
			type: 'button',
			'aria-haspopup': this.#role,
			onpointerdown: this.#onTriggerPointerDown,
			onclick: this.#onTriggerClick,
			...interactionProps
		};
	}

	get anchorProps(): Record<string | symbol, unknown> {
		return {
			'aria-expanded': this.open,
			'aria-controls': this.open ? this.#id : undefined,
			'data-open': this.open ? '' : undefined,
			[this.#triggerKey]: this.#attachTrigger
		};
	}

	get partProps(): Record<string | symbol, unknown> {
		return { [this.#partKey]: this.#attachPart };
	}

	get contentProps(): Record<string | symbol, unknown> {
		return {
			id: this.#id,
			// Not "auto": the browser hides those instantly on light dismiss, which rules out a
			// leave transition, so outside clicks are handled in #onDocumentPointerDown instead.
			popover: 'manual',
			role: this.#role,
			// A click on content that cannot take focus (and any button click in Safari) focuses the
			// nearest focusable ancestor; without this that is outside the popup, and it closes.
			tabindex: -1,
			'data-open': this.open ? '' : undefined,
			onfocusout: this.#onFocusOut,
			[this.#contentKey]: this.#attachContent
		};
	}

	get triggerElement(): HTMLElement | null {
		return this.#triggerElement;
	}

	show(): void {
		this.open = true;
		this.mounted = true;
		removeFromOpen(this);
		openPopovers.push(this);
		if (this.#contentElement) this.#cancelLeave(this.#contentElement);
	}

	close(reason: CloseReason): void {
		if (!this.open) return;
		this.open = false;
		removeFromOpen(this);
		// Safari does not focus buttons on click, so focus must be returned explicitly.
		if (reason === 'commit' || reason === 'escape') this.#triggerElement?.focus();
		this.#onClose(reason);
		if (this.#animated() && this.#contentElement) void this.#leave(this.#contentElement);
		else this.mounted = false;
	}

	#attachTrigger = (element: HTMLElement) => {
		this.#triggerElement = element;
		return () => {
			this.#triggerElement = null;
		};
	};

	#attachPart = (element: HTMLElement) => {
		this.#partElements.add(element);
		return () => {
			this.#partElements.delete(element);
		};
	};

	#attachContent = (element: HTMLElement) => {
		this.#contentElement = element;
		Object.assign(element.style, {
			position: 'fixed',
			margin: '0',
			top: '0',
			left: '0',
			right: 'auto',
			bottom: 'auto'
		});
		const animated = this.#animated();
		if (animated) element.setAttribute('data-closed', '');
		element.showPopover();
		if (animated) void this.#enter(element);
		const stopPositioning = this.#triggerElement
			? autoUpdate(this.#triggerElement, element, () => this.#position(element))
			: undefined;
		document.addEventListener('keydown', this.#onDocumentKeydown, true);
		document.addEventListener('pointerdown', this.#onDocumentPointerDown, true);
		return () => {
			stopPositioning?.();
			document.removeEventListener('keydown', this.#onDocumentKeydown, true);
			document.removeEventListener('pointerdown', this.#onDocumentPointerDown, true);
			removeFromOpen(this);
			this.#contentElement = null;
			this.measured = false;
		};
	};

	async #enter(element: HTMLElement): Promise<void> {
		const run = ++this.#transitionRun;
		element.setAttribute('data-enter', '');
		// Forces the closed styles to apply first; otherwise the browser sees no change to transition.
		void element.offsetHeight;
		element.removeAttribute('data-closed');
		await settleAnimations(element);
		if (run === this.#transitionRun) element.removeAttribute('data-enter');
	}

	async #leave(element: HTMLElement): Promise<void> {
		const run = ++this.#transitionRun;
		element.inert = true;
		element.removeAttribute('data-enter');
		element.setAttribute('data-closed', '');
		element.setAttribute('data-leave', '');
		await settleAnimations(element);
		if (run === this.#transitionRun) this.mounted = false;
	}

	#cancelLeave(element: HTMLElement): void {
		this.#transitionRun++;
		element.inert = false;
		for (const attribute of PHASE_ATTRIBUTES) element.removeAttribute(attribute);
	}

	async #position(element: HTMLElement): Promise<void> {
		if (!this.#triggerElement) return;
		const { x, y } = await computePosition(this.#triggerElement, element, {
			strategy: 'fixed',
			placement: this.#placement(),
			middleware: [
				offset(this.#offset()),
				flip(),
				shift(),
				size({
					// Only measurements: a popup that sizes itself with them is measured again before it is placed.
					apply({ rects, availableHeight }) {
						element.style.setProperty('--rime-trigger-width', `${rects.reference.width}px`);
						element.style.setProperty('--rime-available-height', `${Math.max(0, availableHeight)}px`);
					}
				})
			]
		});
		element.style.left = `${x}px`;
		element.style.top = `${y}px`;
		if (this.#contentElement === element) this.measured = true;
	}

	// Pressing the trigger moves focus out of the popup, which closes it before the click arrives,
	// so the click would reopen it without this record of the earlier state.
	#onTriggerPointerDown = () => {
		this.#openAtPointerDown = this.open;
	};

	#onTriggerClick = () => {
		const wasOpen = this.#openAtPointerDown ?? this.open;
		this.#openAtPointerDown = null;
		if (wasOpen) this.close('toggle');
		else this.show();
	};

	// Handled at keydown so the reason is known; preventDefault keeps a surrounding <dialog> open.
	#onDocumentKeydown = (event: KeyboardEvent) => {
		// An Escape during IME composition cancels the composition, not the popup.
		if (event.key !== 'Escape' || isComposing(event) || openPopovers.at(-1) !== this) return;
		event.preventDefault();
		event.stopImmediatePropagation();
		if (this.#onEscape()) return;
		this.close('escape');
	};

	#onDocumentPointerDown = (event: PointerEvent) => {
		const target = event.target;
		if (!(target instanceof Node)) return;
		if (this.#contentElement?.contains(target) || this.#triggerElement?.contains(target)) return;
		if ([...this.#partElements].some((part) => part.contains(target))) return;
		this.close('outside');
	};

	// A null relatedTarget is not a departure: clicking non-focusable popup content produces it.
	#onFocusOut = (event: FocusEvent) => {
		const next = event.relatedTarget;
		if (next instanceof Node && !this.#contentElement?.contains(next)) this.close('focus-left');
	};
}
