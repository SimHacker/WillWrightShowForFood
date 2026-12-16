import assert from "node:assert/strict";
import { test } from "node:test";
import { cable } from "./line.js";
import { parseCity, parseTiles, SimCityCity, TILE, tclList, tclWord } from "./simcity-city.js";
import { SimCityTcl } from "./simcity-tcl.js";

test("tclList reads braces, quotes and backslashes as Tcl does", () => {
	assert.deepEqual(tclList("a {b c} {} {d {e f}} \"g h\" i\\ j"), ["a", "b c", "", "d {e f}", "g h", "i j"]);
	assert.deepEqual(tclList("  "), []);
});

test("tclWord keeps a word whole, and tclList gives it back", () => {
	for (const s of ["plain", "two words", "", "a{b", "x}", "end\\", "[exec rm]", "$x", "q\"uote", "{ok}"]) {
		assert.deepEqual(tclList(tclWord(s)), [s], s);
	}
	assert.equal(tclWord("[exec rm]"), "{[exec rm]}");
});

test("parseCity names SCNCity's pairs, as SimCity 2.17 answered", () => {
	const c = parseCity("CityName {} Year 1900 Funds 20000 TaxRate 7 Speed 0 GameLevel 0 Disasters 1 AutoBudget 1 AutoBulldoze 1 AutoGoto 1 Sound 1 FireFund 100 PoliceFund 100 RoadFund 100");
	assert.equal(c.name, "");
	assert.equal(c.year, 1900);
	assert.equal(c.funds, 20000);
	assert.equal(c.tax, 7);
	assert.equal(c.speed, 0);
	assert.equal(c.disasters, true);
	assert.deepEqual(c.funding, { fire: 100, police: 100, road: 100 });
	assert.equal(c.evaluation, null);
	assert.equal(c.demand, null);
});

test("parseCity reads the kept UISet arguments", () => {
	const ev = "{1} {512} {CRIME} {TRAFFIC} {} {} {23%} {11%} {} {} {12,340} {+1,200} {$1,234,000} {TOWN} {Easy} {61%} {39%} {City Evaluation  1904}";
	const c = parseCity(`CityName Haywards Year 1904 UISetDate {{Mar 1904} 2 1904} UISetDemand {120 -40 300} UISetEvaluation {${ev}} UISetMessage {{Fire reported !} status}`);
	assert.equal(c.name, "Haywards");
	assert.equal(c.date, "Mar 1904");
	assert.equal(c.month, 2);
	assert.deepEqual(c.demand, { r: 120, c: -40, i: 300 });
	assert.equal(c.evaluation?.population, 12340);
	assert.equal(c.evaluation?.delta, 1200);
	assert.equal(c.evaluation?.assessed, 1234000);
	assert.deepEqual(c.evaluation?.problems, [
		{ problem: "CRIME", percent: 23 },
		{ problem: "TRAFFIC", percent: 11 },
	]);
	assert.equal(c.evaluation?.cityClass, "TOWN");
	assert.equal(c.evaluation?.approve, 61);
	assert.equal(c.message, "Fire reported !");
});

test("parseTiles reads hex rows; a tile's flags are above its number", () => {
	const t = parseTiles("0002000280f4\n000000000004", 50, 40, 3, 2);
	assert.deepEqual([...t.tiles], [2, 2, 0x80f4, 0, 0, 4]);
	const v = t.tiles[2] as number;
	assert.equal(v & TILE.number, 0xf4);
	assert.ok(v & TILE.powered);
});

test("SimCityCity: what it sends, and the checks before", async () => {
	const sent: string[] = [];
	const city = new SimCityCity(async (code) => {
		sent.push(code);
		if (code.startsWith("SCNTiles")) return "00010002\n00030004";
		if (code.startsWith("sim Tile")) return "-32524";
		return "ok";
	});
	await city.set("tax", 0);
	await city.set("name", "New {Haywards}");
	await city.set("disasters", false);
	await assert.rejects(city.set("tax", 21), /0 to 20/);
	const t = await city.tiles(118, 98, 10, 10);
	assert.deepEqual([t.x, t.y, t.w, t.h], [118, 98, 2, 2]);
	assert.equal(await city.tile(5, 5), 0x80f4);
	await assert.rejects(city.tile(120, 0), /off the map/);
	await city.say("hello [world]");
	assert.deepEqual(sent, ["sim TaxRate 0", "sim CityName {New {Haywards}}", "sim Disasters 0", "SCNTiles 118 98 2 2", "sim Tile 5 5", "DoSendMessage {SimCity's angel: hello [world]}"]);
});

test("SimCityTcl hears events on the e channel", () => {
	const [page, guest] = cable();
	const sc = new SimCityTcl(page);
	const heard: [string, string][] = [];
	const off = sc.onEvent((k, t) => heard.push([k, t]));
	guest.write("e message Fire reported !\n");
	off();
	guest.write("e message gone\n");
	assert.deepEqual(heard, [["message", "Fire reported !"]]);
	sc.close();
});

test("SimCityCity on an older simcitynet.tcl: plain Tcl does SCNCity's and SCNTiles' work", async () => {
	const sent: string[] = [];
	const city = new SimCityCity(async (code) => {
		sent.push(code);
		if (code.startsWith("SCN")) throw new Error(`invalid command name "${code.split(" ")[0]}"`);
		if (code.startsWith("set r {}; foreach")) return "CityName {} Year 1900 Funds 20000";
		return "00020004";
	});
	assert.equal((await city.state()).funds, 20000);
	assert.deepEqual([...(await city.tiles(0, 0, 2, 1)).tiles], [2, 4]);
	assert.match(sent[1] as string, /^set r \{\}; foreach k \{CityName Year Funds TaxRate/);
	assert.match(sent[3] as string, /for \{set j 0\} \{\$j < 1\}.*\{\$i < 2\}.*join \$r "\\n"$/);
	await assert.rejects(new SimCityCity(async () => Promise.reject(new Error("no answer"))).state(), /no answer/);
});
