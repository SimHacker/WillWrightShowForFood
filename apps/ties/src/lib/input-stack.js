/**
 * The input devices and layers of packages/cabinet/input (INPUT-PROFILES.md), loaded with the
 * page, and the person's own choices: the devices they have and their settings, kept in this
 * browser.
 */
import { load as loadYaml } from 'js-yaml';
import { Library, hostFrom, resolveStack, device, isKeyboard, isPointer, InputMapper } from '@wwsff/cabinet/input';

const deviceFiles = import.meta.glob('../../../../packages/cabinet/input/devices/*.yml', { query: '?raw', import: 'default', eager: true });
const layerFiles = import.meta.glob('../../../../packages/cabinet/input/layers/*.yml', { query: '?raw', import: 'default', eager: true });

/** @param {Record<string, unknown>} files */
function library(files) {
	const lib = new Library();
	for (const [path, text] of Object.entries(files)) lib.add(loadYaml(/** @type {string} */ (text)), path.replace(/^(\.\.\/)+/, ''));
	return lib;
}

export const devices = library(deviceFiles);
export const layers = library(layerFiles);

export const host = hostFrom(globalThis.navigator);

/** Layer names already reported as unknown, so each is reported once. @type {Set<string>} */
const warned = new Set();
for (const lib of [devices, layers]) for (const p of lib.problems) console.warn(`input: ${p.source}: ${p.message}`);

const DEVICES_KEY = 'input-devices';

/** The person's devices layers (host.yml), by id, as they chose them. @returns {string[]} */
export function myDevices() {
	try {
		const v = JSON.parse(globalThis.localStorage?.getItem(DEVICES_KEY) ?? '[]');
		return Array.isArray(v) ? v.filter((id) => typeof id === 'string' && layers.has(id)) : [];
	} catch {
		return [];
	}
}

/** @param {string[]} ids */
export function setMyDevices(ids) {
	try {
		globalThis.localStorage?.setItem(DEVICES_KEY, JSON.stringify(ids));
	} catch {
		/* kept for this visit only */
	}
}

/** The devices layers a person can choose from, each with its name and what it does. */
export const deviceLayers = () =>
	layers
		.ids()
		.map((id) => ({ id, ...layers.resolve(id) }))
		.filter((l) => l.kind === 'devices')
		.map((l) => ({ id: l.id, name: String(l.name ?? l.id), about: String(l.about ?? '') }));

/**
 * The stack for a catalog entry: its machine layer, the layers its `runs.input` names, the
 * person's devices, and on top the person's own settings as a layer of data.
 * @param {string} machine @param {unknown} named @param {import('@wwsff/cabinet/input').Layer[]} [user]
 * @param {string[]} [mine] the person's devices layers; as kept in this browser if not given
 */
export function stackFor(machine, named, user = [], mine = myDevices()) {
	const ids = [machine, ...(Array.isArray(named) ? named.map(String) : typeof named === 'string' ? [named] : []), ...mine];
	const known = ids.filter((id) => layers.has(id));
	for (const id of ids) if (!layers.has(id) && !warned.has(id)) (warned.add(id), console.warn(`input: no layer named ${id} (packages/cabinet/input/layers); left out`));
	return resolveStack(layers, known, host, user);
}

/** A mapper onto the stack's keyboard and mouse. @param {import('@wwsff/cabinet/input').Resolved} stack */
export function mapperFor(stack) {
	const kb = device(devices, stack.devices.keyboard ?? '');
	const mouse = stack.devices.mouse ? device(devices, stack.devices.mouse) : undefined;
	if (!isKeyboard(kb)) throw new Error(`${stack.devices.keyboard} is not a keyboard`);
	return new InputMapper(stack, kb, isPointer(mouse) ? mouse : undefined);
}
