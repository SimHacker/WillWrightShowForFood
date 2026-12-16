import assert from "node:assert/strict";
import { test } from "node:test";
import { Adapter, ROUTER_IP } from "../net/adapter.js";
import { answerText, parseHead } from "../net/http.js";
import type { Conn } from "../net/stack.js";
import { oldHtml } from "./old-html.js";
import { TitanWeb } from "./web.js";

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
	assert.equal(oldHtml("<!--[--><p>a \u2014 b\u2019s \u2603</p><hr/><br /><!--]-->"), "<p>a -- b's &#9731;</p><hr><br>");
});

test("Titan's web: hello at /, a file put by HTTP got back, 404 for the rest, over Titan's own TCP", async () => {
	const net = new Adapter();
	const web = new TitanWeb(net);
	const hello = await fetchFromTitan(net, "GET / HTTP/1.0\r\nUser-Agent: Mozilla/1.0N\r\n\r\n");
	assert.match(hello, /^HTTP\/1\.0 200 OK\r\n/);
	assert.match(hello, /<H1>|<h1>Titan<\/h1>/);
	assert.match(hello, /Listening on 80\./);
	assert.doesNotMatch(hello, /<!--|\/>/);
	const zeroNine = await fetchFromTitan(net, "GET /\r\n");
	assert.match(zeroNine, /^<HTML>/);
	const file = Uint8Array.of(0, 1, 2, 255);
	const put = await fetchFromTitan(net, `PUT /files/city.cty HTTP/1.0\r\nContent-Length: 4\r\n\r\n${String.fromCharCode(...file)}`);
	assert.match(put, /^HTTP\/1\.0 201 Created/);
	assert.deepEqual([...net.stored.get("city.cty")!], [...file]);
	const got = await fetchFromTitan(net, "GET /files/city.cty HTTP/1.0\r\n\r\n");
	assert.ok(got.endsWith("\r\n\r\n\x00\x01\x02\xff"));
	assert.match(await fetchFromTitan(net, "GET / HTTP/1.0\r\n\r\n"), /href="\/files\/city\.cty">city\.cty<\/a>, 4 bytes/);
	assert.match(await fetchFromTitan(net, "GET /nothing HTTP/1.0\r\n\r\n"), /^HTTP\/1\.0 404 Not Found/);
	web.stop();
});
