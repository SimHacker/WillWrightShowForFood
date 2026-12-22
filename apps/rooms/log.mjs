// The room server's log: one line for each thing worth knowing when a game for several players
// won't start, and little enough to read. `docker logs deploy-rooms-1`:
//
//   2026-12-22T05:40:01.120Z room 3f9a1c player0 joined, host, 1 here, page simcity-x11-play, build 1766380000000
//   2026-12-22T05:40:44.031Z room 3f9a1c player0 game on, machine m1
//   2026-12-22T05:41:07.512Z room 3f9a1c player0 channel open, to player1, path host/host, ms 1
//   2026-12-22T05:41:07.530Z room 3f9a1c player0 asked, for player1
//   2026-12-22T05:41:19.800Z room 3f9a1c player0 added, for player1, after 12 s
//
// The room's name is what lets someone in, so it is never written: each room has a tag, made from
// its name with a key this process forgets when it ends, and the players' pages show the same tag
// (the network panel, the browser's console). Nor are addresses, players' names, or anything typed.

import { createHmac, randomBytes } from 'node:crypto';

/** What a page may say happened, in a `note`, and what each may carry. A number is a count, a player or seconds. */
export const NOTES = {
	/** SimCity called in on the page's machine, or went. */
	game: { on: 'flag', machine: 'word' },
	/** The page asked SimCity to add a player. */
	asked: { player: 'number' },
	/** SimCity said it did. */
	added: { player: 'number', after: 'number' },
	/** It has not yet, this long after; `channel` is that player's data channel, `packets` what has come on it. */
	waiting: { player: 'number', after: 'number', channel: 'word', packets: 'number' },
	/** A data channel to a player opened, closed or failed, and by what path. */
	channel: { state: 'word', player: 'number', path: 'word', ms: 'number' }
};

const WORD = /^[\w./:-]{1,40}$/;
/** A page's word for the log, or nothing if it is not one. @param {unknown} w */
export const wordOf = (w) => (typeof w === 'string' && WORD.test(w) ? w : '');
const numberOf = (/** @type {unknown} */ n) => (typeof n === 'number' && Number.isFinite(n) && n >= 0 && n < 1e9 ? String(Math.round(n)) : '');

/**
 * A page's note as a line's text, or '' for one that isn't in NOTES. Only the listed fields are
 * read, and only as numbers or short words, so nobody can write a line of their own in the log.
 * @param {any} m
 */
export function noteText(m) {
	const what = typeof m?.what === 'string' && Object.hasOwn(NOTES, m.what) ? /** @type {keyof typeof NOTES} */ (m.what) : null;
	if (!what) return '';
	const n = (/** @type {string} */ k) => numberOf(m[k]);
	const w = (/** @type {string} */ k) => wordOf(m[k]);
	/** @param {string} label @param {string} v @param {string} [unit] */
	const part = (label, v, unit = '') => (v ? `, ${label}${v}${unit}` : '');
	if (what === 'game') return `game ${m.on ? 'on' : 'off'}${part('machine ', w('machine'))}`;
	if (what === 'channel') return `channel ${w('state') || '?'}${part('to player', n('player'))}${part('path ', w('path'))}${part('ms ', n('ms'))}`;
	return `${what}${part('for player', n('player'))}${part('after ', n('after'), ' s')}${part('channel ', w('channel'))}${part('packets ', n('packets'))}`;
}

/**
 * `write` takes each line; `perMinute` is the most written in a minute, from everyone together,
 * after which the rest are only counted, and the count is written when the next minute's begin.
 * @param {{ write: (line: string) => void, perMinute?: number, now?: () => number }} o
 */
export function createLog(o) {
	const perMinute = o.perMinute ?? 120;
	const now = o.now ?? Date.now;
	const key = randomBytes(16);
	let since = -Infinity;
	let lines = 0;
	let skipped = 0;
	/** @param {string} text */
	function line(text) {
		const t = now();
		const at = new Date(t).toISOString();
		if (t - since >= 60_000) {
			if (skipped) o.write(`${at} ${skipped} lines not written: more than ${perMinute} in a minute`);
			since = t;
			lines = skipped = 0;
		}
		if (lines >= perMinute) return void skipped++;
		lines++;
		o.write(`${at} ${text}`);
	}
	/** A room's tag, the same as long as this process runs. @param {string} room */
	const tagOf = (room) => createHmac('sha256', key).update(room).digest('hex').slice(0, 6);
	return { line, tagOf };
}
