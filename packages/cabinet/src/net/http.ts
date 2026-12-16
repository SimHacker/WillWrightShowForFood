/**
 * HTTP as the guests' browsers speak it (VIRTUAL-NETWORK.md, "Titan's web"): Netscape 1.0,
 * Mosaic 2.7b4 and Navigator 4.61 on the NeWS workstation, and anything else on the network.
 * HTTP/1.0 on any stack's connections, one request to a connection, closed after the answer; no
 * TLS, which none of them had. A request line with no version is HTTP/0.9, answered with the
 * body alone. A body comes with Content-Length, as PUT and POST send it. And the client side,
 * `httpFetch`, for Titan and the CLI to ask the guests' servers and Titan's own.
 */
import type { Conn, Stack } from "./stack.js";

export type HttpRequest = {
	method: string;
	/** The path, decoded, without the query. */
	path: string;
	/** What came after `?`, as sent. */
	query: string;
	/** "HTTP/1.0", "HTTP/1.1", or "HTTP/0.9" for a request line with none. */
	version: string;
	/** Header names in lower case. */
	headers: Record<string, string>;
	body: Uint8Array;
	/** The other end, as the stack names it: `192.168.60.2:1035`. */
	remote: string;
};

export type HttpResponse = {
	status?: number;
	/** Content-Type: text/html unless set. */
	type?: string;
	headers?: Record<string, string>;
	/** Text is sent as latin1, the browsers' character set: one byte for each character. */
	body?: string | Uint8Array;
};

export type HttpHandler = (req: HttpRequest) => HttpResponse | Promise<HttpResponse>;

const REASONS: Record<number, string> = {
	200: "OK",
	201: "Created",
	204: "No Content",
	301: "Moved Permanently",
	302: "Found",
	304: "Not Modified",
	400: "Bad Request",
	403: "Forbidden",
	404: "Not Found",
	405: "Method Not Allowed",
	413: "Request Entity Too Large",
	500: "Internal Server Error",
	501: "Not Implemented",
};

/** The most a request's line and headers may take; past it, 400. */
const MOST_HEAD = 16384;
/** The most a body may take; past it, 413. */
const MOST_BODY = 16 << 20;

const latin1 = (b: Uint8Array) => {
	let s = "";
	for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
	return s;
};
const bytesOf = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0) & 0xff);

/** The request in `head` (line and headers, without the blank line), or null if it is not one. */
export function parseHead(head: string, remote: string): HttpRequest | null {
	const lines = head.split(/\r?\n/);
	const words = (lines[0] ?? "").trim().split(/\s+/);
	if (words.length < 2 || words.length > 3) return null;
	const [method, target, version = "HTTP/0.9"] = words as [string, string, string?];
	if (!/^HTTP\/\d\.\d$/.test(version)) return null;
	const headers: Record<string, string> = {};
	let last = "";
	for (const line of lines.slice(1)) {
		if (!line) continue;
		if (/^[ \t]/.test(line) && last) {
			headers[last] += ` ${line.trim()}`;
			continue;
		}
		const colon = line.indexOf(":");
		if (colon <= 0) return null;
		last = line.slice(0, colon).trim().toLowerCase();
		headers[last] = line.slice(colon + 1).trim();
	}
	const at = target.indexOf("?");
	const raw = at < 0 ? target : target.slice(0, at);
	let path: string;
	try {
		path = decodeURIComponent(raw.replace(/^https?:\/\/[^/]*/i, "") || "/");
	} catch {
		return null;
	}
	return { method: method.toUpperCase(), path, query: at < 0 ? "" : target.slice(at + 1), version, headers, body: new Uint8Array(0), remote };
}

/** The bytes of an answer: status line and headers, then the body (none for HEAD); only the body for HTTP/0.9. */
export function answerText(req: Pick<HttpRequest, "method" | "version">, res: HttpResponse): string {
	const body = typeof res.body === "string" ? res.body : res.body ? latin1(res.body) : "";
	if (req.version === "HTTP/0.9") return body;
	const status = res.status ?? 200;
	const head = [`HTTP/1.0 ${status} ${REASONS[status] ?? "Unknown"}`, "Server: Titan", `Content-Type: ${res.type ?? "text/html"}`, `Content-Length: ${body.length}`];
	for (const [k, v] of Object.entries(res.headers ?? {})) head.push(`${k}: ${v}`);
	return `${head.join("\r\n")}\r\n\r\n${req.method === "HEAD" ? "" : body}`;
}

/** A plain page saying what went wrong, for an error status. */
export function errorPage(status: number, why: string): HttpResponse {
	const title = `${status} ${REASONS[status] ?? ""}`.trim();
	const esc = why.replace(/&/g, "&amp;").replace(/</g, "&lt;");
	return { status, body: `<HTML><HEAD><TITLE>${title}</TITLE></HEAD><BODY><H1>${title}</H1><P>${esc}</P></BODY></HTML>\n` };
}

