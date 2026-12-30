<script>
	import { onMount } from 'svelte';
	import { bootUser } from '$lib/prefs.svelte.js';
	import PageWindows from '$lib/PageWindows.svelte';

	let { children } = $props();

	onMount(() => {
		bootUser();
		const blur = () => {
			const el = document.activeElement;
			if (!el || el === document.body || typeof el.blur !== 'function') return;
			const tag = el.tagName;
			if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable) return;
			if (el.closest('[data-keep-focus]')) return;
			el.blur();
		};
		document.addEventListener('mouseup', blur, true);
		return () => document.removeEventListener('mouseup', blur, true);
	});
</script>

<div class="shell">
	{@render children()}
</div>
<PageWindows />

<style>
	:global(:root) {
		--paper: #ffffff;
		--ink: #000000;
		--hot: #000000;
		--flash: #00f0d8;
		--panel: #ffffff;
		color-scheme: light;
		/* The machines' terminal panes (memory, Korz): black, as a monitor's, on a dark page,
		   and paper on a light one. light-dark() picks by the color-scheme where it is used. */
		--term-bg: light-dark(#fbfbf5, #000);
		--term-ink: light-dark(#1b1b1b, #d8e8d8);
		--term-code: light-dark(#1d5a1d, #b8e8b8);
		--term-edge: light-dark(#b8b8b8, #555);
		--term-rule: light-dark(#d4d4d4, #333);
		--term-hover: light-dark(#e4e4e4, #333);
		--term-sel: light-dark(#d4eed4, #1c3a1c);
		--term-lit: light-dark(#b4e6b5, #9fe8a0);
		--term-changed: light-dark(#8ee08e, #9f9);
		--term-pc-bg: light-dark(#fff0a0, #3a3a10);
		--term-pc-ink: light-dark(#4a3c00, #ffe680);
		--term-pc-edge: light-dark(#b8a040, #6a6a20);
		--term-odd: light-dark(#a04000, #ffb080);
		--term-hot: light-dark(#3a8a3a, #6a6);
	}
	:global(html),
	:global(body) {
		height: 100%;
		margin: 0;
	}
	:global(body) {
		background: var(--paper);
		color: var(--ink);
		font-family: ui-sans-serif, system-ui, sans-serif;
	}
	:global(a) {
		color: inherit;
	}
	:global(*:focus:not(:focus-visible)) {
		outline: none;
	}
	:global(*:focus-visible) {
		outline: 2px solid #2563eb;
		outline-offset: 2px;
	}
	/* Buttons never run together, side by side or line above line: a little room on every side.
	   :where() gives it no weight, so a component that sets its own margin (a toolbar's tight row)
	   keeps it. */
	:global(:where(button)) {
		margin: 2px;
	}
	:global(button::-moz-focus-inner) {
		border: 0;
	}
	:global(html) {
		-webkit-tap-highlight-color: transparent;
	}
	:global(button:disabled) {
		color: #888;
		-webkit-text-fill-color: currentColor;
		opacity: 1;
	}
	@keyframes armed-blink {
		0%,
		49% {
			color: #00f;
			-webkit-text-fill-color: #00f;
			border-bottom-color: #00f;
		}
		50%,
		100% {
			color: inherit;
			-webkit-text-fill-color: currentColor;
			border-bottom-color: currentColor;
		}
	}
	:global(html[data-blink-armed='true'] .armed:not(:hover)),
	:global(html[data-blink-armed='true'] .hint.on) {
		animation: armed-blink 0.55s step-end infinite;
	}
	.shell {
		height: 100%;
		margin: 0;
		padding: 0;
		max-width: none;
	}
</style>
