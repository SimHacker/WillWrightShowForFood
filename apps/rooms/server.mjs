// The room server (rooms.mjs) on its own HTTP server: the WebSocket at /rooms/ws, and
// /rooms/health for the container's health check and anyone curious. Caddy proxies /rooms/* to it.
//
//   PORT=3001 ICE_SERVERS='[{"urls":"stun:stun.l.google.com:19302"}]' node server.mjs
//
// ROOMS_ORIGINS        pages that may connect, comma-separated (https://hyperties.org); unset, any
// ROOMS_PER_ADDRESS    connections from one address at once (64)
// ROOMS_TRUST_PROXY    1: the address is the last of X-Forwarded-For, as behind Caddy
// TURN_URLS            coturn's addresses, comma-separated (turn:hyperties.org:3478?transport=udp)
// TURN_SECRET          coturn's static-auth-secret; with TURN_URLS, each welcome gets credentials
// TURN_TTL             how long those credentials last, in seconds (21600)
//
// What happens in the rooms goes to stdout, a line each (log.mjs): `docker logs deploy-rooms-1`.

import { createServer } from 'node:http';
import { attachRooms } from './attach.mjs';
import { createRooms } from './rooms.mjs';

const env = process.env;
const list = (/** @type {string | undefined} */ s) => (s ? s.split(',').map((x) => x.trim()).filter(Boolean) : undefined);
const port = Number(env.PORT ?? 3001);
const turnUrls = list(env.TURN_URLS);
const rooms = createRooms({
	log: (line) => console.log(line),
	iceServers: env.ICE_SERVERS ? JSON.parse(env.ICE_SERVERS) : undefined,
	turn: turnUrls && env.TURN_SECRET ? { urls: turnUrls, secret: env.TURN_SECRET, ttl: env.TURN_TTL ? Number(env.TURN_TTL) : undefined } : undefined
});

const http = createServer((req, res) => {
	if (req.url === '/rooms/health') {
		res.writeHead(200, { 'content-type': 'application/json' });
		res.end(JSON.stringify(rooms.stats()));
		return;
	}
	res.writeHead(404);
	res.end();
});
attachRooms(http, {
	rooms,
	exclusive: true,
	origins: list(env.ROOMS_ORIGINS),
	perAddress: env.ROOMS_PER_ADDRESS ? Number(env.ROOMS_PER_ADDRESS) : undefined,
	trustProxy: env.ROOMS_TRUST_PROXY === '1'
});
http.listen(port, () => console.log(`rooms on :${port}${turnUrls && env.TURN_SECRET ? ', with TURN' : ''}`));
