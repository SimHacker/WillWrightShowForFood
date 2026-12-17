<script>
	/**
	 * A mouse on the page that drives the machine's mouse, indirectly (INPUT-PROFILES.md, "The
	 * mouse on the page"): the person's pointer stays among the page's controls and works a
	 * picture of the device instead of the screen.
	 *
	 * Drag its body and the machine's pointer moves with no button down; the browser locks the
	 * pointer to the body for that drag only. Each button has the same pie as a page key will
	 * (INPUT-PROFILES.md, "Pies on keys and buttons"): a click (the centre) clicks; up presses the
	 * button and holds it, down lets it go; right double-clicks, until repeat by pull-out distance
	 * comes; left is left empty, its place kept. A held button stays down while the body is
	 * dragged, which is a drag on the machine.
	 */
	import PieMenu from '@micropolis/pie/PieMenu.svelte';
	import { CENTER, pie } from '@micropolis/pie';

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
	 * A button's pie: four slices whose directions never change, whatever is in them. Up holds,
	 * down lets go, right double-clicks; left is empty for now. @param {boolean} down
	 */
	const buttonPie = (down) =>
		pie({ count: 4, center: { radius: 14, target: true }, labels: { radius: 46 }, label: down ? 'Held down' : undefined }, [
			{ label: 'Hold down', action: 'hold', disabled: down },
			{ label: 'Double click', action: 'double' },
			{ label: 'Let go', action: 'release', disabled: !down },
			undefined
		]);

	/** @param {number} n */
	function click(n, times = 1) {
		for (let i = 0; i < times; i++) {
			onbutton(n, true);
			onbutton(n, false);
		}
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

	/** @param {string} id @param {import('@micropolis/pie').Item | undefined} item */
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
		else if (item?.action === 'double') click(n, 2);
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
		const locked = document.pointerLockElement === body;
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
		if (document.pointerLockElement === body) document.exitPointerLock();
		onrest?.();
	}
</script>

<span class={['vmouse', { dragging }]} title="The Sun mouse: drag its body to move the Sun's pointer with no button down. Click a button to click; press one and flick up to hold it down, down to let it go, right to double-click">
	<span class="buttons">
		{#each buttons as b (b.id)}
			<button
				type="button"
				class={['b', { down: held.includes(b.n) }]}
				aria-pressed={held.includes(b.n) || undefined}
				aria-label={`${b.legend ?? b.id} button: click to click, press for more`}
				onpointerdown={(e) => buttonDown(e, b.n)}
				onclick={(e) => e.preventDefault()}
			></button>
		{/each}
	</span>
	<span
		class="body"
		role="slider"
		tabindex="-1"
		aria-label="Drag to move the Sun's pointer"
		aria-valuenow={0}
		bind:this={body}
		onpointerdown={bodyDown}
		onpointermove={bodyMove}
		onpointerup={bodyUp}
		onpointercancel={bodyUp}
	>{held.length ? 'drag' : 'move'}</span>
</span>

{#if open}
	<PieMenu pie={buttonPie(held.includes(open.n))} at={open.at} pressed={true} policy={{ showDelay: 200 }} onchoose={chose} oncancel={() => (open = null)} />
{/if}

<style>
	.vmouse {
		display: inline-flex;
		flex-direction: column;
		width: 2.6rem;
		vertical-align: middle;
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
