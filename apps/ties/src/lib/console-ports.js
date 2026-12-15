// The page's consoles by machine and port name, for the link (packages/cabinet/LINES.md): the
// PDP-7's teletype, the PDP-10's console, a SPARCstation's ttya and ttyb. Each machine registers
// its Ttys as it starts. `globalThis.consolePorts` reaches them from devtools and a browser probe.

import { ConsolePorts } from '@wwsff/cabinet/lines';

export const consolePorts = new ConsolePorts();
/** @type {any} */ (globalThis).consolePorts = consolePorts;
