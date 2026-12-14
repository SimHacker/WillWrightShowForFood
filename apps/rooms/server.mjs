// The room server (rooms.mjs) on its own HTTP server: the WebSocket at /rooms/ws, and
// /rooms/health for the container's health check and anyone curious. Caddy proxies /rooms/* to it.
//
//   PORT=3001 ICE_SERVERS='[{"urls":"stun:stun.l.google.com:19302"}]' node server.mjs

import { createServer } from 'node:http';
import { attachRooms } from './attach.mjs';
import { createRooms } from './rooms.mjs';

const port = Number(process.env.PORT ?? 3001);
const rooms = createRooms({ iceServers: process.env.ICE_SERVERS ? JSON.parse(process.env.ICE_SERVERS) : undefined });

const http = createServer((req, res) => {
	if (req.url === '/rooms/health') {
		res.writeHead(200, { 'content-type': 'application/json' });
		res.end(JSON.stringify(rooms.stats()));
		return;
	}
	res.writeHead(404);
	res.end();
});
attachRooms(http, { rooms, exclusive: true });
http.listen(port, () => console.log(`rooms on :${port}`));
