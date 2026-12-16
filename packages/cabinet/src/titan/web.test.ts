import assert from "node:assert/strict";
import { test } from "node:test";
import { Adapter, ROUTER_IP } from "../net/adapter.js";
import { answerText, parseHead } from "../net/http.js";
import type { Conn } from "../net/stack.js";
import { oldHtml } from "./old-html.js";
import { tableRows } from "./report.js";
import { TitanWeb, columns, machinesReport } from "./web.js";

/** Everything Titan answers on one connection to its own port 80, as a browser at the other end gets it. */
async function fetchFromTitan(net: Adapter, request: string): Promise<string> {
	const c: Conn = await net.tcp.connect(ROUTER_IP.join("."), 80);
	return new Promise((ok) => {
		let got = "";
		c.read((t) => (got += t));
		c.closed(() => ok(got));
		c.write(request);
	});
}

test("http: a request's head, 0.9 to 1.1, and the answer's", () => {
	const r = parseHead("GET /files/a%20b?x=1 HTTP/1.0\r\nHost: titan\r\nUser-Agent: Mozilla/1.0N\r\n (X11)", "192.168.60.2:1030");
	assert.deepEqual([r?.method, r?.path, r?.query, r?.version, r?.headers.host, r?.headers["user-agent"]], ["GET", "/files/a b", "x=1", "HTTP/1.0", "titan", "Mozilla/1.0N (X11)"]);
	assert.equal(parseHead("GET /", "")?.version, "HTTP/0.9");
	assert.equal(parseHead("what is this", ""), null);
	assert.equal(answerText({ method: "GET", version: "HTTP/0.9" }, { body: "hi" }), "hi");
	assert.equal(answerText({ method: "HEAD", version: "HTTP/1.0" }, { body: "hi", type: "text/plain" }), "HTTP/1.0 200 OK\r\nServer: Titan\r\nContent-Type: text/plain\r\nContent-Length: 2\r\n\r\n");
});

test("old HTML: no Svelte comments, no XHTML slashes, Latin-1 with ASCII punctuation", () => {
	assert.equal(oldHtml("<!--[--><p>a \u2014 b\u2019s \u2603</p><hr/><br /><!--]-->"), "<p>a -- b's &#9731;</p>\n<hr><br>");
});

test("columns and tables: padded, a row's first cell linked", () => {
	assert.equal(columns([["a", 1], ["bbb", 22]]), "a     1\nbbb  22");
	assert.deepEqual(tableRows({ head: ["PID", "CMD"], rows: [[1, "init"], [22, "sh"]], hrefs: ["/sunos/1", "/sunos/22"], left: [1] }), [
		{ first: "PID", rest: "  CMD" },
		{ href: "/sunos/1", first: "  1", rest: "  init" },
		{ href: "/sunos/22", first: " 22", rest: "  sh" },
	]);
});

