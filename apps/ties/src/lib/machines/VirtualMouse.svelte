<script>
	/**
	 * A mouse on the page that drives the machine's mouse, indirectly (INPUT-PROFILES.md, "The
	 * mouse on the page"): the person's pointer stays among the page's controls and works a
	 * picture of the device instead of the screen.
	 *
	 * Drag its body and the machine's pointer moves with no button down; the browser locks the
	 * pointer to the body for that drag only. Each button has the same pie as a page key will
	 * (INPUT-PROFILES.md, "Pies on keys and buttons"): a click (the centre) clicks, and so does
	 * down; up double-clicks; left presses the button and holds it, right lets it go. A held button stays down while the body is
	 * dragged, which is a drag on the machine.
	 *
	 * From the keyboard: the body takes the arrow keys (eight pixels a press, one with Shift), and
	 * a button takes Enter or Space to click (or to let go, when held), H to hold it down, L to
	 * let it go and D to double-click.
	 */
	import PieMenu from '@hyperties/pie/PieMenu.svelte';
	import { pieProps, piePrefs } from '../pie-prefs.svelte.js';
	import { CENTER, pie } from '@hyperties/pie';

	/**
	 * @type {{
	 *   buttons: { id: string, n: number, legend?: string }[],
	 *   gain?: number,
	 *   onmove: (dx: number, dy: number) => void,
	 *   onbutton: (n: number, down: boolean) => void,
	 *   onrest?: () => void
	 * }}
	 */
	let { buttons, gain = 1, onmove, onbutton, onrest } = $props();

	/** Buttons held down from here, by number. @type {number[]} */
	let held = $state([]);
	let dragging = $state(false);
	/** The pie open on a button. @type {{ n: number, at: { x: number, y: number } } | null} */
	let open = $state(null);
	/** @type {HTMLElement | undefined} */
	let body = $state();
	let last = { x: 0, y: 0 };
	/** What rounding left over, carried into the next motion so nothing drifts. */
	let carry = { x: 0, y: 0 };

	/**
	 * A button's pie: four slices whose directions never change. Down clicks, up
	 * double-clicks, left holds, right lets go. @param {boolean} down
	 */
	const buttonPie = (down) =>
		pie({ count: 4, center: { radius: 14, target: true }, labels: { radius: 46 }, label: down ? 'Held down' : undefined }, [
			{ label: 'Double', action: 'double' },
			{ label: 'Release', action: 'release', disabled: !down, whyDisabled: 'The button is not held down' },
			{ label: 'Click', action: 'click' },
			{ label: 'Hold', action: 'hold', disabled: down, whyDisabled: 'The button is already held down' }
		]);
	/** The open button's pie, made once for as long as it is open and the button's state the same. */
	const openPie = $derived(open ? buttonPie(held.includes(open.n)) : null);

	/** A button from the keyboard: Enter or Space clicks, H holds, L lets go, D double-clicks. @param {KeyboardEvent} e @param {number} n */
	function buttonKey(e, n) {
		const k = e.key.toLowerCase();
		if (k === 'enter' || k === ' ') held.includes(n) ? hold(n, false) : click(n);
		else if (k === 'h') hold(n, true);
		else if (k === 'l') hold(n, false);
		else if (k === 'd') click(n, 2);
		else return;
		e.preventDefault();
		e.stopPropagation();
	}

	/** The body from the keyboard: the arrows move the pointer, eight pixels or with Shift one. @param {KeyboardEvent} e */
	function bodyKey(e) {
		const step = e.shiftKey ? 1 : 8;
		const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
		if (!d) return;
		e.preventDefault();
		e.stopPropagation();
		onmove(d[0], d[1]);
		onrest?.();
	}

	/** @param {number} n */
	function click(n, times = 1) {
		for (let i = 0; i < times; i++) {
			onbutton(n, true);
			onbutton(n, false);
		}
	}

	/** A click or two from the pie: a button held down is let go first. @param {number} n */
	function press(n, times = 1) {
		hold(n, false);
		click(n, times);
	}

	/** @param {number} n @param {boolean} down */
	function hold(n, down) {
		if (down === held.includes(n)) return;
		onbutton(n, down);
		held = down ? [...held, n] : held.filter((h) => h !== n);
	}

	/** @param {PointerEvent} e @param {number} n */
	function buttonDown(e, n) {
		e.preventDefault();
		e.stopPropagation();
		const r = /** @type {HTMLElement} */ (e.currentTarget).getBoundingClientRect();
		open = { n, at: { x: r.left + r.width / 2, y: r.top + r.height / 2 } };
	}

	/** @param {string} id @param {import('@hyperties/pie').Item | undefined} item */
	function chose(id, item) {
		const n = open?.n;
		open = null;
		if (n === undefined) return;
		if (id === CENTER) {
			if (held.includes(n)) hold(n, false);
			else click(n);
			return;
		}
		if (item?.action === 'hold') hold(n, true);
		else if (item?.action === 'release') hold(n, false);
		else if (item?.action === 'click') press(n);
		else if (item?.action === 'double') press(n, 2);
	}

	/** @param {PointerEvent} e */
	function bodyDown(e) {
		if (e.button !== 0 || open) return;
		e.preventDefault();
		dragging = true;
		last = { x: e.clientX, y: e.clientY };
		carry = { x: 0, y: 0 };
		body?.setPointerCapture(e.pointerId);
		try {
			const p = /** @type {any} */ (body)?.requestPointerLock?.({ unadjustedMovement: true });
			p?.catch?.(() => body?.requestPointerLock?.());
		} catch {
			/* no lock: the motion is measured from the pointer's positions */
		}
	}

	/** @param {PointerEvent} e */
	function bodyMove(e) {
		if (!dragging) return;
		const locked = body?.ownerDocument.pointerLockElement === body;
		const dx = locked ? e.movementX : e.clientX - last.x;
		const dy = locked ? e.movementY : e.clientY - last.y;
		last = { x: e.clientX, y: e.clientY };
		const fx = dx * gain + carry.x;
		const fy = dy * gain + carry.y;
		const ix = Math.round(fx);
		const iy = Math.round(fy);
		carry = { x: fx - ix, y: fy - iy };
		if (ix || iy) onmove(ix, iy);
	}

	/** @param {PointerEvent} e */
	function bodyUp(e) {
		if (!dragging) return;
		dragging = false;
		body?.releasePointerCapture(e.pointerId);
		const doc = body?.ownerDocument;
		if (doc && doc.pointerLockElement === body) doc.exitPointerLock();
		onrest?.();
	}