/** Answers one connection: reads a request, gives it to `handler`, writes the answer, closes. */
export function serveConn(c: Conn, handler: HttpHandler): void {
	let got = "";
	let req: HttpRequest | null = null;
	let need = 0;
	let done = false;
	const finish = (r: HttpRequest | Pick<HttpRequest, "method" | "version">, res: HttpResponse) => {
		if (done) return;
		done = true;
		stop();
		c.write(answerText(r, res));
		c.close();
	};
	const run = (r: HttpRequest) => {
		Promise.resolve()
			.then(() => handler(r))
			.then(
				(res) => finish(r, res),
				(e: Error) => finish(r, errorPage(500, e?.message ?? String(e))),
			);
	};
	const stop = c.read((text) => {
		if (done) return;
		got += text;
		if (!req) {
			const end = /\r?\n\r?\n/.exec(got);
			const zeroNine = !end && /^[A-Za-z]+[ \t]+\S+[ \t]*\r?\n/.exec(got);
			if (zeroNine && !/HTTP\/\d/.test(zeroNine[0])) {
				const r = parseHead(zeroNine[0].trim(), c.remote);
				if (!r) return finish({ method: "GET", version: "HTTP/0.9" }, errorPage(400, "That is not a request."));
				return run(r);
			}
			if (!end) {
				if (got.length > MOST_HEAD) finish({ method: "GET", version: "HTTP/1.0" }, errorPage(400, "The request's headers are too long."));
				return;
			}
			req = parseHead(got.slice(0, end.index), c.remote);
			if (!req) return finish({ method: "GET", version: "HTTP/1.0" }, errorPage(400, "That is not a request."));
			got = got.slice(end.index + end[0].length);
			need = Number(req.headers["content-length"] ?? 0) || 0;
			if (need > MOST_BODY) return finish(req, errorPage(413, `A body of ${need} bytes is more than Titan takes.`));
		}
		if (got.length < need) return;
		req.body = bytesOf(got.slice(0, need));
		run(req);
	});
}

/** Serves HTTP on `port` of `stack`; returns the function that stops it. */
export function serveHttp(stack: Stack, port: number, handler: HttpHandler): () => void {
	return stack.listen(port, (c) => serveConn(c, handler));
}

/** An answer as a client reads it. HTTP/0.9's is all body, status 200. */
export type HttpReply = { status: number; reason: string; version: string; headers: Record<string, string>; body: Uint8Array };

/**
 * One request, as the browsers of 1994 make it: a new connection on `stack` to `address`:`port`,
 * HTTP/1.0, the answer read until the server closes (or Content-Length is in). Any method goes,
 * WebDAV's too; a body is sent with Content-Length.
 */
export async function httpFetch(
	stack: Stack,
	address: string,
	port: number,
	req: { method?: string; path: string; headers?: Record<string, string>; body?: Uint8Array },
	timeoutMs = 60_000,
): Promise<HttpReply> {
	const c = await stack.connect(address, port);
	const body = req.body ?? new Uint8Array(0);
	const head = [`${(req.method ?? "GET").toUpperCase()} ${req.path || "/"} HTTP/1.0`, ...Object.entries({ "User-Agent": "mx (Titan)", ...req.headers }).map(([k, v]) => `${k}: ${v}`)];
	if (body.length || /^(PUT|POST)$/i.test(req.method ?? "")) head.push(`Content-Length: ${body.length}`);
	return new Promise((ok, fail) => {
		let got = "";
		let done = false;
		const end = (why?: string) => {
			if (done) return;
			done = true;
			clearTimeout(timer);
			stopRead();
			stopClosed();
			c.close();
			const split = /\r?\n\r?\n/.exec(got);
			const status = /^HTTP\/(\d\.\d)\s+(\d{3})\s*([^\r\n]*)/.exec(got);
			if (!status) {
				if (why && !got) return fail(new Error(why));
				return ok({ status: 200, reason: "", version: "HTTP/0.9", headers: {}, body: bytesOf(got) });
			}
			const headers: Record<string, string> = {};
			for (const line of got.slice(0, split?.index ?? got.length).split(/\r?\n/).slice(1)) {
				const colon = line.indexOf(":");
				if (colon > 0) headers[line.slice(0, colon).trim().toLowerCase()] = line.slice(colon + 1).trim();
			}
			ok({ status: Number(status[2]), reason: status[3]!, version: `HTTP/${status[1]}`, headers, body: split ? bytesOf(got.slice(split.index + split[0].length)) : new Uint8Array(0) });
		};
		const stopRead = c.read((text) => {
			got += text;
			const split = /\r?\n\r?\n/.exec(got);
			const length = split && /\r?\ncontent-length:\s*(\d+)/i.exec(got.slice(0, split.index));
			if (split && (length || /^HEAD$/i.test(req.method ?? "")) && got.length - split.index - split[0].length >= Number(length?.[1] ?? 0)) end();
		});
		const stopClosed = c.closed((why) => end(why));
		const timer = setTimeout(() => end(`no answer from ${address}:${port} in ${timeoutMs / 1000} s`), timeoutMs);
		c.write(`${head.join("\r\n")}\r\n\r\n${latin1(body)}`);
	});
}
