#!/usr/bin/env node
// mx, the machine x-ray CLI (LINES.md, "mx, the machine x-ray CLI"): talks to running machines over
// the machine link, as a person or a language model would at a terminal. Listings print as ps and
// netstat would; --json and --yaml print the same records as data.
//
//   mx [--to local:DIR] [--machine NAME] [--json|--yaml] COMMAND ...
//
//   ls                              the machines, their ports, screens and what they can do
//   ps [NAME|PID]                   processes, from the kernel's memory
//   stat                            host, uptime, load, memory, CPU, disks
//   files PID|NAME                  a process's open files, sockets and terminals
//   net                             every socket, with the processes holding it (pipes too)
//   queued SOCKET [rcv|snd]         the bytes waiting in a socket, from net's socket column
//   read PORT [--since MARK]        a port's transcript, and its mark for next time
//   write PORT TEXT                 characters to a port (\r, \n, \t, \xHH work)
//   port PORT [--raw]               a terminal on a port: lines go with Return; --raw sends each key, ^] quits
//   type TEXT                       keys on the keyboard
//   click X,Y [--screen N] [--button 1|2|3]
//   shot [SCREEN] [--rect X,Y,W,H] [--name NAME]
//   expect PORT PATTERN... [--re|--glob] [--timeout S] [--since MARK]
//                                   waits for the first pattern; prints the match; exit 1 on timeout
//   play FILE.yml|-                 program steps (src/stream/program.ts), with expect cases
//   save NAME                       a snapshot of the running machine
//   peek ADDR [COUNT]               words of memory through the MMU (hex address)
//   truss [PID|NAME...] [--calls read,write] [--fd 0,1] [--bytes N]
//                                   system calls as they return, truss from outside
//   tap PID|NAME FD                 the bytes a process reads and writes on a descriptor, raw
//   watch                           events from slots: stops, emits, errors
//   break ADDR [--ctx N] [--by BY]  stop before the instruction at ADDR (hex)
//   slot add FILE|JSON | slot ls | slot rm BY
//                                   Korz slots as data (src/sparc/slots.ts)
//   resume                          let a machine a slot stopped run on
//   sh CMD... [--sh] [--port P] [--timeout S]
//                                   a command at the console's shell (csh; --sh for sh), its output
//                                   through /dev/ttya, exiting with its status
//   rsh CMD... [--host H]           a script run by /bin/sh as root, by Titan's rsh, on tumtum or H:
//                                   no keyboard, so whatever window has the focus keeps it; - reads stdin
//   get URL [-o FILE] [-i]          a page or file over HTTP, from Titan's TCP: http://titan/,
//                                   the guest's http://tumtum/; a bare /PATH is Titan's. -i: headers too
//   head URL                        the status line and headers
//   put URL FILE|-                  a file up (Titan keeps it at /files/NAME)
//   post URL FILE|- [--type T]      a body, as a form or a CGI script gets it
//   delete URL
//   http METHOD URL [FILE|-] [-H 'Name: value']...
//                                   any method, WebDAV's included; exit 1 for a status of 400 or more
//   disk ls|cat|get|put|cp|rm|mv|mkdir|new|check IMAGE ...
//                                   files on a disk image (src/tools/disk.ts); no machine needed
//   forth decompile|see|words|build ...
//                                   Don's 6502 Forth as source, and built from it (FORTH65.md)
//   raw JSON                        one request as JSON, every reply printed
//
// Streams (port, truss, tap, watch) end with ^C, after --count N items, or after --for S seconds.
//
// --to defaults to $MX_TO, else the newest /tmp/sparc-recipe/*/link.sock. local:DIR means DIR/link.sock.

import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { connect } from "node:net";
import { join } from "node:path";
import { parse, stringify } from "yaml";
import { isToolGroup, toolCli } from "./tool-cli.mjs";

