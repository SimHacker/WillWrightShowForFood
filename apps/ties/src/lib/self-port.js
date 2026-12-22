/**
 * Self 4.0's mailbox (packages/cabinet/sparcstation/news-workstation/room.self): once a second Self
 * looks for a file, runs the Self in it, and removes it. The page adds a room's players to Self's
 * world through it (VIRTUAL-NETWORK.md, "Self with several people"), with a shell on the guest that
 * writes the file and waits for it to go.
 */
const DIR = '/tmp/self-room';
/** Seconds of the machine's time to wait for Self. */
const PATIENCE = 60;

export class SelfPort {
	#shell;
	/** One note at a time: each waits for the one before it. @type {Promise<unknown>} */
	#line = Promise.resolve();
	/** Self has answered. */
	here = false;

	/** @param {(command: string) => Promise<{ status: number, output: string }>} shell Runs a command on the guest as root. */
	constructor(shell) {
		this.#shell = shell;
	}

	/** Has Self run a line of Self; true once it has. @param {string} code @returns {Promise<boolean>} */
	run(code) {
		const go = async () => {
			const r = await this.#shell(
				`mkdir -p ${DIR}; chmod 777 ${DIR}; cat > ${DIR}/new <<'END'\n${code}\nEND\nmv ${DIR}/new ${DIR}/in; n=0; while test -f ${DIR}/in -a $n -lt ${PATIENCE}; do sleep 1; n=\`expr $n + 1\`; done; if test -f ${DIR}/in; then rm -f ${DIR}/in; false; else true; fi`
			);
			return r.status === 0;
		};
		const mine = this.#line.then(go, go);
		this.#line = mine.catch(() => {});
		return mine;
	}
}
