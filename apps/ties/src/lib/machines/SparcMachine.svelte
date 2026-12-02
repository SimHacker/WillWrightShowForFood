<script>
	/**
	 * The SPARCstation 1 running an entry of packages/cabinet/sparcstation/catalog.yml: SunOS
	 * 4.1.3 or Solaris 2.1 booted from the disk image MAME boots, on the cabinet's sun4c in a
	 * worker (sparc-worker.js). The screen is the frame buffer. While it is focused, keys go to the
	 * Type 5 keyboard and the pointer over it moves the Sun mouse.
	 */
	import { TYPE5_CODES } from '@wwsff/cabinet/sparc';

	/** @type {{ entry: import('@wwsff/catalog').Entry, values: Record<string, unknown> }} */
	let { entry } = $props();

	/** Where each system's files are under /packs/sparc/ (the SPARCstation work directory). */
	const SYSTEMS = {
		sunos413: { disk: 'disks/sunos413.hd', nvram: 'nvram/sun4_60/timekpr', ram: 16 },
		solaris21: { disk: 'solaris21/disks/solaris21.hd', nvram: 'solaris21/nvram/sun4_60/timekpr', ram: 32 }
	};
	const FCODE = { cgthree: 'roms/sbus/sunw,501-1415.bin', bwtwo: 'roms/sbus/bw2_525-1081-01.bin' };
	const SPEEDS = [
		{ id: 'auto', label: 'Flat out until you type, then real time', rate: Infinity, auto: true },
		{ id: '1', label: 'Real time (an SS1)', rate: 1, auto: false },
		{ id: '2', label: 'Twice an SS1', rate: 2, auto: false },
		{ id: 'max', label: 'Flat out', rate: Infinity, auto: false }
	];

	const system = $derived(/** @type {keyof typeof SYSTEMS} */ (String(entry.runs?.system ?? 'sunos413')));
	const fbName = $derived(/** @type {keyof typeof FCODE} */ (entry.runs?.fb === 'bwtwo' ? 'bwtwo' : 'cgthree'));

	/** @type {HTMLCanvasElement | null} */
	let canvas = null;
	/** @type {Worker | null} */
	let worker = null;
	let phase = $state('Starting');
	let error = $state('');
	let tty = $state('');
	let speed = $state('auto');
	/** The last pointer position over the canvas, in frame-buffer pixels, so motion is a delta. */
	let pointerX = /** @type {number | null} */ (null);
	let pointerY = /** @type {number | null} */ (null);
	/** @type {{ seconds: number, speed: number, bytes: number, written: number, rate: number } | null} */
	let stats = $state(null);

	/** @param {any} msg */
	const send = (msg) => worker?.postMessage(msg);

	/** The machine for this canvas: the worker, started on the entry's system. @param {HTMLCanvasElement} el */
	function machine(el) {
		canvas = el;
		const files = SYSTEMS[system] ?? SYSTEMS.sunos413;
		const url = (/** @type {string} */ path) => new URL(`/packs/sparc/${path}`, location.href).href;
		const off = el.transferControlToOffscreen();
		const w = new Worker(new URL('../sparc-worker.js', import.meta.url), { type: 'module' });
		worker = w;
		w.onmessage = (e) => {
			const msg = e.data;
			if (msg.type === 'phase') phase = msg.text;
			else if (msg.type === 'stats') stats = msg;
			else if (msg.type === 'tty') tty = (tty + msg.text).slice(-8000);
			else if (msg.type === 'error') error = msg.message;
		};
		w.postMessage(
			{
				type: 'start',
				system,
				fb: fbName,
				ram: files.ram,
				disk: url(files.disk),
				prom: url('roms/sun4_300/ss1v29.rom'),
				nvram: url(files.nvram),
				fcode: url(FCODE[fbName]),
				snapshot: entry.runs?.snapshot ? url(String(entry.runs.snapshot)) : '',
				canvas: off
			},
			[off]
		);
		return () => {
			w.terminate();
			worker = null;
			canvas = null;
		};
	}

	const focused = () => document.activeElement === canvas;

	/** Sun buttons held down, bits 0, 1 and 2, so the pointer leaving the screen releases them. */
	let held = 0;

	/** @param {number} button Browser button: 0 left, 1 middle, 2 right. */
	const sunButton = (button) => (button < 2 ? button : 2);

	/** @param {number} n @param {boolean} isDown */
	function press(n, isDown) {
		const bit = 1 << n;
		held = isDown ? held | bit : held & ~bit;
		send({ type: 'button', n, down: isDown });
	}

	/** Buttons up, and the next motion starts from wherever the pointer comes back. */
	function releasePointer() {
		pointerX = null;
		pointerY = null;
		for (let n = 0; n < 3; n++) if (held & (1 << n)) send({ type: 'button', n, down: false });
		held = 0;
	}

	/**
	 * The cursor position in frame-buffer pixels. Each move is the distance from the previous one.
	 * The first move after the pointer enters, or after the screen is focused, records the position.
	 * @param {MouseEvent} e
	 */
	function place(e) {
		if (!canvas || !focused()) return;
		const rect = canvas.getBoundingClientRect();
		if (!rect.width || !rect.height) return;
		const x = ((e.clientX - rect.left) * canvas.width) / rect.width;
		const y = ((e.clientY - rect.top) * canvas.height) / rect.height;
		if (pointerX !== null && pointerY !== null) {
			const dx = Math.round(x - pointerX);
			const dy = Math.round(y - pointerY);
			if (dx || dy) send({ type: 'mouse', dx, dy });
		}
		pointerX = x;
		pointerY = y;
	}

	/** @param {MouseEvent} e */
	function down(e) {
		e.preventDefault();
		canvas?.focus();
		place(e);
		press(sunButton(e.button), true);
	}

	/** @param {MouseEvent} e */
	function up(e) {
		if (focused()) press(sunButton(e.button), false);
	}

	/** Motion over the screen, in frame-buffer pixels, while the screen is focused. @param {MouseEvent} e */
	function move(e) {
		place(e);
	}

	/** @param {KeyboardEvent} e @param {boolean} isDown */
	function key(e, isDown) {
		const code = TYPE5_CODES[e.code];
		if (code === undefined) return;
		e.preventDefault();
		if (isDown && e.repeat) return;
		send({ type: 'key', code, down: isDown });
	}

	/** L1-A: Stop held with A, the abort to the PROM's monitor. */
	function stopA() {
		for (const [code, isDown] of [
			[0x01, true],
			[0x4d, true],
			[0x4d, false],
			[0x01, false]
		])
			send({ type: 'key', code, down: isDown });
	}

	/** @param {Event} e */
	function setSpeed(e) {
		speed = /** @type {HTMLSelectElement} */ (e.currentTarget).value;
		const s = SPEEDS.find((x) => x.id === speed) ?? SPEEDS[0];
		send({ type: 'speed', rate: s.rate, auto: s.auto });
	}
