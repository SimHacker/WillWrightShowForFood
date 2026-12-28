/**
 * Tag expressions: which things to show, in one line, for any collection whose things have tags
 * (facets with lists of values) and text.
 *
 *   topic:education                     a tag: the facet has that value (case ignored)
 *   machine:*                           the facet has any value
 *   forth                               a bare word: found in the thing's text
 *   "live programming"                  quotes keep spaces in a word or a value
 *   topic:education and not system:squeakjs
 *   (machine:pdp7 or machine:pdp10) year:1969     side by side means and
 *   -system:browser                     a minus is not
 *
 * `and` binds tighter than `or`. An empty expression matches everything. A malformed one is
 * read as far as it makes sense: an unclosed parenthesis closes at the end.
 */

export interface Taggable {
	tags: Record<string, readonly string[]>;
	/** The thing's searchable text, lower case or not. */
	text: string;
}

type Node =
	| { k: "tag"; facet: string; value: string }
	| { k: "word"; word: string }
	| { k: "not"; a: Node }
	| { k: "and"; a: Node; b: Node }
	| { k: "or"; a: Node; b: Node }
	| { k: "all" };

function tokens(s: string): string[] {
	const out: string[] = [];
	const re = /\s*(\(|\)|-(?=\S)|"[^"]*"|[^\s()"]+(?:"[^"]*")?)/g;
	let m: RegExpExecArray | null;
	while ((m = re.exec(s))) if (m[1]) out.push(m[1]);
	return out;
}

const unquote = (t: string) => t.replace(/"/g, "");

/** Parse an expression into a tree; `matcher` compiles it. */
export function parseExpression(s: string): Node {
	const t = tokens(s);
	let i = 0;
	const peek = () => t[i];
	const isOp = (w: string | undefined, op: string) => w?.toLowerCase() === op;
	function or(): Node {
		let a = and();
		while (isOp(peek(), "or")) {
			i++;
			a = { k: "or", a, b: and() };
		}
		return a;
	}
	function and(): Node {
		let a = unary();
		for (;;) {
			const w = peek();
			if (w === undefined || w === ")" || isOp(w, "or")) return a;
			if (isOp(w, "and")) i++;
			a = { k: "and", a, b: unary() };
		}
	}
	function unary(): Node {
		const w = peek();
		if (w === undefined) return { k: "all" };
		if (isOp(w, "not") || w === "-") {
			i++;
			return { k: "not", a: unary() };
		}
		if (w === "(") {
			i++;
			const a = or();
			if (peek() === ")") i++;
			return a;
		}
		i++;
		const c = w.indexOf(":");
		if (c > 0 && !w.startsWith('"')) return { k: "tag", facet: w.slice(0, c).toLowerCase(), value: unquote(w.slice(c + 1)).toLowerCase() };
		return { k: "word", word: unquote(w).toLowerCase() };
	}
	if (!t.length) return { k: "all" };
	return or();
}

/** A test for an expression, on anything with tags and text. */
export function matcher(expr: string): (x: Taggable) => boolean {
	const tree = parseExpression(expr);
	const test = (n: Node, x: Taggable): boolean => {
		switch (n.k) {
			case "all":
				return true;
			case "tag": {
				const values = (x.tags[n.facet] ?? []).map((v) => v.toLowerCase());
				return n.value === "*" ? values.length > 0 : values.includes(n.value);
			}
			case "word":
				return x.text.toLowerCase().includes(n.word);
			case "not":
				return !test(n.a, x);
			case "and":
				return test(n.a, x) && test(n.b, x);
			case "or":
				return test(n.a, x) || test(n.b, x);
		}
	};
	return (x) => test(tree, x);
}
