<script>
	// The IBM PC AT in the Machine Room (apps/ties/PCJS.md): PCjs, Jeff Parsons's IBM PC emulator in
	// JavaScript (https://www.pcjs.org/, MIT license), as he released it (static/pcjs/), booting a
	// hard disk built from a folder with his own tools (packages/cabinet/scripts/pc-disks.sh).
	//
	// It runs in a frame of this page's own (srcdoc), so PCjs's globals, its key handlers and its
	// sizing stay in the frame. The frame's document is the machine's HTML written directly
	// (pcjs-machine.js), the way PCjs's XSLT would have written it, so no XML or XSLT is used.
	import { setContext, untrack } from 'svelte';
	import AboutPanel from '$lib/AboutPanel.svelte';
	import GuideDoc from '$lib/GuideDoc.svelte';
	import { guidePage } from '$lib/repo-docs.js';
	import MachineToolbar from '$lib/MachineToolbar.svelte';
	import Outline from '$lib/Outline.svelte';
	import { OutlineOrder } from '$lib/outline-order.svelte.js';
	import PagePrefs from '$lib/PagePrefs.svelte';
	import { keepsForReset } from '$lib/page-reset.svelte.js';
	import PieGuide from '$lib/PieGuide.svelte';
	import PlacesPie from '$lib/PlacesPie.svelte';
	import ShelfNote from '$lib/ShelfNote.svelte';
	import WebPanel from '$lib/WebPanel.svelte';
	import { stackFor } from '$lib/input-stack.js';
	import { pageArrangement } from '$lib/page-state.svelte.js';
	import { Shelf } from '$lib/shelf.svelte.js';
	import { toolbar } from '$lib/toolbar.svelte.js';
	import { webPanel } from '$lib/web-panel.svelte.js';
	import { machineDocument } from '$lib/pcjs-machine.js';
	import { numberOf, readSimCityPassed, readSimCityQuestion, typeInto } from '$lib/pcjs-angel.js';

	/** @type {{ entry?: { id?: string, runs?: { machine?: string, disk?: string } } }} */
	let { entry } = $props();

	/**
	 * The hard disks this machine boots, each built by pc-disks.sh from a folder of the HyperTIES
	 * corpus (github.com/SimHacker/Hyperties) and served from /packs/pc/disks/ID.json.
	 * `driveType` is the disk's geometry in the AT's drive table (1 unless it says).
	 * `floppy` names a diskette in /packs/pc/floppies/ for drive B:.
	 * `speaker: false` starts it with the PC speaker off, for a program PCjs's speaker plays badly.
	 * @typedef {{ id: string, title: string, year: number, about: string, by: string, driveType?: number, floppy?: string, speaker?: boolean }} Disk
	 * @type {Disk[]}
	 */
	const DISKS = [
		{
			id: 'simcity-dos',
			title: 'SimCity for DOS 1.07',
			year: 1990,
			about: "Maxis's SimCity for the IBM PC, Tandy and compatibles, version 1.07, in EGA color, with the mouse: Will Wright's city simulator as PC owners first played it. From the Internet Archive's copy of the original disk.",
			by: 'Will Wright and Maxis',
			// Its IBM sound flips the speaker bit at audio rates, which PCjs plays as a screech (PCJS.md).
			speaker: false
		},
		{
			id: 'dev-kit',
			title: 'The PC development kit',
			year: 1988,
			about: 'Turbo Pascal 3.02A, Microsoft MASM 2.04 and CodeView, QuickBASIC 2.01, IBM LOGO, Norton Utilities 4.50, DESQview 1.02 and SideKick, from PCjs\'s library of period disks, on a 20 MB disk. Each is on the PATH: type its name at C:\\>.',
			by: 'Borland, Microsoft, IBM, Peter Norton, Quarterdeck; disks from PCjs',
			driveType: 13
		},
		{
			id: 'hypertext-on-hypertext',
			title: 'Hypertext on Hypertext',
			year: 1988,
			about: "ACM's hypertext edition of the July 1988 Communications of the ACM hypertext issue: its articles as 307 linked HyperTIES articles, with Cognetics' 1988 browser. Arrows choose a link, Enter follows it.",
			by: 'ACM Press, with the University of Maryland HCIL and Cognetics Corporation'
		},
		{
			id: 'hyperties-3-0-tour',
			title: 'HyperTIES 3.0: Adventures in Hypermedia',
			year: 1990,
			about: "Cognetics' sneak preview of HyperTIES 3.0, on VGA: pictures, styled pages and hypertext, with the keyboard's arrows and Enter.",
			by: 'Cognetics Corporation, from the University of Maryland HCIL'
		}
	];

	let current = $state(untrack(() => entry?.runs?.disk ?? DISKS[0].id));
	const disk = $derived(DISKS.find((d) => d.id === current) ?? DISKS[0]);

	/** SimCity's Red Sheet, for its copy protection question: loaded when its disk is the one running. */
	/** @type {{ page: number, row: number, col: number, city: string, population: number }[] | null} */
	let redSheet = $state(null);
	/** For each number 1 to 12, its quarters drawn black: top left, top right, bottom left, bottom right. @type {number[][]} */
	let redGlyphs = $state([]);
	$effect(() => {
		if (current !== 'simcity-dos' || redSheet) return;
		fetch('/pcjs/simcity-red-sheet.json')
			.then((r) => r.json())
			.then((d) => ((redSheet = d.cities), (redGlyphs = d.glyphs?.black ?? [])))
			.catch(() => {});
	});

	/**
	 * SimCity's screen angel (pcjs-angel.js): it watches the screen for the copy protection question,
	 * reads its page, row and column, finds the city on the Red Sheet and types the answer, showing
	 * and saying what it does, as LCP's angel puts in the next floppy. On unless turned off here.
	 */
	const ANGEL = 'pcjs-angel';
	const ANGEL_SPEAK = 'pcjs-angel-speech';
	let angelOn = $state(globalThis.localStorage?.getItem(ANGEL) !== 'off');
	let angelSpeaks = $state(globalThis.localStorage?.getItem(ANGEL_SPEAK) !== 'off');
	let angelSays = $state('');
	/** The city the angel last answered for, so it answers each question once. @type {{ page: number, row: number, col: number, city: string, population: number } | null} */
	let answered = $state(null);
	/** @param {boolean} on */
	function setAngel(on) {
		angelOn = on;
		globalThis.localStorage?.setItem(ANGEL, on ? 'on' : 'off');
		if (!on) angelSays = '';
	}
	/** @param {boolean} on */
	function setAngelSpeaks(on) {
		angelSpeaks = on;
		globalThis.localStorage?.setItem(ANGEL_SPEAK, on ? 'on' : 'off');
		if (!on) globalThis.speechSynthesis?.cancel();
	}
	/** @param {string} text */
	function angelSay(text) {
		angelSays = text;
		if (!angelSpeaks || !globalThis.speechSynthesis) return;
		speechSynthesis.cancel();
		speechSynthesis.speak(new SpeechSynthesisUtterance(text));
	}
	$effect(() => {
		if (current !== 'simcity-dos' || !angelOn || !redSheet || !frame) return;
		const win = /** @type {Window} */ (frame.contentWindow);
		const sheet = redSheet;
		const glyphs = redGlyphs;
		let busy = false;
		let away = 0;
		let asked = '';
		const look = async () => {
			if (busy) return;
			const canvas = win?.document?.querySelector('canvas');
			if (!canvas) return;
			const q = readSimCityQuestion(canvas);
			if (!q) {
				// Gone for a few looks: the next question is a new one.
				if (asked && ++away > 2) asked = '';
				return;
			}
			away = 0;
			const [page, row, col] = q.marks.map((m) => numberOf(m, glyphs));
			const key = `${q.asks}:${page}.${row}.${col}`;
			if (key === asked) return;
			asked = key;
			const city = sheet.find((c) => c.page === page && c.row === row && c.col === col);
			if (!city) {
				angelSay("SimCity is asking its Red Sheet question, but I can't read its page, row and column. The Red Sheet is below, to answer it yourself.");
				return;
			}
			busy = true;
			answered = city;
			const answer = q.asks === 'name' ? city.city : String(city.population);
			angelSay(`SimCity asks for the ${q.asks === 'name' ? 'name' : 'population'} of the city on page ${page}, row ${row}, column ${col} of its Red Sheet: ${q.asks === 'name' ? city.city : `${city.city}, ${city.population.toLocaleString()}`}. Typing it in.`);
			try {
				await new Promise((r) => setTimeout(r, 1200));
				await typeInto(win, answer + '\r');
				// SimCity says "Congratulations, you passed." over a Continue button: the angel presses it.
				for (let t = 0; t < 20; t++) {
					await new Promise((r) => setTimeout(r, 500));
					if (!readSimCityPassed(canvas)) continue;
					angelSay(`It passed: ${city.city} it was. Pressing Continue.`);
					await new Promise((r) => setTimeout(r, 800));
					await typeInto(win, '\r');
					break;
				}
			} finally {
				busy = false;
			}
		};
		const timer = setInterval(look, 1000);
		return () => clearInterval(timer);
	});

	/** The mouse: PCjs's serial mouse, moved by the browser's own motion while the pointer is locked. */
	const LOCK = 'pcjs-pointer-lock';
	let lock = $state(globalThis.localStorage?.getItem(LOCK) !== 'off');

	/** @type {HTMLIFrameElement | null} */
	let frame = $state(null);
	/**
	 * A private disk, as the SPARCstation's are: `private=<code>` in the address, or a code kept in
	 * this browser from the Disks panel, mounts /packs/pc/private/<code>/disk.json as D:. The code is
	 * its only secret: the server lists no directories. Its disks are AT drive type 3 (30 MB).
	 */
	const PRIVATE_CODE = /^[a-z0-9]{16,64}$/;
	const PRIVATE_KEY = 'pcjs-private-disk';
	const privateCode = () => {
		const asked = new URLSearchParams(location.search).get('private') ?? new URLSearchParams(location.hash.slice(1)).get('private');
		let kept = '';
		try {
			kept = globalThis.localStorage?.getItem(PRIVATE_KEY) ?? '';
		} catch {}
		const code = (asked ?? kept).trim().toLowerCase();
		return PRIVATE_CODE.test(code) ? code : '';
	};
	let privateField = $state('');
	const privateHad = !!untrack(privateCode);
	/** Keep a private disk code in this browser, or forget it, and boot again. */
	function usePrivate() {
		const code = privateField.trim().toLowerCase();
		if (code && !PRIVATE_CODE.test(code)) return;
		try {
			if (code) localStorage.setItem(PRIVATE_KEY, code);
			else localStorage.removeItem(PRIVATE_KEY);
		} catch {}
		privateField = '';
		boot();
	}

	/**
	 * The PC speaker: on or off for each disk, kept in this browser; a disk's own default otherwise.
	 * Switching it suspends or resumes the frame's audio, with no reboot.
	 */
	const SPEAKER = (/** @type {string} */ d) => `pcjs-speaker-${d}`;
	const speakerFor = (/** @type {Disk} */ d) => {
		const kept = globalThis.localStorage?.getItem(SPEAKER(d.id));
		return kept ? kept === 'on' : d.speaker !== false;
	};
	let speaker = $state(true);
	/** @param {boolean} on */
	function setSpeaker(on) {
		speaker = on;
		globalThis.localStorage?.setItem(SPEAKER(disk.id), on ? 'on' : 'off');
		const w = /** @type {any} */ (frame?.contentWindow);
		if (!w) return;
		w.__pcMuted = !on;
		for (const c of w.__pcAudio ?? []) on ? c.resume() : c.suspend();
	}

	/** A new document each time a disk boots, so each boots a fresh machine. */
	let program = $state('');
	let generation = 0;
	function boot() {
		speaker = speakerFor(disk);
		program = machineDocument({ disk: `/packs/pc/disks/${disk.id}.json`, name: disk.title, driveType: disk.driveType, floppy: disk.floppy && `/packs/pc/floppies/${disk.floppy}.json`, disk2: privateCode() && `/packs/pc/private/${privateCode()}/disk.json`, muted: !speaker, lock }) + `<!-- ${++generation} -->`;
	}
	$effect(() => {
		void current;
		untrack(boot);
	});

	/** @param {string} id */
	function open(id) {
		current = id;
	}
	/** @param {boolean} on */
	function setLock(on) {
		lock = on;
		globalThis.localStorage?.setItem(LOCK, on ? 'on' : 'off');
		boot();
	}
	/** Keys typed after a click on the screen go to the PC. */
	const focusScreen = () => frame?.contentWindow?.document.querySelector('textarea')?.focus();

	const id = 'pcjs';
	const bar = toolbar(id);
	const shelf = new Shelf(`shelf:${id}`);
	setContext('shelf', shelf);
	$effect(() => () => shelf.dispose());
	const outline = new OutlineOrder(`${id}-outline-order`, [`${id}-disks`, `${id}-redsheet`, `${id}-guide`, `${id}-input`, `${id}-jeff`, `${id}-hyperties`, `${id}-viewer`, `${id}-guide-room`, `${id}-pies`, `${id}-prefs`, `${id}-about`]);
	const plan = stackFor(`${id}-workstation`, undefined, [], []).options.places;
	$effect(() => {
		shelf.places = [
			{ id: `${id}-disks`, name: 'Disks', title: 'Disks this PC boots', hint: 'Every hard disk here, one click each, in this page', group: 'program', essential: true },
			...(current === 'simcity-dos' ? [{ id: `${id}-redsheet`, name: 'Red Sheet', title: "SimCity's Red Sheet", hint: 'The answers to its copy protection question: every city, by page, row and column', group: 'program', essential: true }] : []),
			{ id: `${id}-guide`, name: 'HyperTIES Guide', shortName: 'Guide', title: 'Guide: HyperTIES on the IBM PC', hint: 'How to read it, and the story of the blue link', group: 'program' },
			{ id: `${id}-input`, name: 'Mouse and speaker', title: 'The mouse and the speaker', hint: "How the browser's pointer reaches the PC, and the PC speaker", group: 'machine' },
			{ id: `${id}-jeff`, name: 'Jeff Parsons and PCjs', title: 'Jeff Parsons and PCjs', hint: 'Who made the emulator this PC runs on', group: 'program' },
			{ id: `${id}-hyperties`, name: 'HyperTIES', title: 'HyperTIES on the IBM PC', hint: 'What the disk holds and who made it', group: 'program' },
			{ id: `${id}-guide-room`, title: 'Guide: the Machine Room', hint: 'How these pages work: the outline, Places, the pies, the toolbar', group: 'guides' },
			{ id: `${id}-pies`, title: 'Pie menus', hint: 'How pie menus work, menus to try', group: 'guides' },
			{ id: `${id}-viewer`, title: 'The viewer', hint: 'Pages opened from links, beside the work', group: 'page', held: !!webPanel.view },
			{ id: `${id}-prefs`, title: 'Machine Room Preferences', hint: 'Back to how this page first came', group: 'page' },
			{ id: `${id}-about`, title: 'About Machine Room', hint: 'What the Machine Room is, and the people and projects it stands on', group: 'page' }
		];
		shelf.plan = plan?.on ? /** @type {import('$lib/shelf.svelte.js').ShelfPlan} */ (plan.params) : {};
	});
	$effect(() => {
		const off = [bar.offer('places', 'Places, as pie menus', placesButton, 'control', [`${id}-prefs`]), bar.offer('speaker', 'The PC speaker', speakerButton, 'control', [`${id}-input`])];
		return () => off.forEach((f) => f());
	});
	const NODES = { [`${id}-disks`]: disksNode, [`${id}-redsheet`]: redSheetNode, [`${id}-guide`]: guideNode, [`${id}-input`]: inputNode, [`${id}-jeff`]: jeffNode, [`${id}-hyperties`]: hypertiesNode, [`${id}-viewer`]: viewerNode, [`${id}-guide-room`]: roomGuideNode, [`${id}-pies`]: piesNode, [`${id}-prefs`]: prefsNode, [`${id}-about`]: aboutNode };
	pageArrangement(id, bar, shelf, outline);
	const PREF_KEYS = [new RegExp(`^shelf:${id}$`), new RegExp(`^toolbar-${id}$`), new RegExp(`^${id}-`), new RegExp(`^outline:${id}-`)];
	// What "Reset this machine" on the base pie forgets (page-reset.svelte.js).
	$effect(() => keepsForReset({ keys: PREF_KEYS }));
	const GUIDE = 'packages/cabinet/guides/hyperties-pc.md';
