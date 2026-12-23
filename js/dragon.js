// The living dragon behind Home (LL 2026-12-23). Calm on purpose: body, head, horns and clouds are locked and never bend.
// Only the mane, the whiskers and the scarf sway a little, the eyes glow, the stars brighten and dim, and a few sparks rise.
// dragon-map.png says how much each spot may sway: red = mane and scarf, green = whiskers, blue = sky where the stars shimmer.
// dragon-body.webp is the picture without whiskers; they are a layer of their own, so the body behind them stays still.
const FILES = ["dragon-body.webp", "dragon-whiskers.webp", "dragon-map.png"].map((f) => new URL(`../img/home/${f}`, import.meta.url).href);
const FPS = 24, MAX_DPR = 1.25;
const VS = "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}";
const FS = `precision highp float;varying vec2 v;uniform sampler2D body,whisk,map;uniform float t,fx;uniform vec2 fit;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){
  vec2 u=(v-.5)*fit+.5;vec3 m=texture2D(map,u).rgb;
  vec2 sway=vec2(.35*sin(t*.8+u.y*7.),sin(t*1.05-u.x*8.+u.y*3.));
  vec3 k=texture2D(body,u+m.r*.0055*sway).rgb;
  k+=texture2D(whisk,u+m.g*vec2(.006*sin(t*.7+u.y*5.),.0075*sin(t*.9+u.x*5.))).rgb;
  float l=dot(k,vec3(.25,.45,.3));
  k*=1.+fx*m.b*smoothstep(.12,.4,l)*.22*sin(t*.9+u.x*9.-u.y*7.);
  vec2 s=vec2(u.x,u.y*1.7778),a=s-vec2(.488,1.0418),b=s-vec2(.653,1.0204);
  k+=fx*vec3(.2,.5,1.)*(exp(-dot(a,a)*900.)+exp(-dot(b,b)*1200.))*(.22+.2*sin(t*1.3));
  for(int i=0;i<2;i++){float f=float(i);vec2 g=s*(8.+f*5.)+vec2(sin(t*.4+f+s.y*3.)*.4,t*(.35+f*.2)),id=floor(g);
    float r=hash(id+f*7.3);if(r<.72)continue;vec2 d=fract(g)-(vec2(hash(id+3.1),hash(id+8.7))*.6+.2);
    k+=fx*vec3(.3,.6,1.)*(.4+.4*sin(t*(.8+r*1.5)+r*60.))*smoothstep(.13,0.,length(d))*(.25+.6*u.y);}
  gl_FragColor=vec4(k,1.);}`;

let canvas = null, gl = null, U = null, raf = 0, last = 0, wanted = false, loading = false, dead = false;
const calm = matchMedia("(prefers-reduced-motion: reduce)");

const image = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

async function setup() {
  const pics = await Promise.all(FILES.map(image));
  canvas = document.createElement("canvas"); canvas.id = "dragon"; canvas.setAttribute("aria-hidden", "true");
  gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl) throw new Error("no WebGL");
  const pr = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(pr, s); }
  gl.bindAttribLocation(pr, 0, "p"); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error("shader: " + gl.getProgramInfoLog(pr));
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  U = Object.fromEntries(["body", "whisk", "map", "t", "fx", "fit"].map((n) => [n, gl.getUniformLocation(pr, n)]));
  pics.forEach((pic, i) => {
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, pic);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    gl.uniform1i(U[["body", "whisk", "map"][i]], i);
  });
  // the phone may take the graphics memory back: fall back to the still picture
  canvas.addEventListener("webglcontextlost", () => { dead = true; stop(); document.body.classList.remove("dragon-on"); });
  document.body.prepend(canvas);
}

/** Draws the dragon at time t (seconds). fx 0 = only the swaying, used by the check that the body stays still. */
export function drawDragon(t, fx = 1) {
  const d = Math.min(devicePixelRatio || 1, MAX_DPR), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
  const r = (w / h) / (9 / 16);
  gl.uniform2f(U.fit, Math.min(1, r), Math.min(1, 1 / r)); gl.uniform1f(U.t, t); gl.uniform1f(U.fx, fx);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

const loop = (now) => { raf = requestAnimationFrame(loop); if (now - last < 1000 / FPS - 4) return; last = now; drawDragon(now / 1000); };
const stop = () => { cancelAnimationFrame(raf); raf = 0; };

async function sync() {
  const run = wanted && !document.hidden && !calm.matches && !dead;
  if (!run) { stop(); if (!wanted || calm.matches) document.body.classList.remove("dragon-on"); return; }
  if (!canvas) {
    if (loading) return;
    loading = true;
    try { await setup(); } catch (e) { dead = true; canvas?.remove(); console.warn("dragon", e); }
    loading = false;
    return sync();
  }
  if (!raf) { drawDragon(performance.now() / 1000); document.body.classList.add("dragon-on"); raf = requestAnimationFrame(loop); }
}
document.addEventListener("visibilitychange", sync);
calm.addEventListener?.("change", sync);

/** Called on every render: on = Home is showing. The first start waits until the app has settled, so opening stays fast. */
export function dragon(on) {
  if (on === wanted) return;
  wanted = on;
  if (on && !canvas) setTimeout(sync, 600); else sync();
}
