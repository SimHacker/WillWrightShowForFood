import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { parse } from "yaml";
import { TYPE5_CODES } from "../sparc/sunkbd.js";
import { InputMapper, Library, device, hostFrom, isKeyboard, isPointer, layout, resolveStack, type Host, type HostKey, type Layer } from "./index.js";

const root = new URL("../../input/", import.meta.url);

function library(dir: string): Library {
	const lib = new Library();
	for (const f of readdirSync(new URL(`${dir}/`, root)).filter((f) => f.endsWith(".yml")))
		lib.add(parse(readFileSync(new URL(`${dir}/${f}`, root), "utf8")), `input/${dir}/${f}`);
	return lib;
}

const devices = library("devices");
const lib = library("layers");
const mac: Host = { os: "mac", pointer: "mouse", touch: false };
const windows: Host = { os: "windows", pointer: "mouse", touch: false };
const sunKbd = () => {
	const d = device(devices, "sun-type5");
	assert.ok(isKeyboard(d));
	return d;
};
const sunMouse = () => {
	const d = device(devices, "sun-mouse");
	assert.ok(isPointer(d));
	return d;
};
const mapper = (ids: string[], host: Host, extra: Layer[] = []) => new InputMapper(resolveStack(lib, ids, host, extra), sunKbd(), sunMouse());
const k = (code: string, down: boolean, mods: Partial<HostKey> = {}): HostKey => ({ code, down, shift: false, ctrl: false, alt: false, meta: false, ...mods });

test("the input files load with no problems", () => {
	for (const l of [devices, lib]) {
		assert.deepEqual(l.problems, []);
		for (const id of l.ids()) l.resolve(id);
	}
});

test("the Type 5's keys send the scan codes the keyboard emulator has", () => {
	const kb = sunKbd();
	assert.equal(Object.keys(kb.keys).length, 118);
	for (const [id, key] of Object.entries(kb.keys)) {
		// The browser's Backspace is the host's Delete, which TYPE5_CODES sends as the Sun's Delete;
		// the Sun's own Back Space key is 0x2b.
		if (id === "Backspace") assert.equal(key.code, 0x2b);
		else if (id in TYPE5_CODES) assert.equal(key.code, TYPE5_CODES[id], id);
	}
});

test("the Type 5's layout places every key, the function row apart", () => {
	const { keys, problems } = layout(sunKbd());
	assert.deepEqual(problems, []);
	assert.equal(keys.length, 118);
	assert.deepEqual(
		keys.filter((x) => x.id === "Help" || x.id === "Stop" || x.id === "NumpadAdd").map((x) => [x.id, x.col, x.row, x.w, x.h]),
		[
			["Help", 1, 1, 8, 1],
			["Stop", 1, 3, 4, 1],
			["NumpadAdd", 99, 4, 4, 2]
		]
	);
});

test("the Sun workstation maps every host key as the page did, Option as Meta", () => {
	const m = mapper(["sun-workstation"], mac);
	const OPTION: Record<string, number> = { AltLeft: 0x78, AltRight: 0x7a };
	for (const code of Object.keys(TYPE5_CODES)) {
		if (code in m.keyboard.keys && !(code in TYPE5_CODES)) continue;
		const r = m.key(k(code, true));
		if (code === "MetaLeft" || code === "MetaRight") {
			assert.equal(r.browser, true, code);
			continue;
		}
		if (["Stop", "Again", "Props", "Undo", "Front", "Copy", "Open", "Paste", "Find", "Cut", "Help"].includes(code)) continue;
		assert.deepEqual(r.out, [{ type: "key", code: OPTION[code] ?? TYPE5_CODES[code], down: true }], code);
		m.key(k(code, false));
	}
});

test("Command chords: the Sun's Copy on a Mac, the browser's otherwise", () => {
	const m = mapper(["openwindows"], mac);
	assert.deepEqual(m.key(k("MetaLeft", true, { meta: true })), { out: [], browser: true });
	// A tap at once: macOS sends no key-up for C while Command is down.
	assert.deepEqual(m.key(k("KeyC", true, { meta: true })).out, [
		{ type: "key", code: 0x33, down: true },
		{ type: "key", code: 0x33, down: false }
	]);
	assert.deepEqual(m.key(k("KeyC", true, { meta: true, repeat: true })), { out: [], browser: false }, "its repeats are swallowed");
	assert.deepEqual(m.key(k("KeyC", false, { meta: true })), { out: [], browser: false }, "and its key-up, if one comes");
	assert.deepEqual(m.key(k("KeyC", true, { meta: true })).out.length, 2, "and it taps again the next time");
	assert.equal(m.key(k("KeyR", true, { meta: true })).browser, true);
	assert.deepEqual(m.key(k("Slash", true, { meta: true })).out, [
		{ type: "key", code: 0x76, down: true },
		{ type: "key", code: 0x76, down: false }
	]);
});

