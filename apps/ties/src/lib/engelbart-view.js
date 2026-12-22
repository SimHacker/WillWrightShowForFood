// Draws the keyset and mouse with WebGL, and says what is under a point of the picture.
import { KEY_DROP, WHEELS, deskPart, keysetParts, mouseParts } from './engelbart-models.js';

/** The desk, and where the two devices start on it, millimetres. */
export const DESK = { x0: -215, x1: 215, y0: -125, y1: 95 };
export const KEYSET_AT = [-125, 15];
export const MOUSE_AT = [90, -10];

const VS = `attribute vec3 p; attribute vec3 n; uniform mat4 model, view; varying vec3 vn; varying vec3 vp;
void main() { vec4 w = model * vec4(p, 1.0); vp = w.xyz; vn = mat3(model) * n; gl_Position = view * w; }`;
const FS = `precision mediump float; varying vec3 vn; varying vec3 vp; uniform vec3 color; uniform vec3 eye; uniform float lit; uniform vec3 lamp;
void main() {
	vec3 n = normalize(vn), e = normalize(eye - vp);
	float key = max(0.0, dot(n, lamp));
	float fill = max(0.0, dot(n, e));
	float shine = pow(max(0.0, dot(n, normalize(lamp + e))), 40.0) * 0.18;
	gl_FragColor = vec4(mix(color * (0.26 + 0.55 * key + 0.24 * fill) + shine, vec3(0.45, 0.75, 1.0), lit), 1.0);
}`;

/** Column-major 4 by 4s. @param {number[]} a @param {number[]} b */
function mul(a, b) {
	const o = new Array(16).fill(0);
	for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
	return o;
}
const move = (x = 0, y = 0, z = 0) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
/** A turn about an axis: 0 x, 1 y, 2 z. @param {number} axis @param {number} a */
function turn(axis, a) {
	const [c, s] = [Math.cos(a), Math.sin(a)];
	const m = move();
	const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
	m[u * 4 + u] = m[v * 4 + v] = c;
	m[u * 4 + v] = s;
	m[v * 4 + u] = -s;
	return m;
}

/**
 * What the picture shows.
 * @typedef {{ keys: number, buttons: number, x: number, y: number, angle: number, lift: number, wheels: { x: number, y: number }, hot: string }} Pose
 */

