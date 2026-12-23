// The stream itself (format, recorder, player, dialect registry, tape) is @hyperties/stream; the
// machines' dialects, and driving a machine from a program, are the Machine Room's.
export * from "@hyperties/stream";
import "./machine-dialects.js";
export * from "./expect.js";
export * from "./machine.js";
export * from "./program.js";
