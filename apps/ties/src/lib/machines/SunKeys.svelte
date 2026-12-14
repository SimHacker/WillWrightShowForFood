<script module>
	/**
	 * One key: its cap, its Type 5 scan code, its width and height in quarters of a key, and what
	 * it does. A cap of null is a gap.
	 * @typedef {[string | null, number, number?, string?, number?]} Key
	 */

	const STOP = 'Stop (L1). It stays down until the next key: Stop, then A, is L1-A, the boot PROM’s ok prompt';
	const META = 'Meta, the diamond key. It stays down until the next key, for Emacs’s Meta';
	const HELD = 'It stays down until the next key';

	/** @type {Key[]} */
	const SHORT = [
		['Esc', 0x1d, 4, 'Escape, for vi and Emacs, with no pointer lock or full screen to end'],
		['Stop', 0x01, 4, STOP],
		['Again', 0x03, 4, 'Again (L2): the last thing again'],
		['Props', 0x19, 4, 'Props (L3): the properties of the window or tool under the pointer'],
		['Undo', 0x1a, 4, 'Undo (L4)'],
		['Front', 0x31, 4, 'Front (L5): the window under the pointer to the front, or to the back if it is in front'],
		['Copy', 0x33, 4, 'Copy (L6): the selection to the clipboard'],
		['Open', 0x48, 4, 'Open (L7): the window under the pointer to its icon, or the icon to its window'],
		['Paste', 0x49, 4, 'Paste (L8): the clipboard at the caret'],
		['Find', 0x5f, 4, 'Find (L9): the selection again, further on'],
		['Cut', 0x61, 4, 'Cut (L10): the selection to the clipboard, and out of the text'],
		['Help', 0x76, 4, 'Help: Open Look’s help for what is under the pointer'],
		['Compose', 0x43, 4, 'Compose: the next two keys make one character, as a and \' make á'],
		['◆', 0x78, 4, META]
	];

	/** The Type 5 (U.S.A.), by rows: the function keys, then the left block, the main block, the editing keys and the numeric pad. */
	/** @type {Key[][]} */
	const FULL = [
		[['Help', 0x76, 8, 'Help: Open Look’s help for what is under the pointer'], [null, 0, 2], ['Esc', 0x1d], [null, 0, 4], ['F1', 0x05], ['F2', 0x06], ['F3', 0x08], ['F4', 0x0a], [null, 0, 2], ['F5', 0x0c], ['F6', 0x0e], ['F7', 0x10], ['F8', 0x11], [null, 0, 2], ['F9', 0x12], ['F10', 0x07], ['F11', 0x09], ['F12', 0x0b], [null, 0, 2], ['Pr Sc', 0x16], ['Scroll Lock', 0x17], ['Pause', 0x15], [null, 0, 2], ['Mute', 0x2d], ['Vol −', 0x02], ['Vol +', 0x04], ['Power', 0x30, 4, 'Power, as the Type 5 sends it; what it does is up to the system']],
		[['Stop', 0x01, 4, STOP], ['Again', 0x03], [null, 0, 2], ['`', 0x2a], ['1', 0x1e], ['2', 0x1f], ['3', 0x20], ['4', 0x21], ['5', 0x22], ['6', 0x23], ['7', 0x24], ['8', 0x25], ['9', 0x26], ['0', 0x27], ['-', 0x28], ['=', 0x29], ['Back Space', 0x2b, 8], [null, 0, 2], ['Insert', 0x2c], ['Home', 0x34], ['Pg Up', 0x60], [null, 0, 2], ['Num Lock', 0x62], ['/', 0x2e], ['*', 0x2f], ['-', 0x47]],
		[['Props', 0x19], ['Undo', 0x1a], [null, 0, 2], ['Tab', 0x35, 6], ['Q', 0x36], ['W', 0x37], ['E', 0x38], ['R', 0x39], ['T', 0x3a], ['Y', 0x3b], ['U', 0x3c], ['I', 0x3d], ['O', 0x3e], ['P', 0x3f], ['[', 0x40], [']', 0x41], ['\\', 0x58, 6], [null, 0, 2], ['Delete', 0x42], ['End', 0x4a], ['Pg Dn', 0x7b], [null, 0, 2], ['7', 0x44], ['8', 0x45], ['9', 0x46], ['+', 0x7d, 4, '', 2]],
		[['Front', 0x31], ['Copy', 0x33], [null, 0, 2], ['Control', 0x4c, 7, HELD], ['A', 0x4d], ['S', 0x4e], ['D', 0x4f], ['F', 0x50], ['G', 0x51], ['H', 0x52], ['J', 0x53], ['K', 0x54], ['L', 0x55], [';', 0x56], ["'", 0x57], ['Return', 0x59, 9], [null, 0, 16], ['4', 0x5b], ['5', 0x5c], ['6', 0x5d]],
		[['Open', 0x48], ['Paste', 0x49], [null, 0, 2], ['Shift', 0x63, 9, HELD], ['Z', 0x64], ['X', 0x65], ['C', 0x66], ['V', 0x67], ['B', 0x68], ['N', 0x69], ['M', 0x6a], [',', 0x6b], ['.', 0x6c], ['/', 0x6d], ['Shift', 0x6e, 11, HELD], [null, 0, 6], ['↑', 0x14], [null, 0, 6], ['1', 0x70], ['2', 0x71], ['3', 0x72], ['Enter', 0x5a, 4, '', 2]],
		[['Find', 0x5f], ['Cut', 0x61], [null, 0, 2], ['Caps Lock', 0x77, 6], ['Alt', 0x13, 4, HELD], ['◆', 0x78, 6, META], ['', 0x79, 28, 'Space'], ['◆', 0x7a, 6, META], ['Compose', 0x43, 4, 'Compose: the next two keys make one character, as a and \' make á'], ['Alt Graph', 0x0d, 6, HELD], [null, 0, 2], ['←', 0x18], ['↓', 0x1b], ['→', 0x1c], [null, 0, 2], ['0', 0x5e, 8], ['.', 0x32]]
	];

	/** The keys whose lights the host sets (kbio.h's LED bits). */
	const LIGHTS = /** @type {Record<number, number>} */ ({ 0x62: 1, 0x43: 2, 0x17: 4, 0x77: 8 });

	/**
	 * Each key of FULL with its place on the grid, column and row from 1, and `fit`: its width in
	 * quarters for each character of its longest word, which sizes its cap's text.
	 */
	const PLACED = FULL.flatMap((row, r) => {
		let x = 1;
		return row.flatMap(([cap, code, w = 4, title = '', h = 1]) => {
			const at = x;
			x += w;
			const fit = cap === null ? 0 : w / Math.max(1, ...cap.split(' ').map((word) => word.length));
			return cap === null ? [] : [{ cap, code, w, h, title, fit, col: at, row: r === 0 ? 1 : r + 2 }];
		});
	});
