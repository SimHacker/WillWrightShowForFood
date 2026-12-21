<script>
	/**
	 * Pie menus: how to use them, menus to try, and where the code, notes, papers and videos are.
	 * A node in the guides group of every machine page, reached from Places and from the "Try
	 * them" button in Machine Room Preferences. The demos are made of data only (@micropolis/pie's
	 * items, layouts, kinds and colour profiles), drawn by the same PieMenu as every other pie.
	 */
	import PieMenu from '@micropolis/pie/PieMenu.svelte';
	import { COLOR_PROFILES, dropdown, pie } from '@micropolis/pie';
	import Outline from './Outline.svelte';
	import { lockFor, pieProps, piePrefs } from './pie-prefs.svelte.js';

	/** @type {{ machine: string, move?: (id: string, to: string | number) => void }} */
	let { machine, move } = $props();

	/** The pie library as the page runs it: the commit this build of the Machine Room uses. */
	const PIE_COMMIT = 'e929fbf998ece03e117e93d7ec641e6296a62aa1';
	const core = (/** @type {string} */ path, tree = false) => `https://github.com/SimHacker/MicropolisCore/${tree ? 'tree' : 'blob'}/${PIE_COMMIT}/${path}`;

	// What the demos hold between openings.
	let grid = $state(true);
	let snap = $state(false);
	let size = $state('Medium');
	let profile = $state(/** @type {string} */ (piePrefs.colors ?? 'noir'));
	let said = $state('');

	const COMPASS = ['North', 'North-east', 'East', 'South-east', 'South', 'South-west', 'West', 'North-west'];

	/** The demos, made fresh each time one opens, so they show the state they hold. */
	function demo(/** @type {string} */ name) {
		switch (name) {
			case 'eight':
				return pie(
					{ count: 8, label: 'Eight directions', labels: { radius: 64 } },
					COMPASS.map((d) => ({ label: d, about: `The ${d.toLowerCase()} item. Moving toward it from the centre picks it, however far you go.` }))
				);
			case 'submenus': {
				const fruit = pie({ count: 4, label: 'Fruit' }, ['🍎 Apple', '🍐 Pear', '🍊 Orange', '🍋 Lemon'].map((label) => ({ label })));
				const tea = pie({ count: 4, label: 'Tea' }, ['Green', 'Black', 'Mint', 'Chai'].map((label) => ({ label })));
				const tinted = { ...COLOR_PROFILES.pastel };
				return {
					...pie({ count: 4, label: 'Lunch', note: 'Two of these open menus of their own, marked 🥧. The tea menu is tinted to match its item.' }, [
						{ label: 'Fruit', submenu: fruit, about: 'Opens a menu of fruit' },
						{ label: 'Bread', about: 'A command: chooses at once' },
						{ label: 'Tea', submenu: { ...tea, colors: tinted }, colors: { back: tinted.currentBack, text: tinted.text }, about: 'Opens a tinted menu of teas' },
						{ label: 'Soup', about: 'A command' }
					])
				};
			}
			case 'kinds':
				return pie({ count: 8, label: 'Settings', note: 'Checkboxes and radio buttons: choosing one changes it, and the menu shows the change the next time it opens.' }, [
					{ label: 'Grid', checked: grid, about: 'A checkbox' },
					{ label: 'Large', radio: 'size', checked: size === 'Large', about: 'One of three sizes' },
					{ label: 'Snap', checked: snap, about: 'A checkbox' },
					{ label: 'Medium', radio: 'size', checked: size === 'Medium', about: 'One of three sizes' },
					{ label: `Size: ${size}`, readout: true, about: 'Information: shows a value, chooses nothing. Letting go on it reads it aloud.' },
					{ label: 'Small', radio: 'size', checked: size === 'Small', about: 'One of three sizes' },
					{ label: 'About these', info: true, about: 'Square grey boxes are information, white rounded ones are choices.' },
					undefined
				]);
			case 'pulldown':
				return dropdown(
					[
						{ label: 'Cut', about: 'Take the selection out, to paste elsewhere' },
						{ label: 'Copy', about: 'Copy the selection' },
						{ label: 'Paste', about: 'Put back what was cut or copied' },
						{ label: 'Select all', about: 'Everything in the window' }
					],
					{ label: 'Edit' }
				);
			case 'four': {
				const L = (/** @type {string[]} */ words) => ({ list: words.map((label) => ({ label })) });
				return { ...pie({ count: 4, label: 'Four lists', labels: { radius: 36, justify: 'away' } }, [L(['Up 1', 'Up 2', 'Up 3']), L(['Right 1', 'Right 2']), L(['Down 1', 'Down 2', 'Down 3']), L(['Left 1', 'Left 2'])]), linear: true };
			}
			case 'away':
				return pie(
					{ count: 8, label: 'Lists away from the centre', labels: { radius: 60, justify: 'away' } },
					COMPASS.map((d) => ({ label: d, list: [1, 2, 3].map((n) => ({ label: `${d} ${n}` })) }))
				);
			case 'icons':
				return pie(
					{ count: 8, label: 'Icons in rows', labels: { radius: 60, justify: 'away', flow: 'away' } },
					['🔴', '🟠', '🟡', '🟢', '🔵', '🟣', '🟤', '⚫'].map((c) => ({ label: c, list: ['◻️', '◼️', '⬜'].map((label) => ({ label: `${c}${label}` })) }))
				);
			default:
				return pie({ count: 4, label: 'Longer labels' }, [
					{ label: 'A label\non two lines' },
					{ label: 'Three short\nlines for one\nlong item' },
					{ label: 'One line' },
					{ label: 'Break where\nit reads best' }
				]);
		}
	}

	const DEMOS = [
		['eight', 'Eight directions', 'Eight commands round the pointer, the most common pie'],
		['submenus', 'Menus in menus', 'Items that open more pies, one tinted to match the item that opens it'],
		['kinds', 'Checkboxes, radio buttons, information', 'Settings you can change from the menu, and information that reads aloud'],
		['pulldown', 'A pulldown menu', 'A linear menu drawn by the same code: only the items choose'],
		['four', 'Linear menus in four directions', 'Lists up, down, left and right of the pointer'],
		['away', 'Lists away from the centre', 'Each slice with a list, justified by its direction'],
		['icons', 'Icons in rows', 'Short items in rows running away from the centre'],
		['long', 'Longer labels', 'Labels broken into two or three lines']
	];

	/** @type {{ x: number, y: number, pressed: boolean, lock: boolean, name: string } | null} */
	let open = $state(null);
	const shown = $derived(open ? demo(open.name) : null);

	/** @param {PointerEvent} e @param {string} name */
	function press(e, name) {
		if (e.button !== 0) return;
		e.preventDefault();
		const r = /** @type {HTMLElement} */ (e.currentTarget).getBoundingClientRect();
		// A pulldown opens under its button, as a menu bar's do; a pie opens on it.
		open = { x: r.left + r.width / 2, y: name === 'pulldown' ? r.bottom : r.top + r.height / 2, pressed: true, lock: lockFor(e), name };
	}
	/** @param {KeyboardEvent} e @param {string} name */
	function key(e, name) {
		if (e.key !== 'Enter' && e.key !== ' ') return;
		e.preventDefault();
		const r = /** @type {HTMLElement} */ (e.currentTarget).getBoundingClientRect();
		open = { x: r.left + r.width / 2, y: name === 'pulldown' ? r.bottom : r.top + r.height / 2, pressed: false, lock: false, name };
	}

	/** @param {string} _id @param {import('@micropolis/pie').Item | undefined} item */
	function chose(_id, item) {
		open = null;
		if (!item) return (said = 'Nothing chosen.');
		if (item.radio) size = /** @type {string} */ (item.label);
		else if (item.label === 'Grid') grid = !grid;
		else if (item.label === 'Snap') snap = !snap;
		said = `Chosen: ${(item.label ?? '').replace(/\n/g, ' ')}.`;
	}
	/** @param {string} _id @param {import('@micropolis/pie').Item | undefined} item */
	function read(_id, item) {
		said = `Read aloud: ${item?.label ?? ''}${item?.about ? `. ${item.about}` : ''}`;
	}
