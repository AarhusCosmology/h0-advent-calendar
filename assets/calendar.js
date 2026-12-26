// The H0 Advent Calendar. Door N opens at 00:00, Copenhagen time, on N December 2026. Its numbers come from
// data/doors.json, written by ClientCluster's grendel/calendar/collect.py; its words from data/stories.json.
// The public site has only the doors that have opened (tools/publish.py in the private repository adds each at
// 00:00): a door that opens before its numbers arrive is "on its way", and the page fetches them by itself.
// For a look ahead, served from the private repository: ?date=2026-12-24 (the page then behaves as on that day);
// &opened shows those doors open.
(function () {
  "use strict";

  const YEAR = 2026;
  const ORDER = [13, 4, 21, 8, 17, 1, 10, 23, 6, 15, 2, 19, 24, 9, 3, 12, 18, 7, 16, 22, 5, 11, 20, 14];
  const GROUPS = { L: "Late universe", M: "Recombination", R: "Dark radiation", E: "Early universe", "E+L": "Early and late" };
  const STORE = "h0-advent-opened";

  const params = new URLSearchParams(location.search);
  const fixed = params.get("date") ? new Date(params.get("date") + "T12:00:00+01:00") : null;   // a preview stands still
  const now = () => fixed || new Date();
  const opensAt = (n) => new Date(`${YEAR}-12-${String(n).padStart(2, "0")}T00:00:00+01:00`);
  const isOpenable = (n) => now() >= opensAt(n);

  let opened = new Set();
  try { opened = new Set(JSON.parse(localStorage.getItem(STORE) || "[]")); } catch (e) { /* private window */ }
  if (params.has("opened")) for (let n = 1; n <= 24; n++) if (isOpenable(n)) opened.add(n);   // a preview: every openable door open
  const remember = () => { try { localStorage.setItem(STORE, JSON.stringify([...opened])); } catch (e) { /* ignore */ } };
  // GoatCounter (index.html) counts the visits; the first opening of door N in a browser is the event "door-N"
  const tally = (n) => { if (!fixed && window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: `door-${n}`, title: `Door ${n}`, event: true }); };

  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const sign = (x, d = 1) => (x > 0 ? "+" : x < 0 ? "−" : "") + Math.abs(x).toFixed(d);
  const tex = (s) => (window.katex ? katex.renderToString(s, { throwOnError: false }) : esc(s));
  const day = (n) => opensAt(n).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "Europe/Copenhagen" });

  function verdict(lnB) {
    if (lnB >= 5) return ["Strong preference: a gold star", "good"];
    if (lnB >= 2.5) return ["Moderate preference: on the nice list", "good"];
    if (lnB >= 1) return ["Weak preference: barely on the nice list", "good"];
    if (lnB > -1) return ["Inconclusive", "neutral"];
    if (lnB > -2.5) return ["Weakly disfavoured", "bad"];
    if (lnB > -5) return ["Moderately disfavoured: a lump of coal", "bad"];
    return ["Strongly disfavoured: a sack of coal", "bad"];
  }

  function sourceLinks(text) {
    return esc(text)
      .replace(/arXiv:(\d{4}\.\d{4,5})/g, '<a href="https://arxiv.org/abs/$1">arXiv:$1</a>')
      .replace(/^(World Cup)/, '<a href="https://arxiv.org/abs/2607.13283">H<sub>0</sub> World Cup</a>')
      .replace(/(H0 Olympics)/, '<a href="https://arxiv.org/abs/2107.10291">H<sub>0</sub> Olympics</a>');
  }

  // "midnight on 2 December" read as the evening of the 2nd to some: the hint counts down, and names 00:00
  const nextDoor = () => ORDER.slice().sort((a, b) => a - b).find((n) => !isOpenable(n));
  function countdown(ms) {
    if (ms < 60000) return "less than a minute";
    const m = Math.floor(ms / 60000), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), min = m % 60;
    return [d && `${d} day${d === 1 ? "" : "s"}`, h && `${h} h`, (!d && min) && `${min} min`].filter(Boolean).join(" ");
  }
  let hinted;                                                         // the door the hint counts down to
  let noteShown = false;                                              // the elves' closing note is on the page
  let calendarCommit;                                                 // the CLASS++ of every door but the repaired ones
  function hint() {
    hinted = nextDoor();
    document.getElementById("hint").textContent = hinted
      ? `Door ${hinted} opens in ${countdown(opensAt(hinted) - now())} (00:00 on ${day(hinted)}, Copenhagen time).`
      : noteShown ? "Every door is open, and the elves have left a note below Santa's list. Merry Christmas!"
      : "Every door is open. Merry Christmas!";
  }

  const result = (d) => (d && d.vs_lcdm && d.vs_lcdm.lnB !== undefined ? d.vs_lcdm : null);

  function render(data, stories) {
    const byDoor = new Map(data.doors.map((d) => [d.door, d]));
    const grid = document.getElementById("grid");
    grid.innerHTML = "";
    for (const n of ORDER) {
      const d = byDoor.get(n);
      const story = (d && stories[d.slug]) || {};
      const b = el("button", "door" + (n === 24 ? " d24" : ""));
      b.type = "button";
      const r = result(d);
      const inside = el("span", "inside");
      inside.appendChild(el("span", "t", d ? `<span class="no">${n}:</span> ${esc(d.title)}` : ""));   // an open leaf hides the number
      if (r) {
        inside.appendChild(el("span", "b", `ln B ${sign(r.lnB)}`));
        if (r.dchi2 !== undefined) inside.appendChild(el("span", "b", `Δχ² ${sign(r.dchi2)}`));
      } else inside.appendChild(el("span", "b", "computing…"));
      const leaf = el("span", "leaf", `<span class="num">${n}</span>`);
      b.append(inside, leaf);
      if (!isOpenable(n)) {
        b.classList.add("locked");
        b.disabled = true;
        leaf.appendChild(el("span", "lock", "🔒"));
        b.setAttribute("aria-label", `Door ${n}, opens on ${day(n)}`);
        inside.style.visibility = "hidden";
      } else if (!d) {                                                // open, but its numbers are not published yet
        b.classList.add("ready");
        b.setAttribute("aria-label", `Door ${n}, on its way`);
        inside.style.visibility = "hidden";
      } else if (opened.has(n)) {
        b.classList.add("open");
        b.setAttribute("aria-label", `Door ${n}: ${d ? d.title : ""}`);
      } else {
        b.classList.add("ready");
        b.setAttribute("aria-label", `Door ${n}, ready to open`);
      }
      b.addEventListener("click", () => {
        if (!isOpenable(n)) return;
        if (!d) return arriving(n);
        if (!opened.has(n)) {
          opened.add(n); remember(); tally(n);
          b.classList.remove("ready"); b.classList.add("open");
          setTimeout(() => show(d, story), matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 750);
          board(data, stories);
          epilogue(stories);
        } else show(d, story);
      });
      grid.appendChild(b);
    }
    hint();
    board(data, stories);
    epilogue(stories);
    calendarCommit = data.classpp;
    const made = document.getElementById("made");
    made.textContent = `Numbers of ${new Date(data.made).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Copenhagen" })}` +
      ` · CLASS++ ${data.classpp}` + (data.client ? ` · CLiENT ${data.client}` : "");
  }

  function board(data, stories) {
    const host = document.getElementById("board");
    const rows = data.doors.filter((d) => isOpenable(d.door) && opened.has(d.door) && result(d));
    host.innerHTML = "";
    if (!rows.length) {
      host.appendChild(el("p", "empty", "Nothing on the list yet: open a door whose numbers are in."));
      return;
    }
    rows.sort((a, b) => result(b).lnB - result(a).lnB);
    const scale = Math.max(5, ...rows.map((d) => Math.abs(result(d).lnB) + result(d).lnB_err));
    host.appendChild(el("div", "row head", '<span>Door</span><span>Model</span><span class="bar-cell">ln B against ΛCDM</span><span class="num-cell">ln B</span><span class="num-cell">Δχ²</span>'));
    const ref = el("div", "row ref", `<span class="dn">·</span><span class="name">ΛCDM, the reference</span><span class="bar-cell"><div class="bar"><span class="axis"></span></div></span><span class="num-cell">0</span><span class="num-cell">0</span>`);
    for (const d of rows) {
      const r = result(d);
      const [, cls] = verdict(r.lnB);
      const w = (Math.abs(r.lnB) / scale) * 50, e = (r.lnB_err / scale) * 50;
      const left = r.lnB >= 0 ? 50 : 50 - w;
      const centre = 50 + (r.lnB / scale) * 50;
      const colour = cls === "good" ? "var(--good)" : cls === "bad" ? "var(--bad)" : "var(--neutral)";
      const row = el("div", "row");
      row.innerHTML = `<span class="dn">${d.door}</span><span class="name"><button type="button">${esc(d.title)}</button></span>` +
        `<span class="bar-cell"><div class="bar"><span class="axis"></span><span class="fill" style="left:${left}%;width:${w}%;background:${colour}"></span>` +
        `<span class="err" style="left:${centre - e}%;width:${2 * e}%"></span></div></span>` +
        `<span class="num-cell">${sign(r.lnB)}</span><span class="num-cell">${r.dchi2 !== undefined ? sign(r.dchi2) : "…"}</span>`;
      row.querySelector("button").addEventListener("click", () => show(d, stories[d.slug] || {}));
      host.appendChild(row);
    }
    host.appendChild(ref);
  }

  // Christmas Eve: the elves' closing note, stories.json's "epilogue". tools/publish.py publishes it with door 24, and
  // it appears once door 24 is open in this browser. A paragraph may link as [text](https://...)
  function epilogue(stories) {
    const host = document.getElementById("epilogue");
    const e = stories && stories.epilogue;
    noteShown = Boolean(host && e && isOpenable(24) && opened.has(24));
    if (!host) return;
    host.hidden = !noteShown;
    host.innerHTML = "";
    if (noteShown) {
      const note = el("div", "note");
      const title = el("h2", "", esc(e.title));
      title.id = "epilogue-title";
      note.appendChild(title);
      for (const p of e.paragraphs) note.appendChild(el("p", "", esc(p).replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>')));
      host.appendChild(note);
    }
    hint();
  }

  function show(d, story) {
    if (!d) return;
    history.replaceState(null, "", `#${d.door}`);
    const dlg = document.getElementById("door");
    document.getElementById("door-kicker").textContent = `Door ${d.door} · ${GROUPS[d.group] || d.group} · ${day(d.door)}`;
    document.getElementById("door-title").textContent = d.title;
    document.getElementById("door-teaser").textContent = story.teaser || "";
    const body = document.getElementById("door-body");
    body.innerHTML = "";
    if (story.story) body.appendChild(el("p", "story", esc(story.story)));
    const r = result(d);
    if (r) {
      const [label, cls] = verdict(r.lnB);
      const ev = d.evidence || {};
      const v = el("div", "verdict");
      v.innerHTML =
        `<div class="stat"><div class="k">Bayes factor</div><div class="v">ln B = ${sign(r.lnB)}</div><div class="s">± ${r.lnB_err.toFixed(2)} · <span class="tag ${cls}">${label}</span></div></div>` +
        (r.dchi2 !== undefined ? `<div class="stat"><div class="k">Best fit</div><div class="v">Δχ² = ${sign(r.dchi2)}</div><div class="s">ΔAIC = ${sign(r.dAIC)} with ${d.n_extra} extra parameter${d.n_extra === 1 ? "" : "s"}</div></div>` : "") +
        (ev.H0 ? `<div class="stat"><div class="k">Hubble constant</div><div class="v">${ev.H0[0].toFixed(1)}</div><div class="s">± ${ev.H0[1].toFixed(1)} km/s/Mpc (posterior)</div></div>` : "");
      body.appendChild(v);
    } else {
      const why = d.blocked ? "The elves are still repairing this one in CLASS++ before it can be computed."
        : d.status === "waiting" ? "The elves have not started on this one yet."
        : `The elves are still computing this one (${esc(d.status)}). Its numbers appear here as soon as the networks have finished.`;
      body.appendChild(el("div", "pending", why));
    }
    if (d.parameters && d.parameters.length) {
      body.appendChild(el("h3", "", "The model's parameters and their flat priors"));
      const t = el("table", "priors");
      t.innerHTML = "<thead><tr><th>Parameter</th><th>From</th><th>To</th></tr></thead>";
      const tb = el("tbody");
      for (const p of d.parameters) tb.appendChild(el("tr", "", `<td>${tex(p.latex)}</td><td>${p.min}</td><td>${p.max}</td>`));
      t.appendChild(tb);
      body.appendChild(t);
    } else {
      body.appendChild(el("p", "src", "No parameters beyond ΛCDM's."));
    }
    if (d.notes && d.notes.length) {
      const ul = el("ul", "notes");
      for (const n of d.notes) ul.appendChild(el("li", "", esc(n.replace(/\s*\[\?\]\s*/g, " "))));
      body.appendChild(ul);
    }
    // A model CLASS++ had to be repaired for runs on a later commit, on which ΛCDM is the same to the last bit
    const later = d.classpp && calendarCommit && d.classpp !== calendarCommit
      ? ` Computed with CLASS++ ${esc(d.classpp)}, which repairs this model; ΛCDM gives the same numbers on it to the last bit.` : "";
    body.appendChild(el("p", "src", `Model and priors: ${sourceLinks(d.source)}.${later}`));
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
  }

  function arriving(n) {
    const dlg = document.getElementById("door");
    document.getElementById("door-kicker").textContent = `Door ${n} · ${day(n)}`;
    document.getElementById("door-title").textContent = "On its way";
    document.getElementById("door-teaser").textContent = "";
    const body = document.getElementById("door-body");
    body.innerHTML = "";
    body.appendChild(el("div", "pending", "The elves are carrying this door over from the workshop. It arrives a minute or two after midnight, and this page picks it up by itself."));
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
  }

  function wireDialog() {
    const dlg = document.getElementById("door");
    dlg.querySelector(".close").addEventListener("click", () => dlg.close());
    dlg.addEventListener("close", () => history.replaceState(null, "", location.pathname + location.search));
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  }

  function snow() {
    const c = document.getElementById("snow");
    if (!c || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const g = c.getContext("2d");
    let w, h, flakes;
    const size = () => {
      w = c.width = innerWidth * devicePixelRatio; h = c.height = innerHeight * devicePixelRatio;
      flakes = Array.from({ length: Math.round(innerWidth / 9) }, () => ({ x: Math.random() * w, y: Math.random() * h, r: (Math.random() * 1.8 + .6) * devicePixelRatio, v: Math.random() * .5 + .25, p: Math.random() * 6 }));
    };
    size(); addEventListener("resize", size);
    (function frame(t) {
      g.clearRect(0, 0, w, h); g.fillStyle = "rgba(255,255,255,.75)";
      for (const f of flakes) {
        f.y += f.v * devicePixelRatio; f.x += Math.sin(t / 2400 + f.p) * .3 * devicePixelRatio;
        if (f.y > h) { f.y = -4; f.x = Math.random() * w; }
        g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.283); g.fill();
      }
      requestAnimationFrame(frame);
    })(0);
  }

  const load = () => {
    const get = (f) => fetch(f, { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error(f); return r.json(); });
    return Promise.all([get("data/doors.json"), get("data/stories.json")]);
  };

  async function start() {
    wireDialog();
    snow();
    try {
      let [data, stories] = await load();
      render(data, stories);
      if (!fixed) {                                                   // the countdown ticks; at 00:00 the door unlocks
        // An open door whose numbers are not here: fetch again at every tick until they are. No time limit: a page
        // on a sleeping laptop or in a frozen tab ticks next hours after 00:00, and its door must still open
        const awaited = () => Array.from({ length: 24 }, (_, i) => i + 1).some((n) =>
          isOpenable(n) && !data.doors.some((d) => d.door === n));
        const tick = async () => {
          if (awaited()) {
            try { [data, stories] = await load(); } catch (e) { /* the next tick tries again */ }
            render(data, stories);
          } else if (nextDoor() !== hinted) render(data, stories);
          else hint();
        };
        setInterval(tick, 15000);
        document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });
      }
      const n = parseInt(location.hash.slice(1), 10);                 // a link to one door: .../#5
      const d = data.doors.find((x) => x.door === n);
      if (d && isOpenable(n)) {
        if (!opened.has(n)) { opened.add(n); remember(); tally(n); render(data, stories); }
        show(d, stories[d.slug] || {});
      } else if (n >= 1 && n <= 24 && isOpenable(n)) arriving(n);
    } catch (e) {
      document.getElementById("grid").innerHTML = '<p class="empty">The calendar could not load its doors. Please try again later.</p>';
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
