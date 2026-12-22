/**
 * The buttons over the drawing: every key of Alex Warth's Sketchpad that a person would otherwise
 * have to know about. `hold` tools keep his key down while you use the pen; `tap` tools press it
 * on each thing you click. The port does both (port.svelte.js).
 */

const system = typeof navigator === 'undefined' ? '' : /** @type {any} */ (navigator).userAgentData?.platform || navigator.platform || '';
/** The key he calls Meta, as this computer's keyboard has it. */
export const META = /mac|iphone|ipad/i.test(system) ? '⌘ Command' : /win/i.test(system) ? '⊞ Windows' : /linux|x11|bsd/i.test(system) ? 'Super' : '⌘ or ⊞';

/** @typedef {{ id: string, label: string, how: 'hold' | 'tap', key: string, code: string, keys: string, help: string, once?: boolean }} Tool */

/** @type {{ title: string, tools: Tool[] }[]} */
export const TOOLS = [
	{
		title: 'Draw',
		tools: [
			{ id: 'lines', label: 'Lines', how: 'hold', key: 'Meta', code: 'MetaLeft', keys: `hold ${META}`, help: 'Click each corner. Esc ends the line.' },
			{ id: 'arc', label: 'Arc', how: 'hold', key: 'a', code: 'KeyA', keys: 'hold A', help: 'Click the center, then the two ends. Esc ends the arc.' },
			{ id: 'text', label: 'Text', how: 'tap', key: 'T', code: 'KeyT', keys: 'Shift-T', help: 'Click where it starts, then type. Esc ends it.', once: true }
		]
	},
	{
		title: 'Constrain',
		tools: [
			{ id: 'level', label: 'Level', how: 'tap', key: 'h', code: 'KeyH', keys: 'H', help: 'Click a line to make it level or upright, whichever is nearer.' },
			{ id: 'equal', label: 'Equal', how: 'hold', key: 'e', code: 'KeyE', keys: 'hold E', help: 'Click each line that should be the same length. Esc ends the set.' },
			{ id: 'fix', label: 'Fix', how: 'tap', key: '.', code: 'Period', keys: '.', help: 'Click a line to keep its length, or a point to keep its place.' },
			{ id: 'weight', label: 'Weight', how: 'tap', key: 'W', code: 'KeyW', keys: 'Shift-W', help: 'Click a point to hang a weight on it.' },
			{ id: 'size', label: 'Full Size', how: 'tap', key: 's', code: 'KeyS', keys: 'S', help: 'Click an instance to keep it the size of its master.' },
			{ id: 'attacher', label: 'Attacher', how: 'tap', key: 'A', code: 'KeyA', keys: 'Shift-A', help: 'Click a point to let instances of this drawing be joined there, or to stop.' }
		]
	},
	{
		title: 'Change',
		tools: [
			{ id: 'delete', label: 'Delete', how: 'tap', key: 'Backspace', code: 'Backspace', keys: 'Backspace', help: 'Click a line, an arc or an instance to delete it.' },
			{ id: 'dismember', label: 'Dismember', how: 'tap', key: 'D', code: 'KeyD', keys: 'Shift-D', help: 'Click an instance to break it into lines and points.' },
			{ id: 'history', label: 'History', how: 'hold', key: 't', code: 'KeyT', keys: 'hold T', help: 'Point along the history to go back. Click to stay there.', once: true }
		]
	}
];
export const toolOf = (/** @type {string} */ id) => TOOLS.flatMap((g) => g.tools).find((t) => t.id === id);

/** What his display keys turn on and off. `is` is its name in his settings, where it has one. */
export const SHOWS = [
	{ label: 'Constraint List', key: 'l', code: 'KeyL', keys: 'L', is: '' },
	{ label: 'Tension Labels', key: 'L', code: 'KeyL', keys: 'Shift-L', is: 'showDistanceConstraintLabels' },
	{ label: 'Attacher Lines', key: 'Z', code: 'KeyZ', keys: 'Shift-Z', is: 'showInstanceSideAttachers' },
	{ label: 'Solver Picture', key: 'r', code: 'KeyR', keys: 'R', is: '' },
	{ label: 'Solver Picture 2', key: 'R', code: 'KeyR', keys: 'Shift-R', is: '' },
	{ label: 'Flicker', key: 'f', code: 'KeyF', keys: 'F', is: 'flicker' },
	{ label: 'Debug', key: 'd', code: 'KeyD', keys: 'D', is: 'debug' }
];
