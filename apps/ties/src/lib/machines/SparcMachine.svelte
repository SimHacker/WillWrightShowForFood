<script>
	/**
	 * The SPARCstation 1 running an entry of packages/cabinet/sparcstation/catalog.yml: SunOS
	 * 4.1.3, the SunOS 4.1.4 NeWS workstation (with its source disk), Solaris 2.1, the OpenBoot monitor, or a saved
	 * desktop, on the cabinet's sun4c in a
	 * worker (sparc-worker.js). The screen is the frame buffer. Under it, the toolbar and the
	 * outline the other machine pages have.
	 *
	 * The pointer works two ways (sparc-pointer.js). Unlocked, the page sends where the browser's
	 * cursor is over the screen and the worker moves the Sun cursor there, and once the Sun cursor
	 * is seen following, the browser's own is hidden over the screen. When a program sets the
	 * cursor position, as Open Look does, that is a warp: the pointer-lock button lights up, and the
	 * next move brings the cursor back under the browser's. Locked, motion is relative, so a warp
	 * and the cursor are the same thing. Keys go to the Type 5 keyboard while the screen is
	 * focused, the pointer is locked, or nothing else on the page is taking them.
	 */
	import { TYPE5_CODES } from '@wwsff/cabinet/sparc';
	import { hushWhenHidden } from '../hidden-hush.js';
	import MachineToolbar from '../MachineToolbar.svelte';
	import Outline from '../Outline.svelte';
	import { OutlineOrder } from '../outline-order.svelte.js';
	import PagePrefs from '../PagePrefs.svelte';
	import AboutPanel from '../AboutPanel.svelte';
	import SnapshotsPanel from '../SnapshotsPanel.svelte';
	import Pinnable from '../Pinnable.svelte';
	import GuideDoc from '../GuideDoc.svelte';
	import { toolbar } from '../toolbar.svelte.js';

	/** @type {{ entry: import('@wwsff/catalog').Entry, values: Record<string, unknown> }} */
	let { entry } = $props();

	/** Where each system's files are under /packs/sparc/, the pack directory. src is a second disk, on SCSI target 1. */
	const SYSTEMS = {
		sunos413: { disk: 'disks/sunos413.hd', src: '', nvram: 'nvram/sun4_60/timekpr', ram: 16 },
		newsws: { disk: 'disks/news-workstation.hd', src: 'disks/news-workstation-src.hd', nvram: 'nvram/sun4_60/timekpr', ram: 16 },
		solaris21: { disk: 'solaris21/disks/solaris21.hd', src: '', nvram: 'solaris21/nvram/sun4_60/timekpr', ram: 32 }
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
	/** @type {HTMLElement | null} */
	let stage = $state(null);
	/** @type {Worker | null} */
	let worker = null;
	let phase = $state('Starting');
	let error = $state('');
	let tty = $state('');
	let speed = $state('auto');
	/** The screen has the keyboard focus. */
	let screenOn = $state(false);
	/** The browser has locked the pointer to the screen. */
	let locked = $state(false);
	/** Open Look set the cursor somewhere else, and pointer lock is off; lit for a few seconds. */
	let wantLock = $state(false);
	/** @type {ReturnType<typeof setTimeout> | undefined} */
	let wantTimer;
	/** The stage is the fullscreen element, so the screen and its bar fill the window. */
	let full = $state(false);
	/** The Sun cursor has been seen following the pointer, so the browser's is hidden over the screen. */
	let tracking = $state(false);
	/** @type {{ seconds: number, speed: number, bytes: number, written: number, kept: boolean, rate: number } | null} */
	let stats = $state(null);

	/** The guides in packages/cabinet/guides, each a node of the outline on the pages of the systems it is about. */
	const GUIDES = [
		{ id: 'sparc-guide-openboot', title: 'Guide: OpenBoot', at: 'packages/cabinet/guides/sparc-openboot.md', hint: 'The boot PROM and its Forth, where Stop-A goes', systems: ['sunos413', 'newsws', 'solaris21'] },
		{ id: 'sparc-guide-workbench', title: 'Guide: The NeWS workstation', at: 'packages/cabinet/guides/sparc-workbench.md', hint: 'SunOS 4.1.4: what is on its two disks, and how to run it', systems: ['newsws'] },
		{ id: 'sparc-guide-sunos', title: 'Guide: SunOS 4.1.3', at: 'packages/cabinet/guides/sparc-sunos.md', hint: 'Booting, logging in, and starting OpenWindows', systems: ['sunos413'] },
		{ id: 'sparc-guide-openwindows', title: 'Guide: OpenWindows 3', at: 'packages/cabinet/guides/sparc-openwindows.md', hint: 'The desktop, its tools, and the speaker', systems: ['sunos413'] },
		{ id: 'sparc-guide-news', title: 'Guide: NeWS', at: 'packages/cabinet/guides/sparc-news.md', hint: 'The PostScript window system under OpenWindows', systems: ['sunos413'] },
		{ id: 'sparc-guide-hyperlook', title: 'Guide: HyperLook and SimCity', at: 'packages/cabinet/guides/sparc-hyperlook.md', hint: 'HyperLook, and SimCity built on it', systems: ['sunos413'] },
		{ id: 'sparc-guide-solaris', title: 'Guide: Solaris 2.1', at: 'packages/cabinet/guides/sparc-solaris.md', hint: 'Booting, logging in, and starting OpenWindows 3.1', systems: ['solaris21'] }
	];
	const guides = $derived(GUIDES.filter((g) => g.at === entry.guide || g.systems.includes(system)));
	const ORDER = ['sparc-screen', ...GUIDES.map((g) => g.id), 'sparc-run', 'sparc-disk', 'sparc-snaps', 'sparc-serial', 'sparc-prefs', 'sparc-about'];
	const outline = new OutlineOrder('sparc-outline-order', ORDER);
	const order = $derived(outline.order);
	const moveNode = outline.move;
	const PREF_KEYS = [/^toolbar-sparc$/, /^outline:sparc-/, /^sparc-outline-order$/];
	const bar = toolbar('sparc');

	/** @param {any} msg */
	const send = (msg) => worker?.postMessage(msg);

	let snapSeq = 0;
	/** @type {((msg: any) => void) | null} */
	let snapWait = null;

	/** The machine as it is, for the snapshots shelf. */
	function takeSnap() {
		const id = ++snapSeq;
		return new Promise((resolve, reject) => {
			const timer = setTimeout(() => {
				if (snapWait) {
					snapWait = null;
					reject(new Error('The snapshot did not come back.'));
				}
			}, 30000);
			snapWait = (msg) => {
				clearTimeout(timer);
				resolve({ cycles: msg.cycles, files: [['sparc.zip', msg.bytes]] });
			};
			send({ type: 'snapshot', id });
		});
	}

	/** @param {Map<string, Uint8Array>} files */
	async function putSnap(files) {
		const bytes = files.get('sparc.zip');
		if (!bytes) throw new Error('That snapshot has no SPARCstation in it.');
		tracking = false;
		wantLock = false;
		send({ type: 'restore', bytes });
	}

	function syncLock() {
		const on = !!canvas && document.pointerLockElement === canvas;
		locked = on;
		if (on) wantLock = false;
	}

	function syncFull() {
		full = document.fullscreenElement === stage;
	}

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
			else if (msg.type === 'audio') play(msg.samples);
			else if (msg.type === 'error') error = msg.message;
			else if (msg.type === 'cursor') tracking = true;
			else if (msg.type === 'warp') {
				if (document.pointerLockElement === canvas) return;
				wantLock = true;
				clearTimeout(wantTimer);
				wantTimer = setTimeout(() => (wantLock = false), 8000);
			} else if (msg.type === 'snapshot' && snapWait && msg.id === snapSeq) {
				const done = snapWait;
				snapWait = null;
				done(msg);
			}
		};
		w.postMessage(
			{
				type: 'start',
				system,
				fb: fbName,
				ram: files.ram,
				disks: [{ id: 3, url: url(files.disk) }, ...(files.src ? [{ id: 1, url: url(files.src) }] : [])],
				prom: url('roms/sun4_300/ss1v29.rom'),
				nvram: url(files.nvram),
				fcode: url(FCODE[fbName]),
				snapshot: entry.runs?.snapshot ? url(String(entry.runs.snapshot)) : '',
				canvas: off
			},
			[off]
		);
		const onHide = () => {
			if (document.visibilityState === 'hidden') send({ type: 'flush' });
		};
		document.addEventListener('visibilitychange', onHide);
		document.addEventListener('pointerlockchange', syncLock);
		document.addEventListener('fullscreenchange', syncFull);
		return () => {
			clearTimeout(wantTimer);
			document.removeEventListener('visibilitychange', onHide);
			document.removeEventListener('pointerlockchange', syncLock);
			document.removeEventListener('fullscreenchange', syncFull);
			send({ type: 'flush' });
			w.terminate();
			worker = null;
			canvas = null;
		};
	}

	const focused = () => screenOn || locked || document.activeElement === canvas;

	/** The speaker. Browsers allow it only after a click or a key, so the first of those opens it. */
	let speaker = /** @type {{ ctx: AudioContext, out: AudioNode, next: number } | null} */ (null);

	function openSpeaker() {
		if (speaker) {
			if (speaker.ctx.state === 'suspended') speaker.ctx.resume();
			return;
		}
		if (typeof AudioContext === 'undefined') return;
		const ctx = new AudioContext();
		const gain = ctx.createGain();
		gain.gain.value = 0.6;
		gain.connect(ctx.destination);
		hushWhenHidden(ctx);
		if (ctx.state === 'suspended') ctx.resume();
		speaker = { ctx, out: gain, next: 0 };
	}

	/** Queue one burst of μ-law samples the codec produced. Drop it if playback is already ahead. */
	function play(/** @type {Float32Array} */ samples) {
		const audio = speaker;
		if (!audio || !samples.length || audio.ctx.state !== 'running') return;
		const now = audio.ctx.currentTime;
		if (audio.next < now + 0.02) audio.next = now + 0.05;
		if (audio.next > now + 0.4) return;
		const buffer = audio.ctx.createBuffer(1, samples.length, 8000);
		buffer.copyToChannel(samples, 0);
		const src = audio.ctx.createBufferSource();
		src.buffer = buffer;
		src.connect(audio.out);
		src.start(audio.next);
		audio.next += samples.length / 8000;
	}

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

	/** Buttons up, when the pointer leaves the screen or the screen loses the focus. */
	function releasePointer() {
		for (let n = 0; n < 3; n++) if (held & (1 << n)) send({ type: 'button', n, down: false });
		held = 0;
	}

	/** Frame-buffer pixels of a client point over the canvas. @param {MouseEvent} e */
	function fbPoint(e) {
		if (!canvas) return null;
		const rect = canvas.getBoundingClientRect();
		if (!rect.width || !rect.height) return null;
		return {
			x: ((e.clientX - rect.left) * canvas.width) / rect.width,
			y: ((e.clientY - rect.top) * canvas.height) / rect.height,
			sx: canvas.width / rect.width,
			sy: canvas.height / rect.height
		};
	}

	/** Locked, the browser's motion scaled to the frame buffer; unlocked, where its cursor is. @param {MouseEvent} e */
	function place(e) {
		const p = fbPoint(e);
		if (!p) return;
		if (document.pointerLockElement === canvas) {
			const dx = Math.round(e.movementX * p.sx);
			const dy = Math.round(e.movementY * p.sy);
			if (dx || dy) send({ type: 'mouse', dx, dy });
		} else {
			send({ type: 'moveTo', x: Math.round(p.x), y: Math.round(p.y) });
		}
	}

	/** The button goes after the motion to where it was pressed, so the click lands there. @param {MouseEvent} e */
	function down(e) {
		e.preventDefault();
		openSpeaker();
		canvas?.focus();
		place(e);
		press(sunButton(e.button), true);
	}

	/** A button pressed on the screen is let go however the focus went meanwhile. @param {MouseEvent} e */
	function up(e) {
		const n = sunButton(e.button);
		if (held & (1 << n)) press(n, false);
	}

	/** @param {KeyboardEvent} e @param {boolean} isDown */
	function key(e, isDown) {
		openSpeaker();
		const code = TYPE5_CODES[e.code];
		if (code === undefined) return;
		e.preventDefault();
		if (isDown && e.repeat) return;
		send({ type: 'key', code, down: isDown });
	}

	/** A key with nothing else taking it goes to the Type 5 keyboard. @param {KeyboardEvent} e @param {boolean} isDown */
	function onwindowkey(e, isDown) {
		const t = e.target;
		if (t instanceof HTMLElement) {
			const tag = t.tagName;
			if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t.isContentEditable) return;
		}
		if (e.metaKey || e.altKey) return;
		const mine = focused() || t === document.body || t === document.documentElement;
		if (!mine) return;
		key(e, isDown);
	}

	/** L1-A: Stop held with A, the abort to the PROM's monitor. */
	function stopA() {
		canvas?.focus();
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

	async function toggleLock() {
		if (!canvas) return;
		if (document.pointerLockElement === canvas) {
			document.exitPointerLock();
			return;
		}
		canvas.focus();
		try {
			await canvas.requestPointerLock();
		} catch {
			/* The browser declined. The button stays off. */
		}
	}

	async function toggleFull() {
		if (document.fullscreenElement) {
			await document.exitFullscreen();
			return;
		}
		try {
			await stage?.requestFullscreen();
		} catch {
			/* The browser declined. */
		}
	}

	const lockTitle = $derived(
		wantLock && !locked
			? 'A program moved the Sun cursor, and the next move brings it back under yours. With pointer lock on, it stays where the program put it.'
			: locked
				? 'Pointer lock is on: the pointer stays in the screen and moves the Sun mouse. Escape lets it go.'
				: 'Pointer lock is off: the Sun cursor goes where yours is over the screen.'
	);
	const runSummary = $derived(
		stats ? `${stats.seconds.toFixed(0)} s, ${stats.speed.toFixed(1)}×` : phase || 'Starting'
	);
	const diskSummary = $derived(
		stats ? `${(stats.bytes / 1048576).toFixed(0)} MB read${stats.written ? `, ${stats.written} written` : ''}` : ''
	);

	$effect(() => {
		const off = [
			bar.offer('pointer-lock', 'Pointer lock', lockButton, 'control', ['sparc-screen']),
			bar.offer('fullscreen', 'Full screen', fullButton, 'control', ['sparc-screen']),
			bar.offer('stop-a', 'L1-A', stopButton, 'control', ['sparc-run']),
			bar.offer('speed', 'Speed', speedMenu, 'control', ['sparc-run']),
			bar.offer('readout', 'the speed readout', readout, 'control', ['sparc-run']),
			bar.offer('sparc-stats', 'Running', statsPanel, 'panel', ['sparc-run'], statsBrief),
			bar.offer('sparc-disk', 'The disk', diskPanel, 'panel', ['sparc-disk'], diskBrief)
		];
		return () => off.forEach((stop) => stop());
	});
</script>

<svelte:window onkeydown={(e) => onwindowkey(e, true)} onkeyup={(e) => onwindowkey(e, false)} />

{#snippet lockButton()}
	<button
		type="button"
		class={['lock', { on: locked, want: wantLock && !locked }]}
		title={lockTitle}
		aria-pressed={locked}
		onmousedown={(e) => e.preventDefault()}
		onclick={toggleLock}
	>
		<span class="labels"><span class={{ shown: locked }}>Pointer lock on</span><span class={{ shown: !locked }}>Pointer lock off</span></span>
	</button>
{/snippet}

{#snippet fullButton()}
	<button type="button" title="The screen and its bar fill the window" onmousedown={(e) => e.preventDefault()} onclick={toggleFull}>
		<span class="labels"><span class={{ shown: full }}>Leave full screen</span><span class={{ shown: !full }}>Full screen</span></span>
	</button>
{/snippet}

{#snippet stopButton()}
	<button type="button" title="Stop and A together: the abort to the boot PROM's monitor" onmousedown={(e) => e.preventDefault()} onclick={stopA}>L1-A</button>
{/snippet}

{#snippet speedMenu()}
	<select value={speed} onchange={setSpeed} aria-label="Speed">
		{#each SPEEDS as s (s.id)}
			<option value={s.id}>{s.label}</option>
		{/each}
	</select>
{/snippet}

{#snippet readout()}
	<span class="readout" title="How fast the SPARCstation is running, against a real SS1 at 20 MHz">
		{stats ? `${stats.speed.toFixed(1)}×` : ''}
	</span>
{/snippet}

{#snippet statsBrief()}
	<span>{runSummary}</span>
{/snippet}

{#snippet statsPanel()}
	<p class="note">
		{#if stats}
			{stats.seconds.toFixed(0)} seconds on the machine, running at {stats.speed.toFixed(1)} times an SS1.
		{:else}
			{phase || 'Starting'}
		{/if}
	</p>
{/snippet}

{#snippet diskBrief()}
	<span>{diskSummary}</span>
{/snippet}

{#snippet diskPanel()}
	<p class="note">
		{#if stats}
			{(stats.bytes / 1048576).toFixed(0)} MB of the disk have been read{stats.written ? `, and ${stats.written} blocks written` : ''}{stats.kept
				? '. The writes are kept in this browser for the next boot.'
				: '. A page that opens a saved machine starts from it each time, so these writes go when the page does.'}
		{:else}
			The disk is fetched as the machine reads it.
		{/if}
	</p>
{/snippet}

<div class="sparc">
	<div class="stage" bind:this={stage}>
		<canvas
			{@attach machine}
			class={{ hide: locked || tracking }}
			width="1152"
			height="900"
			tabindex="0"
			aria-label="The SPARCstation's screen: click it, then type"
			onmousedown={down}
			onmouseup={up}
			onmousemove={place}
			onmouseleave={() => {
				if (!locked) releasePointer();
			}}
			oncontextmenu={(e) => e.preventDefault()}
			onfocus={() => (screenOn = true)}
			onblur={() => {
				screenOn = false;
				if (document.pointerLockElement === canvas) return;
				releasePointer();
				send({ type: 'allUp' });
			}}
		></canvas>
		<p class="status">
			{#if error}
				{error}
			{:else if phase}
				{phase}…
			{:else if !focused()}
				Click the screen, or just type. That opens the speaker.
			{:else if stats}
				{stats.seconds.toFixed(0)} s on the machine, {stats.speed.toFixed(1)}× an SS1
			{/if}
		</p>
		{#if full}
			<div class="fsbar">
				{@render lockButton()}
				{@render fullButton()}
				{@render stopButton()}
			</div>
		{/if}
	</div>
	<MachineToolbar {bar} label="The SPARCstation's toolbar" />
	<div class="outline" aria-label="The SPARCstation's outline">
		{#each order as key (key)}
			{#if key === 'sparc-screen'}
				<Outline id="sparc-screen" move={moveNode} title="The screen" hint="The pointer, the keyboard, and the screen filling the window" summary={locked ? 'Pointer lock on' : wantLock ? 'Open Look moved the pointer' : 'Pointer lock off'}>
					<p class="row"><Pinnable {bar} id="pointer-lock" /><Pinnable {bar} id="fullscreen" /></p>
					<p class="note">{lockTitle}</p>
					<p class="note">
						Keys go to the Type 5 keyboard while the screen is focused, the pointer is locked, or nothing else is taking them. Delete is the Sun Delete key. The speaker opens on the first click or key.
					</p>
				</Outline>
			{:else if key === 'sparc-run'}
				<Outline id="sparc-run" move={moveNode} title="Run" hint="How fast it runs, and Stop-A back to the PROM" summary={runSummary} pin={{ bar, id: 'sparc-stats' }}>
					<p class="row"><Pinnable {bar} id="speed" /><Pinnable {bar} id="stop-a" /><Pinnable {bar} id="readout" /></p>
					{@render statsPanel()}
				</Outline>
			{:else if key === 'sparc-disk'}
				<Outline id="sparc-disk" move={moveNode} title="The disk" hint="What has been read from the disk image, and the writes this browser keeps" summary={diskSummary} pin={{ bar, id: 'sparc-disk' }}>
					{@render diskPanel()}
					<p class="note">Host ID 51000001. Ethernet address 8:0:20:0:0:1. The clock is this computer's time.</p>
				</Outline>
			{:else if key === 'sparc-snaps'}
				<Outline id="sparc-snaps" move={moveNode} title="Snapshots" hint="Save the machine as it is, and load one back into it" summary="">
					<SnapshotsPanel cartridge="sparc-{system}" label={entry.title || 'the SPARCstation'} suggest={entry.id} live={!!stats} take={takeSnap} put={putSnap} unit="cycles" />
					<p class="note">A snapshot is this SPARCstation, on the same disk.</p>
				</Outline>
			{:else if key === 'sparc-serial'}
				<Outline id="sparc-serial" move={moveNode} title="Serial port A" hint="What the machine prints on ttya, beside the screen" summary={tty ? 'text' : 'quiet'}>
					<pre>{tty}</pre>
				</Outline>
			{:else if key === 'sparc-prefs'}
				<Outline id="sparc-prefs" move={moveNode} title="Preferences" hint="The toolbar and the outline, as this browser keeps them" summary="">
					<PagePrefs {bar} keys={PREF_KEYS} />
				</Outline>
			{:else if key === 'sparc-about'}
				<AboutPanel {bar} machine="sparc" move={moveNode} />
			{:else}
				{@const guide = guides.find((g) => g.id === key)}
				{#if guide}
					<Outline id={guide.id} move={moveNode} title={guide.title} hint={guide.hint} summary={guide.at === entry.guide ? 'this page' : ''} opened={guide.at === entry.guide}>
						<GuideDoc at={guide.at} />
					</Outline>
				{/if}
			{/if}
		{/each}
	</div>
</div>

<style>
	.sparc {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		max-width: 1152px;
	}
	.stage {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
	}
	.stage:fullscreen {
		box-sizing: border-box;
		padding: 0.5rem;
		background: #111;
	}
	.stage:fullscreen canvas {
		flex: 1;
		min-height: 0;
		width: 100%;
		height: auto;
		object-fit: contain;
	}
	canvas {
		width: 100%;
		aspect-ratio: 1152 / 900;
		background: #000;
		outline: none;
		cursor: default;
	}
	canvas.hide {
		cursor: none;
	}
	canvas:focus {
		outline: 2px solid #4a7ab0;
		outline-offset: -2px;
	}
	.status {
		margin: 0;
		min-height: 1.4em;
		line-height: 1.4em;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		font-variant-numeric: tabular-nums;
	}
	.labels {
		display: inline-grid;
	}
	.labels > span {
		grid-area: 1 / 1;
		visibility: hidden;
	}
	.labels > span.shown {
		visibility: visible;
	}
	.fsbar,
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		margin: 0.2rem 0;
	}
	.lock.want:not(.on) {
		background: #f5c66a;
		color: #1a1813;
		outline: 2px solid #c90;
	}
	.lock.on {
		background: #1a1813;
		color: #f5c66a;
	}
	.readout {
		font-variant-numeric: tabular-nums;
	}
	.outline {
		display: flex;
		flex-direction: column;
		font: 0.8rem ui-monospace, monospace;
		border-bottom: 1px solid color-mix(in srgb, currentColor 18%, transparent);
	}
	.note {
		margin: 0.3rem 0;
		opacity: 0.85;
		font-family: system-ui, sans-serif;
	}
	pre {
		max-height: 20rem;
		overflow: auto;
		white-space: pre-wrap;
		font-size: 0.85em;
	}
</style>
