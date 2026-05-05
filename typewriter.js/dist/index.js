import { Fragment as e, computed as t, createApp as n, createCommentVNode as r, createElementBlock as i, h as a, normalizeStyle as o, onMounted as s, onUnmounted as c, openBlock as l, ref as u, renderList as d, toDisplayString as f, unref as p, watch as m } from "vue";
import h from "gsap";
//#region src/useTypewriter.js
var g = .1, _ = .05;
function v(e, t) {
	let n = [], r = t;
	for (let t of e) r <= 0 ? n.push({
		text: "",
		type: t.type
	}) : r >= t.text.length ? (n.push({
		text: t.text,
		type: t.type
	}), r -= t.text.length) : (n.push({
		text: t.text.slice(0, r),
		type: t.type
	}), r = 0);
	return n;
}
function y() {
	let e = u([]);
	function t(t, n = g) {
		let r = t.reduce((e, t) => e + t.text.length, 0);
		return new Promise((i) => {
			h.to({}, {
				duration: r * n,
				ease: "none",
				onUpdate: function() {
					let n = this.progress();
					e.value = v(t, Math.floor(n * r));
				},
				onComplete: i
			});
		});
	}
	function n(t, n = _) {
		let r = t.reduce((e, t) => e + t.text.length, 0);
		return new Promise((i) => {
			h.to({}, {
				duration: r * n,
				ease: "none",
				onUpdate: function() {
					let n = this.progress();
					e.value = v(t, Math.floor((1 - n) * r));
				},
				onComplete: i
			});
		});
	}
	function r(e) {
		return new Promise((t) => {
			h.delayedCall(e, t);
		});
	}
	return {
		displayTokens: e,
		typeText: t,
		deleteText: n,
		wait: r
	};
}
//#endregion
//#region src/TypeWriter.vue
var b = { class: "typewriter-wrapper" }, x = ["data-type"], S = {
	__name: "TypeWriter",
	props: {
		speed: {
			type: Number,
			default: .1
		},
		deleteSpeed: {
			type: Number,
			default: .05
		},
		cursor: {
			type: Boolean,
			default: !0
		},
		cursorColor: {
			type: String,
			default: "#4fc3f7"
		},
		cursorWidth: {
			type: String,
			default: "2px"
		},
		cursorStyleType: {
			type: String,
			default: "line"
		},
		pauseBetween: {
			type: Number,
			default: .8
		},
		pauseAfter: {
			type: Number,
			default: 1.5
		},
		loop: {
			type: Boolean,
			default: !1
		},
		scriptContent: {
			type: String,
			default: null
		}
	},
	setup(n) {
		let a = n, { displayTokens: h, typeText: g, deleteText: _, wait: v } = y(), S = u([]), C = u(!1), w = !1, T = t(() => a.cursor), E = t(() => a.cursorStyleType === "block" ? {
			background: a.cursorColor,
			display: "inline-block",
			width: "0.6em",
			height: "1.2em",
			verticalAlign: "text-bottom"
		} : {
			background: a.cursorColor,
			display: "inline-block",
			width: a.cursorWidth,
			height: "1.2em",
			verticalAlign: "text-bottom"
		});
		function D() {
			if (a.scriptContent) try {
				let e = JSON.parse(a.scriptContent.trim());
				Array.isArray(e) && (e.length > 0 && Array.isArray(e[0]) ? S.value = e : S.value = [e]);
			} catch (e) {
				console.error("[type-writer] Failed to parse JSON script:", e), S.value = [];
			}
		}
		async function O() {
			w = !1, C.value = !0;
			do {
				for (let e = 0; e < S.value.length && !(w || (await g(S.value[e], a.speed), w) || (await v(a.pauseBetween), w)); e++) if (e < S.value.length - 1 || a.loop) {
					if (await _(S.value[e], a.deleteSpeed), w) break;
					await v(a.pauseBetween * .5);
				}
				if (w) break;
				await v(a.pauseAfter);
			} while (a.loop && !w);
			C.value = !1;
		}
		return s(() => {
			D();
		}), m(() => a.scriptContent, () => {
			D();
		}), m(S, (e) => {
			e.length > 0 && !C.value && O();
		}, { deep: !0 }), c(() => {
			w = !0;
		}), (t, n) => (l(), i("div", b, [(l(!0), i(e, null, d(p(h), (e, t) => (l(), i("span", {
			key: t,
			"data-type": e.type
		}, f(e.text), 9, x))), 128)), T.value ? (l(), i("span", {
			key: 0,
			class: "typewriter-cursor",
			style: o(E.value)
		}, null, 4)) : r("", !0)]));
	}
}, C = {
	speed: "speed",
	"delete-speed": "deleteSpeed",
	cursor: "cursor",
	"cursor-color": "cursorColor",
	"cursor-width": "cursorWidth",
	"cursor-style": "cursorStyleType",
	"pause-between": "pauseBetween",
	"pause-after": "pauseAfter",
	loop: "loop"
}, w = new Set(["cursor", "loop"]), T = new Set([
	"speed",
	"delete-speed",
	"cursor-width",
	"pause-between",
	"pause-after"
]), E = class extends HTMLElement {
	constructor() {
		super(), this._app = null;
	}
	_extractProps() {
		let e = {};
		for (let [t, n] of Object.entries(C)) if (this.hasAttribute(t)) {
			let r = this.getAttribute(t);
			r === "" || r === null ? e[n] = w.has(t) ? !0 : r : T.has(t) ? e[n] = Number(r) : e[n] = r;
		}
		return e;
	}
	connectedCallback() {
		if (this._app) return;
		let e = this.querySelector("script[type=\"application\\/json\"], script[type=\"application/json\"]"), t = null;
		e && (t = e.textContent);
		let r = {
			...this._extractProps(),
			scriptContent: t
		};
		this._app = n({ render() {
			return a(S, r);
		} }), this._app.mount(this);
	}
	disconnectedCallback() {
		this._app &&= (this._app.unmount(), null);
	}
	static get observedAttributes() {
		return Object.keys(C);
	}
	attributeChangedCallback(e, t, n) {
		t !== n && (this._app &&= (this._app.unmount(), null), this.connectedCallback());
	}
};
typeof window < "u" && !customElements.get("type-writer") && customElements.define("type-writer", E);
//#endregion
export { E as TypeWriterElement, y as useTypewriter };
