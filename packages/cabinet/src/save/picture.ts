/**
 * A picture of a console's paper (CARTRIDGES.md §7a): its last lines as an SVG, ink on paper in
 * a monospaced face, as wide as its longest line up to `cols` and then made 4:3, so a small
 * picture shows the text as large as it can. Its `rows` are its own: the page's console stays
 * the height that suits typing at it. scripts/catalog-pictures.mjs draws catalog entries'
 * pictures with it, and a machine page a snapshot's when it is saved. With `screen`, it is a
 * display's screen instead, green on black as the PDP-10 page's Display view draws it, every row
 * kept.
 */
export function paperSvg(lines: readonly string[], opts: { cols?: number; rows?: number; screen?: boolean } = {}): string {
	const cols = opts.cols ?? 72;
	const rows = opts.rows ?? 36;
	const size = 14;
	const lead = 16;
	const pad = 12;
	const shown = lines.slice(-rows).map((l) => l.replace(/[\x00-\x1f\x7f]/g, "").slice(0, cols).trimEnd());
	// Paper starts at its first line and ends at its last; a screen keeps every row, blank or not,
	// so a mode line stays at the bottom.
	if (!opts.screen) {
		while (shown.length > 1 && shown[0] === "") shown.shift();
		while (shown.length > 1 && shown.at(-1) === "") shown.pop();
	}
	const wide = Math.max(20, ...shown.map((l) => l.length));
	let width = wide * size * 0.62 + 2 * pad;
	let height = shown.length * lead + 2 * pad;
	if (width / height < 4 / 3) width = (height * 4) / 3;
	else height = (width * 3) / 4;
	width = Math.round(width);
	height = Math.round(height);
	// Runs of spaces go as no-break spaces: not every renderer keeps xml:space.
	const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/ /g, "\u00a0");
	const text = shown
		.map((l, i) => (l ? `<text x="${pad}" y="${pad + (i + 1) * lead - 4}">${esc(l)}</text>` : ""))
		.filter(Boolean)
		.join("\n");
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
<rect width="100%" height="100%" fill="${opts.screen ? "#050805" : "#f6f1df"}"/>
<g font-family="ui-monospace, Menlo, Consolas, monospace" font-size="${size}" fill="${opts.screen ? "#9fe8a0" : "#262420"}">
${text}
</g>
</svg>
`;
}

/** The files a snapshot's picture may be, in the snapshot's directory. */
export const PICTURE_FILES = { "PICTURE.svg": "image/svg+xml", "PICTURE.png": "image/png" } as const;
