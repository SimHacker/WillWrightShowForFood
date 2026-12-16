/**
 * HTML the guests' browsers read (VIRTUAL-NETWORK.md, "Titan's web"): Netscape 1.0 (December
 * 1994), Mosaic 2.7b4 and Navigator 4.61. The rules are www.py's, which makes the NeWS
 * workstation's own site: ISO 8859-1 text with dashes, quotes and ellipses in ASCII and anything
 * else as a character reference; `<br>`, not `<br />`; no style sheets and no scripts.
 */
import { render } from "svelte/server";
import type { Component } from "svelte";

const ASCII: Record<string, string> = {
	"\u2014": "--",
	"\u2013": "-",
	"\u2018": "'",
	"\u2019": "'",
	"\u201c": '"',
	"\u201d": '"',
	"\u2026": "...",
	"\u00a0": " ",
	"\u2192": "->",
};

/** Text as ISO 8859-1 HTML: what has an ASCII spelling gets it, the rest past 255 a character reference. */
export function latin1Html(html: string): string {
	return html.replace(/[^\x00-\xff]|\u00a0/gu, (c) => ASCII[c] ?? `&#${c.codePointAt(0)};`);
}

/** Svelte's server output for these browsers: its hydration comments gone, and `<hr/>` as `<hr>`. */
export function oldHtml(html: string): string {
	return latin1Html(html.replace(/<!--[\s\S]*?-->/g, "").replace(/<([a-zA-Z][a-zA-Z0-9]*)([^<>]*?)\s*\/>/g, "<$1$2>"));
}

/** A whole page: a title, and a component rendered with its props as the body. */
export function page<P extends Record<string, unknown>>(title: string, component: Component<P>, props: P): string {
	const { body } = render(component as Component<Record<string, unknown>>, { props });
	const esc = title.replace(/&/g, "&amp;").replace(/</g, "&lt;");
	return oldHtml(`<HTML>\n<HEAD><TITLE>${esc}</TITLE></HEAD>\n<BODY>\n${body.trim()}\n</BODY>\n</HTML>\n`);
}
