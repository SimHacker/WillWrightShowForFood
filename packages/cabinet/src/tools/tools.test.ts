import assert from "node:assert/strict";
import { test } from "node:test";
import { TOOLS, checkValues, findTool, openVolume, parseWords, schemaOf, type ToolContext } from "./index.js";

/** Files in memory: what a page's context is. */
function memory(): ToolContext & { files: Map<string, Uint8Array> } {
	const files = new Map<string, Uint8Array>();
	return {
		files,
		async read(ref) {
			const b = files.get(ref);
			if (!b) throw new Error(`no ${ref}`);
			return b.slice();
		},
		async write(ref, bytes) {
			files.set(ref, bytes.slice());
		},
		exists: async (ref) => files.has(ref),
	};
}
const say = async (ctx: ToolContext, line: string): Promise<any> => {
	const { tool, rest } = findTool(TOOLS, line.split(" "))!;
	return tool.run(ctx, parseWords(tool, rest));
};
const text = (b: Uint8Array): string => new TextDecoder().decode(b);

test("a text file goes from the pipe to DOS 3.3 to ProDOS to Pascal and back out", async () => {
	const ctx = memory();
	ctx.files.set("-", new TextEncoder().encode("HELLO\nWORLD\n"));
	await say(ctx, "disk new a.dsk dos33");
	await say(ctx, "disk new b.po prodos WORK");
	await say(ctx, "disk new c.dsk pascal PAS");
	await say(ctx, "disk put a.dsk - NOTE --kind text");
	await say(ctx, "disk mkdir b.po DOCS");
	await say(ctx, "disk cp a.dsk NOTE b.po DOCS/NOTE");
	await say(ctx, "disk cp b.po DOCS/NOTE c.dsk NOTE.TEXT");
	assert.equal(text(await say(ctx, "disk cat b.po DOCS/NOTE")), "HELLO\nWORLD\n");
	assert.equal(text(await say(ctx, "disk cat c.dsk NOTE.TEXT")), "HELLO\nWORLD\n");
	for (const d of ["a.dsk", "b.po", "c.dsk"]) assert.deepEqual(await say(ctx, `disk check ${d}`), { ok: true, problems: [] }, d);
});

test("a program keeps its kind, address and length across file systems", async () => {
	const ctx = memory();
	const bytes = Uint8Array.from({ length: 700 }, (_, i) => i & 255);
	ctx.files.set("prog", bytes);
	await say(ctx, "disk new a.dsk dos33");
	await say(ctx, "disk new b.po prodos");
	await say(ctx, "disk put a.dsk prog PROG --address $6000");
	await say(ctx, "disk cp a.dsk PROG b.po");
	const f = openVolume(ctx.files.get("b.po")!, "b.po").read("PROG");
	assert.deepEqual([f.kind, f.type, f.address], ["binary", "BIN", 0x6000]);
	assert.deepEqual(f.bytes, bytes);
	await say(ctx, "disk mv b.po PROG GAME");
	await say(ctx, "disk rm a.dsk PROG");
	assert.deepEqual((await say(ctx, "disk catalog b.po")).files.map((x: any) => x.path), ["GAME"]);
	assert.deepEqual((await say(ctx, "disk ls a.dsk")).files, []);
});

test("mistakes are said before anything is written", async () => {
	const ctx = memory();
	await say(ctx, "disk new a.dsk dos33");
	await assert.rejects(() => say(ctx, "disk new a.dsk prodos"), /exists/);
	await assert.rejects(() => say(ctx, "disk new b.dsk cpm"), /one of prodos/);
	await assert.rejects(() => say(ctx, "disk ls"), /disk is missing/);
	await assert.rejects(() => say(ctx, "disk ls a.dsk --wide"), /no --wide/);
	await assert.rejects(() => say(ctx, "disk cat a.dsk NOPE"), /no NOPE/);
});

test("every tool has a schema and a name MCP can take", () => {
	for (const t of TOOLS) {
		assert.match(t.name.replace(" ", "_"), /^[a-z]+_[a-z]+$/);
		const s = schemaOf(t) as { required: string[]; properties: Record<string, unknown> };
		for (const r of s.required) assert.ok(s.properties[r]);
	}
	const put = findTool(TOOLS, ["disk", "put"])!.tool;
	assert.equal(checkValues(put, { disk: "a", from: "b", address: 8192 }).address, 8192);
	assert.throws(() => checkValues(put, { disk: "a", from: "b", bogus: 1 }), /no bogus/);
});
