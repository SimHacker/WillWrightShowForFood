/**
 * Titan's machines (VIRTUAL-NETWORK.md, "Titan's machines"): the machines whoever runs Titan has,
 * each with its screens, and each screen as a picture taken when asked.
 *
 *   /machines                          each machine's lines and its screens, small
 *   /machines/NAME                     one machine: what it says of itself, its screens
 *   /machines/NAME/screens/N           one screen, whole, with its pictures linked
 *   /machines/NAME/screens/N.gif       the screen as GIF (and .jpg, .png); N-small.gif a quarter the size
 */
import { encodePng } from "../angel/png.js";
import type { HttpResponse } from "../net/http.js";
import { Cgthree } from "../sparc/cgthree.js";
import type { Bwtwo } from "../sparc/bwtwo.js";
import { encodeGif, encodeJpeg, rgba, shrink, type Indexed } from "./images.js";
import type { Block, Report } from "./report.js";

export type Screen = { name: string; title: string; picture: () => Indexed };
export type Machine = { name: string; summary: () => string; blocks: () => Block[]; screens: () => Screen[] };

/** A small picture is this much smaller each way. */
const SMALL = 4;

/** A SPARCstation frame buffer's picture: a cgthree's memory and its DAC's colors, or a bwtwo's bits. */
export function frameBufferPicture(fb: Bwtwo | Cgthree, width = 1152, height = 900): Indexed {
	if (fb instanceof Cgthree) return { width, height, pixels: fb.vram.slice(0, width * height), palette: Uint8Array.from(fb.dac.colors.slice(0, 768)) };
	const pixels = new Uint8Array(width * height);
	for (let p = 0; p < pixels.length; p++) pixels[p] = (fb.vram[p >>> 5]! >>> (31 - (p & 31))) & 1;
	return { width, height, pixels, palette: Uint8Array.of(255, 255, 255, 0, 0, 0) };
}

function thumbnails(m: Machine, link: (s: Screen) => string): Block {
	const screens = m.screens();
	return screens.length
		? { images: screens.map((s) => ({ src: `/machines/${m.name}/screens/${s.name}-small.gif`, href: link(s), alt: `[${m.name} screen ${s.name}]` })) }
		: { p: "No screens." };
}

const TYPES = { gif: "image/gif", jpg: "image/jpeg", png: "image/png" } as const;

async function pictureOf(s: Screen, small: boolean, kind: keyof typeof TYPES): Promise<HttpResponse> {
	const img = small ? shrink(s.picture(), SMALL) : s.picture();
	const body = kind === "gif" ? encodeGif(img) : kind === "jpg" ? encodeJpeg(img.width, img.height, rgba(img)) : await encodePng({ width: img.width, height: img.height, data: rgba(img) });
	return { type: TYPES[kind], headers: { "Cache-Control": "no-cache" }, body };
}

export function machinesReport(list: () => Machine[]): Report {
	const find = (name: string) => list().find((m) => m.name === name);
	return {
		path: "/machines",
		title: "Machines",
		summary: () => {
			const ms = list();
			return ms.length ? ms.map((m) => `${m.name}: ${m.summary().split("\n")[0]}`).join("\n") : "none";
		},
		file: (sub) => {
			const f = /^([^/]+)\/screens\/([^/]+?)(-small)?\.(gif|jpg|png)$/.exec(sub);
			const s = f && find(f[1]!)?.screens().find((x) => x.name === f[2]);
			return s ? pictureOf(s, !!f[3], f[4] as keyof typeof TYPES) : null;
		},
		blocks: (sub) => {
			if (!sub) {
				const ms = list();
				if (!ms.length) return [{ p: "Titan has no machines yet." }];
				return ms.flatMap((m) => [{ heading: m.name, href: `/machines/${m.name}`, pre: m.summary() }, thumbnails(m, (s) => `/machines/${m.name}/screens/${s.name}`)]);
			}
			const [name, part, screen, ...rest] = sub.split("/");
			const m = find(name!);
			if (!m) return null;
			if (part === undefined) return [...m.blocks(), { heading: "Screens", p: "Each a picture taken when asked; select one for the whole screen." }, thumbnails(m, (s) => `/machines/${m.name}/screens/${s.name}`)];
			if (part !== "screens" || rest.length) return null;
			if (screen === undefined) return [thumbnails(m, (s) => `/machines/${m.name}/screens/${s.name}`)];
			const s = m.screens().find((x) => x.name === screen);
			if (!s) return null;
			const at = `/machines/${m.name}/screens/${s.name}`;
			return [
				{ p: s.title },
				{ images: [{ src: `${at}.gif`, alt: `[${m.name} screen ${s.name}]` }] },
				{
					links: [
						{ href: `${at}.gif`, text: "GIF", note: "the whole screen, every color as it is" },
						{ href: `${at}.jpg`, text: "JPEG", note: "smaller for photographs, blurred for screens" },
						{ href: `${at}.png`, text: "PNG", note: "for browsers newer than these" },
						{ href: `${at}-small.gif`, text: "small GIF", note: `a ${SMALL}th the size each way` },
					],
				},
				{ p: "Reload for a new picture." },
			];
		},
	};
}
