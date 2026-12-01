import { createHash, randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { homedir } from "node:os";
import { join } from "node:path";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { CanvasError, createCanvas, joinSession } from "@microsoft/copilot-sdk/extension";

const exerciseStatuses = ["not_started", "in_progress", "done"];
const checkStatuses = ["not_run", "passed", "failed", "blocked"];
const exercises = [
    { id: "validation", title: "Input validation", description: "Check valid and invalid inputs." },
    { id: "errors", title: "Error handling", description: "Check failures are clear and recoverable." },
    { id: "ui", title: "Basic UI checks", description: "Check the main flow, empty states, and accessibility." },
    { id: "verification", title: "Workshop verification", description: "Run the checks required by the current exercise." },
];
const checks = [
    { id: "validation", title: "Input validation" },
    { id: "errors", title: "Error handling" },
    { id: "ui", title: "Basic UI review" },
    { id: "automated", title: "Automated checks" },
];

let statePath;
let stateQueue = Promise.resolve();
const servers = new Map();

function initialState() {
    return {
        exercises: Object.fromEntries(exercises.map(({ id }) => [id, "not_started"])),
        checks: Object.fromEntries(checks.map(({ id }) => [id, { status: "not_run", details: "" }])),
    };
}

async function loadState() {
    let raw;
    try {
        raw = await readFile(statePath, "utf8");
    } catch (error) {
        if (error.code === "ENOENT") return initialState();
        throw error;
    }

    const state = JSON.parse(raw);
    const validExercises = state?.exercises && exercises.every(({ id }) =>
        exerciseStatuses.includes(state.exercises[id]));
    const validChecks = state?.checks && checks.every(({ id }) =>
        checkStatuses.includes(state.checks[id]?.status) && typeof state.checks[id]?.details === "string");
    if (!validExercises || !validChecks) {
        throw new Error("Saved workshop progress has an invalid format. Inspect or remove the progress file to continue.");
    }
    return state;
}

async function saveState(state) {
    await mkdir(join(homedir(), ".copilot", "extensions", "workshop-checks", "artifacts"), { recursive: true });
    const temporaryPath = `${statePath}.${randomUUID()}.tmp`;
    await writeFile(temporaryPath, `${JSON.stringify(state, null, 2)}\n`, { mode: 0o600 });
    await rename(temporaryPath, statePath);
}

function updateState(change) {
    const operation = stateQueue.then(async () => {
        const state = await loadState();
        change(state);
        await saveState(state);
        return state;
    });
    stateQueue = operation.catch(() => {});
    return operation;
}

function snapshot(state) {
    return {
        exercises: exercises.map((exercise) => ({ ...exercise, status: state.exercises[exercise.id] })),
        checks: checks.map((check) => ({ ...check, ...state.checks[check.id] })),
    };
}

function sendJson(res, status, value) {
    res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
    res.end(JSON.stringify(value));
}

async function readJson(req) {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
        size += chunk.length;
        if (size > 16_384) throw new Error("Request body is too large.");
        chunks.push(chunk);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

async function handleRequest(req, res) {
    if (req.method === "GET" && req.url === "/") {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
        res.end(renderHtml());
        return;
    }
    if (req.method === "GET" && req.url === "/api/state") {
        sendJson(res, 200, snapshot(await loadState()));
        return;
    }
    if (req.method !== "POST") {
        sendJson(res, 404, { error: "Not found." });
        return;
    }

    const input = await readJson(req);
    let state;
    if (req.url === "/api/exercise") {
        if (!exercises.some(({ id }) => id === input.id) || !exerciseStatuses.includes(input.status)) {
            sendJson(res, 400, { error: "Choose a listed exercise and valid status." });
            return;
        }
        state = await updateState((current) => { current.exercises[input.id] = input.status; });
    } else if (req.url === "/api/check") {
        if (!checks.some(({ id }) => id === input.id) || !checkStatuses.includes(input.status) ||
            typeof input.details !== "string" || input.details.length > 1000) {
            sendJson(res, 400, { error: "Choose a listed check, valid status, and a note under 1,000 characters." });
            return;
        }
        state = await updateState((current) => {
            current.checks[input.id] = { status: input.status, details: input.details };
        });
    } else {
        sendJson(res, 404, { error: "Not found." });
        return;
    }
    sendJson(res, 200, snapshot(state));
}

function renderHtml() {
    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#0d1117">
  <title>Workshop checks</title>
  <style>
    :root {
      color-scheme: dark;
      background: #0d1117;
      --status-bar-color: #0d1117;
      --canvas: #0d1117;
      --panel: #151b23;
      --panel-raised: #1c232d;
      --ink: #f0f3f6;
      --muted: #a4afbd;
      --line: #384354;
      --purple: #c297ff;
      --blue: #70b8ff;
      --mint: #58e0bd;
      --gold: #ffd166;
      --pink: #ff8fc8;
      --orange: #ffa45f;
      --red: #ff7b88;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--canvas);
      color: var(--ink);
      font: var(--text-body-medium, 14px)/var(--leading-body-medium, 20px) var(--font-sans, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif);
    }
    main { max-width: 1120px; margin: auto; padding: 0 24px 36px; }
    .page-header {
      display: flex; align-items: center; gap: 20px; min-height: 66px;
      margin: 0 -24px; padding: 12px 24px; border-bottom: 1px solid #303844; background: #10151c;
    }
    .heading-group { display: flex; align-items: center; gap: 11px; min-width: 0; }
    .heading-icon {
      display: grid; place-items: center; flex: 0 0 34px; width: 34px; height: 34px;
      border: 1px solid #7851bd; border-radius: 8px; background: #32234a; color: var(--purple);
    }
    .heading-icon svg { width: 19px; height: 19px; }
    h1, h2, h3, p { margin: 0; }
    h1 { font-size: 17px; line-height: 22px; letter-spacing: -0.01em; font-weight: 650; }
    .intro { margin-top: 1px; color: var(--muted); font-size: 12px; }
    .top-stats { display: flex; align-items: center; gap: 18px; margin-left: auto; }
    .top-stat { display: flex; align-items: baseline; gap: 6px; white-space: nowrap; color: var(--muted); font-size: 12px; }
    .top-stat strong { color: var(--ink); font-size: 14px; }
    .refresh-icon { width: 15px; height: 15px; flex: none; }
    button, select, textarea { font: inherit; color: inherit; }
    button, select {
      min-height: 34px; border: 1px solid var(--line); border-radius: 6px; background: var(--panel-raised);
    }
    button {
      display: inline-flex; align-items: center; justify-content: center; gap: 7px;
      padding: 6px 11px; font-weight: 600; cursor: pointer;
    }
    #refresh { border-color: #7658b4; background: #2a203b; color: var(--purple); }
    #refresh:hover:not(:disabled) { background: #3a2a51; }
    button:hover:not(:disabled), select:hover:not(:disabled) { border-color: #8290a1; }
    button:active:not(:disabled) { transform: translateY(1px); }
    button:disabled, select:disabled, textarea:disabled { opacity: 0.6; cursor: wait; }
    button:focus-visible, select:focus-visible, textarea:focus-visible {
      outline: 2px solid var(--blue); outline-offset: 2px;
    }
    .summary {
      display: grid; grid-template-columns: 1fr minmax(170px, 0.8fr); gap: 8px 20px;
      align-items: center; margin-top: 18px; padding: 13px 16px;
      border: 1px solid #384354; border-radius: 7px; background: var(--panel);
    }
    .summary-title { display: flex; align-items: center; gap: 9px; font-weight: 650; }
    .live-dot { width: 9px; height: 9px; border-radius: 50%; background: var(--mint); box-shadow: 0 0 10px #58e0bd77; }
    #progress-label { color: var(--blue); text-align: right; font-size: 12px; }
    progress {
      grid-column: 1 / -1; display: block; width: 100%; height: 6px; margin-top: 2px;
      border: 0; border-radius: 999px; overflow: hidden; background: #303a47; accent-color: var(--purple);
    }
    progress::-webkit-progress-bar { background: #303a47; }
    progress::-webkit-progress-value { background: var(--purple); border-radius: 999px; }
    progress::-moz-progress-bar { background: var(--purple); border-radius: 999px; }
    #message { min-height: 18px; margin: 3px 0; color: var(--muted); font-size: 12px; }
    #message.error, .feedback.error { color: var(--red); }
    .dashboard-grid { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(310px, 0.85fr); gap: 14px; align-items: start; }
    .panel { min-width: 0; overflow: hidden; border: 1px solid #303b49; border-radius: 8px; background: var(--panel); }
    .panel-heading {
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
      padding: 13px 15px; border-bottom: 1px solid #303b49; background: #181f29;
    }
    h2 { font-size: 13px; line-height: 19px; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; }
    h2#exercise-heading { color: var(--purple); }
    h2#verification-heading { color: var(--blue); }
    .section-description { margin-top: 2px; color: var(--muted); font-size: 12px; }
    .panel-count { color: var(--gold); font-size: 12px; font-weight: 700; }
    .exercise-list { padding: 3px 14px; }
    .exercise {
      position: relative; display: flex; align-items: center; justify-content: space-between;
      gap: 12px; min-height: 76px; padding: 11px 9px;
    }
    .exercise + .exercise { border-top: 1px solid #2d3642; }
    .exercise-main { position: relative; display: flex; gap: 11px; min-width: 0; align-items: flex-start; }
    .exercise-main::after {
      position: absolute; z-index: 0; top: 20px; left: 9px; height: 60px;
      border-left: 1px solid #4a3c61; content: "";
    }
    .exercise:last-child .exercise-main::after { display: none; }
    .marker {
      position: relative; z-index: 1; display: grid; place-items: center;
      flex: 0 0 19px; width: 19px; height: 19px; margin-top: 1px;
      border: 1px solid #74559d; border-radius: 50%; color: var(--purple);
      background: #30243f; font-size: 11px; font-weight: 700;
    }
    .exercise[data-color="gold"] .marker { color: var(--gold); border-color: #9c7a3a; background: #332c1e; }
    .exercise[data-color="green"] .marker { color: var(--mint); border-color: #3b8c76; background: #1a332f; }
    .exercise[data-color="pink"] .marker { color: var(--pink); border-color: #a15a85; background: #392436; }
    .marker[data-status="done"] { color: #071b17; border-color: var(--mint); background: var(--mint); }
    .marker[data-status="in_progress"] { color: #111827; border-color: var(--blue); background: var(--blue); }
    h3 { font-size: 13px; line-height: 18px; font-weight: 650; }
    .exercise-description { max-width: 40ch; margin-top: 2px; color: var(--muted); font-size: 12px; }
    .exercise-control { flex: 0 0 132px; }
    .field-label { display: block; margin-bottom: 4px; color: var(--muted); font-size: 11px; font-weight: 600; }
    select { width: 100%; padding: 5px 22px 5px 8px; font-size: 12px; }
    .check-list { padding: 3px 12px; }
    .check { padding: 12px 4px; }
    .check + .check { border-top: 1px solid #303b49; }
    .check-heading { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 9px; }
    .check:nth-child(4n + 1) h3 { color: var(--gold); }
    .check:nth-child(4n + 2) h3 { color: var(--purple); }
    .check:nth-child(4n + 3) h3 { color: var(--mint); }
    .check:nth-child(4n + 4) h3 { color: var(--pink); }
    .badge {
      display: inline-flex; align-items: center; gap: 5px; flex: none;
      padding: 1px 7px; border: 1px solid #515e70; border-radius: 999px;
      color: #c1cad5; background: #252e3a; font-size: 10px; font-weight: 650;
    }
    .badge::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
    .badge[data-status="not_run"] { color: var(--gold); border-color: #7d693b; background: #30291d; }
    .badge[data-status="passed"] { color: var(--mint); border-color: #397c6b; background: #18332d; }
    .badge[data-status="failed"] { color: var(--red); border-color: #8d4957; background: #38232a; }
    .badge[data-status="blocked"] { color: var(--blue); border-color: #48658c; background: #1e2b3c; }
    .check-fields { display: grid; grid-template-columns: minmax(100px, 0.7fr) minmax(0, 1.3fr); gap: 9px; align-items: start; }
    .check-fields select, textarea { width: 100%; }
    textarea {
      display: block; min-height: 46px; padding: 6px 8px; border: 1px solid #404c5c;
      border-radius: 5px; background: #0e141b; resize: vertical; font-size: 12px;
    }
    textarea::placeholder { color: #a4afbd; opacity: 1; }
    .check-actions { display: flex; align-items: center; gap: 9px; margin-top: 8px; }
    .check-actions button { min-height: 29px; padding: 4px 9px; border-color: #8156c0; background: #342448; color: #d9bdff; font-size: 11px; }
    .check-actions button:hover:not(:disabled) { background: #493261; }
    .feedback { color: var(--muted); font-size: 11px; }
    .feed { margin-top: 14px; border: 1px solid #303b49; border-radius: 8px; background: var(--panel); }
    .feed-heading { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 11px 14px; border-bottom: 1px solid #303b49; }
    .feed-heading h2 { color: var(--orange); }
    #feed-summary { color: var(--muted); font-size: 11px; text-align: right; }
    .feed-row { display: grid; grid-template-columns: 1.1fr 90px minmax(0, 1.5fr); gap: 10px; align-items: center; padding: 9px 14px; font-size: 11px; }
    .feed-row + .feed-row { border-top: 1px solid #252e39; }
    .feed-name { display: flex; align-items: center; gap: 8px; min-width: 0; font-weight: 600; }
    .feed-dot { width: 7px; height: 7px; flex: none; border-radius: 50%; background: #8b949e; }
    .feed-dot[data-status="passed"] { background: var(--mint); box-shadow: 0 0 8px #58e0bd55; }
    .feed-dot[data-status="failed"] { background: var(--red); box-shadow: 0 0 8px #ff7b8855; }
    .feed-dot[data-status="blocked"] { background: var(--blue); }
    .feed-status { color: var(--gold); }
    .feed-status[data-status="passed"] { color: var(--mint); }
    .feed-status[data-status="failed"] { color: var(--red); }
    .feed-status[data-status="blocked"] { color: var(--blue); }
    .feed-details { overflow: hidden; color: var(--muted); text-overflow: ellipsis; white-space: nowrap; }
    @media (max-width: 760px) {
      main { padding: 0 16px 28px; }
      .page-header { flex-wrap: wrap; margin: 0 -16px; padding: 10px 16px; }
      .top-stats { order: 3; width: 100%; margin-left: 0; padding-left: 45px; }
      .dashboard-grid { grid-template-columns: 1fr; }
      .check-fields { grid-template-columns: minmax(110px, 0.6fr) minmax(0, 1.4fr); }
    }
    @media (max-width: 460px) {
      main { padding-right: 12px; padding-left: 12px; }
      .page-header { margin-right: -12px; margin-left: -12px; padding-right: 12px; padding-left: 12px; }
      .refresh-text { display: none; }
      .top-stats { gap: 13px; padding-left: 0; }
      .exercise { align-items: stretch; flex-direction: column; gap: 8px; }
      .exercise-control { padding-left: 30px; }
      .check-fields { grid-template-columns: 1fr; }
      .feed-row { grid-template-columns: minmax(0, 1.1fr) 76px minmax(0, 1fr); gap: 6px; padding-right: 9px; padding-left: 9px; }
      .feed-name { font-size: 10px; }
    }
    @media (prefers-reduced-motion: reduce) { button:active:not(:disabled) { transform: none; } }
  </style>
</head>
<body>
<main>
  <header class="page-header">
    <div class="heading-group">
      <span class="heading-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h1"/><path d="M9 3h6v4H9zM8 13l2 2 5-5"/></svg>
      </span>
      <div>
        <h1>Workshop checks</h1>
        <p class="intro">MERCHANT RECONCILIATION · WORKSHOP TRACKER</p>
      </div>
    </div>
    <div class="top-stats" aria-label="Workshop summary">
      <span class="top-stat"><strong id="header-progress">0/4</strong> exercises</span>
      <span class="top-stat"><strong id="header-checks">0/4</strong> checks recorded</span>
    </div>
    <button id="refresh" type="button" aria-label="Refresh progress">
      <svg class="refresh-icon" aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M13.5 7A5.5 5.5 0 0 0 4 4L2.5 5.5M2.5 2.5v3h3M2.5 9A5.5 5.5 0 0 0 12 12l1.5-1.5m0 3v-3h-3"/></svg>
      <span class="refresh-text">Refresh</span>
    </button>
  </header>
  <section class="summary" aria-label="Exercise progress">
    <span class="summary-title"><span class="live-dot" aria-hidden="true"></span>Exercise progress</span>
    <strong id="progress-label">Loading progress…</strong>
    <progress id="progress" max="4" value="0" aria-label="Completed exercises"></progress>
  </section>
  <p id="message" role="status" aria-live="polite"></p>
  <div class="dashboard-grid">
    <section class="panel" aria-labelledby="exercise-heading">
      <header class="panel-heading">
        <div>
          <h2 id="exercise-heading">Sessions &amp; exercises</h2>
          <p class="section-description">Starter checklist · update as you work</p>
        </div>
        <span id="exercise-count" class="panel-count">04 TRACKS</span>
      </header>
      <div id="exercises" class="exercise-list" aria-label="Workshop exercises"></div>
    </section>
    <section class="panel" aria-labelledby="verification-heading">
      <header class="panel-heading">
        <div>
          <h2 id="verification-heading">Verification</h2>
          <p class="section-description">Run checks locally, then log the result</p>
        </div>
        <span id="verification-count" class="panel-count">0/4</span>
      </header>
      <div id="checks" class="check-list" aria-label="Verification results"></div>
    </section>
  </div>
  <section class="feed" aria-labelledby="feed-heading">
    <header class="feed-heading">
      <h2 id="feed-heading">Verification feed</h2>
      <span id="feed-summary">Waiting for results</span>
    </header>
    <div id="feed" aria-label="Check outcomes"></div>
  </section>
</main>
<script>
const exerciseOptions = [["not_started", "Not started"], ["in_progress", "In progress"], ["done", "Done"]];
const checkOptions = [["not_run", "Not run"], ["passed", "Passed"], ["failed", "Failed"], ["blocked", "Blocked"]];
const message = document.getElementById("message");
const checkDrafts = new Map();

function element(tag, text, className) {
  const item = document.createElement(tag);
  if (text !== undefined) item.textContent = text;
  if (className) item.className = className;
  return item;
}

function statusLabel(options, value) {
  return options.find(([key]) => key === value)?.[1] || value;
}

function updateMarker(marker, status) {
  marker.dataset.status = status;
  marker.textContent = status === "done" ? "✓" : status === "in_progress" ? "•" : "";
}

function updateBadge(badge, status) {
  badge.dataset.status = status;
  badge.textContent = statusLabel(checkOptions, status);
}

function selectField(options, selected) {
  const select = element("select");
  for (const [value, label] of options) {
    const option = element("option", label);
    option.value = value;
    option.selected = value === selected;
    select.append(option);
  }
  return select;
}

async function request(path, data) {
  const response = await fetch(path, data ? {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  } : {});
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Request failed.");
  return result;
}

async function refresh() {
  const button = document.getElementById("refresh");
  button.disabled = true;
  message.textContent = "Loading…";
  message.classList.remove("error");
  try {
    render(await request("/api/state"));
    message.textContent = "";
  } catch (error) {
    message.textContent = error.message;
    message.classList.add("error");
  } finally {
    button.disabled = false;
  }
}

function renderProgress(state) {
  const done = state.exercises.filter((item) => item.status === "done").length;
  const recorded = state.checks.filter((item) => item.status !== "not_run").length;
  document.getElementById("progress-label").textContent = done + " of " + state.exercises.length + " exercises complete";
  document.getElementById("header-progress").textContent = done + "/" + state.exercises.length;
  document.getElementById("header-checks").textContent = recorded + "/" + state.checks.length;
  document.getElementById("verification-count").textContent = recorded + "/" + state.checks.length;
  document.getElementById("exercise-count").textContent = String(state.exercises.length).padStart(2, "0") + " TRACKS";
  const progress = document.getElementById("progress");
  progress.max = state.exercises.length;
  progress.value = done;
}

function renderFeed(state) {
  const counts = Object.fromEntries(checkOptions.map(([status]) => [status, 0]));
  for (const item of state.checks) counts[item.status] += 1;
  const recorded = state.checks.length - counts.not_run;
  const summary = recorded
    ? [counts.passed + " passed", counts.failed + " failed", counts.blocked + " blocked"].join(" · ")
    : "Waiting for results";
  document.getElementById("feed-summary").textContent = summary;

  const feed = document.getElementById("feed");
  feed.replaceChildren();
  for (const item of state.checks) {
    const row = element("div", undefined, "feed-row");
    const name = element("span", undefined, "feed-name");
    const dot = element("span", "", "feed-dot");
    dot.dataset.status = item.status;
    dot.setAttribute("aria-hidden", "true");
    name.append(dot, element("span", item.title));
    const status = element("span", statusLabel(checkOptions, item.status), "feed-status");
    status.dataset.status = item.status;
    const details = item.details || (item.status === "not_run" ? "Awaiting a result" : "No notes added");
    row.append(name, status, element("span", details, "feed-details"));
    feed.append(row);
  }
}

function render(state) {
  renderProgress(state);
  renderFeed(state);
  const exerciseList = document.getElementById("exercises");
  exerciseList.replaceChildren();
  for (const [index, item] of state.exercises.entries()) {
    const row = element("article", undefined, "exercise");
    row.dataset.color = ["gold", "purple", "green", "pink"][index % 4];
    const main = element("div", undefined, "exercise-main");
    const marker = element("span", "", "marker");
    marker.setAttribute("aria-hidden", "true");
    updateMarker(marker, item.status);
    const description = element("div");
    description.append(element("h3", item.title), element("p", item.description, "exercise-description"));
    main.append(marker, description);
    const label = element("label", undefined, "exercise-control");
    label.append(element("span", "Progress", "field-label"));
    const select = selectField(exerciseOptions, item.status);
    select.setAttribute("aria-label", "Progress for " + item.title);
    let savedStatus = item.status;
    select.addEventListener("change", async () => {
      select.disabled = true;
      try {
        const result = await request("/api/exercise", { id: item.id, status: select.value });
        savedStatus = select.value;
        updateMarker(marker, savedStatus);
        renderProgress(result);
        message.classList.remove("error");
        message.textContent = item.title + " progress saved.";
      } catch (error) {
        select.value = savedStatus;
        message.textContent = "Could not save " + item.title + ": " + error.message;
        message.classList.add("error");
      } finally {
        select.disabled = false;
      }
    });
    label.append(select);
    row.append(main, label);
    exerciseList.append(row);
  }

  const checkList = document.getElementById("checks");
  checkList.replaceChildren();
  for (const item of state.checks) {
    const card = element("article", undefined, "check");
    const heading = element("div", undefined, "check-heading");
    const badge = element("span", "", "badge");
    updateBadge(badge, item.status);
    heading.append(element("h3", item.title), badge);
    const fields = element("div", undefined, "check-fields");
    const label = element("label");
    label.append(element("span", "Outcome", "field-label"));
    const draft = checkDrafts.get(item.id);
    const select = selectField(checkOptions, draft?.status ?? item.status);
    select.setAttribute("aria-label", "Outcome for " + item.title);
    label.append(select);
    const noteLabel = element("label");
    noteLabel.append(element("span", "Notes", "field-label"));
    const note = element("textarea");
    note.maxLength = 1000;
    note.value = draft?.details ?? item.details;
    note.setAttribute("aria-label", "Notes for " + item.title);
    note.placeholder = "Optional evidence, command used, or next step";
    noteLabel.append(note);
    fields.append(label, noteLabel);
    const rememberDraft = () => checkDrafts.set(item.id, { status: select.value, details: note.value });
    select.addEventListener("change", rememberDraft);
    note.addEventListener("input", rememberDraft);
    const actions = element("div", undefined, "check-actions");
    const save = element("button", "Save result");
    const feedback = element("span", "", "feedback");
    feedback.setAttribute("role", "status");
    save.type = "button";
    save.addEventListener("click", async () => {
      save.disabled = select.disabled = note.disabled = true;
      feedback.classList.remove("error");
      feedback.textContent = "Saving…";
      try {
        const updatedState = await request("/api/check", { id: item.id, status: select.value, details: note.value });
        checkDrafts.delete(item.id);
        render(updatedState);
        message.classList.remove("error");
        message.textContent = item.title + " result saved.";
      } catch (error) {
        feedback.textContent = "Could not save: " + error.message;
        feedback.classList.add("error");
      } finally {
        save.disabled = select.disabled = note.disabled = false;
      }
    });
    actions.append(save, feedback);
    card.append(heading, fields, actions);
    checkList.append(card);
  }
}

document.getElementById("refresh").addEventListener("click", refresh);
refresh();
</script>
</body>
</html>`;
}

async function startServer() {
    const server = createServer((req, res) => {
        handleRequest(req, res).catch((error) => {
            session.log(`Workshop checks request failed: ${error.message}`, { level: "error" });
            if (!res.headersSent) sendJson(res, 500, { error: error.message });
            else res.destroy();
        });
    });
    await new Promise((resolve, reject) => {
        server.once("error", reject);
        server.listen(0, "127.0.0.1", resolve);
    });
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Could not determine the canvas server port.");
    return { server, url: `http://127.0.0.1:${address.port}/` };
}

const session = await joinSession({
    canvases: {
        definitions: [
            createCanvas({
                id: "workshop-checks",
                displayName: "Workshop checks",
                description: "Track workshop exercise progress and record manual verification results.",
                actions: [
                    {
                        name: "get_progress",
                        description: "Read the current exercise progress and verification results.",
                        handler: async () => snapshot(await loadState()),
                    },
                    {
                        name: "set_exercise_status",
                        description: "Update the progress status for a listed workshop exercise.",
                        inputSchema: {
                            type: "object",
                            properties: {
                                id: { type: "string", enum: exercises.map(({ id }) => id) },
                                status: { type: "string", enum: exerciseStatuses },
                            },
                            required: ["id", "status"],
                            additionalProperties: false,
                        },
                        handler: async ({ input }) => {
                            if (!exercises.some(({ id }) => id === input.id)) throw new CanvasError("not_found", "Unknown exercise.");
                            const state = await updateState((current) => { current.exercises[input.id] = input.status; });
                            return snapshot(state);
                        },
                    },
                    {
                        name: "record_check",
                        description: "Record the outcome and notes for a listed verification check; this does not execute the check.",
                        inputSchema: {
                            type: "object",
                            properties: {
                                id: { type: "string", enum: checks.map(({ id }) => id) },
                                status: { type: "string", enum: checkStatuses },
                                details: { type: "string", maxLength: 1000 },
                            },
                            required: ["id", "status", "details"],
                            additionalProperties: false,
                        },
                        handler: async ({ input }) => {
                            if (!checks.some(({ id }) => id === input.id)) throw new CanvasError("not_found", "Unknown verification check.");
                            const state = await updateState((current) => {
                                current.checks[input.id] = { status: input.status, details: input.details };
                            });
                            return snapshot(state);
                        },
                    },
                ],
                open: async ({ instanceId }) => {
                    let entry = servers.get(instanceId);
                    if (!entry) {
                        entry = await startServer();
                        servers.set(instanceId, entry);
                    }
                    return { title: "Workshop checks", url: entry.url };
                },
                onClose: async ({ instanceId }) => {
                    const entry = servers.get(instanceId);
                    if (entry) {
                        servers.delete(instanceId);
                        await new Promise((resolve, reject) => {
                            entry.server.close((error) => error ? reject(error) : resolve());
                        });
                    }
                },
            }),
        ],
    },
});

const workspaceKey = createHash("sha256").update(session.workspacePath ?? process.cwd()).digest("hex");
statePath = join(homedir(), ".copilot", "extensions", "workshop-checks", "artifacts", `${workspaceKey}.json`);
