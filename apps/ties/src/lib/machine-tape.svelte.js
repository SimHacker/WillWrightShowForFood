// Recording what you do to a machine and to the page around it, and playing it back, for any
// machine page. A recording starts from where the machine is: a snapshot of it, and then everything
// put into it and every change to the page, each at the machine's own count of time
// (packages/cabinet/src/stream/tape.ts). Playing one puts the snapshot back and does it all again.
//
// It is kept as a snapshot with one more file in it, RECORDING.json, so the shelf, the zip and
// the snapshots panel hold recordings as they are.
import { RECORDING, isStream } from '@wwsff/cabinet/stream';
import { pageReplay, watchPage } from './page-state.svelte.js';

/** @typedef {import('@wwsff/cabinet/stream').Stream} Stream */
/** @typedef {[string, Uint8Array][]} Files */
/**
 * What a machine page gives: `begin` takes the snapshot and starts the tape there, `finish` stops
 * it, `extra` is any files its events name, `play` puts the snapshot back and plays, `stop` leaves the machine to the person.
 * @typedef {{
 *   begin: (name: string) => Promise<{ files: Files }>,
 *   finish: () => Promise<Stream | null>,
 *   extra?: () => Files,
 *   play: (files: Files, recording: Stream) => Promise<unknown>,
 *   stop: () => void,
 *   note: (id: string, json: string) => void
 * }} TapeDrive
 */

export class MachineTape {
	/** @type {'idle' | 'busy' | 'recording' | 'playing'} */
	mode = $state('idle');
	/** The recording in hand. @type {{ files: Files, recording: Stream } | null} */
	have = $state.raw(null);
	note = $state('');
	#drive;
	#unwatch = () => {};

	/** @param {TapeDrive} drive */
	constructor(drive) {
		this.#drive = drive;
	}

	/** Its length in the machine's seconds, and how many things are on it. */
	get about() {
		const r = this.have?.recording;
		if (!r) return '';
		const s = Math.round((r.length ?? 0) / r.timebase);
		const page = r.events.filter(([, d]) => d === 'page').length;
		return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}, ${r.events.length - page} for the machine and ${page} for the page`;
	}

	/** @param {string} name */
	async record(name) {
		if (this.mode !== 'idle') return;
		this.mode = 'busy';
		this.note = 'Taking the snapshot it starts from…';
		try {
			const { files } = await this.#drive.begin(name);
			this.have = null;
			this.#files = files.filter(([path]) => path !== RECORDING);
			this.mode = 'recording';
			this.note = 'Recording what you do to the machine and the page.';
			this.#unwatch = watchPage((id, json) => this.#drive.note(id, json));
		} catch (e) {
			this.mode = 'idle';
			this.note = e instanceof Error ? e.message : String(e);
		}
	}
	/** @type {Files} */
	#files = [];

	async stop() {
		if (this.mode === 'playing') {
			this.#drive.stop();
			this.#over('Stopped. The machine is yours from here.');
		} else if (this.mode === 'recording') {
			this.mode = 'busy';
			this.#unwatch();
			const recording = await this.#drive.finish().catch(() => null);
			this.mode = 'idle';
			if (recording) this.have = { files: [...this.#files, ...(this.#drive.extra?.() ?? [])], recording };
			this.note = recording ? 'Recorded.' : 'The recording was lost.';
		}
	}

	async replay() {
		const have = this.have;
		if (!have || this.mode !== 'idle') return;
		pageReplay.begin();
		this.mode = 'playing';
		this.note = 'Replaying. Type at the machine to take over.';
		try {
			await this.#drive.play(have.files, have.recording);
		} catch (e) {
			this.#over(e instanceof Error ? e.message : String(e));
		}
	}

	/** What the machine says of its tape. @param {{ op: string, id?: string, json?: string, same?: boolean | null }} msg */
	heard(msg) {
		if (this.mode !== 'playing') return;
		if (msg.op === 'page') pageReplay.event(String(msg.id), String(msg.json));
		else if (msg.op === 'taken') this.#over('You took over. The machine is yours from here.');
		else if (msg.op === 'ended')
			this.#over(msg.same ? 'Replayed. The machine ended exactly as it did when recorded.' : msg.same === false ? 'Replayed, but the machine did not end exactly as it did when recorded.' : 'Replayed.');
	}

	/** The machine was started again, or another put in its place. */
	dropped() {
		if (this.mode === 'playing') this.#over('The machine was started again.');
		else if (this.mode !== 'idle') {
			this.#unwatch();
			this.mode = 'idle';
			this.note = 'The machine was started again, so the recording stopped and was not kept.';
		}
	}

	/** @param {string} note */
	#over(note) {
		pageReplay.end();
		this.mode = 'idle';
		this.note = note;
	}

	/** The recording in hand as a snapshot's files. @returns {Files} */
	get files() {
		return this.have ? [...this.have.files, [RECORDING, new TextEncoder().encode(JSON.stringify(this.have.recording))]] : [];
	}

	/** A snapshot was loaded: if it has a recording in it, that is the one in hand. @param {Map<string, Uint8Array>} files */
	found(files) {
		const bytes = files.get(RECORDING);
		if (!bytes) return;
		try {
			const recording = JSON.parse(new TextDecoder().decode(bytes));
			if (!isStream(recording)) return;
			this.have = { files: [...files].filter(([path]) => path !== RECORDING), recording };
			this.note = 'This snapshot has a recording that starts from it. Replay plays it.';
		} catch {
			/* Not a recording this page can read: the snapshot is still good. */
		}
	}
}
