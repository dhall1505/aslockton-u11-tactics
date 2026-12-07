const IDS = ["gk", "ld", "cd", "rd", "sh", "lk", "st"];

export const ROSTER = [
  { id: "gk", short: "GK", name: "Goalkeeper", file: "goalkeeper.html" },
  { id: "ld", short: "LD", name: "Left defender", file: "left-defender.html" },
  { id: "cd", short: "CD", name: "Centre defender", file: "centre-defender.html" },
  { id: "rd", short: "RD", name: "Right defender", file: "right-defender.html" },
  { id: "sh", short: "SH", name: "Shield", file: "shield.html" },
  { id: "lk", short: "LK", name: "Link", file: "link.html" },
  { id: "st", short: "ST", name: "Striker", file: "striker.html" },
];

export const LINKS = Object.fromEntries(ROSTER.map((p) => [p.id, p.file]));

const OUT = {
  gk: [34, 100],
  ld: [18, 82],
  cd: [34, 84],
  rd: [50, 82],
  sh: [30, 68],
  lk: [42, 58],
  st: [38, 44],
};

const INN = {
  gk: [34, 98],
  ld: [8, 50],
  cd: [34, 60],
  rd: [60, 50],
  sh: [28, 42],
  lk: [42, 32],
  st: [52, 16],
};

const BOX = {
  gk: [34, 100],
  ld: [8, 83],
  cd: [24, 91],
  rd: [60, 83],
  sh: [32, 72],
  lk: [44, 58],
  st: [38, 38],
};

const RETREAT = [
  [14, 47],
  [30, 47],
  [50, 47],
  [62, 40],
  [34, 8],
];

function team(base, patch = {}) {
  const out = {};
  for (const id of IDS) out[id] = (patch[id] || base[id]).slice();
  return out;
}

function F(players, extra = {}) {
  return {
    players,
    ball: extra.ball ? extra.ball.slice() : players.gk.slice(),
    focus: extra.focus || [],
    opps: extra.opps || [],
    arrows: extra.arrows || [],
    marks: extra.marks || [],
    facing: extra.facing || [],
    retreat: !!extra.retreat,
    danger: !!extra.danger,
  };
}

const A = (from, to, label) => ({ from, to, label: label || "" });

export const SHAPES = {
  without: F(team(OUT), { ball: [52, 52], opps: [[52, 52]] }),
  with: F(team(INN), { ball: [42, 32], opps: [[34, 22], [58, 24]] }),
};

