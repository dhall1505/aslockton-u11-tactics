import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { FRAMES, SHAPES } from "../js/frames.js";

const narration = JSON.parse(readFileSync("content/narration.json", "utf8"));
const coaching = JSON.parse(readFileSync("content/coaching.json", "utf8"));
const ids = ["gk", "ld", "cd", "rd", "sh", "lk", "st"];
const banned = /recycl|keep the ball|keep-ball|tiki|barcelona|patient possession|around the back/i;

function pairs(players) {
  const bad = [];
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const a = players[ids[i]];
      const b = players[ids[j]];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (d < 8) bad.push(ids[i] + "-" + ids[j] + " " + d.toFixed(1));
    }
  }
  return bad;
}

function oppGaps(players, opps) {
  const bad = [];
  for (const opp of opps || []) {
    for (const id of ids) {
      const d = Math.hypot(players[id][0] - opp[0], players[id][1] - opp[1]);
      if (d < 8) bad.push(id + " opp " + d.toFixed(1) + " @" + opp.join(","));
    }
  }
  return bad;
}

const animIds = new Set(narration.animations.map((item) => item.id));
for (const role of coaching.roles) {
  assert.ok(animIds.has(role.id), role.id);
  assert.ok(role.responsibilities.length >= 3 && role.responsibilities.length <= 5, role.id);
  assert.ok(role.dos.length >= 3 && role.donts.length >= 3, role.id);
}
for (const piece of coaching.setPieces) {
  assert.ok(animIds.has(piece.id), piece.id);
  assert.ok(piece.points.length >= 3 && piece.points.length <= 5, piece.id + " points");
}
assert.equal(coaching.goalKicks.items.length, 4);
assert.ok(coaching.goalKicks.dos.length >= 4 && coaching.goalKicks.donts.length >= 4);
assert.equal(coaching.rules.length, 5);

const problems = [];
for (const anim of narration.animations) {
  assert.ok(FRAMES[anim.id], anim.id);
  const blob = JSON.stringify(anim);
  if (banned.test(blob)) problems.push("banned wording in " + anim.id);
  anim.steps.forEach((step, index) => {
    assert.equal(step.n, index + 1);
    assert.ok(step.say.split(/\s+/).length <= 32, anim.id + " step " + step.n + " is long");
    const frame = FRAMES[anim.id][step.keyframe];
    if (!frame) {
      problems.push("missing " + anim.id + " " + step.keyframe);
      return;
    }
    for (const id of ids) {
      if (!frame.players[id]) problems.push("player " + id + " missing " + anim.id + " " + step.keyframe);
    }
    const tight = pairs(frame.players).concat(oppGaps(frame.players, frame.opps));
    if (tight.length) problems.push(anim.id + " " + step.keyframe + ": " + tight.join("; "));
  });
}
for (const shape of ["without", "with"]) {
  const tight = pairs(SHAPES[shape].players).concat(oppGaps(SHAPES[shape].players, SHAPES[shape].opps));
  if (tight.length) problems.push("shape " + shape + ": " + tight.join("; "));
}

const corner = narration.animations.find((item) => item.id === "attack-corner");
assert.match(corner.steps.map((step) => step.say).join(" "), /forward/i);
assert.doesNotMatch(corner.steps.map((step) => step.say).join(" "), /recycl/i);
const kick = narration.animations.find((item) => item.id === "goal-kick");
assert.match(kick.steps.map((step) => step.say).join(" "), /on the floor/i);
assert.match(JSON.stringify(coaching.goalKicks), /punt|long kick/i);

const context = { self: {}, Uint8Array, Response, Number, Math, String };
vm.createContext(context);
vm.runInContext(readFileSync("js/range-response.js", "utf8"), context);
const buf = new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).buffer;
const partial = context.self.rangeResponse(buf, "bytes=0-3", "audio/mpeg");
assert.equal(partial.status, 206);
assert.equal(partial.headers.get("Content-Range"), "bytes 0-3/10");
assert.equal(partial.headers.get("Content-Type"), "audio/mpeg");
assert.equal((await partial.arrayBuffer()).byteLength, 4);
const rest = context.self.rangeResponse(buf, "bytes=4-", "audio/mpeg");
assert.equal(rest.headers.get("Content-Range"), "bytes 4-9/10");
const tail = context.self.rangeResponse(buf, "bytes=-2", "audio/mpeg");
assert.equal(tail.headers.get("Content-Range"), "bytes 8-9/10");
const bad = context.self.rangeResponse(buf, "bytes=20-25", "audio/mpeg");
assert.equal(bad.status, 416);

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log("content ok", narration.animations.length, "animations");