</script>

{#snippet speakerButton(/** @type {boolean} */ compact)}
	<button type="button" aria-pressed={speaker} title={speaker ? 'The PC speaker is on. Click to silence it' : 'The PC speaker is off. Click to hear it (some programs, SimCity among them, screech in PCjs)'} onclick={() => setSpeaker(!speaker)}>{speaker ? '🔊' : '🔇'}{compact ? '' : ' Speaker'}</button>
{/snippet}
{#snippet placesButton(/** @type {boolean} */ compact)}
	<PlacesPie {compact} {shelf} />
{/snippet}
{#snippet disksNode()}
	<Outline id="{id}-disks" opened move={outline.move} title="Disks this PC boots" hint="Every hard disk here, one click each, in this page">
		<ul class="disks">
			{#each DISKS as d (d.id)}
				<li class:on={d.id === current}>
					<button type="button" onclick={() => (d.id === current ? boot() : open(d.id))}>{d.title}</button>
					<span class="year">{d.year}</span>
					<span class="about">{d.about}</span>
				</li>
			{/each}
		</ul>
		<p class="note">Each boots IBM PC DOS 3.30 from its own hard disk, built from the program's files as they were found. Click the screen first, and the keys go to the PC.</p>
		<p class="private-disk">
			<input type="password" autocomplete="off" spellcheck="false" placeholder={privateHad ? 'a code is kept in this browser' : 'private disk code'} bind:value={privateField} aria-label="Private disk code" />
			<button type="button" onclick={usePrivate} title="With a code, the private disk it names is D: from now on in this browser; empty, forget it">{privateField ? 'Use this private disk' : privateHad ? 'Forget the private disk' : 'Use a private disk'}</button>
		</p>
	</Outline>
{/snippet}
{#snippet glyph(/** @type {number} */ n)}
	{@const q = redGlyphs[n - 1] ?? [0, 0, 0, 0]}
	<svg class="glyph" viewBox="0 0 2 2" width="18" height="18" role="img" aria-label="{n}"><rect width="2" height="2" fill="#fff" stroke="#888" stroke-width="0.16" />{#each [[0, 0], [1, 0], [0, 1], [1, 1]] as [x, y], i (i)}{#if q[i]}<rect {x} {y} width="1" height="1" fill="#000" />{/if}{/each}</svg>
{/snippet}
{#snippet redSheetNode()}
	<Outline id="{id}-redsheet" opened move={outline.move} title="SimCity's Red Sheet" hint="The answers to its copy protection question: every city, by page, row and column">
		<p class="note">
			Now and then SimCity asks for the NAME or the population of the city at a page, row and column of its Red Sheet, the dark red card in the box, printed so it couldn't be photocopied. A wrong answer brings disasters, earthquakes first. Find the city here, and type its name (its first four letters will do) or its population.
		</p>
		<p class="note">The question draws the page, row and column as little squares with black quarters. Each stands for a number:</p>
		<p class="glyphs">{#each Array.from({ length: 12 }, (_, i) => i + 1) as n (n)}<span>{@render glyph(n)} {n}</span>{/each}</p>
		<p class="note">The screen angel answers it for you: it watches the screen, reads the squares, finds the city below and types the answer, saying what it does.</p>
		<label class="check"><input type="checkbox" checked={angelOn} onchange={(e) => setAngel(e.currentTarget.checked)} /> The screen angel answers SimCity's question</label>
		<label class="check"><input type="checkbox" checked={angelSpeaks} disabled={!angelOn} onchange={(e) => setAngelSpeaks(e.currentTarget.checked)} /> It says what it does aloud</label>
		{#if redSheet}
			<table class="redsheet">
				<thead><tr><th>Page</th><th>Row</th><th>Column</th><th>City</th><th>Population</th></tr></thead>
				<tbody>
					{#each redSheet as c (`${c.page}.${c.row}.${c.col}`)}
						<tr class={{ answered: answered === c }}><td>{@render glyph(c.page)} {c.page}</td><td>{@render glyph(c.row)} {c.row}</td><td>{@render glyph(c.col)} {c.col}</td><td>{c.city}</td><td class="n">{c.population.toLocaleString()}</td></tr>
					{/each}
				</tbody>
			</table>
		{/if}
	</Outline>
{/snippet}
{#snippet guideNode()}
	<Outline id="{id}-guide" name="HyperTIES Guide" opened move={outline.move} href={guidePage(GUIDE)} title="Guide: HyperTIES on the IBM PC" hint="How to read it, and the story of the blue link">
		<GuideDoc at={GUIDE} />
	</Outline>
{/snippet}
{#snippet inputNode()}
	<Outline id="{id}-input" move={outline.move} title="The mouse and the speaker" hint="How the browser's pointer reaches the PC, and the PC speaker">
		<label class="check"><input type="checkbox" checked={lock} onchange={(e) => setLock(e.currentTarget.checked)} /> Lock the pointer when the screen is clicked</label>
		<label class="check"><input type="checkbox" checked={speaker} onchange={(e) => setSpeaker(e.currentTarget.checked)} /> The PC speaker, for {disk.title}</label>
		<p class="note">
			Some programs play sound by flipping the speaker on and off thousands of times a second; PCjs plays that as a high screech, not the sound a real speaker made, so SimCity starts with the speaker off. The PC has a Microsoft serial mouse on COM1, as PCjs emulates it, with Microsoft's MOUSE.COM 6.24 driver (1988). A serial mouse only says how far it moved, so the PC keeps its own idea of where the cursor is. With the pointer locked, the browser's motion goes straight to it, as a real mouse's did; press Escape to get the pointer back. Unlocked, the PC follows the pointer's motion over the screen but can drift from it. Changing this boots the disk again.
		</p>
	</Outline>
{/snippet}
{#snippet jeffNode()}
	<Outline id="{id}-jeff" move={outline.move} title="Jeff Parsons and PCjs" hint="Who made the emulator this PC runs on">
		<p class="note">
			PCjs is Jeff Parsons's emulator of the IBM PC, XT and AT and their compatibles, written in JavaScript since 2012: the 8088 through the 80386, the IBM displays from MDA to VGA, the floppy and hard disk controllers, the serial ports and the Microsoft mouse, with a debugger and a library of thousands of period disks. This page runs his PCx86 v2.32 as released, under the MIT license, and builds its disks with his own tools, pc.js and DiskImage.
		</p>
		<p class="note">
			<a href="https://www.pcjs.org/">pcjs.org</a> ·
			<a href="https://github.com/jeffpar/pcjs">PCjs on GitHub</a> ·
			<a href="https://www.pcjs.org/tools/pc/">pc.js</a> ·
			<a href="https://www.pcjs.org/tools/diskimage/">DiskImage</a> ·
			<a href="https://github.com/jeffpar/pcjs/blob/master/LICENSE.txt">MIT license</a>
		</p>
	</Outline>
{/snippet}
{#snippet hypertiesNode()}
	<Outline id="{id}-hyperties" move={outline.move} title="HyperTIES on the IBM PC" hint="What the disk holds and who made it">
		<p class="note">
			HyperTIES is the hypertext system of Ben Shneiderman's Human-Computer Interaction Lab at the University of Maryland, begun in 1983, whose highlighted links you select in the text itself. Cognetics Corporation, founded by Charles Kreitzberg, sold it for the IBM PC. This disk is Cognetics' sneak preview of HyperTIES 3.0 (1990), from the HyperTIES corpus Ben Shneiderman supplied; its files are unchanged.
		</p>
		<p class="note">
			The disk also holds IBM PC DOS 3.30 (1987) and Microsoft's mouse driver, MOUSE.COM 6.24 (1988), from PCjs's library.
		</p>
		<p class="note">
			<a href="https://github.com/SimHacker/Hyperties">The HyperTIES corpus</a> ·
			<a href="https://github.com/SimHacker/WillWrightShowForFood/tree/main/characters/ben-shneiderman">Ben Shneiderman</a> ·
			<a href="https://en.wikipedia.org/wiki/The_Interactive_Encyclopedia_System">HyperTIES on Wikipedia</a> ·
			<a href="https://en.wikipedia.org/wiki/Cognetics_Corporation">Cognetics Corporation</a>
		</p>
	</Outline>
{/snippet}
{#snippet roomGuideNode()}
	<Outline id="{id}-guide-room" move={outline.move} href={guidePage('packages/cabinet/guides/machine-room.md')} title="Guide: the Machine Room" hint="How these pages work">
		<GuideDoc at="packages/cabinet/guides/machine-room.md" />
	</Outline>
{/snippet}
{#snippet viewerNode()}
	<WebPanel id="{id}-viewer" move={outline.move} />
{/snippet}
{#snippet piesNode()}
	<PieGuide machine={id} move={outline.move} />
{/snippet}
{#snippet prefsNode()}
	<Outline id="{id}-prefs" move={outline.move} title="Machine Room Preferences" hint="Back to how this page first came">
		<PagePrefs {bar} keys={PREF_KEYS} pies="{id}-pies" />
	</Outline>
{/snippet}
{#snippet aboutNode(away = false)}
	<AboutPanel {away} {bar} machine={id} move={outline.move} />
{/snippet}

<p class="by">
	<a href="https://www.pcjs.org/">PCjs</a> by Jeff Parsons · IBM PC AT, VGA · {disk.title} ({disk.year})
</p>
{#if current === 'simcity-dos' && angelOn}
	<p class="angel" aria-live="polite">😇 {angelSays || "SimCity's screen angel is watching for its Red Sheet question, to answer it for you."}</p>
{/if}
<div class="screen">
	{#key program}
		{#if program}<iframe bind:this={frame} srcdoc={program} title="PCjs: IBM PC AT" allow="autoplay; fullscreen" onload={focusScreen}></iframe>{/if}
	{/key}
</div>
<MachineToolbar {bar} label="The IBM PC's toolbar">
	{#snippet lead()}<PlacesPie button={false} handle {shelf} />{/snippet}
</MachineToolbar>
<PlacesPie button={false} side={true} {shelf} />
<section class="panels" aria-label="The IBM PC's outline">
	{#if shelf.has(`${id}-about`) && !shelf.out(`${id}-about`)}{@render aboutNode(true)}{/if}
	{#each outline.order.filter((k) => shelf.out(k)) as key (key)}
		{@render NODES[key]?.()}
	{/each}
	<ShelfNote {shelf} />
</section>

<style>
	.by {
		margin: 0.2rem 0 0.4rem;
		font-size: 0.85rem;
	}
	.screen {
		aspect-ratio: 4 / 3;
		max-height: 85dvh;
		max-width: 100%;
		margin: 0 auto;
		background: #000;
	}
	iframe {
		display: block;
		width: 100%;
		height: 100%;
		border: 0;
	}
	.panels {
		display: flex;
		flex-direction: column;
		margin-top: 0.6rem;
	}
	.disks {
		margin: 0;
		padding-left: 0;
		list-style: none;
	}
	.disks li {
		margin: 0.15rem 0;
	}
	.disks li.on button {
		font-weight: bold;
	}
	.year {
		opacity: 0.7;
		margin-left: 0.3rem;
	}
	.about {
		margin-left: 0.4rem;
		opacity: 0.85;
	}
	.glyphs {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem 0.9rem;
		margin: 0.3rem 0;
	}
	.glyph {
		vertical-align: middle;
	}
	.redsheet {
		border-collapse: collapse;
		margin-top: 0.4rem;
		font-size: 0.85rem;
	}
	.redsheet th,
	.redsheet td {
		padding: 0.05rem 0.6rem 0.05rem 0;
		text-align: left;
	}
	.redsheet tr.answered {
		background: color-mix(in srgb, currentColor 15%, transparent);
		font-weight: bold;
	}
	.angel {
		margin: 0 0 0.4rem;
		font-size: 0.9rem;
	}
	.redsheet td.n {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	.check {
		display: block;
		margin: 0.2rem 0;
	}
	.note {
		margin: 0.4rem 0 0;
		font-size: 0.85rem;
	}
</style>
