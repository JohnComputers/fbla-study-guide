"use strict";

const view = document.querySelector("#view");
const support = "https://support.fbla.org/hc/en-us/articles/4416902542996-Competition-Prep-Sample-Objective-Tests-Role-Plays-Production-Tests-and-Case-Competitions";
const michigan = "https://www.michiganfbla.org/resources/preparation-resources";
const canada = "https://fblc.ca/cnlc-resources";
const divisionNames = { hs: "High School", ms: "Middle School", cl: "Collegiate" };
const key = "fbla-study-26-27";
const escape = value => String(value).replace(/[&<>"']/g, ch => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[ch]);
const link = (href, label) => `<a href="${escape(href)}" target="_blank" rel="noopener noreferrer">${escape(label)}</a>`;
const number = value => value.toLocaleString("en-US");
const percent = (a, b) => b ? Math.round(a * 100 / b) : 0;

let events = [];
let extraSources = {};
let publishedTests = {};
let archivedTests = {};
let session = null;
let timer = null;
let pageVersion = 0;
let filters = { division: "all", search: "", expanded: false };
let storageWorks = true;
let progress = read("progress", {});
const bankCache = new Map();

function read(name, fallback) {
  try {
    return JSON.parse(localStorage.getItem(`${key}-${name}`)) ?? fallback;
  } catch {
    storageWorks = false;
    return fallback;
  }
}

function save(name, data) {
  try {
    if (data === null) localStorage.removeItem(`${key}-${name}`);
    else localStorage.setItem(`${key}-${name}`, JSON.stringify(data));
  } catch {
    storageWorks = false;
  }
}

async function fetchData(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

async function bankFor(event) {
  if (!bankCache.has(event.id)) {
    const pending = fetchData(`./data/${event.id}.json`);
    bankCache.set(event.id, pending);
    pending.catch(() => bankCache.delete(event.id));
  }
  return bankCache.get(event.id);
}

function show(html, focus = true) {
  view.innerHTML = html;
  if (focus) {
    window.scrollTo(0, 0);
    document.querySelector("#main").focus({ preventScroll: true });
  }
}

const badge = event => `<span class="badge ${event.code}">${escape(event.division)}</span>`;
const eventLink = event => `#event/${event.id}`;
const formatLabel = event => event.format === "Objective Test" ? "Objective test" : "Test component";
const hasPublishedTests = event => Boolean(event.sample || publishedTests[event.id] || archivedTests[event.id]);
const publishedLink = event => `#tests/${event.id}`;

function renderLibrary() {
  const total = events.reduce((sum, event) => sum + event.count, 0);
  show(`
    <section class="hero" aria-labelledby="hero-title">
      <div>
        <div class="kicker">2026–27 competition prep</div>
        <h1 id="hero-title">Study for FBLA.<br><em>Practice with purpose.</em></h1>
        <p>Find your event, drill the topics you need, and take timed practice tests built around the national guidelines.</p>
        <div class="actions">
          <button type="button" class="btn light" id="browse">Find my event</button>
          <span class="hero-note">Free to use · No account required</span>
        </div>
      </div>
      <div class="hero-art" aria-hidden="true">
        <div class="ring"></div>
        <div class="sample"><div class="sample-front">
          <div class="kicker">Quick practice</div>
          <strong>Which financial statement shows assets and liabilities at a point in time?</strong>
          <div class="sample-line"><b>A</b> Income statement</div>
          <div class="sample-line correct"><b>✓</b> Balance sheet</div>
          <div class="sample-line"><b>C</b> Statement of cash flows</div>
        </div></div>
        <span class="spark">✦</span>
      </div>
    </section>
    <div class="facts">
      <div class="fact"><b>${number(events.length)}</b><span>event test banks</span></div>
      <div class="fact"><b>${number(total)}</b><span>practice items across banks</span></div>
      <div class="fact"><b>3</b><span>FBLA divisions</span></div>
    </div>
    <section id="events" aria-labelledby="library-heading">
      <div class="section-title">
        <div><h2 id="library-heading">Find your event</h2><p class="muted">Pick an event to see its topics and start practicing.</p></div>
        <span class="count" id="event-count" role="status"></span>
      </div>
      <div class="filter-bar">
        <div class="seg" aria-label="Filter by division">
          ${Object.entries({ all: "All divisions", ...divisionNames }).map(([code, label]) =>
            `<button type="button" data-division="${code}" aria-pressed="${filters.division === code}">${label}</button>`).join("")}
        </div>
        <label class="search"><span class="visually-hidden">Search events or topics</span>
          <input id="search" type="search" value="${escape(filters.search)}" placeholder="Search events or topics" autocomplete="off">
        </label>
      </div>
      <div class="grid" id="event-grid"></div>
      <div class="utility" id="more-events"></div>
    </section>`);

  document.querySelector("#browse").onclick = () => {
    document.querySelector("#events").scrollIntoView({ block: "start" });
    document.querySelector("#search").focus({ preventScroll: true });
  };
  document.querySelector("#search").oninput = event => {
    filters.search = event.target.value;
    filters.expanded = false;
    updateCards();
  };
  view.querySelectorAll("[data-division]").forEach(button => {
    button.onclick = () => {
      filters.division = button.dataset.division;
      filters.expanded = false;
      view.querySelectorAll("[data-division]").forEach(tab => tab.setAttribute("aria-pressed", String(tab === button)));
      updateCards();
    };
  });
  updateCards();
}

function updateCards() {
  const words = filters.search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matching = events.filter(event => {
    const haystack = [event.name, event.division, ...event.topics.map(topic => topic.name)].join(" ").toLowerCase();
    return (filters.division === "all" || event.code === filters.division) && words.every(word => haystack.includes(word));
  });
  const visible = filters.expanded || words.length ? matching : matching.slice(0, 12);
  const count = document.querySelector("#event-count");
  count.textContent = visible.length === matching.length
    ? `${matching.length} event${matching.length === 1 ? "" : "s"}`
    : `Showing ${visible.length} of ${matching.length} events`;
  document.querySelector("#event-grid").innerHTML = visible.length ? visible.map(event => `
    <a class="card" href="${eventLink(event)}">
      <div class="card-head">${badge(event)}${event.format === "Objective Test" ? "" : '<span class="badge mix">Test component</span>'}</div>
      <h3>${escape(event.name)}</h3>
      <p>${escape(event.topics.slice(0, 2).map(topic => topic.name).join(" · "))}</p>
      <div class="meta"><span>${event.count} questions</span><span>${event.minutes} min mock</span><b>Study</b></div>
    </a>`).join("") : '<p class="notice">No matching events. Try a different search or division.</p>';
  const more = document.querySelector("#more-events");
  more.innerHTML = visible.length < matching.length
    ? `<button type="button" class="btn secondary">Show all ${matching.length} events</button>` : "";
  more.querySelector("button")?.addEventListener("click", () => {
    filters.expanded = true;
    updateCards();
    document.querySelectorAll("#event-grid a")[visible.length]?.focus();
  });
}

function renderEvent(event, bank) {
  const log = progress[event.id];
  const missedCount = bank.questions.filter(q => log?.missed?.includes(q.id)).length;
  const unfinished = session?.eventId === event.id && !session.summary;
  show(`<div class="narrow">
    <a class="back" href="#library">All events</a>
    <header class="event-head">${badge(event)} <span class="badge mix">${formatLabel(event)}</span>
      <h1>${escape(event.name)}</h1>
      <p>${number(event.count)} practice questions · ${event.examCount} questions in ${event.minutes} minutes at nationals</p>
    </header>
    <section class="panel" aria-labelledby="practice-heading">
      <h2 id="practice-heading">Start practicing</h2>
      <p class="muted">Drill a topic with instant explanations, or take a timed mock and see answers after submitting. The interactive questions are original practice.</p>
      ${unfinished ? '<p class="notice">An unfinished session for this event is saved here.</p>' : ""}
      <div class="form-row">
        <label><span>Practice topic</span><div class="select-wrap"><select id="topic"><option value="">All topics</option>
          ${event.topics.map((topic, i) => `<option value="${i}">${escape(topic.name)} (${topic.count})</option>`).join("")}
        </select></div></label>
        <label><span>Set size</span><div class="select-wrap"><select id="size"></select></div></label>
      </div>
      <div class="actions">
        ${unfinished ? '<button class="btn" id="resume">Resume session</button>' : ""}
        <button class="btn ${unfinished ? "secondary" : ""}" id="practice">Start practice</button>
        <button class="btn secondary" id="mock">Timed mock exam</button>
        ${missedCount ? `<button class="btn ghost" id="missed">Review missed (${missedCount})</button>` : ""}
        ${hasPublishedTests(event) ? `<a class="btn ghost" href="${publishedLink(event)}">Published tests</a>` : ""}
      </div>
    </section>
    <section class="panel">
      <h2>Topics to study</h2>
      <p class="muted">Select a topic to see key terms and explanations.</p>
      ${event.topics.map((topic, i) => `<details>
        <summary>${escape(topic.name)} <span class="muted">· ${topic.count} practice${topic.weight === null ? "" : ` · ${topic.weight} on the national test`}</span></summary>
        <dl class="terms">${bank.notes[i].map(item => `<div><dt>${escape(item.term)}</dt><dd>${escape(item.definition)}</dd></div>`).join("")}</dl>
      </details>`).join("")}
    </section>
    <section class="panel">
      <h2>Official materials</h2>
      <ul class="topic-list">
        <li>${link(event.source, "National FBLA event guidelines and objectives")}</li>
        ${hasPublishedTests(event) ? `<li><a href="${publishedLink(event)}">Published tests and sample questions</a></li>` : ""}
        <li>${link(support, "How members access official sample tests in FBLA CONNECT")}</li>
      </ul>
    </section>
  </div>`);

  const topicField = document.querySelector("#topic");
  const sizeField = document.querySelector("#size");
  function sizes() {
    const limit = topicField.value === "" ? event.count : event.topics[Number(topicField.value)].count;
    const choices = [...new Set([10, 25, 50, limit].filter(size => size <= limit))];
    sizeField.innerHTML = choices.map(size => `<option value="${size}">${size === limit ? "All " : ""}${size} questions</option>`).join("");
    if (choices.includes(25)) sizeField.value = "25";
  }
  topicField.onchange = sizes;
  sizes();
  document.querySelector("#resume")?.addEventListener("click", () => { location.hash = `quiz/${event.id}`; });
  document.querySelector("#practice").onclick = () => {
    const topic = topicField.value;
    const eligible = bank.questions.filter(q => topic === "" || q.topic === Number(topic));
    start(event, balanced(eligible, Number(sizeField.value)), "practice");
  };
  document.querySelector("#mock").onclick = () => {
    start(event, mockQuestions(event, bank.questions), "mock");
  };
  document.querySelector("#missed")?.addEventListener("click", () => {
    start(event, shuffle(bank.questions.filter(q => log.missed.includes(q.id))), "missed");
  });
}

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function balanced(items, count, seen = new Set()) {
  const remaining = shuffle(items);
  const selected = [];
  const repeats = [];
  for (const item of remaining) {
    if (selected.length === count) break;
    if (seen.has(item.concept)) {
      repeats.push(item);
    } else {
      seen.add(item.concept);
      selected.push(item);
    }
  }
  return [...selected, ...repeats.slice(0, count - selected.length)];
}

function mockQuestions(event, questions) {
  const weights = event.topics.map(topic => topic.weight);
  if (!weights.every(Number.isInteger) || weights.reduce((a, b) => a + b, 0) !== event.examCount) {
    return shuffle(balanced(questions, event.examCount));
  }
  const seen = new Set();
  const selected = weights.flatMap((size, i) => balanced(questions.filter(q => q.topic === i), size, seen));
  const used = new Set(selected.map(q => q.id));
  return shuffle([...selected, ...balanced(questions.filter(q => !used.has(q.id)), event.examCount - selected.length, seen)]);
}

function start(event, questions, mode) {
  if (!questions.length) return;
  if (session && !session.summary && !window.confirm("Replace the unfinished practice session?")) return;
  session = {
    eventId: event.id, ids: questions.map(q => q.id), mode, position: 0,
    answers: {}, flags: {}, deadline: mode === "mock" ? Date.now() + event.minutes * 60000 : null
  };
  save("session", session);
  location.hash = `quiz/${event.id}`;
}

function renderQuiz(event, bank, focus = true) {
  clearInterval(timer);
  const byId = new Map(bank.questions.map(q => [q.id, q]));
  const questions = session.ids.map(id => byId.get(id)).filter(Boolean);
  if (questions.length !== session.ids.length) {
    session = null;
    save("session", null);
    renderEvent(event, bank);
    return;
  }
  if (session.summary) {
    renderResults(event, questions);
    return;
  }
  const isMock = session.mode === "mock";
  if (isMock && Date.now() >= session.deadline) {
    finish(event, questions, true);
    return;
  }
  const item = questions[session.position];
  const answer = session.answers[item.id];
  const answered = answer !== undefined;
  const mode = isMock ? "Timed mock" : session.mode === "missed" ? "Missed-question review" : "Practice";
  const done = Object.keys(session.answers).length;
  show(`<div class="narrow">
    <div class="quiz-top">
      <div><small>${mode} · Original questions</small><h1>${escape(event.name)}</h1></div>
      <div class="actions">${isMock ? '<span class="timer" id="timer" aria-label="Time remaining"></span>' : ""}
        ${hasPublishedTests(event) ? `<a class="btn ghost" href="${publishedLink(event)}" target="_blank" rel="noopener">Published tests</a>` : ""}
        <a class="btn secondary" href="${eventLink(event)}">Save and exit</a></div>
    </div>
    <progress class="progress-bar" aria-label="Questions answered" max="${questions.length}" value="${done}"></progress>
    <section class="panel">
      <div class="actions"><span class="badge">Question ${session.position + 1} of ${questions.length}</span>
        <span class="muted">${escape(event.topics[item.topic].name)}</span></div>
      <h2 class="prompt" tabindex="-1">${escape(item.prompt)}</h2>
      <div class="answers">
        ${item.choices.map((choice, i) => {
          const state = isMock ? (answer === i ? "picked" : "") :
            (answered ? (i === item.correct ? "good" : i === answer ? "bad" : "") : "");
          const status = !isMock && answered
            ? (i === item.correct ? ', correct answer' : i === answer ? ', your answer' : '')
            : "";
          return `<button class="answer ${state}" data-choice="${i}" ${!isMock && answered ? "disabled" : ""}
            aria-label="${escape(`${"ABCD"[i]}. ${choice}${status}`)}" aria-pressed="${i === answer}">
            <span class="letter" aria-hidden="true">${"ABCD"[i]}</span><span>${escape(choice)}</span></button>`;
        }).join("")}
      </div>
      ${!isMock && answered ? `<div class="feedback" id="feedback" tabindex="-1"><strong>${answer === item.correct ? "Correct" : `Correct answer · ${escape(item.choices[item.correct])}`}</strong>${escape(item.explanation)}</div>` : ""}
      <div class="quiz-actions">
        <div class="actions"><button class="btn secondary" id="previous" ${session.position === 0 ? "disabled" : ""}>Previous</button>
          ${isMock ? `<button class="btn ghost" id="flag" aria-pressed="${Boolean(session.flags[item.id])}">${session.flags[item.id] ? "Remove flag" : "Flag"}</button>` : ""}</div>
        <div class="actions">
          ${session.position === questions.length - 1 ? "" : '<button class="btn secondary" id="next">Next</button>'}
          <button class="btn" id="finish">${isMock ? "Submit exam" : "See results"}</button>
        </div>
      </div>
    </section>
    ${isMock ? `<section class="panel">
      <h2>Jump to a question</h2><p class="muted">${done} of ${questions.length} answered · ${Object.keys(session.flags).length} flagged</p>
      <div class="question-nav">${questions.map((q, i) => `<button type="button" data-index="${i}"
        class="${session.answers[q.id] !== undefined ? "answered" : ""} ${session.flags[q.id] ? "flagged" : ""}"
        aria-label="Question ${i + 1}${session.answers[q.id] !== undefined ? ", answered" : ""}${session.flags[q.id] ? ", flagged" : ""}"
        ${session.position === i ? 'aria-current="step"' : ""}>${i + 1}</button>`).join("")}</div>
    </section>` : ""}
  </div>`, focus);

  function go(index) {
    session.position = index;
    save("session", session);
    renderQuiz(event, bank, false);
    window.scrollTo(0, 0);
    document.querySelector(".prompt")?.focus({ preventScroll: true });
  }
  view.querySelectorAll("[data-choice]").forEach(button => {
    button.onclick = () => {
      if (isMock && Date.now() >= session.deadline) {
        finish(event, questions, true);
        return;
      }
      const choice = Number(button.dataset.choice);
      session.answers[item.id] = choice;
      save("session", session);
      renderQuiz(event, bank, false);
      (isMock ? view.querySelector(`[data-choice="${choice}"]`) : document.querySelector("#feedback"))?.focus();
    };
  });
  view.querySelectorAll("[data-index]").forEach(button => {
    button.onclick = () => go(Number(button.dataset.index));
  });
  document.querySelector("#previous").onclick = () => go(session.position - 1);
  document.querySelector("#next")?.addEventListener("click", () => go(session.position + 1));
  document.querySelector("#flag")?.addEventListener("click", () => {
    if (session.flags[item.id]) delete session.flags[item.id];
    else session.flags[item.id] = true;
    save("session", session);
    renderQuiz(event, bank, false);
    document.querySelector("#flag")?.focus();
  });
  document.querySelector("#finish").onclick = () => {
    const remaining = questions.length - Object.keys(session.answers).length;
    if (!remaining || window.confirm(`Finish with ${remaining} unanswered?`)) finish(event, questions);
  };
  if (isMock) {
    const clock = document.querySelector("#timer");
    function tick() {
      const seconds = Math.max(0, Math.ceil((session.deadline - Date.now()) / 1000));
      clock.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
      clock.classList.toggle("urgent", seconds <= 60);
      if (!seconds) finish(event, questions, true);
    }
    timer = setInterval(tick, 250);
    tick();
  }
}

function finish(event, questions, expired = false) {
  clearInterval(timer);
  const stats = progress[event.id] ?? { answered: 0, correct: 0, sessions: 0, missed: [] };
  const missed = new Set(stats.missed);
  let correct = 0;
  let answered = 0;
  for (const q of questions) {
    const answer = session.answers[q.id];
    if (answer === undefined) continue;
    answered++;
    if (answer === q.correct) {
      correct++;
      missed.delete(q.id);
    } else missed.add(q.id);
  }
  progress[event.id] = {
    answered: stats.answered + answered, correct: stats.correct + correct,
    sessions: stats.sessions + 1, missed: [...missed]
  };
  session.summary = { correct, answered, expired };
  save("progress", progress);
  save("session", session);
  renderResults(event, questions);
}

function renderResults(event, questions) {
  const { correct, answered, expired } = session.summary;
  const errors = questions.filter(q => session.answers[q.id] !== q.correct);
  const reviewable = errors.filter(q => session.answers[q.id] !== undefined);
  const stats = event.topics.map((topic, i) => {
    const items = questions.filter(q => q.topic === i);
    return { name: topic.name, total: items.length, correct: items.filter(q => session.answers[q.id] === q.correct).length };
  }).filter(topic => topic.total);
  show(`<div class="narrow">
    <a class="back" href="${eventLink(event)}">Back to event</a>
    <header class="event-head"><div class="kicker" style="color:#dbcbff">${expired ? "Time expired" : "Session complete"}</div><h1>${escape(event.name)}</h1></header>
    <section class="panel">
      <h2>Your score</h2>
      <p class="result-number">${percent(correct, questions.length)}%</p>
      <p>${correct} of ${questions.length} correct · ${questions.length - answered} unanswered</p>
      <div class="actions">
        ${reviewable.length ? '<button class="btn" id="retry">Retry missed questions</button>' : ""}
        <a class="btn secondary" href="${eventLink(event)}">Practice again</a>
        <a class="btn ghost" href="#progress">View progress</a>
      </div>
    </section>
    <section class="panel">
      <h2>Score by topic</h2>
      <ul class="topic-list">${stats.map(topic => `<li><span>${escape(topic.name)}</span><span>${topic.correct} / ${topic.total}</span></li>`).join("")}</ul>
    </section>
    ${errors.length ? `<section class="panel">
      <h2>Review missed and skipped questions</h2>
      ${errors.map(q => `<details><summary>${escape(q.prompt)}</summary>
        <p>Your answer · ${session.answers[q.id] === undefined ? "Skipped" : escape(q.choices[session.answers[q.id]])}</p>
        <p><strong>Correct answer · ${escape(q.choices[q.correct])}</strong><br>${escape(q.explanation)}</p>
      </details>`).join("")}
    </section>` : ""}
  </div>`);
  document.querySelector("#retry")?.addEventListener("click", () => {
    session = null;
    start(event, shuffle(reviewable), "missed");
    route();
  });
}

function renderProgress() {
  const scores = events.filter(event => progress[event.id]);
  const answered = scores.reduce((sum, event) => sum + progress[event.id].answered, 0);
  const correct = scores.reduce((sum, event) => sum + progress[event.id].correct, 0);
  const saved = events.find(event => event.id === session?.eventId && !session.summary);
  show(`<div class="narrow">
    <header class="event-head"><h1>Your progress</h1><p>${storageWorks ? "Saved in this browser on this device." : "Browser storage is unavailable. Progress is temporary."}</p></header>
    ${saved ? `<section class="panel"><h2>Continue studying</h2><p>${escape(saved.name)} · ${Object.keys(session.answers).length} answered</p>
      <p><a class="btn" href="#quiz/${saved.id}">Resume session</a></p></section>` : ""}
    <div class="facts">
      <div class="fact"><b>${number(answered)}</b><span>answers submitted</span></div>
      <div class="fact"><b>${number(scores.length)}</b><span>events practiced</span></div>
      <div class="fact"><b>${percent(correct, answered)}%</b><span>answer accuracy</span></div>
    </div>
    <section class="panel"><h2>By event</h2>
      ${scores.length ? `<ul class="topic-list">${scores.map(event => `<li>
        <a href="${eventLink(event)}">${escape(event.name)} · ${escape(event.division)}</a>
        <span>${percent(progress[event.id].correct, progress[event.id].answered)}% · ${progress[event.id].missed.length} to review</span>
      </li>`).join("")}</ul>` : '<p>Complete a practice set or mock exam to see your results here.</p><p><a class="btn" href="#library">Browse events</a></p>'}
    </section>
  </div>`);
}

function renderSources() {
  show(`<div class="narrow">
    <header class="event-head"><h1>Study resources</h1><p>Official guidelines, published samples, and how the practice banks work.</p></header>
    <section class="panel">
      <h2>2026–27 national guidelines</h2>
      <p>Each event links directly to its guideline. Use it to verify the rules, eligibility, and test objectives.</p>
      <ul class="topic-list">${Object.entries(extraSources.guides ?? {}).map(([code, href]) =>
        `<li>${link(href, `${divisionNames[code]} competitive event guidelines`)}</li>`).join("")}</ul>
    </section>
    <section class="panel">
      <h2>Official samples</h2>
      <p>National FBLA provides sample test questions for members and advisers in FBLA CONNECT.</p>
      <p><a class="btn" href="#tests">Browse published tests by event</a></p>
      <ul class="topic-list">
        <li>${link(support, "FBLA instructions for accessing official samples")}</li>
        <li>${link(michigan, "Michigan FBLA preparation resources")}</li>
        <li>${link(canada, "FBL Canada competition resources")}</li>
        <li>${link("https://www.mbaresearch.org/local-educators/student-organizations/fbla/", "MBA Research study resources for FBLA")}</li>
      </ul>
    </section>
    <section class="panel">
      <h2>How the practice banks work</h2>
      <p>The built-in questions are original study items based on the published objectives. Banks include concept checks, scenarios, and alternate ways to practice the same concept. Related tests share relevant questions.</p>
      <p>Timed mocks use the national question count and time limit. When a complete breakdown is published, the mock follows that topic mix. Events with a test plus a presentation, interview, or role play cover the test portion here.</p>
      <p>Practice is free. Progress and your unfinished session are stored in your browser. This is an independent project.</p>
    </section>
    <section class="panel">
      <h2>Check FBLA facts</h2><ul class="topic-list">
      <li>${link("https://www.fbla.org/about/", "History, mission, pledge, and creed")}</li>
      <li>${link("https://www.fbla.org/fbla-middle-school-high-school-regions/", "2026–27 regions")}</li>
      <li>${link("https://www.fbla.org/about/national-officers/", "National officer positions")}</li>
      <li>${link("https://www.fbla.org/dress-code/", "National dress code")}</li>
      <li>${link("https://www.fbla.org/business-achievement-awards/", "High School Business Achievement Awards")}</li>
      <li>${link("https://www.fbla.org/lead-awards/", "Middle School Business Achievement Awards")}</li>
      <li>${link("https://www.fbla.org/hs-champion-chapter/", "Champion Chapter seasons and deadlines")}</li>
      <li>${link("https://www.fbla.org/partners/", "FBLA partners")}</li>
    </ul></section>
  </div>`);
}

function renderPublishedTests(event) {
  if (!event) {
    const listed = events.filter(hasPublishedTests);
    show(`<div class="narrow">
      <a class="back" href="#sources">All study resources</a>
      <header class="event-head">
        <h1>Published tests</h1>
        <p>Browse past exams, archived national samples, and publisher-hosted practice sets.</p>
      </header>
      <section class="panel">
        <h2>Find tests by event</h2>
        <div class="filter-bar">
          <label class="search"><span class="visually-hidden">Search published test events</span>
            <input type="search" id="test-search" placeholder="Search events or divisions" autocomplete="off">
          </label>
          <label><input type="checkbox" id="past-only"> Only events with past tests</label>
        </div>
        <p class="muted" id="test-count" role="status"></p>
        <ul class="topic-list" id="test-events"></ul>
      </section>
      <section class="panel">
        <h2>National FBLA samples</h2>
        <p>Members and advisers can find samples for more events in FBLA CONNECT.</p>
        <p>${link(support, "How to access national FBLA sample tests")}</p>
      </section>
    </div>`);
    const field = document.querySelector("#test-search");
    const past = document.querySelector("#past-only");
    function updateList() {
      const query = field.value.trim().toLowerCase();
      const rows = listed.flatMap(item => {
        if (!`${item.name} ${item.division}`.toLowerCase().includes(query)) return [];
        const links = publishedGroups(item).flatMap(group => group.tests);
        const count = past.checked ? links.filter(test => test.kind === "P").length : links.length;
        if (!count) return [];
        const unit = past.checked ? "past set" : "document";
        return `<li><a href="${publishedLink(item)}">${escape(item.name)} · ${escape(item.division)}</a>
          <span>${count} ${unit}${count === 1 ? "" : "s"}</span></li>`;
      });
      document.querySelector("#test-count").textContent = rows.length
        ? `${rows.length} event${rows.length === 1 ? "" : "s"}` : "No matching events.";
      document.querySelector("#test-events").innerHTML = rows.join("");
    }
    field.oninput = updateList;
    past.onchange = updateList;
    updateList();
    return;
  }

  const groups = [
    ["P", "Past tests and question sets"],
    ["S", "Sample tests and sets"],
    ["T", "Topic-specific question sets"],
    ["Q", "Additional question sets"],
  ];
  show(`<div class="narrow">
    <a class="back" href="#tests">All published tests</a>
    <header class="event-head">
      <div class="badge mix">Published tests</div>
      <h1>${escape(event.name)}</h1>
      <p>Read the publisher’s original documents. Some files may require sign-in.</p>
    </header>
    ${publishedGroups(event).map(material => `<section class="panel">
      <h2>${escape(material.publisher)}</h2>
      ${material.note ? `<p>${escape(material.note)}</p>` : ""}
      ${groups.map(([kind, heading]) => {
        const tests = material.tests.filter(test => test.kind === kind);
        if (!tests.length) return "";
        return `<h3 class="test-group">${heading}</h3>
          <ul class="topic-list">${tests.map(test => `<li>${link(test.url, test.title)}</li>`).join("")}</ul>`;
      }).join("")}
      <p>${link(material.source, `View source · ${material.publisher}`)}</p>
    </section>`).join("")}
    <section class="panel">
      <h2>National FBLA</h2>
      <p>${link(support, "How to access national FBLA sample tests in CONNECT")}</p>
    </section>
    <a class="btn secondary" href="${eventLink(event)}">Back to event practice</a>
  </div>`);
}

function publishedGroups(event) {
  const groups = [...(archivedTests[event.id] ?? [])];
  const canadian = publishedTests[event.id];
  if (canadian) groups.push({
    ...canadian, publisher: "FBL Canada",
    note: "Canadian competition materials may cover different rules or topics.",
  });
  if (event.sample) groups.push({
    publisher: "Michigan FBLA", source: michigan,
    tests: [{ kind: "S", title: "Open Michigan FBLA sample questions", url: event.sample }],
  });
  return groups;
}

async function route() {
  clearInterval(timer);
  const version = ++pageVersion;
  const [page, id] = (location.hash.slice(1) || "library").split("/");
  const active = page === "progress" ? page : ["sources", "tests"].includes(page) ? "sources" : "library";
  document.querySelectorAll("[data-nav]").forEach(a => {
    if (a.dataset.nav === active) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  const event = events.find(item => item.id === id);
  if (event && ["event", "quiz"].includes(page)) {
    show('<p role="status">Loading event…</p>', false);
    try {
      const bank = await bankFor(event);
      if (version !== pageVersion) return;
      if (page === "quiz" && session?.eventId === id) renderQuiz(event, bank);
      else renderEvent(event, bank);
    } catch {
      if (version === pageVersion) show('<p role="alert">This event could not load. <button class="btn secondary" id="reload">Try again</button></p>');
      document.querySelector("#reload")?.addEventListener("click", route);
    }
  } else if (page === "progress") renderProgress();
  else if (page === "sources") renderSources();
  else if (page === "tests") renderPublishedTests(event);
  else renderLibrary();
}

async function init() {
  try {
    const [catalog, testIndex, archiveIndex] = await Promise.all([
      fetchData("./data/catalog.json"),
      fetchData("./data/published-tests.json").catch(() => ({})),
      fetchData("./data/test-archives.json").catch(() => ({})),
    ]);
    events = catalog.events;
    extraSources = catalog.sources;
    publishedTests = testIndex;
    archivedTests = archiveIndex;
    session = read("session", null);
    window.addEventListener("hashchange", route);
    await route();
  } catch {
    show('<p role="alert">The study guide could not load. <button id="reload" class="btn secondary">Try again</button></p>');
    document.querySelector("#reload").onclick = init;
  }
}

init();