</script>

<span class={['vmouse', { dragging }]} title="The Sun mouse: drag its body to move the Sun's pointer with no button down. Click a button to click; 🥧 press one and flick down to click, up to double-click, left to hold it down, right to release it">
	<span class="buttons">
		{#each buttons as b (b.id)}
			<button
				type="button"
				class={['b', { down: held.includes(b.n) }]}
				aria-pressed={held.includes(b.n) || undefined}
				aria-label={`The Sun mouse's ${b.id} button${b.legend ? ` (${b.legend})` : ''}: Enter clicks, H holds it down, L lets it go, D double-clicks`}
				onpointerdown={(e) => buttonDown(e, b.n)}
				onkeydown={(e) => buttonKey(e, b.n)}
				onclick={(e) => e.preventDefault()}
			></button>
		{/each}
	</span>
	<button
		type="button"
		class="body"
		aria-label="Move the Sun's pointer: drag this, or use the arrow keys, with Shift for one pixel"
		bind:this={body}
		onpointerdown={bodyDown}
		onpointermove={bodyMove}
		onpointerup={bodyUp}
		onpointercancel={bodyUp}
		onkeydown={bodyKey}
		onclick={(e) => e.preventDefault()}>{held.length ? 'drag' : 'move'}</button
	>
</span>

{#if open && openPie}
	<PieMenu {...pieProps()} pie={openPie} at={open.at} pressed={true} policy={{ showDelay: piePrefs.delay }} onchoose={chose} oncancel={() => (open = null)} />
{/if}

<style>
	/* What comes after it flows beside it, then under it. */
	.vmouse {
		float: left;
		margin: 0 0.3rem 0.15rem 0;
		display: flex;
		flex-direction: column;
		width: 2.6rem;
		user-select: none;
		touch-action: none;
	}
	.buttons {
		display: flex;
		gap: 1px;
	}
	.b {
		flex: 1;
		height: 0.9rem;
		padding: 0;
		border: 1px solid #6b655a;
		background: #d8d0bf;
		cursor: pointer;
	}
	.b:first-child {
		border-top-left-radius: 0.9rem;
	}
	.b:last-child {
		border-top-right-radius: 0.9rem;
	}
	.b.down {
		background: #1a1813;
		border-color: #f5c66a;
	}
	.body {
		display: block;
		width: 100%;
		padding: 0;
		font: inherit;
		height: 1.5rem;
		border: 1px solid #6b655a;
		border-top: none;
		border-radius: 0 0 1.1rem 1.1rem;
		background: #cfc6b3;
		color: #4a453c;
		font-size: 0.55rem;
		line-height: 1.5rem;
		text-align: center;
		cursor: grab;
	}
	.dragging .body {
		cursor: grabbing;
		background: #f5c66a;
	}
</style>
