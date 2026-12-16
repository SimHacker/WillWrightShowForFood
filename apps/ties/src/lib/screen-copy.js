/**
 * Copy screen and Copy clip (SCREEN-VIEWS.md): a machine's screen on the clipboard as a PNG at the
 * machine's own pixels, whole or a rectangle dragged out on it. The page's scaling never enters:
 * the picture comes from the frame buffer, and the drag is taken back to its pixels and cut from
 * the full-size picture.
 */

import { copyPicture } from './save-image.js';

/**
 * A screen to copy. `el` is where it shows on the page; `width` and `height` are the picture's
 * own size, which `png` makes.
 * @typedef {{ el: HTMLElement, width: number, height: number, png: () => Promise<Blob> }} Screen
 */

/** @typedef {{ x: number, y: number, w: number, h: number }} Box */

/** @param {Uint8Array} bytes */
export const pngBlob = (bytes) => new Blob([/** @type {Uint8Array<ArrayBuffer>} */ (bytes)], { type: 'image/png' });

/** A canvas's pixels as a PNG, at the canvas's own size. @param {HTMLCanvasElement} canvas @returns {Promise<Blob>} */
export const canvasBlob = (canvas) =>
	new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('the screen could not be read'))), 'image/png'));

/**
 * A screen drawn on a canvas at the machine's own pixels. `tall` repeats each row, for machines
 * whose pixels are taller than wide (the Apple ]['s 560 by 192 shows as 560 by 384): every
 * pixel kept, none blended, in the shape the screen has.
 * @param {HTMLCanvasElement} canvas @param {{ tall?: number }} [o] @returns {Screen}
 */
export function canvasScreen(canvas, { tall = 1 } = {}) {
	const width = canvas.width;
	const height = canvas.height * tall;
	const png = () => {
		if (tall === 1) return canvasBlob(canvas);
		const out = document.createElement('canvas');
		out.width = width;
		out.height = height;
		const ctx = out.getContext('2d');
		if (!ctx) return Promise.reject(new Error('no canvas to copy the screen to'));
		ctx.imageSmoothingEnabled = false;
		ctx.drawImage(canvas, 0, 0, width, height);
		return canvasBlob(out);
	};
	return { el: canvas, width, height, png };
}

/** @param {string} c */
const clear = (c) => !c || c === 'transparent' || /rgba\(.*,\s*0\)$/.test(c);

/**
 * A screen made of text in the page (a glass terminal), which has no frame buffer: what shows of
 * it drawn into a picture in its own fonts and colors, at `scale` times its size on the page,
 * twice or the display's pixel ratio if that is more.
 * @param {HTMLElement} el @param {number} [scale] @returns {Screen}
 */
export function textScreen(el, scale = Math.max(2, Math.ceil(globalThis.devicePixelRatio || 1))) {
	const width = Math.max(1, Math.round(el.clientWidth * scale));
	const height = Math.max(1, Math.round(el.clientHeight * scale));
	return { el, width, height, png: () => drawText(el, width, height, scale) };
}

