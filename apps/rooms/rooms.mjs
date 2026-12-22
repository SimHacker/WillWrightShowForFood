// The room server's core (packages/cabinet/VIRTUAL-NETWORK.md): where browsers meet to set up
// WebRTC, and nothing more. A player joins a room by name and gets the lowest free player
// number, the host 0; hears who joins and leaves; and passes signals (offers, answers, ICE
// candidates) to one other player. No machine's traffic comes through here: that goes browser
// to browser on the data channels, or through TURN when two NATs will not connect.
//
// One process holds its rooms in memory. More than one, in other containers, would share them
// through Postgres (a rooms table, LISTEN/NOTIFY for signals); not needed for one VM.

import { createHmac } from 'node:crypto';
import { createLog, noteText, wordOf } from './log.mjs';

const NAME = /^[a-z0-9][a-z0-9-]{0,62}$/;

/**
 * TURN credentials for coturn's `use-auth-secret`: the username is when they expire, the password
 * the username signed with the secret both share, so coturn checks them with no list of users.
 * @param {{ urls: string[], secret: string, ttl?: number }} turn @param {number} now ms
 */
export function turnCredentials(turn, now) {
	const username = `${Math.floor(now / 1000) + (turn.ttl ?? 6 * 3600)}:rooms`;
	const credential = createHmac('sha1', turn.secret).update(username).digest('base64');
	return { urls: turn.urls, username, credential };
}

/**
 * `turn` adds a TURN server to each welcome's ICE servers, with credentials of its own. A join
 * shows who is in a room, so joins are limited per address (`joinsPerMinute`), which keeps room
 * names from being guessed by trying them. `log` takes lines for the server's log (log.mjs):
 * joins, leaves, refusals, and the few things pages say in a `note`, `notesEach` of them at most
 * from one connection.
 * @param {{ maxPlayers?: number, maxRooms?: number, burst?: number, perSecond?: number, joinsPerMinute?: number, iceServers?: object[], turn?: { urls: string[], secret: string, ttl?: number }, now?: () => number, log?: (line: string) => void, notesEach?: number }} [o]
 */
export function createRooms(o = {}) {
	const maxPlayers = o.maxPlayers ?? 256;
	const maxRooms = o.maxRooms ?? 1000;
	const burst = o.burst ?? 200;
	const perSecond = o.perSecond ?? 50;
	const joinsPerMinute = o.joinsPerMinute ?? 30;
	const now = o.now ?? Date.now;
	const notesEach = o.notesEach ?? 100;
	const log = createLog({ write: o.log ?? (() => {}), now });
	const stun = o.iceServers ?? [{ urls: 'stun:stun.l.google.com:19302' }];
	const iceServers = () => (o.turn ? [...stun, turnCredentials(o.turn, now())] : stun);
	/** @type {Map<string, Map<number, { send(m: object): void }>>} */
	const rooms = new Map();
	/** Recent joins by address: when each was. @type {Map<string, number[]>} */
	const joinsBy = new Map();
	const counts = { joins: 0, signals: 0, refused: 0 };

	/** @param {string} address */
	function mayJoin(address) {
		const t = now();
		const recent = (joinsBy.get(address) ?? []).filter((at) => t - at < 60_000);
		if (recent.length >= joinsPerMinute) {
			joinsBy.set(address, recent);
			return false;
		}
		recent.push(t);
		joinsBy.set(address, recent);
		if (joinsBy.size > 10_000) for (const [a, ts] of joinsBy) if (ts.every((at) => t - at >= 60_000)) joinsBy.delete(a);
		return true;
	}

	/**
	 * One connection: `send` delivers a message object to it; the returned functions take its
	 * messages and its close. `address` is where it comes from, for the join limit.
	 * @param {(m: object) => void} send @param {string} [address]
	 */
	function connection(send, address = '') {
		/** @type {string | null} */
		let room = null;
		let player = -1;
		let tokens = burst;
		let at = now();
		let notes = 0;
		let refusals = 0;
		let joinedAt = 0;
		const say = (/** @type {string} */ text) => log.line(room === null ? text : `room ${log.tagOf(room)} player${player} ${text}`);
		const peer = { send };

		function refuse(why) {
			counts.refused++;
			// The first few say what is wrong; a flood of them says nothing more.
			if (++refusals <= 3) say(`refused: ${why}`);
			send({ type: 'error', error: why });
		}

		function leave() {
			if (room === null) return;
			const members = rooms.get(room);
			members?.delete(player);
			if (members && members.size === 0) rooms.delete(room);
			else members?.forEach((p) => p.send({ type: 'left', player }));
			say(`left, after ${Math.round((now() - joinedAt) / 1000)} s, ${members?.size ?? 0} here`);
			room = null;
			player = -1;
		}

		/** @param {any} m */
		function message(m) {
			const t = now();
			tokens = Math.min(burst, tokens + ((t - at) / 1000) * perSecond);
			at = t;
			if (tokens < 1) return refuse('too many messages');
			tokens--;
			if (!m || typeof m !== 'object') return refuse('not a message');
			if (m.type === 'join') {
				if (typeof m.room !== 'string' || !NAME.test(m.room)) return refuse('a room is named in lower case letters, digits and dashes');
				if (!mayJoin(address)) return refuse('too many joins from here; wait a minute');
				leave();
				let members = rooms.get(m.room);
				if (!members) {
					if (rooms.size >= maxRooms) return refuse('no room for another room');
					members = new Map();
					rooms.set(m.room, members);
				}
				// 0 is the player who started the room, `host` in their join, again when they come back;
				// the others count from 1, so a player who joined is never taken for the host.
				let n = m.host === true && !members.has(0) ? 0 : 1;
				while (members.has(n)) n++;
				if (n >= maxPlayers) return refuse('the room is full');
				room = m.room;
				player = n;
				counts.joins++;
				joinedAt = t;
				members.forEach((p) => p.send({ type: 'joined', player }));
				members.set(player, peer);
				send({ type: 'welcome', room, player, players: [...members.keys()].sort((a, b) => a - b), iceServers: iceServers(), tag: log.tagOf(room) });
				const page = wordOf(m.page);
				const build = wordOf(m.build);
				say(`joined${m.host === true ? ', host' : ''}, ${members.size} here${page ? `, page ${page}` : ''}${build ? `, build ${build}` : ''}`);
				return;
			}
			if (m.type === 'signal') {
				if (room === null) return refuse('join a room first');
				const to = rooms.get(room)?.get(m.to);
				if (!to) return refuse(Number.isInteger(m.to) ? `no player ${m.to} in the room` : 'no such player');
				counts.signals++;
				to.send({ type: 'signal', from: player, data: m.data });
				return;
			}
			if (m.type === 'note') {
				if (room === null || ++notes > notesEach) return;
				const text = noteText(m);
				if (text) say(text);
				return;
			}
			if (m.type === 'leave') return leave();
			refuse('no such message');
		}

		return { message, close: leave };
	}

	function stats() {
		let players = 0;
		for (const r of rooms.values()) players += r.size;
		return { rooms: rooms.size, players, ...counts };
	}

	return { connection, stats, log: log.line };
}