</script>

<Outline id="{machine}-pies" icon="🥧" {move} title="Pie menus: how to use them, and menus to try" hint="How pie menus work, menus to try, and the code, notes, papers and videos behind them">
	<div class="guide">
		<h4>How to use them</h4>
		<p>
			A pie menu puts its items round the pointer, each in its own direction. Press where the menu opens, move toward the item you want, and let go. The direction is what counts, not
			the distance, so you can move as far as you like to be sure, and the items you use most are soon a flick of the wrist that you make without looking.
		</p>
		<ul>
			<li>Click instead of pressing and the menu stays up. Then click an item.</li>
			<li>Let go in the middle to choose nothing. In a menu opened from another one, the middle goes back.</li>
			<li>
				The menu's name is above it. Below it is what the item you point at does, or, while you point at nothing, what the menu is for. White rounded boxes are choices; square grey
				boxes are information. 🥧 at the end of an item means it opens another pie.
			</li>
			<li>
				From the keyboard: the arrow keys aim (two at once aim between them), Tab steps through the items, Enter chooses, Escape closes. On a numeric keypad, 8 is up and 5 is the
				middle.
			</li>
			<li>
				With a screen reader, each item is read as you reach it, with what kind of item it is. Letting go on information, or pressing Enter on it, reads all of it and leaves the
				menu up.
			</li>
			<li>Anything whose tooltip starts with 🥧 opens a pie. Right-click anywhere on the page for Places, the page's own pie.</li>
		</ul>
		<p>How they look and behave is under Machine Room Preferences, in Places.</p>

		<h4>Menus to try</h4>
		<p class="hint">Press a button and flick, or click it and pick. Colours for these menus:
			<select bind:value={profile} aria-label="Colours for the demo menus">
				{#each Object.keys(COLOR_PROFILES) as name (name)}<option value={name}>{name}</option>{/each}
			</select>
		</p>
		<div class="demos">
			{#each DEMOS as [name, label, about] (name)}
				<button type="button" title="🥧 {about}" onpointerdown={(e) => press(e, name)} onkeydown={(e) => key(e, name)}>{label}</button>
			{/each}
		</div>
		<p class="said" aria-live="polite">{said}</p>

		<h4>For developers, and the curious</h4>
		<ul>
			<li>
				<a href={core('packages/pie', true)} target="_blank" rel="noopener">@micropolis/pie</a>, the library these menus are made with (MIT licence): its
				<a href={core('packages/pie/README.md')} target="_blank" rel="noopener">README</a> describes its layers, what is built, and what is planned.
			</li>
			<li>
				Design notes: <a href={core('documentation/designs/gesture-space-and-pie-menus.md')} target="_blank" rel="noopener">gesture space</a>,
				<a href={core('documentation/designs/pie-menus-fitts-law.md')} target="_blank" rel="noopener">pie menus and Fitts' law</a>,
				<a href={core('documentation/designs/virtual-pointer-and-pie-cursors.md')} target="_blank" rel="noopener">the virtual pointer and pie cursors</a>,
				<a href={core('documentation/designs/color-and-font-pies.md')} target="_blank" rel="noopener">colour and font pies</a>,
				<a href={core('documentation/designs/link-disposition-pie.md')} target="_blank" rel="noopener">the link disposition pie</a>.
			</li>
			<li>
				Papers: Callahan, Hopkins, Weiser and Shneiderman,
				<a href="https://doi.org/10.1145/57167.57182" target="_blank" rel="noopener">"An Empirical Comparison of Pie vs. Linear Menus"</a>, CHI '88; Don Hopkins,
				<a href="https://donhopkins.medium.com/the-design-and-implementation-of-pie-menus-80db1e1b5293" target="_blank" rel="noopener">"The Design and Implementation of Pie Menus"</a>,
				Dr. Dobb's Journal, December 1991.
			</li>
			<li>
				Videos: <a href="https://www.youtube.com/watch?v=mOLS9I_tdKE" target="_blank" rel="noopener">"Just the Pie Menus from All the Widgets"</a>,
				<a href="https://www.youtube.com/watch?v=tMcmQk-q0k4" target="_blank" rel="noopener">NeWS tab windows</a>,
				<a href="https://www.youtube.com/watch?v=nnC8x9x3Xag" target="_blank" rel="noopener">ActiveX pie menus</a>,
				<a href="https://www.youtube.com/watch?v=-exdu4ETscs" target="_blank" rel="noopener">The Sims' pie menus</a>,
				<a href="https://www.youtube.com/watch?v=2KfeHNIXYUc" target="_blank" rel="noopener">MediaGraph</a>.
			</li>
			<li><a href="https://github.com/SimHacker/PieMenus" target="_blank" rel="noopener">Don's earlier pie menus</a>, for NeWS and other systems; <a href="https://en.wikipedia.org/wiki/Pie_menu" target="_blank" rel="noopener">Wikipedia</a>.</li>
		</ul>
	</div>
</Outline>

{#if open && shown}
	<PieMenu
		{...pieProps()}
		colors={COLOR_PROFILES[profile]}
		pie={shown}
		at={open}
		pressed={open.pressed}
		lock={open.lock}
		policy={{ showDelay: piePrefs.delay }}
		onchoose={chose}
		onread={read}
		oncancel={() => ((open = null), (said = 'Closed without choosing.'))}
	/>
{/if}

<style>
	.guide {
		max-width: 46rem;
		line-height: 1.45;
	}
	h4 {
		margin: 0.8rem 0 0.3rem;
	}
	ul {
		margin: 0.2rem 0 0.4rem;
		padding-left: 1.2rem;
	}
	.demos {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}
	.demos button {
		padding: 0.35rem 0.7rem;
	}
	.hint {
		opacity: 0.85;
	}
	.said {
		min-height: 1.4em;
		opacity: 0.85;
	}
</style>