/** @param {HTMLElement} el @param {number} width @param {number} height @param {number} scale */
function drawText(el, width, height, scale) {
	const box = el.getBoundingClientRect();
	const x0 = box.left + el.clientLeft;
	const y0 = box.top + el.clientTop;
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const ctx = canvas.getContext('2d');
	if (!ctx) return Promise.reject(new Error('no canvas to draw the text on'));
	ctx.scale(scale, scale);
	const w = width / scale;
	const h = height / scale;
	/** @type {Element | null} */
	let up = el;
	while (up && clear(getComputedStyle(up).backgroundColor)) up = up.parentElement;
	ctx.fillStyle = up ? getComputedStyle(up).backgroundColor : '#000';
	ctx.fillRect(0, 0, w, h);
	ctx.textBaseline = 'middle';
	const range = document.createRange();
	/** @param {DOMRect} r */
	const seen = (r) => r.width > 0 && r.bottom > y0 && r.top < y0 + h && r.right > x0 && r.left < x0 + w;
	/** @param {string} text @param {DOMRect} r @param {CSSStyleDeclaration} s */
	const put = (text, r, s) => {
		ctx.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
		ctx.fillStyle = s.color;
		ctx.fillText(text, r.left - x0, r.top - y0 + r.height / 2);
	};
	/** Each line of a text node where the page shows it; a line the page wraps, a character at a time. @param {Text} text @param {CSSStyleDeclaration} s */
	const lines = (text, s) => {
		const data = text.data;
		for (let a = 0; a < data.length; ) {
			let b = data.indexOf('\n', a);
			if (b < 0) b = data.length;
			if (b > a) {
				range.setStart(text, a);
				range.setEnd(text, b);
				const rects = range.getClientRects();
				if (rects.length === 1) {
					if (seen(rects[0])) put(data.slice(a, b), rects[0], s);
				} else if (rects.length > 1)
					for (let i = a; i < b; i++) {
						range.setStart(text, i);
						range.setEnd(text, i + 1);
						const r = range.getBoundingClientRect();
						if (seen(r)) put(data[i], r, s);
					}
			}
			a = b + 1;
		}
	};
	/** @param {Element} e */
	const walk = (e) => {
		const s = getComputedStyle(e);
		if (s.display === 'none' || s.visibility === 'hidden') return;
		if (e !== el && !clear(s.backgroundColor)) {
			const r = e.getBoundingClientRect();
			if (seen(r)) {
				ctx.fillStyle = s.backgroundColor;
				ctx.fillRect(r.left - x0, r.top - y0, r.width, r.height);
			}
		}
		if (e instanceof HTMLInputElement) {
			if (e.value && e.type !== 'password') {
				const r = e.getBoundingClientRect();
				if (seen(r)) put(e.value, new DOMRect(r.left + e.clientLeft + parseFloat(s.paddingLeft), r.top, r.width, r.height), s);
			}
			return;
		}
		for (const n of e.childNodes) {
			if (n.nodeType === Node.TEXT_NODE) lines(/** @type {Text} */ (n), s);
			else if (n.nodeType === Node.ELEMENT_NODE) walk(/** @type {Element} */ (n));
		}
	};
	walk(el);
	return canvasBlob(canvas);
}

/**
 * Where the picture is drawn on the page, in client pixels: the element's content box, or the
 * part of it the picture fills when it keeps its shape inside (object-fit: contain).
 * @param {Screen} s @returns {Box}
 */
function pictureBox(s) {
	const r = s.el.getBoundingClientRect();
	const x = r.left + s.el.clientLeft;
	const y = r.top + s.el.clientTop;
	const w = s.el.clientWidth || r.width;
	const h = s.el.clientHeight || r.height;
	if (getComputedStyle(s.el).objectFit !== 'contain') return { x, y, w, h };
	const k = Math.min(w / s.width, h / s.height);
	return { x: x + (w - s.width * k) / 2, y: y + (h - s.height * k) / 2, w: s.width * k, h: s.height * k };
}

/** @param {Screen} s */
const onPage = (s) => s.el.isConnected && s.el.ownerDocument === document && s.el.getClientRects().length > 0;

/** @param {Promise<Blob>} picture @param {Box} c @returns {Promise<Blob>} */
async function cut(picture, c) {
	const bitmap = await createImageBitmap(await picture, c.x, c.y, c.w, c.h);
	const canvas = new OffscreenCanvas(c.w, c.h);
	canvas.getContext('2d')?.drawImage(bitmap, 0, 0);
	bitmap.close();
	return canvas.convertToBlob({ type: 'image/png' });
}

/** The whole screen on the clipboard. Call inside the click, which Safari requires. @param {Screen} s */
export const copyScreen = (s) => copyPicture(s.png(), 'image/png');

/**
 * Let the person drag out a rectangle on one of `screens`, then put that part on the clipboard at
 * the screen's own pixels. A click without a drag copies the whole screen it is on; Escape or a
 * click off every screen cancels. `done` gets the clipboard's promise, or null when cancelled.
 * @param {Screen[]} screens @param {(copied: Promise<'image' | 'text'> | null) => void} done
 */