export class EngelbartView {
	/** @param {HTMLCanvasElement} canvas @param {number} radius the wheels', millimetres */
	constructor(canvas, radius) {
		const gl = canvas.getContext('webgl', { antialias: true, alpha: true });
		if (!gl) throw new Error('This browser has no WebGL.');
		this.canvas = canvas;
		this.gl = gl;
		const prog = gl.createProgram();
		for (const [type, src] of /** @type {const} */ ([
			[gl.VERTEX_SHADER, VS],
			[gl.FRAGMENT_SHADER, FS]
		])) {
			const sh = /** @type {WebGLShader} */ (gl.createShader(type));
			gl.shaderSource(sh, src);
			gl.compileShader(sh);
			if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? 'shader');
			gl.attachShader(prog, sh);
		}
		gl.linkProgram(prog);
		gl.useProgram(prog);
		this.at = { p: gl.getAttribLocation(prog, 'p'), n: gl.getAttribLocation(prog, 'n') };
		this.u = Object.fromEntries(['model', 'view', 'color', 'eye', 'lit', 'lamp'].map((k) => [k, gl.getUniformLocation(prog, k)]));
		gl.enable(gl.DEPTH_TEST);
		const load = (/** @type {import('./engelbart-models.js').Part} */ part, /** @type {string} */ group) => {
			const buffer = gl.createBuffer();
			gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
			gl.bufferData(gl.ARRAY_BUFFER, part.tris, gl.STATIC_DRAW);
			return { ...part, group, buffer, count: part.tris.length / 6 };
		};
		this.parts = [
			load(deskPart(DESK.x0, DESK.x1, DESK.y0, DESK.y1), 'desk'),
			...keysetParts().map((p) => load(p, 'keyset')),
			...mouseParts(radius).map((p) => load(p, 'mouse'))
		];
		/** Seen from this far round, and this far up; below the desk when negative. */
		this.yaw = 0;
		this.pitch = 0.95;
		this.zoom = 1;
		/** @type {number[]} */
		this.view = move();
		this.eye = [0, 0, 500];
		/** @type {Pose | null} */
		this.pose = null;
	}

	/** @param {{ id: string, group: string, at?: number[] }} part @param {Pose} pose */
	#model(part, pose) {
		let m = part.group === 'keyset' ? move(...KEYSET_AT) : part.group === 'mouse' ? mul(move(pose.x, pose.y, pose.lift), turn(2, pose.angle)) : move();
		if (part.at) m = mul(m, move(...part.at));
		const [kind, which] = part.id.split('-');
		if (kind === 'key' && pose.keys & Number(which)) m = mul(m, turn(0, KEY_DROP));
		if (kind === 'button' && pose.buttons & Number(which)) m = mul(m, move(0, 0, -2.2));
		// Rolling right turns the x wheel over to the right; rolling away turns the y wheel over away.
		if (kind === 'wheel' || kind === 'mark') m = mul(m, which === 'x' ? turn(WHEELS.x.axis, pose.wheels.x) : turn(WHEELS.y.axis, -pose.wheels.y));
		return m;
	}

	#aim() {
		const { width, height } = this.canvas;
		const aspect = width / Math.max(1, height);
		const f = 3.2;
		// Far enough back for the whole desk.
		const dist = (Math.max((222 * f) / aspect, 112 * f) + 70) / this.zoom;
		const target = [0, -14, 8];
		const [cp, sp] = [Math.cos(this.pitch), Math.sin(this.pitch)];
		const [cy, sy] = [Math.cos(this.yaw), Math.sin(this.yaw)];
		this.eye = [target[0] - sy * cp * dist, target[1] - cy * cp * dist, target[2] + sp * dist];
		const [near, far] = [60, 4000];
		const proj = [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0];
		// Right, up and back, from the yaw and the pitch.
		const r = [cy, -sy, 0];
		const b = [-sy * cp, -cy * cp, sp];
		const up = [b[1] * r[2] - b[2] * r[1], b[2] * r[0] - b[0] * r[2], b[0] * r[1] - b[1] * r[0]];
		const dot = (/** @type {number[]} */ a) => -(a[0] * this.eye[0] + a[1] * this.eye[1] + a[2] * this.eye[2]);
		this.view = mul(proj, [r[0], up[0], b[0], 0, r[1], up[1], b[1], 0, r[2], up[2], b[2], 0, dot(r), dot(up), dot(b), 1]);
		this.lens = { r, up, b, f, aspect };
	}

	/** @param {Pose} pose */
	draw(pose) {
		const { gl, canvas } = this;
		this.pose = pose;
		const dpr = globalThis.devicePixelRatio ?? 1;
		const [w, h] = [Math.round(canvas.clientWidth * dpr), Math.round(canvas.clientHeight * dpr)];
		if (canvas.width !== w) canvas.width = w;
		if (canvas.height !== h) canvas.height = h;
		this.#aim();
		gl.viewport(0, 0, w, h);
		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
		gl.uniformMatrix4fv(this.u.view, false, this.view);
		gl.uniform3fv(this.u.eye, this.eye);
		// The lamp goes under the desk with the eye.
		const l = Math.hypot(0.45, 0.35, 0.9);
		gl.uniform3f(this.u.lamp, -0.45 / l, (this.pitch < 0 ? -0.35 : 0.35) / l, (this.pitch < 0 ? -0.9 : 0.9) / l);
		for (const part of this.parts) {
			// From below, the desk is glass.
			if (part.group === 'desk' && this.pitch < 0) continue;
			gl.bindBuffer(gl.ARRAY_BUFFER, part.buffer);
			gl.enableVertexAttribArray(this.at.p);
			gl.enableVertexAttribArray(this.at.n);
			gl.vertexAttribPointer(this.at.p, 3, gl.FLOAT, false, 24, 0);
			gl.vertexAttribPointer(this.at.n, 3, gl.FLOAT, false, 24, 12);
			gl.uniformMatrix4fv(this.u.model, false, this.#model(part, pose));
			gl.uniform3fv(this.u.color, part.color);
			gl.uniform1f(this.u.lit, part.id !== pose.hot ? 0 : part.id === 'body' ? 0.06 : 0.22);
			gl.drawArrays(gl.TRIANGLES, 0, part.count);
		}
	}

	/** The line of sight through a point of the page. @param {number} clientX @param {number} clientY */
	#ray(clientX, clientY) {
		const box = this.canvas.getBoundingClientRect();
		const { r, up, b, f, aspect } = /** @type {{ r: number[], up: number[], b: number[], f: number, aspect: number }} */ (this.lens);
		const sx = (((clientX - box.left) / box.width) * 2 - 1) * (aspect / f);
		const sy = (1 - ((clientY - box.top) / box.height) * 2) / f;
		return [0, 1, 2].map((k) => r[k] * sx + up[k] * sy - b[k]);
	}

	/** Where the line of sight meets a level plane: at 0, the desk. @param {number} clientX @param {number} clientY */
	desk(clientX, clientY, z = 0) {
		const d = this.#ray(clientX, clientY);
		const t = (z - this.eye[2]) / d[2];
		return t > 0 ? { x: this.eye[0] + d[0] * t, y: this.eye[1] + d[1] * t } : null;
	}

	/** The nearest part under a point of the page: its id and group. @param {number} clientX @param {number} clientY */
	pick(clientX, clientY) {
		if (!this.pose || !this.lens) return null;
		const d = this.#ray(clientX, clientY);
		let best = Infinity;
		let hit = null;
		for (const part of this.parts) {
			if (part.group === 'desk') continue;
			const m = this.#model(part, this.pose);
			// The line in the part's own space: its turn undone.
			const o = [this.eye[0] - m[12], this.eye[1] - m[13], this.eye[2] - m[14]];
			const local = (/** @type {number[]} */ v) => [0, 1, 2].map((c) => m[c * 4] * v[0] + m[c * 4 + 1] * v[1] + m[c * 4 + 2] * v[2]);
			const t = cast(part.tris, local(o), local(d));
			if (t < best) {
				best = t;
				hit = { id: part.id, group: part.group };
			}
		}
		return hit;
	}

	close() {
		for (const p of this.parts) this.gl.deleteBuffer(p.buffer);
		this.gl.getExtension('WEBGL_lose_context')?.loseContext();
	}
}

/** The nearest triangle a line meets, as a distance along it. @param {Float32Array} t @param {number[]} o @param {number[]} d */
function cast(t, o, d) {
	let best = Infinity;
	for (let i = 0; i < t.length; i += 18) {
		const e1 = [t[i + 6] - t[i], t[i + 7] - t[i + 1], t[i + 8] - t[i + 2]];
		const e2 = [t[i + 12] - t[i], t[i + 13] - t[i + 1], t[i + 14] - t[i + 2]];
		const p = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]];
		const det = e1[0] * p[0] + e1[1] * p[1] + e1[2] * p[2];
		if (Math.abs(det) < 1e-9) continue;
		const s = [o[0] - t[i], o[1] - t[i + 1], o[2] - t[i + 2]];
		const u = (s[0] * p[0] + s[1] * p[1] + s[2] * p[2]) / det;
		if (u < 0 || u > 1) continue;
		const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]];
		const v = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det;
		if (v < 0 || u + v > 1) continue;
		const k = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / det;
		if (k > 0 && k < best) best = k;
	}
	return best;
}