</script>

<div class="sparc">
	<canvas
		{@attach machine}
		width="1152"
		height="900"
		tabindex="0"
		aria-label="The SPARCstation's screen: click it, then type"
		onmousedown={down}
		onmouseup={up}
		onmousemove={move}
		onmouseleave={releasePointer}
		oncontextmenu={(e) => e.preventDefault()}
		onkeydown={(e) => key(e, true)}
		onkeyup={(e) => key(e, false)}
		onblur={() => {
			releasePointer();
			send({ type: 'allUp' });
		}}
	></canvas>
	<div class="bar">
		<span class="status">
			{#if error}
				{error}
			{:else if phase}
				{phase}…
			{:else if stats}
				{stats.seconds.toFixed(0)} s on the machine, {stats.speed.toFixed(1)}× an SS1, {(stats.bytes / 1048576).toFixed(0)} MB of
				disk read{stats.written ? `, ${stats.written} blocks written` : ''}
			{/if}
		</span>
		<button type="button" onclick={stopA} title="Stop and A together: the abort to the boot PROM's monitor">L1-A</button>
		<select value={speed} onchange={setSpeed} aria-label="Speed">
			{#each SPEEDS as s (s.id)}
				<option value={s.id}>{s.label}</option>
			{/each}
		</select>
	</div>
	<p class="hint">
		Click the screen. The keyboard and mouse work while it is focused.
		{#if entry.runs?.snapshot}
			The desktop is already up.
		{:else}
			Log in as <code>root</code> with no password, then type <code>/usr/openwin/bin/openwin</code> for OpenWindows.
		{/if}
	</p>
	<details>
		<summary>Serial port A (ttya)</summary>
		<pre>{tty}</pre>
	</details>
</div>

<style>
	.sparc {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		max-width: 1152px;
	}
	canvas {
		width: 100%;
		aspect-ratio: 1152 / 900;
		background: #000;
		outline: none;
	}
	canvas:focus {
		cursor: none;
		box-shadow: 0 0 0 2px #4a7ab0;
	}
	.bar {
		display: flex;
		gap: 0.5rem;
		align-items: center;
		flex-wrap: wrap;
	}
	.status {
		flex: 1;
		font-variant-numeric: tabular-nums;
	}
	.hint {
		margin: 0;
		font-size: 0.9em;
	}
	pre {
		max-height: 20rem;
		overflow: auto;
		white-space: pre-wrap;
		font-size: 0.85em;
	}
</style>