const argv = process.argv.slice(2);
if (isToolGroup(argv[0])) {
	process.exitCode = await toolCli(argv);
	await new Promise((done) => process.stdout.write("", done));
	process.exit();
}
const flags = new Map();
const words = [];
/** --header, as often as given. */
const headerFlags = [];
for (let i = 0; i < argv.length; i++) {
	const a = argv[i];
	if (a === "--json" || a === "--yaml" || a === "--raw" || a === "--re" || a === "--glob" || a === "--include") flags.set(a.slice(2), true);
	else if (a === "-o") flags.set("out", argv[++i]);
	else if (a === "-i") flags.set("include", true);
	else if (a === "--header" || a === "-H") headerFlags.push(argv[++i]);
	else if (a.startsWith("--")) flags.set(a.slice(2), argv[++i]);
	else words.push(a);
}
const format = flags.has("json") ? "json" : flags.has("yaml") ? "yaml" : "text";
process.stdout.on("error", (e) => process.exit(e.code === "EPIPE" ? 0 : 1));
const [command, ...rest] = words;

function usage(code = 2) {
	const lines = readFileSync(new URL(import.meta.url), "utf8").split("\n").slice(1);
	const text = lines
		.slice(0, lines.findIndex((l) => !l.startsWith("//")))
		.slice(1)
		.map((l) => l.replace(/^\/\/ ?/, ""))
		.join("\n");
	(code ? process.stderr : process.stdout).write(`${text}\n`);
	process.exit(code);
}
if (!command || command === "help" || flags.has("help")) usage(command === "help" ? 0 : 2);

function socketPath() {
	const to = flags.get("to") ?? process.env.MX_TO;
	if (to) {
		if (to.startsWith("local:")) return join(to.slice(6), "link.sock");
		if (to.endsWith(".sock")) return to;
		throw new Error(`--to ${to}: only local:DIR is carried yet; tab: and room: come with their carriers`);
	}
	const root = "/tmp/sparc-recipe";
	const found = existsSync(root)
		? readdirSync(root)
				.map((d) => join(root, d, "link.sock"))
				.filter((p) => existsSync(p))
				.sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)
		: [];
	if (!found.length) throw new Error("no live run found: start one with sparc-recipe.mjs RECIPE --live, or say --to local:DIR");
	return found[0];
}

/** One connection; `ask` sends a request and calls `onMore` for partial replies until the last. */
function open() {
	const sock = connect(socketPath());
	sock.setEncoding("utf8");
	const waiting = new Map();
	let rest = "";
	let nextId = 1;
	sock.on("data", (chunk) => {
		rest += chunk;
		let nl;
		while ((nl = rest.indexOf("\n")) >= 0) {
			const line = rest.slice(0, nl);
			rest = rest.slice(nl + 1);
			if (!line.trim()) continue;
			const r = JSON.parse(line);
			const w = waiting.get(r.id);
			if (!w) continue;
			if ("more" in r) w.onMore?.(r.more);
			else {
				waiting.delete(r.id);
				w.resolve(r);
			}
		}
	});
	const failed = new Promise((_, reject) => sock.on("error", (e) => reject(new Error(`can't reach the link: ${e.message}`))));
	return {
		ask(op, args = {}, onMore) {
			const id = nextId++;
			const p = new Promise((resolve) => waiting.set(id, { resolve, onMore }));
			sock.write(`${JSON.stringify({ id, op, ...(flags.get("machine") ? { machine: flags.get("machine") } : {}), ...args })}\n`);
			return { id, done: Promise.race([p, failed]) };
		},
		close: () => sock.end(),
	};
}

const unescape = (t) => t.replace(/\\(r|n|t|x([0-9a-fA-F]{2})|\\)/g, (_, c, h) => (h ? String.fromCharCode(parseInt(h, 16)) : { r: "\r", n: "\n", t: "\t", "\\": "\\" }[c]));

/** Columns, left aligned but numbers right, the last column free. */
function table(rows, cols) {
	if (!rows.length) return "";
	const w = cols.map(([h, k]) => Math.max(h.length, ...rows.map((r) => String(r[k] ?? "").length)));
	const right = cols.map(([, k]) => rows.every((r) => typeof r[k] === "number"));
	const line = (vals) => vals.map((v, i) => (i === cols.length - 1 ? v : right[i] ? v.padStart(w[i]) : v.padEnd(w[i]))).join(" ");
	return [line(cols.map(([h]) => h)), ...rows.map((r) => line(cols.map(([, k]) => String(r[k] ?? ""))))].join("\n");
}

function print(data, text) {
	if (format === "json") process.stdout.write(`${JSON.stringify(data, null, 2)}\n`);
	else if (format === "yaml") process.stdout.write(stringify(data));
	else if (text) process.stdout.write(`${text}\n`);
}

