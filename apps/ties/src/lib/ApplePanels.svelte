<script>
	// The Apple's outline under the screen: the game (Play), the drives, the speaker and the
	// cassette, the bus dance, then what is under the lid, closed until asked for: the 6502 with
	// the cabinet's panel (CPU), memory, the soft switches, annunciators, drives and game port
	// (I/O), and Korz, with the emulator menu.
	import { OutlineOrder } from './outline-order.svelte.js';
	import { APPLE_HZ } from '@wwsff/cabinet/angel';
	import { panelSeedBytes, panelSeedText } from '@wwsff/cabinet/dance';
	import { ENGINES, MACHINES, apple } from './apple.svelte.js';
	import { grue } from './grue.svelte.js';
	import EasterEggs from './EasterEggs.svelte';
	import { eggs } from './easter-eggs.svelte.js';
	import KorzBrowser from './KorzBrowser.svelte';
	import KorzSlots from './KorzSlots.svelte';
	import SnapshotsPanel from './SnapshotsPanel.svelte';
	import TapePanel from './TapePanel.svelte';
	import { pageArrangement } from './page-state.svelte.js';
	import { openAsked, snapshotAsked } from './snapshot-shelf.js';
	import WebPanel from './WebPanel.svelte';
	import AppleMemory from './AppleMemory.svelte';
	import DancePanel from './DancePanel.svelte';
	import GuideDoc from './GuideDoc.svelte';
	import { guidePage } from './repo-docs.js';
	import PlacesPie from './PlacesPie.svelte';
	import ShelfNote from './ShelfNote.svelte';
	import { Shelf } from './shelf.svelte.js';
	import { stackFor } from './input-stack.js';
	import { webPanel } from './web-panel.svelte.js';
	import { setContext, untrack } from 'svelte';
	import Outline from './Outline.svelte';
	import EngelbartPanel from './EngelbartPanel.svelte';
	import PagePrefs from './PagePrefs.svelte';
	import { keepsForReset } from './page-reset.svelte.js';
	import AboutPanel from './AboutPanel.svelte';
	import PieGuide from './PieGuide.svelte';
	import GameAbout from './GameAbout.svelte';
	import { ABOUT } from './game-about.js';
	import Pinnable from './Pinnable.svelte';
	import { toolbar } from './toolbar.svelte.js';
	import { seekHome } from './outline-reveal.svelte.js';

	/**
	 * angel: the screen angel (AppleApp), the first node, open.
	 * play: the app's own controls (AppleApp: starts, moves, characters), first and open.
	 * appDisks: the app's disks by what they are for. disks: the drives' controls from the screen
	 * (MicroM8): pick a drive, put in a disk or a file, save one.
	 * @type {{ labelOf?: (file: string) => string, angel?: import('svelte').Snippet<[boolean]>, play?: import('svelte').Snippet, playTitle?: string, appDisks?: import('svelte').Snippet, disks?: import('svelte').Snippet }}
	 */
	let { labelOf = (file) => file.slice(file.lastIndexOf('/') + 1), angel, play, playTitle = 'Play', appDisks, disks } = $props();

	/**
	 * The top-level nodes in the order a new player wants them: the screen angel, who says what
	 * the game wants, the game, its disks and sound,
	 * the dance, then what is under the lid. A person can drag them into another order, kept here.
	 */
	/**
	 * Engelbart's keyset types at the Apple's keyboard. His mouse is potentiometers, and so are the
	 * Apple's paddles: PDL(0), PDL(1) and three buttons.
	 * @type {import('@wwsff/cabinet/engelbart').Port}
	 */
	const keysetPort = {
		name: "the keyboard and the game port",
		type: (text) => apple.type(text),
		commands: { BC: '\b', BW: '', CD: '\x18' },
		aim: (x, y) => {
			apple.paddle(0, Math.round(x * 255));
			apple.paddle(1, Math.round((1 - y) * 255));
		},
		button: (n, down) => apple.button('pad', n, down)
	};
	const ORDER = ['apple-viewer', 'apple-angel', 'apple-game', 'apple-play', 'apple-guide-room', 'apple-pies', 'apple-disks', 'apple-sound', 'apple-dance', 'apple-cpu', 'apple-mem', 'apple-io', 'apple-engelbart', 'apple-korz', 'apple-tape', 'apple-snaps', 'apple-prefs', 'apple-about'];
	const outline = new OutlineOrder('apple-outline-order', ORDER);
	const order = $derived(outline.order);
	const moveNode = outline.move;

	/** Where the Korz browser asked the memory node to go. @type {{ addr: number, n: number } | null} */
	let memAt = $state(null);
	/** @param {number} addr */
	function openMemAt(addr) {
		memAt = { addr, n: (memAt?.n ?? 0) + 1 };
		seekHome(['apple-mem'], 'apple-mem');
	}

	const hex = (/** @type {number} */ n, /** @type {number} */ w) => (n ?? 0).toString(16).toUpperCase().padStart(w, '0');
	const FLAGS = [
		['N', 'negative'],
		['V', 'overflow'],
		['-', 'unused, always 1'],
		['B', 'break'],
		['D', 'decimal'],
		['I', 'interrupts off'],
		['Z', 'zero'],
		['C', 'carry']
	];
	const s = $derived(apple.status);
	const BITS = [7, 6, 5, 4, 3, 2, 1, 0];
	const switches = $derived(s && 'switches' in s ? s.switches : null);
	const engine = $derived(ENGINES.find((e) => e.id === apple.id)?.label ?? apple.id);
	const running = $derived(apple.phase === 'running' && !!s);
	/** The address's ?snapshot=, loaded once Korz is running the Apple. */
	let asked = snapshotAsked();
	$effect(() => {
		if (!asked || !running || !apple.korz) return;
		asked = '';
		openAsked('apple2plus', (files) => apple.restore(files));
	});

	/** The panel's 15 bytes as a music seed, the `panel:` line of an app in APPS.yml. */
	const panelSeed = {
		machine: 'apple2',
		where: "an app's entry in packages/cabinet/disks/apple2/APPS.yml",
		text: () => `panel: "${panelSeedText(apple.panel ?? [])}"`,
		digits: () => panelSeedText(apple.panel ?? []),
		/** @param {string} text */
		paste: (text) => {
			const bytes = panelSeedBytes(text);
			if (bytes) apple.seedPanel(bytes);
			return !!bytes;
		}
	};

	// The controls this outline owns, offered to the toolbar; MicroM8 offers the screen's.
	const bar = toolbar('apple');
	/** The About of the game the screen angel sees running, or the app's own (game-about.js). */
	const gameAbout = $derived(ABOUT[apple.about || apple.appAbout]);
	$effect(() => {
		if (gameAbout) return bar.offer(`about-${gameAbout.id}`, gameAbout.title, gamePanel, 'panel', ['apple-game']);
	});
	$effect(() => eggs.placed(['apple-prefs']));
	// The grue watches the screen whether or not the screen angel's node is open.
	$effect(() => {
		const watch = setInterval(() => {
			if (apple.phase === 'running') grue.saw(apple.text());
		}, 500);
		return () => clearInterval(watch);
	});
	$effect(() => {
		const off = [bar.offer('volume', "the speaker's volume", volume, 'control', ['apple-sound']), bar.offer('engine', 'the emulator', engineMenu, 'control', ['apple-korz'])];
		if (apple.korz) off.push(bar.offer('tape', 'Hear the tape', tape, 'control', ['apple-sound']));
		off.push(bar.offer('cpu-regs', 'Registers', regsPanel, 'panel', ['apple-cpu', 'apple-regs']), bar.offer('io-lamps', 'I/O', ioPanel, 'panel', ['apple-io']));
		if (apple.panel)
			off.push(
				bar.offer('prompts', 'Follow the prompts', prompts, 'control', ['apple-dance']),
				bar.offer('panel-bits', 'Panel $C041–$C04F', bitsPanel, 'panel', ['apple-cpu', 'apple-panel'])
			);
		return () => off.forEach((f) => f());
	});

	/** What this page keeps in this browser; the dance's on/off (dance-on) is every machine's, and stays. */
	const PREF_KEYS = [/^shelf:apple/, /^toolbar-apple$/, /^apple-/, /^outline:apple-/, /^korz-browser-/, /^dance-diesel$/, /^screen-angel/, /^easter-eggs$/];
	// What "Reset this machine" on the base pie forgets (page-reset.svelte.js).
	$effect(() => keepsForReset({ keys: PREF_KEYS, kept: 'your saved music seeds', forget: () => apple.forgetHard() }));

	const notRunning = 'not running yet';
	const cpuSummary = $derived(running && s ? `PC $${hex(s.pc, 4)} · ${apple.mhz.toFixed(2)} MHz · ${engine}` : notRunning);
	const ioSummary = $derived(
		running && s ? [s.modes.join(' '), ...apple.drives.flatMap((name, d) => (d < 2 ? `${d + 1}: ${name ? labelOf(name) : 'empty'}` : name ? `hard: ${labelOf(name)}` : []))].join(' · ') : notRunning
	);
	const soundSummary = $derived(
		`${apple.sound ? 'speaker' : 'speaker muted'} ${Math.round(apple.speakerVolume * 100)}%${apple.hearTape ? ' · hearing the tape' : ''}`
	);
	const disksSummary = $derived(apple.drives.map((name, d) => `${d + 1}: ${name ? labelOf(name) : 'empty'}`).join(' · '));
	const memSummary = $derived(!apple.korz ? 'inside microM8' : running ? 'hex, the 6502 code, the trace' : notRunning);
	/** @type {Record<string, () => ReturnType<import('svelte').Snippet>>} */
	/**
	 * The shelf (shelf.svelte.js, WEBTOP.md): the outline starts with this program's own places
	 * (the screen angel with its guide, what the game is, what it is played with), or the drives
	 * when no program is named, and the rest wait in Places. What starts out is the Apple's layer's
	 * (packages/cabinet/input/layers/apple2.yml). Kept per program in this browser.
	 */
	const shelf = new Shelf(`shelf:apple:${untrack(() => apple.about || apple.appAbout) || 'apple'}`);
	setContext('shelf', shelf);
	$effect(() => () => shelf.dispose());
	pageArrangement('apple', bar, shelf, outline);
	const hasProgram = $derived(!!angel || !!play || !!gameAbout);
	const shelfPlaces = $derived([
		...(angel ? [{ id: 'apple-angel', title: 'Screen angel: what the game wants', hint: 'What the game is asking for, the moves done for you, and its guide', group: 'program' }] : []),
		...(gameAbout ? [{ id: 'apple-game', title: gameAbout.title, hint: 'Its history, where it came from, and songs about it', group: 'program' }] : []),
		...(play ? [{ id: 'apple-play', title: playTitle, hint: 'What the game is played with: its starts, its moves and its characters', group: 'program' }] : []),
		{ id: 'apple-guide-room', title: 'Guide: the Machine Room', hint: 'How these pages work: the outline, Places, the pies, the toolbar', group: 'guides' },
		{ id: 'apple-pies', title: 'Pie menus: how to use them, and menus to try', hint: 'How pie menus work, menus to try, and the code, notes, papers and videos behind them', group: 'guides' },
		{ id: 'apple-disks', title: 'Disks: the two drives and the hard disk', hint: 'What is in each drive; put in another disk or a file, or save one', group: 'machine', essential: !hasProgram },
		{ id: 'apple-sound', title: 'Sound: the speaker and the cassette', hint: "The Apple's own sound, apart from the dance", group: 'machine' },
		{ id: 'apple-viewer', title: 'The viewer', hint: 'Pages opened from links, beside the machine', group: 'page', held: !!webPanel.view },
		...(apple.dance ? [{ id: 'apple-dance', title: 'The bus dance', hint: "The machine's work as music", group: 'music' }] : []),
		{ id: 'apple-tape', title: 'Record and replay', hint: 'Record what you do to the machine and this page, and play it back', group: 'machine' },
		{ id: 'apple-snaps', title: 'Snapshots', hint: 'Save the Apple as it is now, and come back to it later', group: 'machine' },
		{ id: 'apple-cpu', title: 'CPU: the 6502', hint: 'Running it, its registers and flags, the cycles it has run', group: 'inside' },
		{ id: 'apple-mem', title: 'Memory', hint: 'Hex, the 6502 code disassembled, and the trace of instructions run', group: 'inside' },
		{ id: 'apple-engelbart', title: 'Engelbart Mouse and Keyset', hint: "Engelbart's mouse and five-key chord keyset, in 3D and working, plugged into this machine", group: 'machine' },
		{ id: 'apple-io', title: 'I/O: video, annunciators, drives, game port', hint: 'The soft switches, the joystick and the game port', group: 'inside' },
		{ id: 'apple-korz', title: 'Korz: the emulator and the 6502\'s sea', hint: 'Which emulator runs the Apple, its slots and the compiled code: live coding', group: 'inside' },
		{ id: 'apple-prefs', title: 'Machine Room Preferences', hint: 'Back to how this page first came', group: 'page' },
		{ id: 'apple-about', title: 'About Machine Room', hint: 'What the Machine Room is, and the people and projects it stands on', group: 'page' }
	]);
	const applePlan = stackFor('apple2-workstation', undefined, [], []).options.places;
	$effect(() => {
		shelf.places = shelfPlaces;
		shelf.plan = applePlan?.on ? /** @type {import('./shelf.svelte.js').ShelfPlan} */ (applePlan.params) : {};
	});
	$effect(() => bar.offer('places', 'Places, as pie menus', placesButton, 'control', ['apple-prefs']));

	/** The angel's node, open or closed; undefined until it has been on the page. @type {boolean | undefined} */
	let angelOpen = $state();
	/** Pinned, the angel's switches keep it watching with its node closed or put away. */
	const angelBehind = $derived(!!angel && (bar.has('angel-on') || bar.has('angel-hush')) && (!shelf.out('apple-angel') || angelOpen === false));
	const NODES = $derived({ 'apple-guide-room': roomGuideNode, 'apple-pies': piesNode, 'apple-viewer': viewerNode, 'apple-angel': angelNode, 'apple-game': gameNode, 'apple-play': playNode, 'apple-disks': disksNode, 'apple-sound': soundNode, 'apple-dance': danceNode, 'apple-cpu': cpuNode, 'apple-mem': memNode, 'apple-io': ioNode, 'apple-engelbart': engelbartNode, 'apple-korz': korzNode, 'apple-tape': tapeNode, 'apple-snaps': snapsNode, 'apple-prefs': prefsNode, 'apple-about': aboutNode });
