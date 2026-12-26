// A small 3D viewer for Vita's own models. No library: it reads one compact file (.vv3d, see STRUCTURE.md) and draws it only when something changes.
const VS = `#version 300 es
in vec3 p; uniform vec3 r,u,d,o; uniform vec2 s; uniform float b; out vec3 w;
void main(){ vec3 q=p*1.024+o; w=q; gl_Position=vec4(dot(q,r)*s.x,dot(q,u)*s.y,-dot(q,d)*.3-b,1.); }`;
const FS = `#version 300 es
precision highp float; in vec3 w; uniform vec3 c,d,k; uniform float flat_; out vec4 f;
void main(){ if(flat_>.5){ f=vec4(c,1.); return; } vec3 n=normalize(cross(dFdx(w),dFdy(w))); if(dot(n,d)<0.) n=-n;
 float a=max(dot(n,normalize(vec3(.35,-.5,.9))),0.), e=pow(1.-max(dot(n,d),0.),3.); f=vec4(mix(k,c,.18+.82*a)+e*.05,1.); }`;
const rgb = s => { const x = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); x.fillStyle = s; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => v / 255); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

export async function view(box) {
  const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: false }); if (!gl) throw new Error('no webgl');
  const r = await fetch(box.dataset.model); if (!r.ok) throw new Error('model ' + r.status); const buf = await r.arrayBuffer(), n = new DataView(buf).getUint32(4, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), at0 = 8 + n;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }, pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('shader');
  gl.useProgram(pr); const U = Object.fromEntries(['r', 'u', 'd', 'o', 's', 'b', 'c', 'k', 'flat_'].map(k => [k, gl.getUniformLocation(pr, k)])), loc = gl.getAttribLocation(pr, 'p');
  const parts = head.parts.map(p => {
    const pos = new Int16Array(buf.slice(at0 + p.at, at0 + p.at + p.v * 8)), idx = new Uint32Array(buf.slice(at0 + p.at + p.v * 8, at0 + p.at + p.v * 8 + p.f * 4)), ed = new Uint32Array(buf.slice(at0 + p.at + p.v * 8 + p.f * 4, at0 + p.at + p.v * 8 + p.f * 4 + p.e * 4));
    const lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < pos.length; i += 4) for (let k = 0; k < 3; k++) { const v = pos[i + k] / 32000; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
    const va = i => { const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 3, gl.SHORT, true, 8, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, i, gl.STATIC_DRAW); return a; };
    const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW);
    return { ...p, solid: va(idx), edge: va(ed), lo, hi, mid: lo.map((v, k) => (v + hi[k]) / 2), move: p.move || [0, 0, 0] };
  });
  box.append(canvas); const tags = parts.map(p => { if (!p.label) return null; const s = document.createElement('span'); s.textContent = p.label; box.append(s); return s; });
  let yaw = +box.dataset.yaw * Math.PI / 180, pitch = +box.dataset.pitch * Math.PI / 180, zoom = +box.dataset.zoom || 1, open = +box.dataset.open / 100, lines = 'lines' in box.dataset, col, due = 0, W = 0, H = 0;
  const paint = () => { const s = getComputedStyle(box), bg = rgb(s.getPropertyValue('--bg').trim() || '#fff'), ink = rgb(s.getPropertyValue('--ink').trim() || '#000'), ac = s.getPropertyValue('--accent').trim(), dark = bg[0] + bg[1] + bg[2] < 1.2, m = dark ? [.8, .8, .79] : [.93, .92, .9]; col = { bg, ink, tone: [mix(bg, m, dark ? .92 : .96), mix(bg, m, dark ? .6 : .75), mix(bg, m, dark ? .22 : .45), ac ? rgb(ac) : mix(bg, m, .4)], shade: dark ? mix(bg, [0, 0, 0], .3) : mix(bg, ink, .55) }; };
  const draw = () => {
    due = 0; const dpr = Math.min(devicePixelRatio || 1, 2), w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    const ca = Math.cos(yaw), sa = Math.sin(yaw), ce = Math.cos(pitch), se = Math.sin(pitch), R = [ca, sa, 0], D = [sa * ce, -ca * ce, se], V = [-se * sa, se * ca, ce];
    // The scale never changes while turning: it is fitted once to the widest and tallest the object can ever appear.
    const [X, Y, Z] = head.size, rad = Math.hypot(X, Y), tall = Z * ce + rad * Math.abs(se), k = Math.min(w / 2 / rad, h / 2 / Math.max(tall, .2)) * .88 * zoom * (1 - .26 * open); W = w; H = h;
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(...col.bg, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    gl.uniform3fv(U.r, R); gl.uniform3fv(U.u, V); gl.uniform3fv(U.d, D); gl.uniform2f(U.s, k * 2 / w, k * 2 / h);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.2, 1.2);
    for (const p of parts) { gl.uniform3fv(U.o, p.move.map(v => v * open)); gl.uniform1f(U.b, 0); gl.uniform1f(U.flat_, lines ? 1 : 0); gl.uniform3fv(U.c, lines ? col.bg : col.tone[p.tone || 0]); gl.uniform3fv(U.k, col.shade); gl.bindVertexArray(p.solid); gl.drawElements(gl.TRIANGLES, p.f, gl.UNSIGNED_INT, 0); }
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.uniform1f(U.flat_, 1); gl.uniform1f(U.b, .0006);
    for (const p of parts) { gl.uniform3fv(U.o, p.move.map(v => v * open)); gl.uniform3fv(U.c, lines ? col.ink : mix(col.tone[p.tone || 0], col.shade, .62)); gl.bindVertexArray(p.edge); gl.drawElements(gl.LINES, p.e, gl.UNSIGNED_INT, 0); }
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    parts.forEach((p, i) => { const s = tags[i]; if (!s) return; const q = p.mid.map((v, j) => v + p.move[j] * open), x = w / 2 + dot(q, R) * k, y = h / 2 - dot(q, V) * k; s.style.opacity = Math.max(0, Math.min(1, (open - .35) * 4)); s.style.top = Math.max(12, Math.min(h - 12, y)) + 'px'; s.style.setProperty('--len', Math.max(30, s.offsetLeft - x - 16) + 'px'); });
  };
  const ask = () => { due ||= requestAnimationFrame(draw); };
  const api = { set open(v) { open = v; ask(); }, get open() { return open; }, set lines(v) { lines = v; ask(); }, get lines() { return lines; }, turn(a, b = 0) { yaw += a; pitch = Math.max(-1.35, Math.min(1.45, pitch + b)); ask(); }, repaint() { paint(); ask(); }, draw };
  paint(); new ResizeObserver(ask).observe(box); canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => location.reload()); draw(); return api;
}
