/**
 * Titan's reports (VIRTUAL-NETWORK.md, "Titan's web"): what Titan knows about one thing, as a few
 * lines on its dashboard and a page of its own, with pages under that for the details. Titan has
 * its own (web.ts); whoever runs it adds more: the machines, SunOS, SimCity.
 */
import type { HttpResponse } from "../net/http.js";

/** A table in a <PRE>: the first column left, the rest right, except those listed in `left`; a row's first cell links to `hrefs[i]`. */
export type Table = { head?: string[]; rows: (string | number)[][]; hrefs?: (string | undefined)[]; left?: number[] };

/** Part of a page: a heading, then any of a paragraph, preformatted text, a table, a list of links, pictures (GIF or JPEG, for these browsers). */
export type Block = {
	heading?: string;
	p?: string;
	pre?: string;
	table?: Table;
	links?: { href: string; text: string; note?: string }[];
	images?: { src: string; alt: string; href?: string }[];
};

export type Report = {
	/** Where its page is, `/network`; its pages are under it, `/sunos/1`. */
	path: string;
	title: string;
	/** A few lines for the dashboard. */
	summary: () => string;
	/** Its page (sub "") or one under it (sub "1" for `/sunos/1`); null is no such page. */
	blocks: (sub: string) => Block[] | null;
	/** What is not a page under it, a picture: asked first; null for a page. */
	file?: (sub: string) => HttpResponse | Promise<HttpResponse> | null;
};

/** Rows as columns of text, the first left and the rest right (or as `left` says), for a <PRE>. */
export function columns(rows: (string | number)[][], left: number[] = [0]): string {
	return tableLines(rows, left).join("\n");
}

function tableLines(rows: (string | number)[][], left: number[]): string[] {
	const width: number[] = [];
	for (const r of rows) r.forEach((c, i) => (width[i] = Math.max(width[i] ?? 0, String(c).length)));
	return rows.map((r) => r.map((c, i) => (left.includes(i) ? String(c).padEnd(width[i]!) : String(c).padStart(width[i]!))).join("  ").trimEnd());
}

/** A table's lines as the page shows them: each split after its first cell, which is a link when the row has one. */
export function tableRows(t: Table): { href?: string; first: string; rest: string }[] {
	const rows = t.head ? [t.head, ...t.rows] : t.rows;
	const lines = tableLines(rows, t.left ?? [0]);
	const firstWidth = Math.max(0, ...rows.map((r) => String(r[0] ?? "").length));
	return lines.map((line, i) => {
		const href = t.head ? (i ? t.hrefs?.[i - 1] : undefined) : t.hrefs?.[i];
		const leftFirst = (t.left ?? [0]).includes(0);
		const cut = leftFirst ? String(rows[i]![0] ?? "").length : firstWidth;
		return { ...(href ? { href } : {}), first: line.slice(0, cut), rest: line.slice(cut) };
	});
}

/** A span of time as people say it: 40 seconds, 3 minutes, 2 hours 5 minutes, 3 days 4 hours. */
export function since(ms: number): string {
	const n = (k: number, unit: string) => `${k} ${unit}${k === 1 ? "" : "s"}`;
	const s = Math.floor(ms / 1000);
	if (s < 60) return n(s, "second");
	const m = Math.floor(s / 60);
	if (m < 60) return n(m, "minute");
	const h = Math.floor(m / 60);
	if (h < 24) return `${n(h, "hour")} ${n(m % 60, "minute")}`;
	return `${n(Math.floor(h / 24), "day")} ${n(h % 24, "hour")}`;
}

/** Bytes as ls -s would think of them: 512 bytes, 12K, 3.4M. */
export function size(bytes: number): string {
	if (bytes < 1024) return `${bytes} bytes`;
	if (bytes < 1 << 20) return `${Math.round(bytes / 1024)}K`;
	return `${(bytes / (1 << 20)).toFixed(1)}M`;
}