export function copyClip(screens, done) {
	const shown = screens.filter(onPage);
	if (!shown.length) return done(null);
	if (document.pointerLockElement) document.exitPointerLock();

	const veil = document.createElement('div');
	veil.setAttribute('role', 'dialog');
	veil.setAttribute('aria-label', 'Copy clip: drag out a rectangle on the screen');
	Object.assign(veil.style, { position: 'fixed', inset: '0', zIndex: '2147483000', cursor: 'crosshair', touchAction: 'none' });
	for (const s of shown) {
		const b = pictureBox(s);
		const frame = document.createElement('div');
		Object.assign(frame.style, {
			position: 'fixed',
			left: `${b.x}px`,
			top: `${b.y}px`,
			width: `${b.w}px`,
			height: `${b.h}px`,
			outline: '2px dashed #4f9a50',
			outlineOffset: '1px',
			pointerEvents: 'none'
		});
		veil.append(frame);
	}
	const hint = document.createElement('div');
	hint.textContent = 'Drag out a rectangle on the screen to copy it. A click copies the whole screen. Escape cancels.';
	const first = pictureBox(shown[0]);
	Object.assign(hint.style, {
		position: 'fixed',
		left: `${Math.max(8, first.x)}px`,
		top: `${Math.max(8, first.y - 34)}px`,
		padding: '0.25rem 0.5rem',
		background: '#000',
		color: '#d8e8d8',
		border: '1px solid #4f9a50',
		font: '14px system-ui, sans-serif',
		pointerEvents: 'none'
	});
	const band = document.createElement('div');
	Object.assign(band.style, {
		position: 'fixed',
		display: 'none',
		border: '1px solid #fff',
		outline: '1px dashed #000',
		background: 'rgb(255 255 255 / 0.12)',
		pointerEvents: 'none'
	});
	veil.append(hint, band);
	document.body.append(veil);

	/** @type {{ s: Screen, b: Box, x: number, y: number, at: [number, number] } | null} */
	let drag = null;

	/** @param {Promise<'image' | 'text'> | null} copied */
	const finish = (copied) => {
		veil.remove();
		window.removeEventListener('keydown', onKey, true);
		done(copied);
	};
	/** @param {KeyboardEvent} e */
	const onKey = (e) => {
		e.preventDefault();
		e.stopPropagation();
		if (e.key === 'Escape') finish(null);
	};
	/** @param {number} v @param {number} lo @param {number} hi */
	const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
	/** The dragged rectangle, in client pixels, inside the screen. */
	const rect = () => {
		if (!drag) return null;
		const { b, x, y, at } = drag;
		const x1 = clamp(at[0], b.x, b.x + b.w);
		const y1 = clamp(at[1], b.y, b.y + b.h);
		return { x: Math.min(x, x1), y: Math.min(y, y1), w: Math.abs(x1 - x), h: Math.abs(y1 - y) };
	};

	veil.addEventListener('pointerdown', (e) => {
		e.preventDefault();
		const s = shown.find((t) => {
			const b = pictureBox(t);
			return e.clientX >= b.x && e.clientX <= b.x + b.w && e.clientY >= b.y && e.clientY <= b.y + b.h;
		});
		if (!s) return finish(null);
		try {
			veil.setPointerCapture(e.pointerId);
		} catch {
			/* The veil covers the window, so the drag is seen without the capture. */
		}
		drag = { s, b: pictureBox(s), x: e.clientX, y: e.clientY, at: [e.clientX, e.clientY] };
	});
	veil.addEventListener('pointermove', (e) => {
		if (!drag) return;
		drag.at = [e.clientX, e.clientY];
		const r = rect();
		if (!r) return;
		Object.assign(band.style, { display: 'block', left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
	});
	veil.addEventListener('pointerup', (e) => {
		if (!drag) return;
		drag.at = [e.clientX, e.clientY];
		const r = rect();
		const { s, b } = drag;
		drag = null;
		if (!r || r.w < 3 || r.h < 3) return finish(copyScreen(s));
		const kx = s.width / b.w;
		const ky = s.height / b.h;
		const x = clamp(Math.floor((r.x - b.x) * kx), 0, s.width - 1);
		const y = clamp(Math.floor((r.y - b.y) * ky), 0, s.height - 1);
		const w = clamp(Math.ceil((r.x + r.w - b.x) * kx), x + 1, s.width) - x;
		const h = clamp(Math.ceil((r.y + r.h - b.y) * ky), y + 1, s.height) - y;
		finish(copyPicture(cut(s.png(), { x, y, w, h }), 'image/png'));
	});
	window.addEventListener('keydown', onKey, true);
}
