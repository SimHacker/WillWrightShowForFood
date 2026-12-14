// The room server's WebSocket at /rooms/ws, on any Node HTTP server: its own (server.mjs) or the
// Vite dev server's (apps/ties/vite.config.js), which keeps its other upgrades for itself.

import { WebSocketServer } from 'ws';
import { createRooms } from './rooms.mjs';

/**
 * @param {import('node:http').Server} http
 * @param {{ rooms?: ReturnType<typeof createRooms>, exclusive?: boolean }} [o] exclusive: refuse every other upgrade
 */
export function attachRooms(http, o = {}) {
	const rooms = o.rooms ?? createRooms();
	const wss = new WebSocketServer({ noServer: true, maxPayload: 65536 });
	http.on('upgrade', (req, socket, head) => {
		if ((req.url ?? '').split('?')[0] !== '/rooms/ws') {
			if (o.exclusive) socket.destroy();
			return;
		}
		wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws));
	});
	wss.on('connection', (ws) => {
		let alive = true;
		ws.on('pong', () => (alive = true));
		const c = rooms.connection((m) => ws.readyState === ws.OPEN && ws.send(JSON.stringify(m)));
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
		});
	});
	return rooms;
}
