// A thing's page's mark controls: To read, Read, Hide, and a rating of one to five stars, at the top of
// the page when it's open in a window over its space. The marks are the space's (apps/ties
// craftspace/marks.js): the page asks for its thing's mark when it opens ({ craftspace: 'marks?',
// thing }), shows what comes back ({ craftspace: 'mark', thing, mark }), and sends each change
// ({ craftspace: 'mark-set', thing, change }). Outside a window, with no space to keep them, no
// controls show. Inlined into every page by media-pack.mjs and by patreon.py, after
// `const CRAFTSPACE_THING = "<id>";`.
(() => {
	if (window.parent === window || typeof CRAFTSPACE_THING !== "string") return;
	const thing = CRAFTSPACE_THING;
	const bar = document.createElement("div");
	bar.setAttribute("role", "toolbar");
	bar.setAttribute("aria-label", "Your marks on this");
	bar.style.cssText = "display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:0 0 10px;font:14px system-ui,sans-serif";
	const button = (label, title) => {
		const b = document.createElement("button");
		b.type = "button";
		b.textContent = label;
		b.title = title;
		b.style.cssText = "padding:2px 10px;border-radius:999px;border:1.5px solid #666;background:#1b1e26;color:#e8e8ee;font:inherit;cursor:pointer";
		bar.appendChild(b);
		return b;
	};
	const toread = button("To read", "Put it on your reading list: a blue frame in the space");
	const read = button("Read", "Mark it read: dimmed, with a green corner in the space");
	const hide = button("Hide", "Hide it from the space: you're not interested; Hidden on its toolbar brings it back");
	const stars = [1, 2, 3, 4, 5].map((n) => {
		const b = button("☆", `Rate it ${n} of 5`);
		b.style.border = "0";
		b.style.padding = "0 2px";
		b.style.fontSize = "20px";
		b.style.color = "#ffd60a";
		b.onclick = () => send({ rating: mark.rating === n ? 0 : n });
		return b;
	});
	let mark = {};
	const show = () => {
		toread.style.borderColor = mark.state === "toread" ? "#4da3ff" : "#666";
		toread.style.background = mark.state === "toread" ? "#4da3ff33" : "#1b1e26";
		read.style.borderColor = mark.state === "read" ? "#58c770" : "#666";
		read.style.background = mark.state === "read" ? "#58c77033" : "#1b1e26";
		hide.textContent = mark.hidden ? "Unhide" : "Hide";
		hide.style.borderColor = mark.hidden ? "#889" : "#666";
		stars.forEach((b, i) => (b.textContent = i < (mark.rating || 0) ? "★" : "☆"));
	};
	const send = (change) => window.parent.postMessage({ craftspace: "mark-set", thing, change }, location.origin);
	toread.onclick = () => send({ state: mark.state === "toread" ? null : "toread" });
	read.onclick = () => send({ state: mark.state === "read" ? null : "read" });
	hide.onclick = () => send({ hidden: !mark.hidden });
	window.addEventListener("message", (e) => {
		if (e.origin !== location.origin || e.data?.craftspace !== "mark" || e.data.thing !== thing) return;
		mark = e.data.mark || {};
		show();
	});
	show();
	document.body.insertBefore(bar, document.body.firstChild);
	window.parent.postMessage({ craftspace: "marks?", thing }, location.origin);
})();
