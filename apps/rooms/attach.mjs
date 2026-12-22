// The room server's WebSocket at /rooms/ws, on any Node HTTP server: its own (server.mjs) or the
// Vite dev server's (apps/ties/vite.config.js), which keeps its other upgrades for itself.

import { WebSocketServer } from 'ws';
import { createRooms } from './rooms.mjs';

/**
 * Where a connection comes from. Behind Caddy (`trustProxy`) it is the last address Caddy put in
 * X-Forwarded-For: only Caddy reaches this container, and Caddy replaces the header for clients
 * it does not trust, so the last entry is the one it saw.
 * @param {import('node:http').IncomingMessage} req @param {boolean} trustProxy
 */
export function addressOf(req, trustProxy) {
	const fwd = trustProxy ? String(req.headers['x-forwarded-for'] ?? '') : '';
	const last = fwd.split(',').pop()?.trim();
	return last || req.socket.remoteAddress || '';
}

/**
 * `origins` lists the pages that may connect (a browser always sends Origin on a WebSocket, so
 * this keeps other sites from using their visitors' browsers here); unset, any may, as in
 * development. A request with no Origin is not a browser's, and is let in. `perAddress` caps the
 * connections from one address; a classroom behind one router needs room for every pupil's tabs.
 * @param {import('node:http').Server} http
 * @param {{ rooms?: ReturnType<typeof createRooms>, exclusive?: boolean, origins?: string[], perAddress?: number, trustProxy?: boolean }} [o] exclusive: refuse every other upgrade
 */
export function attachRooms(http, o = {}) {
	const rooms = o.rooms ?? createRooms();
	const perAddress = o.perAddress ?? 64;
	/** Open connections by address. @type {Map<string, number>} */
	const open = new Map();
	const wss = new WebSocketServer({ noServer: true, maxPayload: 65536 });
	/** @param {import('node:stream').Duplex} socket @param {number} code @param {string} why */
	const refuse = (socket, code, why) => {
		socket.end(`HTTP/1.1 ${code} ${why}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
	};
	http.on('upgrade', (req, socket, head) => {
		if ((req.url ?? '').split('?')[0] !== '/rooms/ws') {
			if (o.exclusive) socket.destroy();
			return;
		}
		const origin = req.headers.origin;
		if (o.origins && origin && !o.origins.includes(origin)) {
			rooms.log('refused a connection: from another site\'s page');
			return refuse(socket, 403, 'Forbidden');
		}
		const address = addressOf(req, !!o.trustProxy);
		const n = open.get(address) ?? 0;
		if (n >= perAddress) {
			rooms.log(`refused a connection: ${n} open from its address already`);
			return refuse(socket, 429, 'Too Many Requests');
		}
		open.set(address, n + 1);
		wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, address));
	});
	wss.on('connection', (ws, /** @type {string} */ address) => {
		let alive = true;
		ws.on('pong', () => (alive = true));
		const c = rooms.connection((m) => ws.readyState === ws.OPEN && ws.send(JSON.stringify(m)), address);
		ws.on('message', (data) => {
			let m;
			try {
				m = JSON.parse(String(data));
			} catch {
				m = null;
			}
			c.message(m);
		});
		// A browser that went away without closing is noticed within a minute.
		const beat = setInterval(() => {
			if (!alive) return void ws.terminate();
			alive = false;
			ws.ping();
		}, 30_000);
		ws.on('close', () => {
			clearInterval(beat);
			c.close();
			const left = (open.get(address) ?? 1) - 1;
			if (left > 0) open.set(address, left);
			else open.delete(address);
		});
	});
	return rooms;
}
