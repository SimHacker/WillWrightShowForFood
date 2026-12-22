<script module>
	import { device, isKeyboard, layout } from '@wwsff/cabinet/input';
	import { devices } from '../input-stack.js';

	/** A keyboard from packages/cabinet/input/devices/keyboards.yml. @param {string} id */
	function keyboardOf(id) {
		const kb = device(devices, id);
		if (!isKeyboard(kb)) throw new Error(`${id} is not a keyboard`);
		return kb;
	}
	/** The Sun Type 5 (U.S.A.), whose sticky keys the page latches; every Sun keyboard has them. */
	const KB = keyboardOf('sun-type5');

	/**
	 * Each key of a keyboard on the picture's grid, and `fit`: its width in quarters for each
	 * character of its longest word, which sizes its cap's text.
	 * @param {import('@wwsff/cabinet/input').Keyboard} kb
	 */
	const placedOf = (kb) => layout(kb).keys.map((k) => ({
		...k,
		cap: k.id === 'Space' ? '' : k.legend,
		title: k.about ?? (k.sticky ? 'It stays down until the next key' : ''),
		fit: k.w / Math.max(1, ...k.legend.split(' ').map((word) => word.length))
	}));

	/** The keys whose lights the host sets (kbio.h's LED bits), from the keys' `light`. */
	const LIGHTS = /** @type {Record<number, number>} */ (Object.fromEntries(Object.values(KB.keys).filter((k) => k.light).map((k) => [k.code, k.light])));

	/** The keys that stay down on the page until the next key, from the keys' `sticky`. */
	export const STICKY = new Set(Object.values(KB.keys).filter((k) => k.sticky).map((k) => k.code));

	/** The key bar's keys, by id, as caps: the short row. @param {string[]} ids */
	const barKeys = (ids, k = KB) => ids.map((id) => k.keys[id]).filter((k) => !!k).map((k) => [k.legend, k.code, 4, k.about ?? (k.sticky ? 'It stays down until the next key' : '')]);

	const DEFAULT_BAR = ['Escape', 'Stop', 'Again', 'Props', 'Undo', 'Front', 'Copy', 'Open', 'Paste', 'Find', 'Cut', 'Help', 'Compose', 'MetaLeft'];
</script>

<script>
	/**
	 * The Sun keys a host keyboard lacks: the short row (Stop to Help, Compose and Meta), or the
	 * whole Type 5. A click presses the key and lets it go; the keys that stay down until the
	 * next one (`latched`) are the parent's to keep.
	 *
	 * Designed, not built (INPUT-PROFILES.md, "Pies on keys and buttons"): pressed and held, every
	 * key here opens a pie from the input stack's data: up holds it down, down lets it go, right
	 * repeats it at a rate set by how far out the pointer is pulled, left is kept empty, and a key
	 * can have a pie of its own (Stop's A, with "Are you sure?", for L1-A).
	 * `bar` names the short row's keys (the stack's key-bar option).
	 * `keyboard` is the device drawn, by id (the input stack's machine layer names it).
	 * @type {{ full?: boolean, compact?: boolean, latched?: number[], leds?: number, bar?: string[], keyboard?: string, onkey: (code: number) => void }}
	 */
	let { full = false, compact = false, latched = [], leds = 0, bar = DEFAULT_BAR, keyboard = 'sun-type5', onkey } = $props();

	const kb = $derived(keyboardOf(keyboard));
	const PLACED = $derived(placedOf(kb));

	const SHORT = $derived(barKeys(bar, kb));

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
		<div class="board" role="group" aria-label={`The ${kb.name ?? 'Sun keyboard'}`}>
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
			{@render cap(String(label ?? ''), Number(code), String(title ?? ''))}
		{/each}
	</span>
{/if}

<style>
	/* Its keys flow one by one with what is around them, so they wrap about a floated mouse. */
	.short {
		display: contents;
	}
	.short .k {
		margin: 0 0.3rem 0.3rem 0;
		line-height: 1.2;
		vertical-align: top;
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