</script>

<script>
	/**
	 * The Sun keys a host keyboard lacks: the short row (Stop to Help, Compose and Meta), or the
	 * whole Type 5. A click presses the key and lets it go; the keys that stay down until the
	 * next one (`latched`) are the parent's to keep.
	 * @type {{ full?: boolean, compact?: boolean, latched?: number[], leds?: number, onkey: (code: number) => void }}
	 */
	let { full = false, compact = false, latched = [], leds = 0, onkey } = $props();

	const lit = (/** @type {number} */ code) => !!(LIGHTS[code] && leds & LIGHTS[code]);
</script>

{#snippet cap(/** @type {string} */ label, /** @type {number} */ code, /** @type {string} */ title)}
	<button
		type="button"
		class={['k', { down: latched.includes(code), light: code in LIGHTS, lit: lit(code) }]}
		title={title || label}
		aria-pressed={latched.includes(code) || undefined}
		onmousedown={(e) => e.preventDefault()}
		onclick={() => onkey(code)}>{label}</button
	>
{/snippet}

{#if full}
	<div class="scroll">
		<div class="board" role="group" aria-label="The Sun Type 5 keyboard">
			{#each PLACED as k (k.col * 8 + k.row)}
				<span class="at" style:grid-column="{k.col} / span {k.w}" style:grid-row="{k.row} / span {k.h}" style:--fit={k.fit}>
					{@render cap(k.cap, k.code, k.title)}
				</span>
			{/each}
		</div>
	</div>
{:else}
	<span class={['short', { compact }]} role="group" aria-label="Sun keys">
		{#each SHORT as [label, code, , title] (code)}
			{@render cap(label ?? '', code, title ?? '')}
		{/each}
	</span>
{/if}

<style>
	.short {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 0.15rem;
	}
	.k {
		position: relative;
		padding: 0.1rem 0.35rem;
		font: inherit;
		font-size: 0.75rem;
		white-space: nowrap;
	}
	.compact .k {
		padding: 0 0.25rem;
		font-size: 0.7rem;
	}
	.k.down {
		background: #1a1813;
		color: #f5c66a;
	}
	/* The key's light, off or on, as the host last set it. */
	.k.light::after {
		content: '';
		position: absolute;
		top: 0.15rem;
		right: 0.15rem;
		width: 0.3rem;
		height: 0.3rem;
		border-radius: 50%;
		background: color-mix(in srgb, currentColor 20%, transparent);
	}
	.k.lit::after {
		background: #3c3;
		box-shadow: 0 0 3px #3c3;
	}
	.board {
		display: grid;
		grid-template-columns: repeat(102, minmax(0, 1fr));
		grid-template-rows: 2rem 0.5rem repeat(5, 2rem);
		gap: 0.15rem 0;
		min-width: 40rem;
		max-width: 60rem;
		container-type: inline-size;
	}
	/* Narrower than the board's least, it scrolls sideways rather than squeezing the caps. */
	.scroll {
		overflow-x: auto;
	}
	.at {
		display: flex;
		padding: 0 0.08rem;
		min-width: 0;
	}
	.board .k {
		flex: 1;
		min-width: 0;
		padding: 0;
		overflow: hidden;
		text-overflow: clip;
		/* A monospace character is about 0.6em: a key gets the size that fits its longest word across it. */
		font-size: clamp(0.4rem, calc(var(--fit) * 1.25cqi), 0.65rem);
		line-height: 1.1;
		white-space: normal;
		overflow-wrap: normal;
	}
</style>
