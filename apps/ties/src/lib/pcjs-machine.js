// The IBM PC AT that the Machine Room runs on PCjs, Jeff Parsons's PC emulator
// (https://www.pcjs.org/, MIT license; apps/ties/static/pcjs/README.md).
//
// PCjs's own pages describe a machine in XML and turn it into the page's HTML with XSLT. The
// HTML is one element per component, each with its settings in a data-value attribute, and
// PCx86 (static/pcjs/pcx86.js, unchanged) starts the components from those elements when the
// page loads. This module writes that HTML from a plain description, so no XML or XSLT is used:
// `machineDocument` returns a whole document for the machine page's frame.
//
// The machine is PCjs's IBM PC AT (5170) with an 80286 at 8 MHz, 640K and 1.4M of memory, IBM's
// VGA, an AT hard disk controller, and a Microsoft serial mouse on COM1.

/** The machine's id; every component's id starts with it. */
export const MACHINE = 'ibm5170';

/**
 * A data-value: PCjs reads it as an object literal with single-quoted strings.
 * @param {Record<string, unknown>} o
 */
function parms(o) {
	/** @param {unknown} v @returns {string} */
	const val = (v) =>
		v === null || v === undefined
			? 'null'
			: typeof v === 'string'
				? `'${v.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`
				: Array.isArray(v)
					? `[${v.map(val).join(',')}]`
					: typeof v === 'object'
						? parms(/** @type {Record<string, unknown>} */ (v))
						: String(v);
	return `{${Object.entries(o)
		.map(([k, v]) => `${k}:${val(v)}`)
		.join(',')}}`;
}

/** @param {string} s */
const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/**
 * One component's elements, as PCjs's components.xsl writes them.
 * @param {string} kind such as cpu, video, hdc
 * @param {string} id its id, without the machine's
 * @param {Record<string, unknown>} settings
 * @param {{ screen?: boolean, inside?: string }} [more] `screen` marks the video object; `inside` is HTML nested in it
 */
function component(kind, id, settings, more = {}) {
	const value = attr(parms({ id: `${MACHINE}.${id}`, name: '', ...settings }));
	const object = `<div class="pcx86-${kind}-object${more.screen ? ' pcjs-screen' : ''}" data-value="${value}"></div>`;
	return `<div id="${MACHINE}.${id}" class="pcx86-${kind} pcx86-component" data-value=""><div class="pcjs-container">${object}${more.inside ?? ''}</div></div>`;
}

/**
 * The machine's HTML, for a hard disk image at `disk` (a PCjs v2 disk image, built by
 * packages/cabinet/scripts/pc-disks.sh). `driveType` is its geometry in the AT's drive table: 1 is
 * 306 cylinders by 4 heads (10 MB), 13 is 306 by 8 (20 MB). `lock` asks for the pointer when the
 * screen is clicked, so the mouse moves by the browser's own motion (PCjs's autoLock). `floppy`, a
 * PCjs diskette image, goes in drive B:, for a program that installs from its floppy; not A:, which
 * the AT boots from first. B: is a 3.5-inch drive, so it reads 720K and 1.44M disks. `disk2`, a
 * second hard disk, is D: (a private disk, mounted by its code), of AT drive type `driveType2`.
 * @param {{ disk: string, name: string, driveType?: number, lock?: boolean, floppy?: string, disk2?: string, driveType2?: number }} o
 */