export const FRAMES = {
  gk: {
    set: F(team(OUT), { ball: [52, 52], opps: [[52, 52]], focus: ["gk"] }),
    safe: F(team(BOX), {
      ball: [34, 100],
      focus: ["gk", "ld"],
      opps: RETREAT,
      retreat: true,
      arrows: [A([34, 100], [8, 83], "1st")],
      marks: [{ x: 8, y: 74, text: "1st" }],
    }),
    backpass: F(team(BOX), {
      ball: [34, 100],
      focus: ["gk", "rd"],
      opps: [[16, 74], [12, 64]],
      danger: true,
      arrows: [A([34, 100], [60, 83])],
      marks: [{ x: 60, y: 74, text: "Free side" }],
    }),
    lost: F(team(OUT, { gk: [34, 102] }), {
      ball: [40, 72],
      opps: [[40, 72]],
      focus: ["gk"],
    }),
    roll: F(team(BOX), {
      ball: [10, 84],
      focus: ["gk", "ld"],
      opps: [[62, 70], [66, 58]],
      arrows: [A([34, 100], [8, 83])],
      marks: [{ x: 8, y: 74, text: "Quiet side" }],
    }),
  },
  ld: {
    area: F(team(OUT), { ball: [52, 52], opps: [[52, 52]], focus: ["ld"] }),
    wide: F(team(INN), { ball: [28, 42], focus: ["ld"] }),
    forward: F(team(INN), {
      ball: [8, 50],
      focus: ["ld"],
      arrows: [A([8, 50], [28, 42])],
      facing: ["sh"],
    }),
    recover: F(team(OUT), { ball: [52, 52], opps: [[52, 52]], focus: ["ld"] }),
    doubt: F(team(BOX), {
      ball: [10, 82],
      focus: ["ld"],
      opps: [[16, 70]],
      danger: true,
      arrows: [A([8, 83], [34, 100])],
      marks: [{ x: 20, y: 96, text: "Back" }],
    }),
  },
  cd: {
    spare: F(team(OUT), { ball: [52, 52], opps: [[52, 52]], focus: ["cd"] }),
    cover: F(team(INN), { ball: [28, 42], focus: ["cd"] }),
    forward: F(team(INN), {
      ball: [34, 60],
      focus: ["cd"],
      arrows: [A([34, 60], [28, 42])],
      facing: ["sh"],
    }),
    doubt: F(team(BOX), {
      ball: [24, 91],
      focus: ["cd"],
      danger: true,
      arrows: [A([24, 91], [34, 100])],
    }),
    duel: F(team(OUT, { cd: [34, 78] }), {
      ball: [48, 70],
      opps: [[48, 70]],
      focus: ["cd"],
    }),
  },
  rd: {
    area: F(team(OUT), { ball: [16, 52], opps: [[16, 52]], focus: ["rd"] }),
    wide: F(team(INN), { ball: [42, 32], focus: ["rd"] }),
    forward: F(team(INN), {
      ball: [60, 50],
      focus: ["rd"],
      arrows: [A([60, 50], [42, 32])],
      facing: ["lk"],
    }),
    recover: F(team(OUT), { ball: [16, 52], opps: [[16, 52]], focus: ["rd"] }),
    doubt: F(team(BOX), {
      ball: [58, 82],
      focus: ["rd"],
      opps: [[52, 70]],
      danger: true,
      arrows: [A([60, 83], [34, 100])],
      marks: [{ x: 46, y: 96, text: "Back" }],
    }),
  },
  sh: {
    pair: F(team(OUT), { ball: [52, 52], opps: [[52, 52]], focus: ["sh", "lk"] }),
    show: F(team(OUT, { sh: [28, 74] }), {
      ball: [34, 84],
      focus: ["sh"],
      arrows: [A([34, 84], [28, 74])],
      facing: ["sh"],
    }),
    forward: F(team(INN, { st: [50, 18] }), {
      ball: [46, 24],
      focus: ["sh", "st"],
      arrows: [A([28, 42], [46, 24])],
      facing: ["sh"],
    }),
    screen: F(team(OUT, { sh: [32, 74] }), {
      ball: [32, 60],
      opps: [[32, 60]],
      focus: ["sh"],
    }),
    doubt: F(team(BOX, { sh: [30, 78] }), {
      ball: [30, 78],
      opps: [[40, 68]],
      focus: ["sh"],
      arrows: [A([30, 78], [24, 91])],
    }),
  },
  lk: {
    pocket: F(team(OUT), { ball: [30, 68], focus: ["lk"] }),
    show: F(team(INN, { lk: [40, 36] }), {
      ball: [28, 42],
      focus: ["lk"],
      arrows: [A([28, 42], [40, 36])],
    }),
    forward: F(team(INN, { st: [50, 18] }), {
      ball: [56, 14],
      focus: ["lk", "st"],
      arrows: [A([42, 32], [56, 14])],
    }),
    doubt: F(team(INN), {
      ball: [42, 32],
      opps: [[52, 24]],
      focus: ["lk"],
      arrows: [A([42, 32], [28, 42])],
    }),
    compact: F(team(OUT, { lk: [40, 62] }), {
      ball: [52, 52],
      opps: [[52, 52]],
      focus: ["lk", "sh"],
    }),
  },
  st: {
    high: F(team(INN), {
      ball: [42, 32],
      opps: [[34, 22], [60, 28]],
      focus: ["st"],
    }),
    space: F(team(INN, { st: [58, 12] }), {
      ball: [56, 16],
      opps: [[32, 24]],
      focus: ["st"],
      arrows: [A([42, 32], [56, 16])],
    }),
    check: F(team(INN, { st: [46, 30], lk: [40, 44] }), {
      ball: [46, 30],
      focus: ["st"],
    }),
    lay: F(team(INN, { st: [54, 16], lk: [40, 36] }), {
      ball: [40, 36],
      opps: [[48, 24]],
      focus: ["st", "lk"],
      arrows: [A([46, 28], [40, 36])],
    }),
    compact: F(team(OUT, { st: [40, 46] }), {
      ball: [52, 52],
      opps: [[52, 52]],
      focus: ["st"],
    }),
  },
  "attack-corner": {
    setup: F(
      team({
        gk: [34, 100],
        ld: [16, 76],
        cd: [34, 72],
        rd: [62, 8],
        sh: [40, 28],
        lk: [50, 16],
        st: [28, 18],
      }),
      {
        ball: [62, 8],
        opps: [[34, 6], [22, 28]],
        focus: ["rd", "lk"],
        marks: [
          { x: 34, y: 64, text: "Stay" },
          { x: 16, y: 68, text: "Stay" },
        ],
      }
    ),
    short: F(
      team({
        gk: [34, 100],
        ld: [16, 76],
        cd: [34, 72],
        rd: [58, 12],
        sh: [40, 28],
        lk: [50, 16],
        st: [28, 18],
      }),
      {
        ball: [50, 16],
        opps: [[34, 6], [22, 28]],
        focus: ["lk"],
        arrows: [A([62, 8], [50, 16])],
      }
    ),
    forward: F(
      team({
        gk: [34, 100],
        ld: [16, 76],
        cd: [34, 72],
        rd: [58, 12],
        sh: [40, 28],
        lk: [48, 20],
        st: [30, 14],
      }),
      {
        ball: [30, 14],
        opps: [[34, 6], [20, 26]],
        focus: ["lk", "st"],
        arrows: [A([48, 20], [30, 14])],
      }
    ),
    doubt: F(
      team({
        gk: [34, 100],
        ld: [16, 76],
        cd: [34, 72],
        rd: [58, 12],
        sh: [42, 30],
        lk: [50, 16],
        st: [28, 18],
      }),
      {
        ball: [42, 30],
        opps: [[34, 6], [18, 30]],
        focus: ["sh"],
        arrows: [A([50, 16], [42, 30]), A([42, 30], [28, 18])],
        facing: ["sh"],
      }
    ),
    rest: F(
      team({
        gk: [34, 100],
        ld: [16, 76],
        cd: [34, 72],
        rd: [52, 42],
        sh: [38, 40],
        lk: [40, 28],
        st: [30, 18],
      }),
      {
        ball: [60, 50],
        opps: [[60, 50]],
        focus: ["cd", "ld"],
        marks: [
          { x: 34, y: 64, text: "Home" },
          { x: 16, y: 68, text: "Home" },
        ],
      }
    ),
  },
  "defend-corner": {
    jobs: F(
      team({
        gk: [40, 100],
        ld: [16, 97],
        cd: [30, 93],
        rd: [52, 90],
        sh: [44, 80],
        lk: [32, 68],
        st: [40, 50],
      }),
      {
        ball: [64, 101],
        opps: [[64, 101], [58, 80]],
        focus: ["gk", "ld", "cd", "rd", "sh", "st"],
      }
    ),
    block: F(
      team({
        gk: [40, 100],
        ld: [16, 97],
        cd: [30, 93],
        rd: [54, 88],
        sh: [44, 80],
        lk: [32, 68],
        st: [40, 50],
      }),
      {
        ball: [64, 101],
        opps: [[64, 101], [58, 78]],
        focus: ["rd"],
        arrows: [A([64, 101], [58, 78])],
      }
    ),
    goal: F(
      team({
        gk: [40, 100],
        ld: [16, 97],
        cd: [30, 93],
        rd: [54, 88],
        sh: [44, 80],
        lk: [32, 68],
        st: [40, 50],
      }),
      {
        ball: [64, 101],
        opps: [[64, 101], [58, 78]],
        focus: ["gk", "cd", "ld"],
        marks: [
          { x: 40, y: 108, text: "Near post" },
          { x: 30, y: 84, text: "Goal" },
        ],
      }
    ),
    screen: F(
      team({
        gk: [40, 100],
        ld: [16, 97],
        cd: [30, 93],
        rd: [54, 88],
        sh: [46, 78],
        lk: [34, 66],
        st: [40, 50],
      }),
      {
        ball: [58, 78],
        opps: [[64, 101], [58, 78]],
        focus: ["sh", "lk"],
      }
    ),
    counter: F(
      team({
        gk: [40, 100],
        ld: [18, 90],
        cd: [32, 84],
        rd: [50, 80],
        sh: [40, 66],
        lk: [36, 54],
        st: [42, 40],
      }),
      {
        ball: [42, 40],
        opps: [[58, 86]],
        focus: ["st"],
        arrows: [A([40, 66], [42, 40])],
      }
    ),
  },
  "attack-kick-own": {
    safe: F(
      team({
        gk: [34, 100],
        ld: [6, 80],
        cd: [30, 80],
        rd: [52, 86],
        sh: [34, 64],
        lk: [44, 50],
        st: [40, 34],
      }),
      {
        ball: [6, 80],
        focus: ["ld"],
        danger: true,
        marks: [{ x: 34, y: 96, text: "Not across" }],
      }
    ),
    first: F(
      team({
        gk: [34, 100],
        ld: [6, 80],
        cd: [22, 68],
        rd: [52, 86],
        sh: [34, 58],
        lk: [44, 46],
        st: [40, 32],
      }),
      {
        ball: [6, 80],
        focus: ["ld", "cd"],
        danger: true,
        arrows: [A([6, 80], [22, 68])],
      }
    ),
    forward: F(
      team({
        gk: [34, 100],
        ld: [10, 74],
        cd: [24, 66],
        rd: [52, 84],
        sh: [34, 54],
        lk: [44, 42],
        st: [40, 28],
      }),
      {
        ball: [34, 54],
        focus: ["sh"],
        facing: ["sh"],
        arrows: [A([34, 54], [44, 42])],
      }
    ),
    doubt: F(
      team({
        gk: [34, 100],
        ld: [10, 86],
        cd: [24, 90],
        rd: [52, 86],
        sh: [36, 70],
        lk: [44, 56],
        st: [40, 40],
      }),
      {
        ball: [34, 100],
        focus: ["gk", "rd"],
        danger: true,
        arrows: [A([10, 86], [34, 100])],
        marks: [{ x: 52, y: 76, text: "Stay" }],
      }
    ),
  },
  "attack-kick-opp": {
    idea: F(
      team({
        gk: [34, 100],
        ld: [16, 74],
        cd: [34, 70],
        rd: [62, 32],
        sh: [36, 36],
        lk: [50, 26],
        st: [42, 16],
      }),
      {
        ball: [62, 32],
        focus: ["cd", "ld"],
        marks: [
          { x: 34, y: 62, text: "Stay" },
          { x: 16, y: 66, text: "Stay" },
        ],
      }
    ),
    short: F(
      team({
        gk: [34, 100],
        ld: [16, 74],
        cd: [34, 70],
        rd: [60, 30],
        sh: [36, 36],
        lk: [50, 24],
        st: [42, 16],
      }),
      {
        ball: [50, 24],
        focus: ["lk"],
        facing: ["lk"],
        arrows: [A([62, 32], [50, 24])],
      }
    ),
    forward: F(
      team({
        gk: [34, 100],
        ld: [16, 74],
        cd: [34, 70],
        rd: [58, 34],
        sh: [36, 36],
        lk: [48, 26],
        st: [42, 14],
      }),
      {
        ball: [42, 14],
        focus: ["st"],
        arrows: [A([48, 26], [42, 14])],
      }
    ),
    rest: F(
      team({
        gk: [34, 100],
        ld: [16, 74],
        cd: [34, 70],
        rd: [48, 44],
        sh: [40, 40],
        lk: [44, 32],
        st: [42, 22],
      }),
      {
        ball: [56, 40],
        opps: [[56, 40]],
        focus: ["cd", "ld"],
      }
    ),
  },
  "defend-kick-own": {
    block: F(
      team({
        gk: [34, 100],
        ld: [14, 78],
        cd: [34, 88],
        rd: [52, 84],
        sh: [38, 68],
        lk: [46, 54],
        st: [40, 38],
      }),
      {
        ball: [4, 84],
        opps: [[4, 84], [22, 68]],
        focus: ["ld"],
        arrows: [A([4, 84], [22, 68])],
      }
    ),
    shape: F(
      team({
        gk: [34, 100],
        ld: [14, 78],
        cd: [34, 88],
        rd: [52, 84],
        sh: [30, 72],
        lk: [42, 58],
        st: [40, 42],
      }),
      {
        ball: [4, 84],
        opps: [[4, 84], [22, 68]],
        focus: ["cd", "rd", "sh"],
        marks: [{ x: 52, y: 74, text: "Hold" }],
      }
    ),
    middle: F(
      team({
        gk: [34, 100],
        ld: [14, 78],
        cd: [34, 86],
        rd: [52, 84],
        sh: [30, 72],
        lk: [42, 58],
        st: [40, 42],
      }),
      {
        ball: [4, 84],
        opps: [[4, 84], [22, 68]],
        focus: ["cd", "gk"],
      }
    ),
    win: F(
      team({
        gk: [34, 100],
        ld: [16, 80],
        cd: [32, 84],
        rd: [50, 80],
        sh: [34, 66],
        lk: [42, 52],
        st: [42, 36],
      }),
      {
        ball: [42, 52],
        focus: ["lk"],
        arrows: [A([34, 66], [42, 52])],
        facing: ["lk"],
      }
    ),
  },
  "defend-kick-opp": {
    hold: F(
      team({
        gk: [34, 100],
        ld: [18, 58],
        cd: [34, 60],
        rd: [52, 54],
        sh: [34, 46],
        lk: [44, 34],
        st: [36, 20],
      }),
      {
        ball: [64, 22],
        opps: [[64, 22], [56, 16]],
        focus: ["ld", "cd", "rd"],
      }
    ),
    nearest: F(
      team({
        gk: [34, 100],
        ld: [18, 58],
        cd: [34, 60],
        rd: [52, 52],
        sh: [36, 44],
        lk: [50, 28],
        st: [36, 18],
      }),
      {
        ball: [64, 22],
        opps: [[64, 22], [56, 16]],
        focus: ["lk"],
        arrows: [A([64, 22], [56, 16])],
      }
    ),
    striker: F(
      team({
        gk: [34, 100],
        ld: [18, 58],
        cd: [34, 60],
        rd: [52, 52],
        sh: [36, 44],
        lk: [46, 32],
        st: [38, 18],
      }),
      {
        ball: [64, 22],
        opps: [[64, 22], [56, 16]],
        focus: ["st", "lk"],
      }
    ),
    compact: F(
      team({
        gk: [34, 96],
        ld: [22, 56],
        cd: [36, 58],
        rd: [50, 50],
        sh: [40, 42],
        lk: [48, 32],
        st: [40, 20],
      }),
      {
        ball: [64, 22],
        opps: [[64, 22], [54, 18]],
        focus: ["sh", "cd", "lk"],
      }
    ),
  },
  "goal-kick": {
    wait: F(team(BOX), {
      ball: [34, 100],
      opps: RETREAT,
      retreat: true,
      focus: ["gk"],
    }),
    options: F(team(BOX), {
      ball: [34, 100],
      opps: RETREAT,
      retreat: true,
      focus: ["ld", "cd"],
      arrows: [A([34, 100], [8, 83], "1st"), A([34, 100], [24, 91], "2nd")],
      marks: [
        { x: 8, y: 74, text: "1st" },
        { x: 16, y: 98, text: "2nd" },
      ],
    }),
    others: F(team(BOX), {
      ball: [34, 100],
      opps: RETREAT,
      retreat: true,
      focus: ["sh", "lk", "st"],
      facing: ["sh", "lk"],
      marks: [{ x: 48, y: 34, text: "Pin" }],
    }),
    play: F(team(BOX), {
      ball: [8, 83],
      opps: [[16, 70], [30, 47], [50, 47], [62, 40], [34, 8]],
      focus: ["ld", "sh"],
      arrows: [A([8, 83], [32, 72])],
      facing: ["sh"],
    }),
    forward: F(team(BOX, { st: [40, 34] }), {
      ball: [46, 42],
      opps: [[30, 47], [54, 46], [34, 8]],
      focus: ["sh", "st"],
      arrows: [A([32, 72], [46, 42])],
      facing: ["sh"],
    }),
  },
  "goal-kick-press": {
    sprint: F(team(BOX), {
      ball: [8, 83],
      opps: [[18, 72]],
      focus: ["ld"],
      danger: true,
    }),
    back: F(team(BOX), {
      ball: [34, 100],
      opps: [[18, 72]],
      focus: ["gk"],
      danger: true,
      arrows: [A([8, 83], [34, 100])],
      marks: [{ x: 22, y: 96, text: "Back" }],
    }),
    switch: F(team(BOX), {
      ball: [60, 83],
      opps: [[18, 72], [14, 62]],
      focus: ["rd"],
      arrows: [A([34, 100], [60, 83])],
      marks: [{ x: 60, y: 74, text: "Free side" }],
    }),
    drop: F(team(BOX, { sh: [28, 78] }), {
      ball: [28, 78],
      opps: [[16, 70]],
      focus: ["sh"],
      facing: ["sh"],
      arrows: [A([28, 78], [44, 58])],
    }),
  },
  "keeper-roll": {
    save: F(team(BOX), {
      ball: [34, 100],
      opps: [[62, 70], [66, 58]],
      focus: ["gk"],
    }),
    roll: F(team(BOX), {
      ball: [10, 84],
      opps: [[62, 70], [66, 58]],
      focus: ["ld"],
      arrows: [A([34, 100], [8, 83])],
      marks: [{ x: 8, y: 74, text: "Free side" }],
    }),
    forward: F(team(BOX, { sh: [34, 64] }), {
      ball: [34, 64],
      opps: [[62, 70], [66, 58]],
      focus: ["sh"],
      facing: ["sh"],
      arrows: [A([8, 83], [34, 64])],
    }),
    doubt: F(team(BOX), {
      ball: [32, 72],
      opps: [[14, 74], [62, 72]],
      focus: ["sh"],
      facing: ["sh"],
      arrows: [A([34, 100], [32, 72])],
    }),
  },
  "keeper-to-cm": {
    set: F(team(BOX, { sh: [34, 78] }), {
      ball: [34, 100],
      focus: ["sh"],
      facing: ["sh"],
    }),
    throw: F(team(BOX, { sh: [34, 78] }), {
      ball: [34, 78],
      focus: ["sh"],
      facing: ["sh"],
      arrows: [A([34, 100], [34, 78])],
    }),
    forward: F(team(BOX, { sh: [34, 78], st: [46, 32] }), {
      ball: [48, 36],
      focus: ["sh", "st"],
      arrows: [A([34, 78], [48, 36])],
    }),
    doubt: F(team(BOX, { sh: [34, 78] }), {
      ball: [34, 100],
      opps: [[42, 70]],
      focus: ["gk", "ld"],
      arrows: [A([34, 78], [34, 100]), A([34, 100], [8, 83])],
    }),
  },
};