test("NeMACS leaves the Command chords to the browser, and Control chords to Emacs", () => {
	const m = mapper(["nemacs"], mac);
	assert.equal(m.key(k("KeyC", true, { meta: true })).browser, true);
	assert.deepEqual(m.key(k("ControlLeft", true, { ctrl: true })).out, [{ type: "key", code: 0x4c, down: true }]);
	assert.deepEqual(m.key(k("KeyC", true, { ctrl: true })).out, [{ type: "key", code: 0x66, down: true }]);
});

test("a chord with a modifier already sent lets it go around the chord", () => {
	const user: Layer = { id: "user", kind: "user", options: { "edit-keys": { on: true } } };
	const m = mapper(["sun-workstation"], windows, [user]);
	assert.deepEqual(m.key(k("ControlLeft", true, { ctrl: true })).out, [{ type: "key", code: 0x4c, down: true }]);
	assert.deepEqual(m.key(k("KeyC", true, { ctrl: true })).out, [
		{ type: "key", code: 0x4c, down: false },
		{ type: "key", code: 0x33, down: true }
	]);
	assert.deepEqual(m.key(k("KeyC", false, { ctrl: true })).out, [
		{ type: "key", code: 0x33, down: false },
		{ type: "key", code: 0x4c, down: true }
	]);
	assert.deepEqual(m.key(k("ControlLeft", false)).out, [{ type: "key", code: 0x4c, down: false }]);
});

test("the person's layer turns Option back to the browser", () => {
	const user: Layer = { id: "user", kind: "user", options: { "host-keys": { map: { AltLeft: "browser", AltRight: "browser" } } } };
	const m = mapper(["sun-workstation"], mac, [user]);
	assert.equal(m.key(k("AltLeft", true, { alt: true })).browser, true);
	assert.equal(m.key(k("KeyX", true, { alt: true })).browser, true);
});

test("a trackpad on a Mac: Command-click is the middle button", () => {
	const m = mapper(["openwindows", "trackpad"], mac);
	const b = (button: number, down: boolean, meta = false, shift = false) => m.button({ button, down, meta, shift, ctrl: false, alt: false });
	assert.deepEqual(b(0, true, true).out, [{ type: "button", n: 1, down: true }]);
	assert.deepEqual(b(0, false).out, [{ type: "button", n: 1, down: false }]);
	assert.deepEqual(b(0, true, false, true).out, [{ type: "button", n: 0, down: true }]);
	assert.deepEqual(b(0, false).out, [{ type: "button", n: 0, down: false }]);
	assert.deepEqual(b(3, true).out, []);
});

test("layers stack by kind, whatever order they are named in", () => {
	const r = resolveStack(lib, ["nemacs", "trackpad", "openwindows"], mac);
	assert.deepEqual(
		r.layers.map((l) => `${l.kind}:${l.id}`),
		["machine:sun-workstation", "window-system:openwindows", "toolkit:lite", "app:nemacs", "devices:trackpad"]
	);
	assert.deepEqual(r.devices, { keyboard: "sun-type5", mouse: "sun-mouse" });
	assert.equal(r.options["edit-keys"]!.on, false);
	assert.deepEqual(r.options["edit-keys"]!.from, ["sun-workstation", "nemacs"]);
});

test("the 340's light pen is a device like the others", () => {
	const pen = device(devices, "type340-light-pen");
	assert.ok(isPointer(pen));
	assert.deepEqual(pen.states, [0, 1, 2]);
	assert.equal(pen.buttons.tip!.n, 0);
});

