/**
 * Branches back to IF, BEGIN and the rest: for a colon definition's threads and for machine code,
 * which Don's assembler gives the same structures with commas after their names.
 */
export type Step = { at: number; next: number; kind?: "if" | "jump" | "do" | "loop"; to?: number };
export type Role = "IF" | "ELSE" | "WHILE" | "UNTIL" | "AGAIN" | "REPEAT" | "DO" | "LOOP";
export type Structure = { role: Map<number, Role>; /** THENs, then BEGINs, before the step at an address. */ thens: Map<number, number>; begins: Map<number, number> };

export function structure(steps: readonly Step[], again = true): Structure {
	const out: Structure = { role: new Map(), thens: new Map(), begins: new Map() };
	const starts = new Set(steps.map((s) => s.at));
	const end = steps.at(-1)?.next ?? 0;
	const byNext = new Map(steps.map((s) => [s.next, s]));
	// A place is twice its address: THEN is just before it, BEGIN on it, the step itself just after.
	type Try = { spans: [number, number][]; roles: [Step, Role][]; then?: number; begin?: number; size: number };
	const joined: Try[] = [];
	const simple: Try[] = [];
	for (const s of steps) {
		if (s.kind === undefined || s.kind === "do" || s.to === undefined) continue;
		const { at, to } = s;
		const on = at * 2 + 1;
		if (!(starts.has(to) || to === end)) continue;
		if (s.kind === "loop") {
			const d = byNext.get(to);
			if (d?.kind === "do" && to <= at) joined.push({ spans: [[d.at * 2 + 1, on]], roles: [[d, "DO"], [s, "LOOP"]], size: at - d.at });
		} else if (to <= at) {
			if (s.kind === "if" || again) (s.kind === "if" ? joined : simple).push({ spans: [[to * 2, on]], roles: [[s, s.kind === "if" ? "UNTIL" : "AGAIN"]], begin: to, size: at - to });
		} else if (s.kind === "if") {
			const j = byNext.get(to);
			if (j?.kind === "jump" && j.at > at && j.to !== undefined && (starts.has(j.to) || j.to === end)) {
				const jon = j.at * 2 + 1;
				if (j.to >= to) joined.push({ spans: [[on, jon], [jon, j.to * 2 - 1]], roles: [[s, "IF"], [j, "ELSE"]], then: j.to, size: j.to - at });
				else if (j.to <= at) joined.push({ spans: [[j.to * 2, on], [on, jon]], roles: [[s, "WHILE"], [j, "REPEAT"]], begin: j.to, size: to - j.to });
			}
			simple.push({ spans: [[on, to * 2 - 1]], roles: [[s, "IF"]], then: to, size: to - at });
		}
	}
	const taken: [number, number][] = [];
	const crosses = ([a, b]: [number, number]): boolean => taken.some(([c, d]) => (a < c && c < b && b < d) || (c < a && a < d && d < b));
	for (const list of [joined, simple])
		for (const t of list.sort((x, y) => x.size - y.size)) {
			if (t.roles.some(([s]) => out.role.has(s.at)) || t.spans.some(crosses)) continue;
			taken.push(...t.spans);
			for (const [s, r] of t.roles) out.role.set(s.at, r);
			if (t.then !== undefined) out.thens.set(t.then, (out.thens.get(t.then) ?? 0) + 1);
			if (t.begin !== undefined) out.begins.set(t.begin, (out.begins.get(t.begin) ?? 0) + 1);
		}
	return out;
}
