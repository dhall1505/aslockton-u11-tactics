const NS = "http://www.w3.org/2000/svg";
const IDS = ["gk", "ld", "cd", "rd", "sh", "lk", "st"];

function el(name, attrs = {}) {
  const node = document.createElementNS(NS, name);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === "href") {
      node.setAttribute("href", value);
      node.setAttributeNS("http://www.w3.org/1999/xlink", "href", value);
    } else {
      node.setAttribute(key, value);
    }
  }
  return node;
}

const reducedMotion = () =>
  window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let boardSeq = 0;

export function createBoard(host, { links = null } = {}) {
  host.innerHTML = "";
  const markerId = "pass-" + ++boardSeq;
  const svg = el("svg", {
    viewBox: "-10 -10 88 126",
    class: "pitch",
    role: links ? "group" : "img",
  });
  if (!links) svg.setAttribute("aria-hidden", "true");

  const defs = el("defs");
  const marker = el("marker", {
    id: markerId,
    markerWidth: "5",
    markerHeight: "5",
    refX: "4.2",
    refY: "2.5",
    orient: "auto",
  });
  marker.append(el("path", { d: "M0,0 L5,2.5 L0,5 Z", fill: "#ffe14a" }));
  defs.append(marker);
  svg.append(defs);

  svg.append(el("rect", { x: "-10", y: "-10", width: "88", height: "126", fill: "#0f3d28", rx: "2" }));

  const stripes = el("g");
  for (let i = 0; i < 8; i++) {
    stripes.append(
      el("rect", {
        x: "0",
        y: String(i * 13.125),
        width: "68",
        height: "13.125",
        fill: i % 2 ? "#1a6e38" : "#208445",
      })
    );
  }
  svg.append(stripes);
  svg.append(el("rect", { x: "0", y: "0", width: "68", height: "105", fill: "none", stroke: "#ffffff", "stroke-width": "0.7" }));

  const line = (attrs) => el("path", { fill: "none", stroke: "#ffffff", "stroke-width": "0.45", ...attrs });
  const box = (top) => {
    const y = top ? 0 : 88.5;
    const h = 16.5;
    return el("rect", {
      x: "13.84",
      y: String(y),
      width: "40.32",
      height: String(h),
      fill: "none",
      stroke: "#ffffff",
      "stroke-width": "0.45",
    });
  };
  const six = (top) => {
    const y = top ? 0 : 99.5;
    return el("rect", {
      x: "24.84",
      y: String(y),
      width: "18.32",
      height: "5.5",
      fill: "none",
      stroke: "#ffffff",
      "stroke-width": "0.45",
    });
  };
  svg.append(box(true), box(false), six(true), six(false));
  svg.append(el("line", { x1: "0", y1: "52.5", x2: "68", y2: "52.5", stroke: "#ffffff", "stroke-width": "0.45" }));
  svg.append(el("circle", { cx: "34", cy: "52.5", r: "9.15", fill: "none", stroke: "#ffffff", "stroke-width": "0.45" }));
  svg.append(el("circle", { cx: "34", cy: "11", r: "0.6", fill: "#ffffff" }));
  svg.append(el("circle", { cx: "34", cy: "94", r: "0.6", fill: "#ffffff" }));
  svg.append(line({ d: "M30.34,0 L30.34,-3.2 L37.66,-3.2 L37.66,0" }));
  svg.append(line({ d: "M30.34,105 L30.34,108.2 L37.66,108.2 L37.66,105" }));

  const label = (x, y, text, anchor = "middle") => {
    const t = el("text", {
      x: String(x),
      y: String(y),
      fill: "#d7f5e2",
      "font-size": "2.6",
      "font-weight": "700",
      "text-anchor": anchor,
    });
    t.textContent = text;
    return t;
  };
  svg.append(label(34, -5.2, "Their goal"));
  svg.append(label(34, 113.4, "Our goal"));
  svg.append(label(4, 113.4, "Left", "start"));
  svg.append(label(64, 113.4, "Right", "end"));

  const retreat = el("g", { class: "retreat", visibility: "hidden" });
  retreat.append(
    el("line", {
      x1: "0",
      y1: "52.5",
      x2: "68",
      y2: "52.5",
      stroke: "#ffe14a",
      "stroke-width": "0.7",
      "stroke-dasharray": "1.6 1.1",
    })
  );
  const retreatText = label(34, 49.2, "Retreat line");
  retreatText.setAttribute("fill", "#ffe14a");
  retreat.append(retreatText);
  svg.append(retreat);

  const danger = el("g", { visibility: "hidden" });
  danger.append(
    el("line", {
      x1: "20",
      y1: "99",
      x2: "48",
      y2: "99",
      stroke: "#ffb4a8",
      "stroke-width": "0.9",
      "stroke-dasharray": "1.4 1",
    })
  );
  const dangerText = label(34, 96.6, "Not across the goal");
  dangerText.setAttribute("fill", "#ffd2cb");
  danger.append(dangerText);
  svg.append(danger);

  const arrowLayer = el("g");
  const markLayer = el("g");
  const tokenLayer = el("g");
  svg.append(arrowLayer, markLayer, tokenLayer);

  const names = Object.fromEntries(
    ["GK", "LD", "CD", "RD", "SH", "LK", "ST"].map((short, i) => [IDS[i], short])
  );
  const full = {
    gk: "Goalkeeper",
    ld: "Left defender",
    cd: "Centre defender",
    rd: "Right defender",
    sh: "Shield, the deeper midfielder",
    lk: "Link, closer to the striker",
    st: "Striker",
  };

  const tokens = {};
  function makeToken(id, kind) {
    const g = el("g", { class: "token " + kind, "data-id": id });
    let inner = g;
    if (kind === "us" && links && links[id]) {
      const a = el("a", { href: links[id] });
      a.setAttribute("aria-label", full[id] + ". Open this job.");
      g.append(a);
      inner = a;
    }
    if (kind === "us") {
      const ring = el("circle", { r: "4.7", class: "ring", fill: "none", stroke: "#ffe14a", "stroke-width": "0.55" });
      ring.style.display = "none";
      const shirt = el("circle", { r: "3.35", fill: "#3a6ea5", stroke: "#ffffff", "stroke-width": "0.4" });
      const text = el("text", {
        "text-anchor": "middle",
        "dominant-baseline": "central",
        fill: "#ffffff",
        "font-size": "3.15",
        "font-weight": "800",
      });
      text.textContent = names[id];
      inner.append(ring, shirt, text);
      if (links) {
        const hit = el("circle", { r: "7", fill: "transparent" });
        inner.insertBefore(hit, ring);
      }
      tokens[id] = { g, ring };
    } else if (kind === "opp") {
      const body = el("circle", { r: "2.55", fill: "#e25b12", stroke: "#ffffff", "stroke-width": "0.35" });
      const text = el("text", {
        "text-anchor": "middle",
        "dominant-baseline": "central",
        fill: "#ffffff",
        "font-size": "2.8",
        "font-weight": "800",
      });
      text.textContent = "×";
      g.append(body, text);
      tokens[id] = { g };
    } else {
      g.append(el("circle", { r: "1.7", fill: "#ffe14a", stroke: "#142033", "stroke-width": "0.35" }));
      tokens[id] = { g };
    }
    tokenLayer.append(g);
    return tokens[id];
  }

  for (const id of IDS) makeToken(id, "us");
  for (let i = 0; i < 6; i++) makeToken("opp" + i, "opp");
  makeToken("ball", "ball");

  const current = {};
  let raf = 0;
  let seen = false;

  function place(id, x, y) {
    const token = tokens[id];
    if (!token) return;
    token.g.setAttribute("transform", "translate(" + x + " " + y + ")");
    token.g.dataset.x = x.toFixed(1);
    token.g.dataset.y = y.toFixed(1);
    current[id] = { x, y };
  }

  function animateTo(targets, ms) {
    cancelAnimationFrame(raf);
    const from = {};
    for (const id of Object.keys(targets)) {
      from[id] = current[id] ? { ...current[id] } : { ...targets[id] };
    }
    if (ms <= 0) {
      for (const [id, point] of Object.entries(targets)) place(id, point.x, point.y);
      return;
    }
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - t0) / ms);
      const e = 1 - (1 - t) * (1 - t);
      for (const [id, point] of Object.entries(targets)) {
        const a = from[id];
        place(id, a.x + (point.x - a.x) * e, a.y + (point.y - a.y) * e);
      }
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }

  function shorten(from, to) {
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const pad = 4.4;
    return [from[0] + ux * pad, from[1] + uy * pad, to[0] - ux * Math.min(pad, len / 2), to[1] - uy * Math.min(pad, len / 2)];
  }

  function drawArrows(arrows) {
    arrowLayer.replaceChildren();
    for (const arrow of arrows || []) {
      const [x1, y1, x2, y2] = shorten(arrow.from, arrow.to);
      arrowLayer.append(
        el("line", {
          x1: String(x1),
          y1: String(y1),
          x2: String(x2),
          y2: String(y2),
          stroke: "#ffe14a",
          "stroke-width": "0.7",
          "marker-end": "url(#" + markerId + ")",
        })
      );
      if (arrow.label) {
        const t = el("text", {
          x: String((arrow.from[0] + arrow.to[0]) / 2),
          y: String((arrow.from[1] + arrow.to[1]) / 2 - 1.6),
          fill: "#142033",
          stroke: "#ffe14a",
          "stroke-width": "0.45",
          "paint-order": "stroke",
          "font-size": "2.7",
          "font-weight": "800",
          "text-anchor": "middle",
        });
        t.textContent = arrow.label;
        arrowLayer.append(t);
      }
    }
  }

  function drawMarks(marks) {
    markLayer.replaceChildren();
    for (const mark of marks || []) {
      const t = el("text", {
        x: String(mark.x),
        y: String(mark.y),
        fill: "#ffffff",
        stroke: "#0f3d28",
        "stroke-width": "0.55",
        "paint-order": "stroke",
        "font-size": "2.8",
        "font-weight": "800",
        "text-anchor": "middle",
      });
      t.textContent = mark.text;
      markLayer.append(t);
    }
  }

  function clearOfPlayers(frame) {
    let x = frame.ball[0];
    let y = frame.ball[1];
    const points = IDS.map((id) => frame.players[id]).concat(frame.opps || []);
    for (const point of points) {
      const dx = x - point[0];
      const dy = y - point[1];
      const distance = Math.hypot(dx, dy);
      if (distance < 4.6) {
        if (distance < 0.4) {
          x = point[0] + 3.1;
          y = point[1] + 3.4;
        } else {
          x = point[0] + (dx / distance) * 5;
          y = point[1] + (dy / distance) * 5;
        }
      }
    }
    return { x, y };
  }

  function set(frame, { animate = true } = {}) {
    if (!frame) return;
    const ms = !seen || !animate || reducedMotion() ? 0 : 650;
    seen = true;
    const targets = {};
    for (const id of IDS) {
      const point = frame.players[id];
      targets[id] = { x: point[0], y: point[1] };
      if (tokens[id].ring) tokens[id].ring.style.display = frame.focus.includes(id) ? "" : "none";
    }
    const opps = frame.opps || [];
    for (let i = 0; i < 6; i++) {
      const token = tokens["opp" + i];
      if (opps[i]) {
        token.g.style.display = "";
        targets["opp" + i] = { x: opps[i][0], y: opps[i][1] };
      } else {
        token.g.style.display = "none";
      }
    }
    if (frame.ball) {
      tokens.ball.g.style.display = "";
      targets.ball = clearOfPlayers(frame);
    }
    animateTo(targets, ms);
    drawArrows(frame.arrows);
    const marks = (frame.marks || []).slice();
    for (const id of frame.facing || []) {
      const point = frame.players[id];
      if (!point) continue;
      marks.push({ x: point[0], y: point[1] - 6.2, text: "▲" });
    }
    drawMarks(marks);
    retreat.setAttribute("visibility", frame.retreat ? "visible" : "hidden");
    danger.setAttribute("visibility", frame.danger ? "visible" : "hidden");
    svg.dataset.keyframe = frame.focus.join(" ") || "shape";
  }

  host.append(svg);
  return {
    set,
    destroy() {
      cancelAnimationFrame(raf);
    },
  };
}