export function machineHTML({ disk, name, driveType = 1, lock = true, floppy, disk2, driveType2 = 3 }) {
	const rom = (/** @type {string} */ id, /** @type {Record<string, unknown>} */ s) => component('rom', id, s);
	const parts = [
		component('computer', 'at-vga', { autoPower: true, busWidth: 24, resume: '0', state: '' }),
		component('ram', 'ramLow', { addr: 0, size: 0xa0000, file: '', load: null, exec: null, test: false }),
		component('ram', 'ramExt', { addr: 0x100000, size: 0x160000, file: '', load: null, exec: null, test: false }),
		rom('romBIOS', { addr: 0xf0000, size: 0x10000, alias: 0xff0000, file: '/pcjs/roms/ATBIOS-REV3.json5', notify: '' }),
		component(
			'video',
			'videoVGA',
			{ model: 'vga', mode: null, screenWidth: 1280, screenHeight: 960, screenColor: 'black', touchScreen: 'mouse', autoLock: lock, charCols: 80, charRows: 25, refreshRate: 60 },
			{ screen: true, inside: rom('romVGA', { addr: 0xc0000, size: 0x6000, alias: null, file: '/pcjs/roms/IBM-VGA.json5', notify: 'videoVGA[0x378d,0x3f8d,0x4eba]' }) }
		),
		component('fdc', 'fdcNEC', { autoMount: floppy ? `{B:{name:"B",path:"${floppy}"}}` : '', diskettes: '', drives: '', server: '', sortBy: '' }),
		component('hdc', 'hdcAT', { drives: `[{name:"${name.replace(/"/g, '')}",type:${driveType},path:"${disk}"}${disk2 ? `,{name:"D",type:${driveType2},path:"${disk2}"}` : ''}]`, type: 'AT', discs: '' }),
		component('cpu', 'cpu286', { model: '80286', cycles: 8000000, multiplier: 1, autoStart: null }),
		component('keyboard', 'keyboard', { model: 'us84' }),
		component('chipset', 'chipset', { model: '5170', sound: true, floppies: [1440, 1440] }),
		component('serial', 'com1', { adapter: 1 }),
		component('mouse', 'mouse', { adapter: 0, binding: '', type: '', scaleMouse: 0.5, serial: 'com1' })
	];
	return `<div id="${MACHINE}" class="machine pcx86"><div id="${MACHINE}.machine" class="pcx86-machine pcx86-component" data-value="${attr(parms({ url: '' }))}"><div class="pcjs-container">${parts.join('')}</div></div></div>`;
}

/**
 * Before PCjs loads: every AudioContext it makes is kept in window.__pcAudio, and starts suspended
 * while window.__pcMuted is set, so the page can mute and unmute the PC speaker at any time.
 */
const AUDIO_WATCH = `(()=>{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;window.__pcAudio=[];const W=function(...a){const c=new A(...a);window.__pcAudio.push(c);if(window.__pcMuted)c.suspend();return c;};W.prototype=A.prototype;window.AudioContext=W;window.webkitAudioContext=W;})();`;

/**
 * The frame's whole document: the machine, PCx86, and a style that fits the screen to the frame.
 * `muted` starts the PC speaker silent: the frame's audio contexts are kept in `__pcAudio`, so the page
 * can suspend and resume them (`__pcMuted`) without PCjs knowing.
 * @param {{ disk: string, name: string, driveType?: number, lock?: boolean, floppy?: string, disk2?: string, driveType2?: number, muted?: boolean }} o
 */
export function machineDocument(o) {
	return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>PCjs: ${attr(o.name)}</title>
<style>
html,body{margin:0;height:100%;background:#000;overflow:hidden}
.pcjs-container{margin:0;padding:0;border:0}
.pcjs-screen{position:relative;width:100%;height:100vh;display:flex;align-items:center;justify-content:center}
.pcjs-canvas{display:block;max-width:100%;max-height:100vh;width:auto !important;height:auto !important;aspect-ratio:4/3;image-rendering:pixelated}
/* PCjs's keyboard reads this textarea; it lies over the screen, clear, so a click on the screen gives it the keys. */
.pcjs-overlay{position:absolute;inset:0;width:100% !important;height:100% !important;opacity:0 !important;border:0;padding:0;margin:0;resize:none;cursor:default}
</style><script>${AUDIO_WATCH}window.__pcMuted=${o.muted ? 'true' : 'false'};<\/script></head><body>${machineHTML(o)}<script src="/pcjs/pcx86.js"><\/script></body></html>`;
}