test("Titan's web: the dashboard, reports and their pages, a file put by HTTP got back, 404 for the rest, over Titan's own TCP", async () => {
	const net = new Adapter();
	const web = new TitanWeb(net);
	web.add({ path: "/things", title: "Things", summary: () => "two things", blocks: (sub) => (sub === "" ? [{ table: { rows: [["one"], ["two"]], hrefs: ["/things/one"] } }] : sub === "one" ? [{ p: "The first thing." }] : null) });
	const dash = await fetchFromTitan(net, "GET / HTTP/1.0\r\nUser-Agent: Mozilla/1.0N\r\n\r\n");
	assert.match(dash, /^HTTP\/1\.0 200 OK\r\n/);
	assert.match(dash, /<h1>Titan<\/h1>/);
	assert.match(dash, /<h2><a href="\/tcp">TCP<\/a><\/h2>\s*<pre>listening on 80\n/);
	assert.match(dash, /<h2><a href="\/things">Things<\/a><\/h2>\s*<pre>two things<\/pre>/);
	assert.match(dash, /<b>Titan<\/b> \| +<a href="\/network">Network<\/a>/);
	assert.doesNotMatch(dash, /<!--|\/>/);
	assert.match(await fetchFromTitan(net, "GET /things/ HTTP/1.0\r\n\r\n"), /<pre><a href="\/things\/one">one<\/a>\ntwo\n<\/pre>/);
	assert.match(await fetchFromTitan(net, "GET /things/one HTTP/1.0\r\n\r\n"), /<title>Things: one<\/title>[\s\S]*<p>The first thing\.<\/p>/i);
	assert.match(await fetchFromTitan(net, "GET /things/three HTTP/1.0\r\n\r\n"), /^HTTP\/1\.0 404/);
	const tcp = await fetchFromTitan(net, "GET /tcp HTTP/1.0\r\n\r\n");
	assert.match(tcp, /<pre>port  service\n  80  http\n<\/pre>/);
	assert.match(await fetchFromTitan(net, "GET /web HTTP/1.0\r\n\r\n"), /Mozilla\/1\.0N[\s\S]*GET +\/tcp +200/);
	const zeroNine = await fetchFromTitan(net, "GET /\r\n");
	assert.match(zeroNine, /^<HTML>/);
	const file = Uint8Array.of(0, 1, 2, 255);
	const put = await fetchFromTitan(net, `PUT /files/city.cty HTTP/1.0\r\nContent-Length: 4\r\n\r\n${String.fromCharCode(...file)}`);
	assert.match(put, /^HTTP\/1\.0 201 Created/);
	assert.deepEqual([...net.stored.get("city.cty")!], [...file]);
	const got = await fetchFromTitan(net, "GET /files/city.cty HTTP/1.0\r\n\r\n");
	assert.ok(got.endsWith("\r\n\r\n\x00\x01\x02\xff"));
	assert.match(await fetchFromTitan(net, "GET /files HTTP/1.0\r\n\r\n"), /href="\/files\/city\.cty">city\.cty<\/a>, 4 bytes/);
	assert.match(await fetchFromTitan(net, "GET / HTTP/1.0\r\n\r\n"), /1 file, 4 bytes: city\.cty/);
	assert.match(await fetchFromTitan(net, "GET /nothing HTTP/1.0\r\n\r\n"), /^HTTP\/1\.0 404 Not Found/);
	web.stop();
});

test("Titan's machines: the registry, a machine, a screen's page and its pictures as GIF, JPEG and PNG", async () => {
	const net = new Adapter();
	const web = new TitanWeb(net);
	const picture = () => ({ width: 16, height: 8, pixels: Uint8Array.from({ length: 128 }, (_, i) => i & 1), palette: Uint8Array.of(255, 255, 255, 0, 0, 0) });
	web.add(machinesReport(() => [{ name: "player0", summary: () => "a test machine", blocks: () => [{ p: "Its own words." }], screens: () => [{ name: "1", title: "a bwtwo", picture }] }]));
	const list = await fetchFromTitan(net, "GET /machines HTTP/1.0\r\n\r\n");
	assert.match(list, /<a href="\/machines\/player0">player0<\/a>[\s\S]*<a href="\/machines\/player0\/screens\/1"><img src="\/machines\/player0\/screens\/1-small\.gif" alt="\[player0 screen 1\]" border="0"><\/a>/);
	assert.match(await fetchFromTitan(net, "GET / HTTP/1.0\r\n\r\n"), /player0: a test machine/);
	assert.match(await fetchFromTitan(net, "GET /machines/player0 HTTP/1.0\r\n\r\n"), /Its own words\./);
	assert.match(await fetchFromTitan(net, "GET /machines/player0/screens/1 HTTP/1.0\r\n\r\n"), /<img src="\/machines\/player0\/screens\/1\.gif"/);
	const gif = await fetchFromTitan(net, "GET /machines/player0/screens/1.gif HTTP/1.0\r\n\r\n");
	assert.match(gif, /Content-Type: image\/gif\r\n[\s\S]*\r\n\r\nGIF87a\x10\x00\x08\x00/);
	assert.match(await fetchFromTitan(net, "GET /machines/player0/screens/1-small.gif HTTP/1.0\r\n\r\n"), /\r\n\r\nGIF87a\x04\x00\x02\x00/);
	assert.match(await fetchFromTitan(net, "GET /machines/player0/screens/1.jpg HTTP/1.0\r\n\r\n"), /Content-Type: image\/jpeg\r\n[\s\S]*\r\n\r\n\xff\xd8/);
	assert.match(await fetchFromTitan(net, "GET /machines/player0/screens/1.png HTTP/1.0\r\n\r\n"), /Content-Type: image\/png\r\n[\s\S]*\r\n\r\n\x89PNG/);
	assert.match(await fetchFromTitan(net, "GET /machines/player0/screens/2.gif HTTP/1.0\r\n\r\n"), /^HTTP\/1\.0 404/);
	assert.match(await fetchFromTitan(net, "GET /machines/player9 HTTP/1.0\r\n\r\n"), /^HTTP\/1\.0 404/);
	web.stop();
});