</script>

{#snippet prompts(compact = false)}
	<button
		class={{ on: apple.followPrompts }}
		aria-pressed={apple.followPrompts}
		aria-label="Follow the prompts"
		title="Follow the prompts: Applesoft, a running BASIC program, Integer BASIC, the Monitor and Forth's Ok. each set the dance's style and their own panel seed. Jiggle, paste or change the music at a prompt and it stays with that prompt. A game with its own seed starts with this off, so they leave its music alone."
		onclick={() => (apple.followPrompts = !apple.followPrompts)}>{compact ? '🧭' : apple.followPrompts ? '🧭 Following the prompts' : '🧭 Not following the prompts'}</button
	>
	{#if !compact && apple.promptMusicKept}
		<button title="Give every prompt back its own music, forgetting what was set at each" onclick={() => apple.forgetPromptMusic()}>↺ Prompts' own music</button>
	{/if}
{/snippet}

{#snippet volume(compact = false)}
	<label class="volume" title="The speaker's volume, {Math.round(apple.speakerVolume * 100)}%. Faster than 4x it is turned down further, and off past 8x.">
		{compact ? '🔉' : 'Volume'}
		<input
			class={{ short: compact }}
			type="range"
			min="0"
			max="1"
			step="0.05"
			aria-label="The speaker's volume"
			value={apple.speakerVolume}
			oninput={(e) => (apple.speakerVolume = Number(e.currentTarget.value))}
		/>
		{#if !compact}<span class="num">{Math.round(apple.speakerVolume * 100)}%</span>{/if}
	</label>
{/snippet}

{#snippet tape(compact = false)}
	<button
		class={{ on: apple.hearTape }}
		aria-pressed={apple.hearTape}
		aria-label="Hear the tape"
		title="Hear the cassette output ($C020, what SAVE writes) mixed with the speaker, as a tape recorder's monitor plays it"
		onclick={() => ((apple.hearTape = !apple.hearTape), apple.listen())}>📼{compact ? '' : apple.hearTape ? ' Hearing the tape' : ' Hear the tape'}</button
	>
{/snippet}

{#snippet engineMenu(compact = false)}
	{#if apple.id !== 'microm8'}
		<label title={MACHINES.find((m) => m.id === apple.machine)?.title}>
			{compact ? '' : 'Apple'}
			<select aria-label="Which Apple" value={apple.machine} onchange={(e) => apple.chooseMachine(e.currentTarget.value)}>
				{#each MACHINES as m (m.id)}
					<option value={m.id} title={m.title}>{m.label}</option>
				{/each}
			</select>
		</label>
	{/if}
	<label title={ENGINES.find((e) => e.id === apple.id)?.title}>
		{compact ? '' : 'Emulator'}
		<select aria-label="Emulator" value={apple.id} onchange={(e) => apple.choose(e.currentTarget.value)}>
			{#each ENGINES as e (e.id)}
				<option value={e.id} title={e.title}>{e.label}</option>
			{/each}
		</select>
	</label>
{/snippet}

{#snippet promptsHome()}
	<Pinnable {bar} id="prompts" />
{/snippet}

<!-- The panels this outline offers the toolbar, as they are at home and there. -->
{#snippet regsPanel(compact = false)}
	{#if !running || !s}
		<p class="off">The Apple is not running yet.</p>
	{:else}
		<dl>
			<dt>registers</dt>
			<dd class="regs">
				<span title="Program counter">PC <b>${hex(s.pc, 4)}</b></span>
				<span title="Accumulator">A <b>${hex(s.a, 2)}</b></span>
				<span title="X index">X <b>${hex(s.x, 2)}</b></span>
				<span title="Y index">Y <b>${hex(s.y, 2)}</b></span>
				<span title="Stack pointer, in page 1">S <b>${hex(s.sp, 2)}</b></span>
				<span title="Processor status">P <b>${hex(s.p, 2)}</b></span>
			</dd>
			<dt>flags</dt>
			<dd class="lamps">
				{#each FLAGS as [letter, name], i (i)}
					<span class={['lamp', { lit: !!(s.p & (0x80 >> i)) }]} title={name}>{letter}</span>
				{/each}
			</dd>
			<dt>cycles</dt>
			<dd><b>{s.cycles.toLocaleString('en-US')}</b>, {(s.cycles / APPLE_HZ).toFixed(1)} s of Apple time</dd>
			<dt>speed</dt>
			<dd>
				<b>{apple.mhz.toFixed(2)} MHz</b>, {(apple.mhz / (APPLE_HZ / 1e6)).toFixed(1)}× an Apple
				{#if apple.pace}· {apple.pace} picture{apple.pace === 1 ? '' : 's'} a game second{/if}
			</dd>
			<dt>engine</dt>
			<dd>{engine}</dd>
		</dl>
	{/if}
{/snippet}

{#snippet bitsPanel(compact = false)}
	{#if apple.panel?.length}
	<div class="panel-bits">
		{#each apple.panel as byte, i (i)}
			{@const addr = 0xc041 + i}
			<span class="byte" title="${hex(addr, 4)}: PEEK({addr - 65536}), POKE {addr - 65536},n">
				<span class="addr">{hex(addr, 4)}</span>
				{#each BITS as b (b)}
					<button
						type="button"
						class={['lamp', 'bit', { lit: !!(byte & (1 << b)) }]}
						aria-pressed={!!(byte & (1 << b))}
						aria-label="${hex(addr, 4)} bit {b}"
						onpointerdown={(e) => e.preventDefault()}
						onclick={() => apple.flip(i * 8 + b)}>{b}</button
					>
				{/each}
				<b>{hex(byte, 2)}</b>
			</span>
		{/each}
	</div>
	{/if}
{/snippet}

{#snippet ioPanel(compact = false)}
	{#if !running || !s}
		<p class="off">The Apple is not running yet.</p>
	{:else}
		<dl>
			<dt>video</dt>
			<dd>
				{#if switches}
					<span class="lamps">
						<span class={['lamp', 'word', { lit: switches.graphics }]} title="$C050 graphics, $C051 text">{switches.graphics ? 'GRAPHICS' : 'TEXT'}</span>
						<span class={['lamp', 'word', { lit: switches.mixed }]} title="$C053 mixed: four lines of text under the graphics; $C052 full screen">{switches.mixed ? 'MIXED' : 'FULL'}</span>
						<span class={['lamp', 'word', { lit: switches.page2 }]} title="$C055 page 2, $C054 page 1">{switches.page2 ? 'PAGE 2' : 'PAGE 1'}</span>
						<span class={['lamp', 'word', { lit: switches.hires }]} title="$C057 hi-res, $C056 lo-res">{switches.hires ? 'HI-RES' : 'LO-RES'}</span>
					</span>
				{/if}
				<span class="shows" title="What the screen shows">{s.modes.join(' ')}</span>
			</dd>
			<dt>annunciators</dt>
			<dd class="lamps">
				{#each [0, 1, 2, 3] as n (n)}
					<span class={['lamp', { lit: !!(apple.annunciators & (1 << n)) }]} title="AN{n}: $C0{hex(0x58 + 2 * n, 2)} off, $C0{hex(0x59 + 2 * n, 2)} on">AN{n}</span>
				{/each}
			</dd>
			<dt>drives</dt>
			<dd class="drives">
				{#each apple.drives as name, d (d)}
					<span title={name || 'empty'}>{d + 1}: {name ? labelOf(name) : 'empty'}</span>
				{/each}
			</dd>
			<dt>game port</dt>
			<dd>{apple.gamepad ? `gamepad: ${apple.gamepad}` : apple.mouseStick ? 'joystick: the pointer' : 'nothing plugged in'}</dd>
		</dl>
	{/if}
{/snippet}

{#snippet placesButton(/** @type {boolean} */ compact)}
	<PlacesPie {compact} {shelf} />
{/snippet}

{#snippet roomGuideNode()}
	<Outline id="apple-guide-room" move={moveNode} href={guidePage('packages/cabinet/guides/machine-room.md')} title="Guide: the Machine Room" hint="How these pages work: the outline, Places, the pies, the toolbar">
		<GuideDoc at="packages/cabinet/guides/machine-room.md" />
	</Outline>
{/snippet}

{#snippet viewerNode()}
	<WebPanel id="apple-viewer" move={moveNode} />
{/snippet}

{#snippet angelNode()}
	{#if angel}
		<Outline id="apple-angel" move={moveNode} title="Screen angel: what the game wants" hint="The screen angel watches the screen, says what the game is asking for, and does the moves for you" opened bind:open={angelOpen}>
			{@render angel(false)}
		</Outline>
	{/if}
{/snippet}

{#snippet gamePanel()}{#if gameAbout}<GameAbout about={gameAbout} />{/if}{/snippet}

{#snippet gameNode()}
	{#if gameAbout}
		<Outline id="apple-game" move={moveNode} title={gameAbout.title} hint="Its history, where it came from, and songs about it; each link opens in the viewer" opened pin={{ bar, id: `about-${gameAbout.id}` }}>
			{@render bar.controls.get(`about-${gameAbout.id}`)?.render(false)}
		</Outline>
	{/if}
{/snippet}

{#snippet playNode()}
	{#if play}
		<Outline id="apple-play" move={moveNode} title={playTitle} hint="What the game is played with: its starts, its moves and its characters" opened>
			{@render play()}
		</Outline>
	{/if}
{/snippet}

{#snippet disksNode()}
	<Outline id="apple-disks" move={moveNode} title="Disks: the two drives and the hard disk" hint="What is in each drive; put in another disk or a file, or save one as the Apple has written it" summary={disksSummary} opened={!play}>
		{#if appDisks}{@render appDisks()}{/if}
		{#if disks}{@render disks()}{/if}
	</Outline>
{/snippet}

{#snippet soundNode()}
	<Outline id="apple-sound" move={moveNode} title="Sound: the speaker and the cassette" hint="The Apple's own sound, apart from the dance" summary={soundSummary}>
		<div class="row">
			<Pinnable {bar} id="mute" />
			<Pinnable {bar} id="volume" />
		</div>
		{#if apple.korz}
			<div class="row"><Pinnable {bar} id="tape" /></div>
			<p class="off">
				Cassette in ($C060) has its wire on the board. Recording to and playing from the microphone, the speaker and audio files, in step with Apple time, is still to come.
			</p>
		{:else}
			<p class="off">microM8's cassette port is not wired to the page; pick a Korz level under Korz to hear the tape.</p>
		{/if}
	</Outline>
{/snippet}

{#snippet danceNode(away = false)}
	{#if apple.dance}
		<DancePanel
			{away}
			id="apple"
			move={moveNode}
			dance={apple.dance}
			twist={!!apple.panel}
			jiggle={apple.panel ? () => apple.flip(Math.floor(Math.random() * 120)) : undefined}
			seed={apple.panel ? panelSeed : undefined}
			extra={apple.panel ? promptsHome : undefined}
			speech="angel-speak"
		/>
	{/if}
{/snippet}

{#snippet cpuNode()}
	<Outline id="apple-cpu" move={moveNode} title="CPU: the 6502" hint="The 6502: running it, its registers and flags, the panel's bits, the cycles it has run, and how fast it is going" summary={cpuSummary}>
		<div class="row">
			{#each ['reboot', 'reset', 'pause', 'step', 'speed', 'readout'] as id (id)}<Pinnable {bar} {id} />{/each}
		</div>
		<Outline id="apple-regs" title="Registers" hint="The 6502's registers and flags, the cycles it has run, and how fast" opened pin={{ bar, id: 'cpu-regs' }}>
			{@render regsPanel(false)}
		</Outline>
		{#if apple.panel?.length}
			<Outline
				id="apple-panel"
				title="Panel $C041–$C04F"
				hint="A panel no Apple had: 120 bits that the program sets with STA or POKE and reads with LDA or PEEK, and that a click here flips. The dance hears them as the PDP-7 hears its switches."
				summary={panelSeedText(apple.panel).toUpperCase()}
				pin={{ bar, id: 'panel-bits' }}
			>
				{@render bitsPanel(false)}
			</Outline>
		{/if}
	</Outline>
{/snippet}

{#snippet memNode()}
	<Outline id="apple-mem" move={moveNode} title="Memory" hint="Memory as the PDP-7's panel shows core: hex, the 6502 code disassembled, and the trace of instructions run" summary={memSummary} resize>
		{#if apple.korz && running}
			<AppleMemory korz={apple.korz} at={memAt} />
		{:else if !apple.korz}
			<p class="off">microM8 keeps its memory inside its Go core; pick a Korz level in the menu to see it.</p>
		{:else}
			<p class="off">The Apple is not running yet.</p>
		{/if}
	</Outline>
{/snippet}

{#snippet ioNode()}
	<Outline id="apple-io" move={moveNode} title="Inputs and Outputs" hint="The keyboard's Caps Lock, the joystick, the video soft switches, the annunciators, the drives and the game port" summary={ioSummary} pin={{ bar, id: 'io-lamps' }}>
		<div class="row">
			<Pinnable {bar} id="caps" />
			<Pinnable {bar} id="joystick" />
			<Pinnable {bar} id="copy-screen" />
		</div>
		{@render ioPanel(false)}
	</Outline>
{/snippet}

{#snippet engelbartNode()}
	<Outline id="apple-engelbart" icon="🖱️" move={moveNode} title="Engelbart Mouse and Keyset" hint="Engelbart's mouse and five-key chord keyset, in 3D and working, plugged into this machine"><EngelbartPanel port={keysetPort} /></Outline>
{/snippet}

{#snippet korzNode()}
	<Outline id="apple-korz" move={moveNode} title="Korz: the emulator, the 6502's sea and the compiled code" hint="Which emulator runs the Apple, which slots answer the instruction at the PC, and the Korz structures: the 6502's sea, its slots, and the JavaScript the compiler made from the Apple's code. Read-only." summary={engine}>
		<div class="row"><Pinnable {bar} id="engine" /></div>
		<Outline id="apple-slots" title="Slots" hint="Which slots of the 6502's sea answer the instruction at the PC, the ones ruled out and why, what the compiler has built, and every slot by selector">
			<KorzSlots
				view={() => apple.korzSlots()}
				onOpen={openMemAt}
				none={apple.id === 'microm8' ? 'microM8 is not built on Korz; pick a Korz level in the menu above.' : 'The switch-statement 6502 has no slots; pick a Korz level in the menu above.'}
			/>
		</Outline>
		<Outline id="apple-korz-browser" title="Korz Browser" hint="Browse the 6502's sea, its slots, the compiled blocks and the JavaScript the resolver and the compiler generated. Read-only." opened>
			<KorzBrowser
				roots={() => apple.korzRoots()}
				follow={() => apple.korzFollow()}
				onOpen={openMemAt}
				machine="apple2"
				dumpInfo={() => ({ engine: apple.id, label: engine })}
				snapshot={apple.korz ? () => apple.snapshot() : null}
			/>
		</Outline>
	</Outline>
{/snippet}

{#snippet aboutNode(away = false)}
	<AboutPanel {away} {bar} machine="apple" move={moveNode} />
{/snippet}

{#snippet piesNode()}
	<PieGuide machine="apple" move={moveNode} />
{/snippet}

{#snippet tapeNode()}
	{@const reel = apple.korz?.tape}
	<Outline
		id="apple-tape"
		icon="📼"
		move={moveNode}
		title="Record and replay"
		hint="Record what you do to the machine and this page, and play it back"
		summary={!reel ? 'not on microM8' : reel.mode === 'recording' ? 'recording' : reel.mode === 'playing' ? 'replaying' : ''}
	>
		{#if reel}
			<TapePanel tape={reel} cartridge="apple2plus" entry={apple.appEntry} name="{apple.drives[0] ? labelOf(apple.drives[0]) : 'Apple ]['} recording" live={running} />
			<p class="off">The keyboard, Reset, the panel's switches and the disks you put in are recorded. A reboot, or another emulator level, ends the recording and keeps it.</p>
		{:else}
			<p class="off">microM8 has no snapshots to record from. Pick a Korz level in the emulator menu.</p>
		{/if}
	</Outline>
{/snippet}

{#snippet snapsNode()}
	<Outline
		id="apple-snaps"
		move={moveNode}
		title="Snapshots"
		hint="Save the Apple as it is now, its memory, switches, cards and the disks as written, and come back to it later: load, rename, replace, delete, download, upload"
		summary={apple.korz ? 'of the Apple ][+' : 'not on microM8'}
	>
		{#if apple.korz}
			<SnapshotsPanel
				cartridge="apple2plus"
				label="the Apple ][+"
				suggest={apple.drives[0] ? labelOf(apple.drives[0]) : ''}
				entry={apple.appEntry}
				live={running}
				take={async () => apple.snapshot()}
				put={(files) => apple.restore(files)}
				picture={async () => {
					const png = await apple.picturePng();
					return png ? ['PICTURE.png', png] : null;
				}}
				unit="cycles"
			/>
			<p class="off">
				Every Apple page shares these. A snapshot is the 6502, the 64K of memory, the soft switches and panel, the language card, the Videx and both drives with their disks as the
				Apple has written them, so loading one puts its own disks back in. It loads on whichever Korz level is in the emulator menu; changing the level carries the Apple across the
				same way.
			</p>
		{:else}
			<p class="off">microM8 is not built on Korz and keeps its machine to itself; pick a Korz level in the emulator menu for snapshots.</p>
		{/if}
	</Outline>
{/snippet}

{#snippet prefsNode()}
	<Outline id="apple-prefs" move={moveNode} title="Machine Room Preferences" hint="Back to how this page first came: the toolbar, or everything the page keeps in this browser">
		<PagePrefs {bar} keys={PREF_KEYS} kept="your saved music seeds" pies="apple-pies" />
		<EasterEggs />
	</Outline>
{/snippet}

<PlacesPie button={false} side={true} {shelf} />
<section class="panels" aria-label="The Apple's outline">
	{#if shelf.has('apple-dance') && !shelf.out('apple-dance')}{@render danceNode(true)}{/if}
	{#if shelf.has('apple-about') && !shelf.out('apple-about')}{@render aboutNode(true)}{/if}
	{#if angelBehind}{@render angel?.(true)}{/if}
	{#each order.filter((k) => shelf.out(k)) as key (key)}
		{@render NODES[key]?.()}
	{/each}
	<ShelfNote {shelf} />
</section>


<style>
	.panels {
		display: flex;
		flex-direction: column;
		margin-top: 0.6rem;
		font: 0.8rem ui-monospace, monospace;
		border-bottom: 1px solid color-mix(in srgb, currentColor 18%, transparent);
	}
	button.on {
		background: #cfc;
		color: #000;
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.35rem;
		margin: 0.2rem 0;
	}
	.volume {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
	}
	.short {
		width: 4.5rem;
	}
	.num {
		min-width: 4ch;
		font-variant-numeric: tabular-nums;
	}
	.off {
		margin: 0;
		opacity: 0.7;
	}
	dl {
		display: grid;
		grid-template-columns: max-content 1fr;
		gap: 0.25rem 1rem;
		align-items: baseline;
		margin: 0;
	}
	dt {
		opacity: 0.65;
	}
	dd {
		margin: 0;
		min-width: 0;
		font-variant-numeric: tabular-nums;
	}
	dd b {
		font-weight: 600;
	}
	.regs,
	.drives {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem 1.4ch;
	}
	.lamps {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 3px;
	}
	.lamp {
		min-width: 1.4em;
		padding: 0 0.25em;
		text-align: center;
		border-radius: 3px;
		background: #333;
		color: #999;
	}
	.panel-bits {
		display: flex;
		flex-wrap: wrap;
		gap: 0.2rem 1.6ch;
	}
	.byte {
		display: inline-flex;
		align-items: center;
		gap: 2px;
	}
	.byte .addr {
		opacity: 0.65;
		margin-right: 0.4ch;
	}
	.byte b {
		margin-left: 0.4ch;
	}
	.lamp.bit {
		font: inherit;
		min-width: 1.5em;
		border: 0;
		cursor: pointer;
	}
	.lamp.word {
		min-width: 9ch;
	}
	.lamp.lit {
		background: #f80;
		color: #000;
	}
	.shows {
		margin-left: 1ch;
		opacity: 0.75;
	}
</style>