test("the Type 4: the Type 5's codes where they share keys, its own where not, laid out as MAME has it", () => {
	const t4 = device(devices, "sun-type4");
	assert.ok(isKeyboard(t4));
	assert.equal(t4["layout-code"], 0x00);
	assert.equal(device(devices, "sun-type5")["layout-code"], 0x21);
	assert.equal(t4.keys.ArrowUp, undefined);
	assert.equal(t4.keys.AudioVolumeMute, undefined);
	assert.equal(t4.keys.NumpadEqual?.code, 0x2d);
	assert.equal(t4.keys.LineFeed?.code, 0x6f);
	assert.equal(t4.keys.Help?.code, 0x76);
	const { keys, problems } = layout(t4);
	assert.deepEqual(problems, []);
	assert.equal(keys.length, Object.keys(t4.keys).length, "every key placed once");
	assert.equal(new Set(keys.map((k) => k.id)).size, keys.length);
});

test("hostFrom: an iPad that says it is a Mac is told by its touch points", () => {
	assert.deepEqual(hostFrom({ platform: "MacIntel", userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", maxTouchPoints: 0 }), { os: "mac", pointer: "mouse", touch: false });
	assert.deepEqual(hostFrom({ platform: "MacIntel", userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", maxTouchPoints: 5 }), { os: "ios", pointer: "touch", touch: true });
	assert.equal(hostFrom({ platform: "Win32", userAgent: "Windows NT 10.0", maxTouchPoints: 10 }).os, "windows", "a Windows laptop with a touch screen is still a mouse machine");
	assert.equal(hostFrom({ platform: "Linux armv8l", userAgent: "Android 14", maxTouchPoints: 5 }).pointer, "touch");
});

test("after a Command chord whose key-up never came, the key typed plainly goes down and up", () => {
	const m = mapper(["openwindows"], mac);
	m.key(k("KeyC", true, { meta: true }));
	assert.deepEqual(m.key(k("KeyC", true)).out, [{ type: "key", code: 0x66, down: true }]);
	assert.deepEqual(m.key(k("KeyC", false)).out, [{ type: "key", code: 0x66, down: false }]);
});

test("HyperLook: Command-E is Meta-E on a Mac, the clipboard and Help everywhere, F1 is Help", () => {
	const META = TYPE5_CODES.MetaLeft!, E = TYPE5_CODES.KeyE!;
	const m = mapper(["hyperlook"], mac);
	assert.deepEqual(m.key(k("KeyE", true, { meta: true })).out, [
		{ type: "key", code: META, down: true },
		{ type: "key", code: E, down: true },
		{ type: "key", code: E, down: false },
		{ type: "key", code: META, down: false }
	]);
	assert.deepEqual(m.key(k("KeyI", true, { meta: true })).out.map((x) => x.type === "key" && x.code), [TYPE5_CODES.Props, TYPE5_CODES.Props]);
	assert.deepEqual(m.key(k("F1", true)).out, [{ type: "key", code: TYPE5_CODES.Help, down: true }]);
	assert.deepEqual(m.key(k("F1", false)).out, [{ type: "key", code: TYPE5_CODES.Help, down: false }]);

	const w = mapper(["hyperlook"], windows);
	assert.deepEqual(w.key(k("ControlLeft", true, { ctrl: true })).out, [{ type: "key", code: 0x4c, down: true }]);
	assert.deepEqual(w.key(k("KeyC", true, { ctrl: true })).out, [
		{ type: "key", code: 0x4c, down: false },
		{ type: "key", code: TYPE5_CODES.Copy, down: true }
	], "Control-C is Copy in HyperLook on Windows");
	w.key(k("KeyC", false, { ctrl: true }));
	assert.deepEqual(w.key(k("KeyE", true, { ctrl: true })).out, [{ type: "key", code: E, down: true }], "Control-E stays Control-E: a field's end of line");
	w.key(k("KeyE", false, { ctrl: true }));
	w.key(k("ControlLeft", false));
	assert.deepEqual(w.key(k("AltLeft", true, { alt: true })).out, [{ type: "key", code: META, down: true }], "Alt is Meta");
	assert.deepEqual(w.key(k("KeyE", true, { alt: true })).out, [{ type: "key", code: E, down: true }], "so Alt-E is Meta-E");
	w.key(k("KeyE", false, { alt: true }));
	w.key(k("AltLeft", false));
	assert.deepEqual(w.key(k("PageDown", true)).out, [{ type: "key", code: TYPE5_CODES.Numpad3, down: true }], "Page Down is the keypad's R15, HyperLook's next card");
	assert.deepEqual(m.key(k("Home", true)).out, [{ type: "key", code: TYPE5_CODES.Numpad7, down: true }], "Home is R7, the home card");
});
