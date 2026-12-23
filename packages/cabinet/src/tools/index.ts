export * from "./tool.js";
export * from "./volume.js";
export * from "./disk.js";
import { DISK_TOOLS } from "./disk.js";
import type { Tool } from "./tool.js";

/** Every tool, for the command line, the MCP server and the page. */
export const TOOLS: Tool[] = [...DISK_TOOLS];
