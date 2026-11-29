// Rep counting logic with made-up poses (no camera needed). Run: node tests/reps.test.mjs
import { makeCounter } from "../js/reps.js";
import assert from "node:assert";
const P = (pts) => { const lm = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0 })); for (const [i, x, y] of pts) lm[i] = { x, y, visibility: 0.9 }; return lm; };
// leg: hip (0.5,0.5), knee (0.5,0.7); ankle straight below = 180deg, ankle to the side = 90deg
const legUp = P([[23, 0.5, 0.5], [25, 0.5, 0.7], [27, 0.5, 0.9]]);
const legDown = P([[23, 0.5, 0.5], [25, 0.5, 0.7], [27, 0.7, 0.7]]);
const legMid = P([[23, 0.5, 0.5], [25, 0.5, 0.7], [27, 0.62, 0.86]]);
let c = makeCounter("squat");
[legUp, legMid, legDown, legMid, legDown, legUp, legMid, legUp, legDown, legUp].forEach((p) => c.feed(p));
assert.equal(c.reps, 2, "squats");
const armUp = P([[11, 0.5, 0.3], [13, 0.6, 0.3], [15, 0.7, 0.3]]);
const armDown = P([[11, 0.5, 0.3], [13, 0.6, 0.3], [15, 0.55, 0.4]]);
c = makeCounter("pushup"); [armUp, armDown, armUp, armDown, armUp, armDown].forEach((p) => c.feed(p));
assert.equal(c.reps, 2, "push-ups");
const closed = P([[11, 0.45, 0.3], [12, 0.55, 0.3], [15, 0.43, 0.5], [16, 0.57, 0.5], [27, 0.48, 0.9], [28, 0.52, 0.9]]);
const open = P([[11, 0.45, 0.3], [12, 0.55, 0.3], [15, 0.35, 0.1], [16, 0.65, 0.1], [27, 0.38, 0.9], [28, 0.62, 0.9]]);
c = makeCounter("jack"); [closed, open, closed, open, open, closed, open].forEach((p) => c.feed(p));
assert.equal(c.reps, 3, "jacks");
assert.equal(makeCounter("squat").feed(undefined), false);
console.log("rep tests passed");