const duration = (s) => {
	const d = Math.floor(s / 86400);
	const h = Math.floor((s % 86400) / 3600);
	const m = Math.floor((s % 3600) / 60);
	return `${d ? `${d} day${d > 1 ? "s" : ""}, ` : ""}${h}:${String(m).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
};

/** A stream's end: after --count items or --for seconds, if given. */
function streamEnd(link) {
	let left = flags.has("count") ? Number(flags.get("count")) : Infinity;
	const quit = () => {
		link.close();
		process.exit(0);
	};
	if (flags.has("for")) setTimeout(quit, Number(flags.get("for")) * 1000);
	process.on("SIGINT", quit);
	return () => {
		if (--left <= 0) setTimeout(quit, 50);
	};
}

async function main() {
	const link = open();
	const ask = async (op, args, onMore) => {
		const r = await link.ask(op, args, onMore).done;
		if (r.error) {
			const e = new Error(r.error);
			e.reply = r;
			throw e;
		}
		return r;
	};
	try {
		switch (command) {
			case "ls": {
				const r = await ask("ls");
				print(r.machines, table(r.machines.map((m) => ({ ...m, ports: m.ports.join(","), can: m.can.join(",") })), [["NAME", "name"], ["KIND", "kind"], ["SECONDS", "seconds"], ["SCREENS", "screens"], ["PORTS", "ports"], ["CAN", "can"]]));
				break;
			}
			case "ps": {
				const r = await ask("ps");
				const want = rest[0];
				const procs = want ? r.procs.filter((p) => String(p.pid) === want || p.command.includes(want)) : r.procs;
				print(procs, table(procs, [["USER", "user"], ["PID", "pid"], ["PPID", "ppid"], ["%CPU", "cpu"], ["SZ", "sz"], ["RSS", "rss"], ["TT", "tt"], ["STAT", "stat"], ["WCHAN", "wchan"], ["COMMAND", "command"]]));
				if (want && !procs.length) process.exitCode = 1;
				break;
			}
			case "stat": {
				const { stat: s } = await ask("stat");
				print(
					s,
					[
						`${s.hostname}: ${s.version}`,
						`${s.time}, up ${duration(s.uptime)}, load ${s.load.join(" ")}`,
						`memory: ${s.freeKB} KB free of ${s.physKB} KB`,
						`cpu since boot: user ${s.cpu.user}%, nice ${s.cpu.nice}%, system ${s.cpu.system}%, idle ${s.cpu.idle}%`,
						`per second: ${s.rate.swtch} switches, ${s.rate.syscall} calls, ${s.rate.trap} traps, ${s.rate.intr} interrupts, ${s.rate.pgin} pages in, ${s.rate.pgout} out`,
						`disk transfers: ${s.diskXfers.join(" ")}`,
						`tty characters: ${s.ttyIn} in, ${s.ttyOut} out`,
					].join("\n"),
				);
				break;
			}
			case "files": {
				const who = rest[0];
				if (!who) usage();
				let pid = Number(who);
				if (!Number.isInteger(pid)) {
					const { procs } = await ask("ps");
					const hit = procs.filter((p) => p.command.includes(who));
					if (!hit.length) throw new Error(`no process ${who}`);
					if (hit.length > 1) throw new Error(`${who} is ${hit.map((p) => `${p.pid} ${p.command}`).join(", ")}: say which pid`);
					pid = hit[0].pid;
				}
				const r = await ask("files", { pid });
				print(r.files, table(r.files, [["FD", "fd"], ["MODE", "mode"], ["KIND", "kind"], ["OFFSET", "offset"], ["NAME", "name"]]));
				break;
			}
			case "net": {
				const r = await ask("net");
				print(r.sockets, table(r.sockets, [["PROTO", "proto"], ["RECV-Q", "rcv"], ["SEND-Q", "snd"], ["LOCAL", "local"], ["FOREIGN", "foreign"], ["STATE", "state"], ["SOCKET", "socket"], ["PROCESSES", "procs"]]));
				break;
			}
			case "queued": {
				if (!rest[0]) usage();
				const r = await ask("queued", { socket: parseInt(rest[0], 16), which: rest[1] === "snd" ? "snd" : "rcv" });
				print(r, r.text);
				break;
			}
			case "read": {
				const r = await ask("port.read", { port: rest[0], ...(flags.has("since") ? { since: Number(flags.get("since")) } : {}) });
				if (format === "text") {
					process.stdout.write(r.text);
					process.stderr.write(`\n[mark ${r.mark}]\n`);
				} else print(r);
				break;
			}
			case "write": {
				if (rest.length < 2) usage();
				print(await ask("port.write", { port: rest[0], text: unescape(rest.slice(1).join(" ")) }));
				break;
			}
			case "port": {
				const port = rest[0];
				const raw = flags.has("raw");
				const r = await ask("port.read", { port });
				process.stdout.write(r.text.slice(-2000));
				const stream = link.ask("port.open", { port, since: r.mark }, (text) => process.stdout.write(text));
				const send = (text) => link.ask("port.write", { port, text });
				process.stdin.setEncoding("utf8");
				if (raw && process.stdin.isTTY) process.stdin.setRawMode(true);
				let line = "";
				process.stdin.on("data", (chunk) => {
					if (raw) {
						if (chunk.includes("\x1d")) {
							link.close();
							process.exit(0);
						}
						send(chunk.replace(/\n/g, "\r"));
						return;
					}
					line += chunk;
					let nl;
					while ((nl = line.indexOf("\n")) >= 0) {
						send(`${line.slice(0, nl)}\r`);
						line = line.slice(nl + 1);
					}
				});
				process.stdin.on("end", () => setTimeout(() => process.exit(0), 300));
				await stream.done;
				return;
			}
			case "type": {
				if (!rest.length) usage();
				print(await ask("type", { text: unescape(rest.join(" ")) }));
				break;
			}
			case "click": {
				const [x, y] = (rest[0] ?? "").split(",").map(Number);
				if (!Number.isFinite(x) || !Number.isFinite(y)) usage();
				print(await ask("click", { x, y, ...(flags.has("screen") ? { screen: Number(flags.get("screen")) } : {}), ...(flags.has("button") ? { button: Number(flags.get("button")) } : {}) }));
				break;
			}
			case "shot": {
				const r = await ask("shot", { ...(rest[0] ? { screen: Number(rest[0]) } : {}), ...(flags.has("rect") ? { rect: flags.get("rect").split(",").map(Number) } : {}), ...(flags.has("name") ? { name: flags.get("name") } : {}) });
				print(r, r.file);
				break;
			}
			case "expect": {
				const [port, ...pats] = rest;
				if (!port || !pats.length) usage();
				const kind = flags.has("re") ? "re" : flags.has("glob") ? "glob" : null;
				const r = await ask("expect", {
					port,
					patterns: pats.map((p) => (kind ? { [kind]: p } : p)),
					...(flags.has("timeout") ? { timeout: Number(flags.get("timeout")) } : {}),
					...(flags.has("since") ? { since: Number(flags.get("since")) } : {}),
				});
				print(r, `${r.index} ${JSON.stringify(r.match)}${r.groups.length > 1 ? ` ${r.groups.slice(1).map((g) => JSON.stringify(g)).join(" ")}` : ""}\n[mark ${r.mark}]`);
				break;
			}
			case "play": {
				if (!rest[0]) usage();
				const y = parse(readFileSync(rest[0] === "-" ? 0 : rest[0], "utf8"));
				const r = await ask("play", { steps: Array.isArray(y) ? y : y.steps });
				print(r, r.log.join("\n"));
				break;
			}
			case "save": {
				if (!rest[0]) usage();
				const r = await ask("save", { name: rest[0] });
				print(r, r.file);
				break;
			}
			case "peek": {
				if (!rest[0]) usage();
				const addr = parseInt(rest[0], 16);
				const r = await ask("peek", { addr, count: rest[1] ? Number(rest[1]) : 1 });
				const lines = [];
				for (let i = 0; i < r.words.length; i += 4)
					lines.push(`${((addr + i * 4) >>> 0).toString(16).padStart(8, "0")}: ${r.words.slice(i, i + 4).map((w) => (w == null ? "--------" : (w >>> 0).toString(16).padStart(8, "0"))).join(" ")}`);
				print(r, lines.join("\n"));
				break;
			}
			case "truss":
			case "tap": {
				const words = command === "tap" ? rest.slice(0, 1) : rest;
				if (command === "tap" && rest.length < 2) usage();
				let pids = [];
				const names = words.filter((w) => !/^\d+$/.test(w));
				pids = words.filter((w) => /^\d+$/.test(w)).map(Number);
				if (names.length) {
					const { procs } = await ask("ps");
					for (const n of names) {
						const hit = procs.filter((p) => p.command.includes(n));
						if (!hit.length) throw new Error(`no process ${n}`);
						pids.push(...hit.map((p) => p.pid));
					}
				}
				const split = (k) => (flags.has(k) ? String(flags.get(k)).split(",").filter(Boolean) : undefined);
				const fds = command === "tap" ? [Number(rest[1])] : split("fd")?.map(Number);
				const calls = command === "tap" ? ["read", "write", "recv", "send", "recvfrom", "sendto"] : split("calls");
				const bytes = flags.has("bytes") ? Number(flags.get("bytes")) : command === "tap" ? 4096 : undefined;
				const tick = streamEnd(link);
				const stream = link.ask("truss", { ...(pids.length ? { pids } : {}), ...(calls ? { calls } : {}), ...(fds ? { fds } : {}), ...(bytes ? { bytes } : {}) }, (c) => {
					if (format === "json") process.stdout.write(`${JSON.stringify(c)}\n`);
					else if (format === "yaml") process.stdout.write(`---\n${stringify(c)}`);
					else if (command === "tap") {
						if (c.data && c.result > 0) process.stdout.write(Buffer.from(c.data, "latin1"));
					} else process.stdout.write(`${c.line}\n`);
					tick();
				});
				const r = await stream.done;
				if (r.error) throw Object.assign(new Error(r.error), { reply: r });
				return;
			}
			case "watch": {
				const tick = streamEnd(link);
				const stream = link.ask("watch", {}, (e) => {
					if (format === "text") process.stdout.write(`${e.kind} ${e.by} ${e.selector} pc ${e.pc} ctx ${e.ctx}${e.args?.length ? ` ${JSON.stringify(e.args)}` : ""}\n`);
					else print(e);
					tick();
				});
				const r = await stream.done;
				if (r.error) throw Object.assign(new Error(r.error), { reply: r });
				return;
			}
			case "break": {
				if (!rest[0]) usage();
				const pc = parseInt(rest[0], 16) >>> 0;
				const by = flags.get("by") ?? "mx/break";
				const r = await ask("slot.add", { spec: { selector: "exec", guard: { pc, ...(flags.has("ctx") ? { ctx: Number(flags.get("ctx")) } : {}) }, by, do: "stop", doc: `break at ${rest[0]}` } });
				print(r, `break at ${pc.toString(16)} as ${by}`);
				break;
			}
			case "slot": {
				const [sub, arg] = rest;
				if (sub === "ls") {
					const r = await ask("slot.ls");
					const rows = r.slots.map((x) => ({ ...x, guard: JSON.stringify(x.guard), do: x.do ?? "run", error: x.error ?? "" }));
					print(r, [table(rows, [["BY", "by"], ["SELECTOR", "selector"], ["DO", "do"], ["COUNT", "count"], ["GUARD", "guard"], ["ERROR", "error"]]), r.stopped ? `stopped at ${r.stopped.pc} by ${r.stopped.by}: ${r.stopped.reason}` : ""].filter(Boolean).join("\n"));
				} else if (sub === "add") {
					if (!arg) usage();
					const text = arg.trim().startsWith("{") ? arg : readFileSync(arg === "-" ? 0 : arg, "utf8");
					const y = parse(text);
					for (const spec of Array.isArray(y) ? y : [y]) await ask("slot.add", { spec });
					print({ added: Array.isArray(y) ? y.length : 1 }, `added ${Array.isArray(y) ? y.length : 1}`);
				} else if (sub === "rm") {
					if (!arg) usage();
					const r = await ask("slot.rm", { by: arg });
					print(r, `removed ${r.removed}`);
				} else usage();
				break;
			}
			case "resume": {
				const r = await ask("resume");
				print(r, r.was ? `resumed from ${r.was.pc} (${r.was.by})` : "it wasn't stopped");
				break;
			}
			case "sh": {
				if (!rest.length) usage();
				const port = flags.get("port") ?? "ttya";
				const id = Math.random().toString(36).slice(2, 8);
				const end = `__MX_${id}_`;
				const cmd = rest.join(" ");
				const status = flags.has("sh") ? "$?" : "${status}";
				const redirect = flags.has("sh") ? `> /dev/${port} 2>&1` : `>& /dev/${port}`;
				const { mark } = await ask("port.read", { port });
				const waiting = ask("expect", { port, patterns: [{ re: `${end}(\\d+)__\r?\n` }], since: mark, timeout: flags.has("timeout") ? Number(flags.get("timeout")) : 60 });
				await ask("type", { text: `( ${cmd} ) ${redirect}; echo ${end}${status}__ > /dev/${port}\n` });
				const r = await waiting;
				const out = r.before.replace(/\r\n/g, "\n").replace(/\r/g, "");
				const code = Number(r.groups[1]);
				if (format === "text") process.stdout.write(out);
				else print({ output: out, status: code });
				process.exitCode = code === 0 ? 0 : code > 255 ? 1 : code;
				break;
			}
			case "rsh": {
				if (!rest.length) usage();
				const script = rest.length === 1 && rest[0] === "-" ? readFileSync(0, "utf8") : rest.join(" ");
				const r = await ask("rsh", { script, ...(flags.has("host") && { host: flags.get("host") }) });
				if (format === "text") process.stdout.write(r.output + (r.output && !r.output.endsWith("\n") ? "\n" : ""));
				else print(r);
				process.exitCode = r.status === 0 ? 0 : r.status > 255 || r.status < 0 ? 1 : r.status;
				break;
			}
			case "get":
			case "head":
			case "put":
			case "post":
			case "delete":
			case "http": {
				const [method, url, from] = command === "http" ? [rest[0]?.toUpperCase(), rest[1], rest[2]] : [command.toUpperCase(), rest[0], rest[1]];
				if (!method || !url || ((method === "PUT" || method === "POST") && !from)) usage();
				const headers = Object.fromEntries(headerFlags.map((h) => [h.slice(0, h.indexOf(":")).trim(), h.slice(h.indexOf(":") + 1).trim()]));
				if (flags.has("type")) headers["Content-Type"] = flags.get("type");
				else if (method === "POST") headers["Content-Type"] ??= "application/x-www-form-urlencoded";
				const body = from ? readFileSync(from === "-" ? 0 : from) : Buffer.alloc(0);
				const r = await ask("http", { method, url, headers, body: body.toString("base64") });
				const bytes = Buffer.from(r.body, "base64");
				const head = `${r.version} ${r.status} ${r.reason}\n${Object.entries(r.headers)
					.map(([k, v]) => `${k}: ${v}\n`)
					.join("")}`;
				if (format !== "text") {
					const textual = /^text\/|xml|json|javascript|postscript/.test(r.headers["content-type"] ?? "text/plain");
					print({ status: r.status, reason: r.reason, version: r.version, headers: r.headers, length: r.length, ...(textual ? { body: bytes.toString("latin1") } : { base64: r.body }) });
				} else if (method === "HEAD") process.stdout.write(head);
				else {
					if (flags.has("include")) process.stdout.write(`${head}\n`);
					if (flags.has("out")) {
						writeFileSync(flags.get("out"), bytes);
						process.stderr.write(`${r.status} ${r.reason}: ${bytes.length} bytes to ${flags.get("out")}\n`);
					} else process.stdout.write(bytes);
				}
				if (r.status >= 400) {
					if (format === "text" && !flags.has("include") && method !== "HEAD") process.stderr.write(`${r.status} ${r.reason}\n`);
					process.exitCode = 1;
				}
				break;
			}
			case "raw": {
				const q = JSON.parse(rest.join(" "));
				const { op, ...args } = q;
				const r = await link.ask(op, args, (more) => print({ more }, JSON.stringify(more))).done;
				print(r, JSON.stringify(r));
				if (r.error) process.exitCode = 1;
				break;
			}
			default:
				usage();
		}
	} finally {
		link.close();
	}
}

main().catch((e) => {
	if (e.reply && format !== "text") print(e.reply);
	else process.stderr.write(`mx: ${e.message}\n`);
	if (e.reply?.buffer && format === "text") process.stderr.write(`last output:\n${e.reply.buffer}\n`);
	process.exit(1);
});
