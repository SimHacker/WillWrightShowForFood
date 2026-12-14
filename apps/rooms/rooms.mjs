// The room server's core (packages/cabinet/VIRTUAL-NETWORK.md): where browsers meet to set up
// WebRTC, and nothing more. A player joins a room by name and gets the lowest free player
// number, the host 0; hears who joins and leaves; and passes signals (offers, answers, ICE
// candidates) to one other player. No machine's traffic comes through here: that goes browser
// to browser on the data channels, or through TURN when two NATs will not connect.
//
// One process holds its rooms in memory. More than one, in other containers, would share them
// through Postgres (a rooms table, LISTEN/NOTIFY for signals); not needed for one VM.

const NAME = /^[a-z0-9][a-z0-9-]{0,62}$/;

/**
 * @param {{ maxPlayers?: number, maxRooms?: number, burst?: number, perSecond?: number, iceServers?: object[] }} [o]
 */
export function createRooms(o = {}) {
	const maxPlayers = o.maxPlayers ?? 256;
	const maxRooms = o.maxRooms ?? 1000;
	const burst = o.burst ?? 200;
	const perSecond = o.perSecond ?? 50;
	const iceServers = o.iceServers ?? [{ urls: 'stun:stun.l.google.com:19302' }];
	/** @type {Map<string, Map<number, { send(m: object): void }>>} */
	const rooms = new Map();
	const counts = { joins: 0, signals: 0, refused: 0 };

	/**
	 * One connection: `send` delivers a message object to it; the returned functions take its
	 * messages and its close.
	 * @param {(m: object) => void} send
	 */
	function connection(send) {
		/** @type {string | null} */
		let room = null;
		let player = -1;
		let tokens = burst;
		let at = Date.now();
		const peer = { send };

		function refuse(why) {
			counts.refused++;
			send({ type: 'error', error: why });
		}

		function leave() {
			if (room === null) return;
			const members = rooms.get(room);
			members?.delete(player);
			if (members && members.size === 0) rooms.delete(room);
			else members?.forEach((p) => p.send({ type: 'left', player }));
			room = null;
			player = -1;
		}

		/** @param {any} m */
		function message(m) {
			const now = Date.now();
			tokens = Math.min(burst, tokens + ((now - at) / 1000) * perSecond);
			at = now;
			if (tokens < 1) return refuse('too many messages');
			tokens--;
			if (!m || typeof m !== 'object') return refuse('not a message');
			if (m.type === 'join') {
				if (typeof m.room !== 'string' || !NAME.test(m.room)) return refuse('a room is named in lower case letters, digits and dashes');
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
				members.forEach((p) => p.send({ type: 'joined', player }));
				members.set(player, peer);
				send({ type: 'welcome', room, player, players: [...members.keys()].sort((a, b) => a - b), iceServers });
				return;
			}
			if (m.type === 'signal') {
				if (room === null) return refuse('join a room first');
				const to = rooms.get(room)?.get(m.to);
				if (!to) return refuse(`no player ${m.to} in the room`);
				counts.signals++;
				to.send({ type: 'signal', from: player, data: m.data });
				return;
			}
			if (m.type === 'leave') return leave();
			refuse(`no such message: ${m.type}`);
		}

		return { message, close: leave };
	}

	function stats() {
		let players = 0;
		for (const r of rooms.values()) players += r.size;
		return { rooms: rooms.size, players, ...counts };
	}

	return { connection, stats };
}
