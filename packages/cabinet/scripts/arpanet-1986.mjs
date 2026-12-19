#!/usr/bin/env node
// Mike Brescia's ARPANET line table of 30 May 1986 as an arpanet-zoo network
// description (networks/<name>.json format, doc/design.md in arpanet-zoo).
//
//   node scripts/arpanet-1986.mjs [table] [out.json]
//
// Input: reference/arpanet-1986/brescia-1986-05-30.txt, lines of the form
//   net 10 line  45 LINC(10,2)    MIT77(77,1)   land       50
// (line number, each end as NAME(imp, modem port), medium, speed in kbps).
//
// The zoo runs the IMP 3050 program: IMP numbers 0-63, five modem lines an
// IMP, modem lines numbered per IMP in the order of "lines".  The 1986 table
// has IMP numbers up to 126 and modem ports 0-6.  So:
//   * an IMP keeps its 1986 number when it is 63 or less; the others get the
//     lowest free numbers from 1 up, in order of their 1986 numbers;
//   * lines are listed in order of the 1986 line number;
//   * every IMP and line carries what the table said in "history".

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = process.argv[2] || join(here, '../reference/arpanet-1986/brescia-1986-05-30.txt');
const out = process.argv[3] || join(here, '../reference/arpanet-1986/arpanet-1986.json');

const re = /^net 10 line +(\d+) +(\w+)\((\d+),(\d+)\) +(\w+)\((\d+),(\d+)\) +([\w-]+) +([\d.]+)/;
const rows = [];
const imp1986 = new Map();          // name -> 1986 IMP number
for (const l of readFileSync(src, 'latin1').split('\n')) {
	const m = re.exec(l);
	if (!m) continue;
	const [, line, a, an, ap, b, bn, bp, medium, kbps] = m;
	for (const [n, x] of [[a, +an], [b, +bn]]) {
		if (imp1986.has(n) && imp1986.get(n) !== x) throw new Error(`${n}: IMP ${imp1986.get(n)} and ${x}`);
		imp1986.set(n, x);
	}
	rows.push({ line: +line, a, ap: +ap, b, bp: +bp, medium, kbps: +kbps });
}

const byNumber = [...imp1986].sort((x, y) => x[1] - y[1]);
const used = new Set(byNumber.filter(([, n]) => n <= 63).map(([, n]) => n));
const number = new Map();
let free = 1;
for (const [name, n] of byNumber) {
	if (n <= 63) { number.set(name, n); continue; }
	while (used.has(free)) free++;
	used.add(free);
	number.set(name, free);
}
if (used.size > 63) throw new Error('more than 63 IMPs');

const degree = new Map();
for (const r of rows) for (const n of [r.a, r.b]) degree.set(n, (degree.get(n) || 0) + 1);
for (const [n, d] of degree) if (d > 5) throw new Error(`${n}: ${d} lines (the IMP program has five)`);

// MIT and BBN: the IMPs that join the MIT hosts to BBN, where the NOC was.
const live = ['MIT6', 'MIT44', 'MIT77', 'CCA', 'RCC5', 'BBN63', 'BBN82', 'HARV'];

rows.sort((x, y) => x.line - y.line);
const net = {
	name: 'arpanet-1986',
	description: 'the ARPANET of May 1986: every IMP and line of the table Mike Brescia (BBN) mailed Don Hopkins on 30 May 1986; IMPs only, no hosts yet',
	inherit: { from: '../network.json', keys: ['sources', 'settings', 'portoffset', 'runtime'] },
	history: {
		date: '1986-05-30',
		source: 'Mike Brescia <brescia@bbnccv.arpa> to Don Hopkins, "Re: network maps", 30 May 86: "the line number (arbitrary identifier) and then the imp at each end, along with the modem port number at each imp"',
		data: 'reference/arpanet-1986/brescia-1986-05-30.txt in WillWrightShowForFood packages/cabinet, made into this file by scripts/arpanet-1986.mjs',
		numbers: 'IMPs numbered 63 or less keep their 1986 number; the others (1986 numbers 68-126) get the lowest free numbers, their 1986 number in history.number',
		modems: 'the IMP 3050 program numbers modem lines 1-5 per IMP in the order of "lines" (here the 1986 line number); the 1986 C/30 modem ports are in each line\'s history.ports',
		imp_types: 'in 1986 these were mostly C/30 IMPs; all run here as H316 with the IMP 3050 program',
		pseudoscientific: 'Don\'s PSIBER pictures of this map, one page per IMP: www.art.net/~hopkins/Don/arpanet/index-large.html, later donhopkins.com/home/catalog/arpanet/'
	},
	live: {
		imps: live.map(n => number.get(n)),
		note: 'MIT (MIT6, MIT44, MIT77), CCA, RCC5, BBN63, BBN82 and HARV: the IMPs between MIT and BBN'
	},
	imps: byNumber.map(([name, n]) => ({
		number: number.get(name),
		site: name,
		type: 'IMP',
		history: { name, number: n }
	})).sort((x, y) => x.number - y.number),
	lines: rows.map(r => ({
		imps: [number.get(r.a), number.get(r.b)],
		history: { line: r.line, ends: [r.a, r.b], ports: [r.ap, r.bp], medium: r.medium, kbps: r.kbps }
	})),
	hosts: []
};

writeFileSync(out, JSON.stringify(net, null, 1) + '\n');
console.log(`${out}: ${net.imps.length} IMPs, ${net.lines.length} lines; renumbered:`,
	byNumber.filter(([, n]) => n > 63).map(([name, n]) => `${name} ${n}->${number.get(name)}`).join(', '));
