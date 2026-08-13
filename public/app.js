"use strict";

requirejs.config({
  baseUrl: "vendor/js-fc-solve",
});

const boardEl = document.getElementById("board");
const solveBtn = document.getElementById("solve");
const statusEl = document.getElementById("status");
const resultPanel = document.getElementById("result-panel");
const resultSummary = document.getElementById("result-summary");
const resultMoves = document.getElementById("result-moves");
const resultDetail = document.getElementById("result-detail");
const expandedSummary = document.getElementById("expanded-summary");
const expandedMoves = document.getElementById("expanded-moves");
const expandedDetail = document.getElementById("expanded-detail");

const DEFAULT_BOARD = `Foundations: H-0 C-0 D-0 S-0
Freecells: 4C 2C
: 9C 8C QS 4S 2H
: 5H QH 3C AC 3H 4H QD
: QC 9S 6H 9H 3S KS 3D
: 5D 2S JC 5C JH 6D AS
: 2D KD TH TC TD 8D
: 7H JS KH TS KC 7C
: AH 5S 6S AD 8H JD
: 7S 6C 7D 4D 8S 9D
`;
boardEl.value = DEFAULT_BOARD;

// js-fc-solve reports stacks/freecells as 0-indexed numbers in its move
// descriptions; the notation this app produces is 1-indexed for columns
// (1〜8) and a〜d for freecells, per the mapping the user specified.
const FREECELL_LABELS = "abcd";
const MOVE_PATTERNS = [
  {
    re: /^Move \d+ cards? from stack (\d+) to stack (\d+)/,
    to: (m) => `${Number(m[1]) + 1}${Number(m[2]) + 1}`,
  },
  {
    re: /^Move a card from stack (\d+) to the foundations/,
    to: (m) => `${Number(m[1]) + 1}h`,
  },
  {
    re: /^Move a card from freecell (\d+) to the foundations/,
    to: (m) => `${FREECELL_LABELS[Number(m[1])]}h`,
  },
  {
    re: /^Move a card from stack (\d+) to freecell (\d+)/,
    to: (m) => `${Number(m[1]) + 1}${FREECELL_LABELS[Number(m[2])]}`,
  },
  {
    re: /^Move a card from freecell (\d+) to stack (\d+)/,
    to: (m) => `${FREECELL_LABELS[Number(m[1])]}${Number(m[2]) + 1}`,
  },
];

function toNotation(moveText) {
  for (const { re, to } of MOVE_PATTERNS) {
    const m = moveText.match(re);
    if (m) return to(m);
  }
  throw new Error("未知の手順表記です: " + moveText);
}

// js-fc-solve calls the global alert() on invalid boards / internal
// errors; capture that instead of letting a native popup interrupt the UI.
let lastAlertMessage = "";
window.alert = (msg) => {
  lastAlertMessage = String(msg);
  console.warn("[js-fc-solve]", msg);
};

let wLib = null;
let moduleWrapper = null;
let initPromise = null;

let expandLib = null;

function initSolver() {
  if (initPromise) return initPromise;
  initPromise = new Promise((resolve, reject) => {
    requirejs(
      ["libfreecell-solver.min", "web-fc-solve", "web-fc-solve--expand-moves"],
      (Module, w, expand) => {
        wLib = w;
        expandLib = expand;
        Module({ onRuntimeInitialized: () => {} })
          .then((mod) => {
            moduleWrapper = w.FC_Solve_init_wrappers_with_module(mod);
            resolve();
          })
          .catch(reject);
      },
      reject
    );
  });
  return initPromise;
}

const NUM_STACKS = 8;
const NUM_FREECELLS = 4;

// js-fc-solve's own state-string serializer omits trailing empty freecells
// (e.g. "Freecells:  4C  2C\n" when only 2 of 4 are occupied), but
// fc_solve_expand_move() requires every freecell slot to be exactly 4
// characters wide. Right-pad the Freecells line before handing it over.
function padFreecellsLine(stateStr) {
  return stateStr.replace(/(\nFreecells:)([^\n]*)(\n)/, (full, pre, rest, post) => {
    const need = NUM_FREECELLS * 4;
    if (rest.length >= need) return full;
    return pre + rest + " ".repeat(need - rest.length) + post;
  });
}

// Expands the compact "83"-style solution (which may include multi-card
// supermoves) into the elementary single-card moves a player would
// actually drag, using freecells / empty columns as scratch space.
function expandSolution(seq) {
  const out = [seq[0]];
  for (let i = 1; i < seq.length - 1; i += 2) {
    const prevStr = padFreecellsLine(seq[i - 1].str);
    const nextStr = padFreecellsLine(seq[i + 1].str);
    const expanded = expandLib.fc_solve_expand_move(NUM_STACKS, NUM_FREECELLS, prevStr, seq[i], nextStr);
    out.push(...expanded);
    out.push(seq[i + 1]);
  }
  return out;
}

function setStatus(text, isError) {
  statusEl.textContent = text;
  statusEl.classList.toggle("error", !!isError);
}

async function solve() {
  const board = boardEl.value.trim();
  if (!board) {
    setStatus("盤面を入力してください", true);
    return;
  }

  solveBtn.disabled = true;
  resultPanel.hidden = true;
  lastAlertMessage = "";
  setStatus("ソルバーを読み込み中...");

  try {
    await initSolver();
    setStatus("解いています...");

    const instance = new wLib.FC_Solve({
      cmd_line_preset: "video-editing",
      module_wrapper: moduleWrapper,
      set_status_callback: () => {},
    });

    let code = instance.do_solve(board);
    let guard = 0;
    while (code === wLib.FCS_STATE_SUSPEND_PROCESS) {
      code = instance.resume_solution();
      if (++guard > 100000) {
        throw new Error("反復回数の上限を超えました");
      }
    }

    if (code !== wLib.FCS_STATE_WAS_SOLVED) {
      setStatus(lastAlertMessage || "解を見つけられませんでした(盤面の形式を確認してください)", true);
      return;
    }

    instance.display_solution({
      displayer: new wLib.DisplayFilter({
        is_unicode_cards: false,
        is_unicode_cards_chars: false,
      }),
    });

    const seq = instance.get_pre_expand_states_and_moves_seq();
    const moveTexts = seq.filter((x) => x.type === "m").map((x) => x.str);
    const notations = moveTexts.map(toNotation);

    resultSummary.textContent = `${notations.length} 手で解けました。`;
    resultMoves.textContent = notations.join(" ");
    resultDetail.innerHTML = "";
    moveTexts.forEach((text, i) => {
      const li = document.createElement("li");
      li.textContent = `${notations[i]} — ${text}`;
      resultDetail.appendChild(li);
    });

    const expandedSeq = expandSolution(seq);
    const expandedTexts = expandedSeq.filter((x) => x.type === "m").map((x) => x.str);
    const expandedNotations = expandedTexts.map(toNotation);

    expandedSummary.textContent = `展開すると ${expandedNotations.length} 回の操作になります。`;
    expandedMoves.textContent = expandedNotations.join(" ");
    expandedDetail.innerHTML = "";
    expandedTexts.forEach((text, i) => {
      const li = document.createElement("li");
      li.textContent = `${expandedNotations[i]} — ${text}`;
      expandedDetail.appendChild(li);
    });

    resultPanel.hidden = false;
    setStatus("");
  } catch (e) {
    console.error(e);
    setStatus(lastAlertMessage || e.message || "エラーが発生しました", true);
  } finally {
    solveBtn.disabled = false;
  }
}

solveBtn.addEventListener("click", solve);
