import assert from "node:assert/strict";
import { test } from "node:test";
import { parse } from "yaml";
import { unpackZip } from "../save/zip.js";
import { DUMP_FORMAT, dumpStore, dumpYaml, dumpZip, walkKorz, type DumpEntry } from "./dump.js";
import { block7Node, compiler7Node, dispatchNode, seaNode, type KorzNode } from "./inspect.js";
import { KorzPdp7 } from "./pdp7.js";

/** LAC 200, TAD 201, DAC 200, JMP 100: one compiled block. */
function looping(): KorzPdp7 {
	const m = new KorzPdp7({ coreWords: 0o20000, korz: "compile" });
	[0o200200, 0o340201, 0o040200, 0o600100].forEach((w, i) => m.write(0o100 + i, w));
	m.write(0o201, 1);
	m.pc = 0o100;
	const clock = { cycles: 0, next: 1000, until: 1000 };
	while (clock.cycles < clock.until) {
		m.runBatch!(clock);
		clock.cycles += 1;
	}
	return m;
}

const roots = (m: KorzPdp7): KorzNode[] => [compiler7Node(m.compiler!), seaNode("cpu", "PDP-7 CPU sea", m.sea), dispatchNode()];

const find = (list: DumpEntry[] | undefined, id: string): DumpEntry => {
	const e = list?.find((k) => k.id === id);
	assert.ok(e, `no ${id} in ${list?.map((k) => k.id).join(", ")}`);
	return e;
};

test("dump: a PDP-7's tree as a directory, generated source as .js, descriptions as .txt", () => {
	const m = looping();
	const store = dumpStore({ machine: "pdp7", roots: roots(m), info: { rung: "compile", pc: m.pc }, made: new Date(0) });
	const man = parse(store.text("manifest.yml"));
	assert.equal(man.format, DUMP_FORMAT);
	assert.equal(man.machine, "pdp7");
	assert.equal(man.rung, "compile");
	assert.equal(man.made, "1970-01-01T00:00:00.000Z");
	assert.equal(man.truncated, false);
	const tree: DumpEntry[] = parse(store.text("tree.yml"));
	assert.equal(man.nodes > 10, true);
	const blk = find(find(find(tree, "compiler").children, "blocks").children, "00100");
	assert.equal(blk.addr, 0o100);
	assert.equal(blk.file, "nodes/compiler/blocks/00100.js");
	assert.match(store.text(blk.file!), /function korz7_blk_100/);
	assert.match(find(tree, "compiler").file ?? "", /^nodes\/compiler\/_\.txt$/);
	assert.ok(store.has("README.md"));
	for (const [path] of store.files) assert.doesNotMatch(path, /[^A-Za-z0-9._~/-]/, path);
});

test("dump: a text that appears twice is written once, and the second names the first", () => {
	const m = looping();
	const b = m.compiler!.list()[0]!;
	const twice: KorzNode[] = [
		{ id: "a", label: "a", children: () => [block7Node(b)] },
		{ id: "b", label: "b", children: () => [block7Node(b)] },
	];
	const w = walkKorz(twice);
	assert.equal(w.files.size, 1);
	assert.equal(find(w.tree[1]!.children, "00100").same, "a / 00100");
});

test("dump: limits stop the walk and say so; a branch that throws is recorded", () => {
	const wide: KorzNode[] = [{ id: "w", label: "wide", children: () => Array.from({ length: 30 }, (_, i) => ({ id: String(i), label: String(i), text: `n${i}` })) }];
	const w = walkKorz(wide, { limits: { perBranch: 10 } });
	assert.equal(w.tree[0]!.children!.length, 10);
	assert.equal(w.tree[0]!.more, 20);
	assert.equal(w.truncated, true);
	const deep = (d: number): KorzNode => ({ id: `d${d}`, label: "deep", children: () => [deep(d + 1)] });
	let e: DumpEntry | undefined = walkKorz([deep(0)], { limits: { depth: 3 } }).tree[0];
	while (e?.children?.length) e = e.children[0];
	assert.equal(e?.more, -1);
	const bad: KorzNode[] = [{ id: "x", label: "x", children: () => { throw new Error("machine gone"); } }];
	assert.equal(walkKorz(bad).tree[0]!.error, "machine gone");
	const ids: KorzNode[] = [{ id: "PDP-7 CPU", label: "1", text: "x" }, { id: "PDP-7/CPU", label: "2", text: "y" }];
	assert.deepEqual([...walkKorz(ids).files.keys()], ["PDP-7_CPU.txt", "PDP-7_CPU~2.txt"]);
});

test("dump: one YAML document with the texts inline, and a zip with the snapshot", async () => {
	const m = looping();
	const doc = parse(dumpYaml({ machine: "pdp7", roots: roots(m) }));
	assert.equal(doc.manifest.format, DUMP_FORMAT);
	const blk = find(find(find(doc.tree, "compiler").children, "blocks").children, "00100");
	assert.match(blk.text ?? "", /function korz7_blk_100/);
	const snap = { cycles: 1000, files: [["cpu.yml", new TextEncoder().encode("pc: 64\n")]] as [string, Uint8Array][] };
	const zip = await dumpZip({ machine: "pdp7", roots: roots(m), snapshot: snap, made: new Date(2026, 11, 1, 3, 5, 0) });
	assert.equal(zip.name, "korz-pdp7-20261201-030500.zip");
	const back = await unpackZip(zip.bytes);
	assert.equal(back.text("snapshot/cpu.yml"), "pc: 64\n");
	assert.equal(parse(back.text("manifest.yml")).snapshot.cycles, 1000);
});
