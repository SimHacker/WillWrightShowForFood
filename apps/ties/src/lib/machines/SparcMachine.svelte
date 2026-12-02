<script>
	/**
	 * The SPARCstation 1 running an entry of packages/cabinet/sparcstation/catalog.yml: SunOS
	 * 4.1.3 or Solaris 2.1 booted from the disk image MAME boots, on the cabinet's sun4c in a
	 * worker (sparc-worker.js). The screen is the frame buffer. A click on it takes the mouse and
	 * the keyboard, which the machine gets as a Sun mouse and a Type 5 keyboard; Esc lets them go.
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
	let captured = $state(false);
	let speed = $state('auto');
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
		const onLock = () => {
			captured = document.pointerLockElement === el;
			if (!captured) send({ type: 'allUp' });
		};
		document.addEventListener('pointerlockchange', onLock);
		return () => {
			document.removeEventListener('pointerlockchange', onLock);
			w.terminate();
			worker = null;
			canvas = null;
		};
	}

	/** @param {MouseEvent} e */
	function down(e) {
		e.preventDefault();
		if (!captured) {
			canvas?.focus();
			canvas?.requestPointerLock();
			return;
		}
		send({ type: 'button', n: e.button === 0 ? 0 : e.button === 1 ? 1 : 2, down: true });
	}

	/** @param {MouseEvent} e */
	function up(e) {
		if (captured) send({ type: 'button', n: e.button === 0 ? 0 : e.button === 1 ? 1 : 2, down: false });
	}

	/** @param {MouseEvent} e */
	function move(e) {
		if (captured && (e.movementX || e.movementY)) send({ type: 'mouse', dx: e.movementX, dy: e.movementY });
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
		class={{ captured }}
		aria-label="The SPARCstation's screen: click to use its keyboard and mouse"
		onmousedown={down}
		onmouseup={up}
		onclick={() => canvas?.focus()}
		onmousemove={move}
		oncontextmenu={(e) => e.preventDefault()}
		onkeydown={(e) => key(e, true)}
		onkeyup={(e) => key(e, false)}
		onblur={() => send({ type: 'allUp' })}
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
		{captured ? 'Esc gives the mouse and keyboard back.' : 'Click the screen to use the keyboard and mouse.'}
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
	canvas.captured {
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
