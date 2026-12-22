<script>
	/**
	 * The bar under something that drags its height: also the up and down arrow keys, and a double
	 * click for the height it has by itself (null). Under every outline node, and under a canvas
	 * inside one, at its bottom edge.
	 */
	/** `of`: what it sizes. `onset`: the height is settled, keep it. @type {{ title: string, of: () => HTMLElement | undefined, height: number | null, least?: number, onset?: () => void }} */
	let { title, of, height = $bindable(), least = 24, onset } = $props();

	const now = () => of()?.getBoundingClientRect().height ?? least;
	/** @param {number} h */
	const set = (h) => (height = Math.max(least, Math.round(h)));

	/** @param {PointerEvent} e */
	function drag(e) {
		if (e.button || !of()) return;
		e.preventDefault();
		const bar = /** @type {HTMLElement} */ (e.currentTarget);
		bar.setPointerCapture(e.pointerId);
		const from = e.clientY;
		const start = now();
		/** @param {PointerEvent} m */
		const follow = (m) => set(start + m.clientY - from);
		const up = () => {
			bar.removeEventListener('pointermove', follow);
			bar.removeEventListener('pointerup', up);
			bar.removeEventListener('pointercancel', up);
			onset?.();
		};
		bar.addEventListener('pointermove', follow);
		bar.addEventListener('pointerup', up);
		bar.addEventListener('pointercancel', up);
	}

	/** @param {KeyboardEvent} e */
	function nudge(e) {
		if (!of() || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
		e.preventDefault();
		set(now() + (e.key === 'ArrowDown' ? 16 : -16));
		onset?.();
	}
</script>

<button
	type="button"
	class="bar"
	aria-label="Height of {title}: drag, or the arrow keys; double click to fit"
	title="Drag to change the height; double click to fit"
	onpointerdown={drag}
	onkeydown={nudge}
	ondblclick={() => ((height = null), onset?.())}
></button>

<style>
	/* 12px to grab, 4px to see: the line in the middle of a transparent band. */
	.bar {
		--line: color-mix(in srgb, currentColor 14%, transparent);
		height: 12px;
		display: block;
		width: 100%;
		padding: 0;
		border: none;
		cursor: ns-resize;
		background: linear-gradient(transparent 4px, var(--line) 4px, var(--line) 8px, transparent 8px);
		touch-action: none;
	}
	.bar:hover,
	.bar:focus-visible {
		--line: color-mix(in srgb, currentColor 40%, transparent);
	}
</style>
