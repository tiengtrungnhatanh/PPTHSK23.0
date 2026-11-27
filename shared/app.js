(() => {
const L = window.LESSON, W = L.words;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const derange = (n) => { if (n < 2) return [0]; let a; do a = shuffle([...Array(n).keys()]); while (a.some((v, i) => v === i)); return a; };
const img = (f) => /^(p_|p\/loa|book|logo|gau|classroom|pair_)/.test(f) ? `../shared/img/${f}` : `media/img/${f}`;
const C = (i) => "c" + (i % 6);

/* ---------- lưu tiến độ ---------- */
const KEY = L.id;
let save = { i: 0, stars: [] };
/* không khôi phục tiến độ cũ: mỗi lần vào bài là bắt đầu mới */
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };

/* ---------- âm thanh đọc: CHỈ phát file ghi âm có sẵn, không dùng giọng máy ---------- */
let player = null, playMarks = [], onStop = null;
function stopAudio() {
  if (player) { player.pause(); player = null; }
  playMarks.forEach(e => e.classList.remove("playing")); playMarks = [];
  if (onStop) { const f = onStop; onStop = null; f(); }
}
function play(name, node, rate = 1) {
  stopAudio();
  if (node) { node.classList.add("playing"); playMarks.push(node); }
  return new Promise(res => {
    const a = player = new Audio(`media/a/${name}.mp3`);
    a.playbackRate = rate;
    const done = () => { node && node.classList.remove("playing"); onStop = null; res(); };
    onStop = res;
    a.onended = done; a.onerror = done; a.play().catch(done);
  });
}

/* ---------- âm thanh hiệu ứng khi tương tác (tạo bằng WebAudio, không phải giọng đọc) ---------- */
let ac = null, lastSfx = 0, sfxOn = true;
try { sfxOn = localStorage.getItem("sfx") !== "off"; } catch (e) {}
function note(f, t, dur, type = "sine", vol = .14, to) {
  const o = ac.createOscillator(), g = ac.createGain(), at = ac.currentTime + t;
  o.type = type; o.frequency.setValueAtTime(f, at);
  if (to) o.frequency.exponentialRampToValueAtTime(to, at + dur);
  g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + .012); g.gain.exponentialRampToValueAtTime(.0001, at + dur);
  o.connect(g).connect(ac.destination); o.start(at); o.stop(at + dur + .03);
}
const SFX = {
  tap:   () => note(720, 0, .09, "triangle", .12, 980),
  flip:  () => { note(380, 0, .12, "sine", .1, 760); note(900, .07, .08, "sine", .07); },
  page:  () => note(300, 0, .16, "sine", .07, 620),
  ok:    () => [659, 831, 988].forEach((f, i) => note(f, i * .08, .22, "triangle", .15)),
  no:    () => { note(250, 0, .18, "square", .06, 200); note(180, .16, .26, "square", .06, 140); },
  star:  () => [1319, 1568, 2093].forEach((f, i) => note(f, i * .07, .18, "sine", .09)),
  door:  () => { note(988, 0, .5, "sine", .13); note(784, .28, .7, "sine", .13); },
  win:   () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => note(f, i * .13, .26, "triangle", .14))
};
function sfx(name) {
  lastSfx = performance.now();
  if (!sfxOn) return;
  try { ac = ac || new AudioContext(); if (ac.state === "suspended") ac.resume(); SFX[name](); } catch (e) {}
}

/* ---------- gấu trúc đỏ ---------- */
const gau = (n, cls = "mascot", style = "") => `<img class="${cls}" src="../shared/img/gau/${n}.png" alt="" ${style ? `style="${style}"` : ""}>`;
const CHEER = ["thich", "ok", "votay", "anmung", "matim", "mungro", "hoho", "tim"], OOPS = ["ngacnhien", "hoi", "suyngam", "khoc"];
let reactN = 0, reactAt = 0;
function react(good) {
  if (performance.now() - reactAt < 900) return;
  reactAt = performance.now(); reactN++;
  const list = good ? CHEER : OOPS, n = el(gau(list[reactN % list.length], "react"));
  $("#stage").appendChild(n); setTimeout(() => n.remove(), 1300);
}
/* gấu nhỏ cạnh tiêu đề, mỗi dạng slide một dáng */
const PEEK = { ticket: ["ok"], match: ["hoi"], cast: ["cuoivay", "vaytay"], words: ["doc"], word: ["chibang", "thich", "nhaymat", "ok", "vaytay", "tim"], hanzi: ["quyettam", "doc", "suyngam"], connect: ["nghi", "ok"],
  video: ["ngacnhien", "matim"], dialog: ["vaytay", "cuoi", "reo"], tip: ["chibang"], quiz: ["hoi"], listen: ["kinhram"], roleplay: ["tim"], doors: ["chao"], memory: ["suyngam"], order: ["quyettam"], fill: ["doc"],
  lines: ["thich"], tu: ["chibang", "doc", "thich", "ok", "nhaymat", "tim"], vd: ["doc", "vaytay", "ok", "thich"], nuoc: ["hoi"], group: ["cuoivay"], summary: ["votay"], sents: ["doc", "chibang", "thich", "ok"], intro: ["vaytay"], twister: ["cuoi"], egg: ["ngacnhien"], belt: ["ngau"], vending: ["nhaymat"], review: ["votay"], finale: ["anmung"] };

const norm = (t) => String(t).replace(/[，。！？、,.!?\s—…]/g, "");
const clip = (t) => L.audio[norm(t)] || null;
const lineClip = (l) => l.a || clip(l.h);
/* nút loa chỉ xuất hiện khi chữ đó có ghi âm */
const spk = (text) => clip(text) ? `<button class="spk" data-clip="${clip(text)}" aria-label="Nghe">${I("sound", 24)}</button>` : "";
const sayIfAny = (text, node) => { const c = clip(text); if (c) play(c, node); };

/* ---------- sao ---------- */
function star(key, from) {
  if (save.stars.includes(key)) return;
  save.stars.push(key); persist();
  setTimeout(() => sfx("star"), 260);
  const stage = $("#stage"), s = el(`<span class="fly">${I("star", 52)}</span>`);
  const sr = stage.getBoundingClientRect(), k = sr.width / 1600;
  const pos = (n) => { const r = n.getBoundingClientRect(); return [(r.left + r.width / 2 - sr.left) / k - 26, (r.top + r.height / 2 - sr.top) / k - 26]; };
  const [x, y] = pos(from && from.isConnected ? from : $("#slide")), [tx, ty] = pos($("#stars"));
  s.style.left = x + "px"; s.style.top = y + "px"; stage.appendChild(s);
  s.getBoundingClientRect(); s.style.left = tx + "px"; s.style.top = ty + "px";
  setTimeout(() => { s.remove(); drawStars(); const b = $("#stars"); b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop"); }, 800);
}
const drawStars = () => $("#stars").innerHTML = `${I("star", 32)}<span>${save.stars.length}</span>`;
function right(node, key) { node && node.classList.add("ok"); sfx("ok"); react(true); if (key) star(key, node); }
function wrong(node) { if (!node) return; sfx("no"); react(false); node.classList.remove("shake"); void node.offsetWidth; node.classList.add("shake"); }

/* ---------- khung chung ---------- */
let cur = 0, cleanup = null;
window.APP = { slide: () => window.LESSON.slides[cur], go: (i) => go(i), n: () => window.LESSON.slides.length };
const peekN = {};
function frame(s, icon, tag, hint = "") {
  const box = $("#slide");
  box.innerHTML = `<div class="head"><span class="tag">${I(icon, 36)}${tag}</span><h1>${s.title}</h1>${PEEK[s.type] ? gau(PEEK[s.type][(peekN[s.type] = L.slides.filter((x, k) => x.type === s.type && k < cur).length) % PEEK[s.type].length], "peek") : ""}<span class="hint">${hint}</span></div><div class="body"></div>`;
  return $(".body", box);
}
const exLine = ([h, p, v], i) => `<div class="ex ${C(i + 1)}"><span class="zh">${h}</span><span class="sub"><span class="py">${p}</span><br>${v}</span>${spk(h)}</div>`;
/* đường nối giữa hai phần tử (toạ độ theo khung 1600x900) */
function drawLine(svg, a, b, vertical, color) {
  const k = $("#stage").getBoundingClientRect().width / 1600, o = svg.getBoundingClientRect();
  const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
  const p1 = vertical ? [ra.left + ra.width / 2, ra.bottom] : [ra.right, ra.top + ra.height / 2];
  const p2 = vertical ? [rb.left + rb.width / 2, rb.top] : [rb.left, rb.top + rb.height / 2];
  const f = ([x, y]) => [(x - o.left) / k, (y - o.top) / k];
  const [x1, y1] = f(p1), [x2, y2] = f(p2);
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  const d = vertical ? `M${x1} ${y1} C${x1} ${my} ${x2} ${my} ${x2} ${y2}` : `M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}`;
  svg.insertAdjacentHTML("beforeend", `<path d="${d}" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round" pathLength="1" class="draw"/>`);
}
const LINEC = ["#FF8FB1", "#54C9A8", "#9C86F0", "#F4B63F"];
const pager = (n, i, got) => `<div class="dots">${Array.from({ length: n }, (_, k) => `<span class="${got.has(k) ? "ok" : k === i ? "cur" : ""}">${k + 1}</span>`).join("")}</div>`;
const footNav = (i, n, got, mid) => `<div class="foot"><button class="btn" id="prev" ${i ? "" : "disabled"}>${I("left", 18)} Câu trước</button>${mid || `<b>Đúng ${got.size}/${n}</b>`}<button class="btn solid" id="next" ${i < n - 1 ? "" : "disabled"}>Câu sau ${I("right", 18)}</button></div>`;

/* ---------- phần dùng chung của slide từ mới ---------- */
function wordFrame(s, icon, tag, hint, tabs) {
  const w = W[s.word], d = window.WINFO[s.word], uniq = [...new Set([...w.h])];
  const b = frame(s, icon, tag, hint);
  b.innerHTML = `<div class="whead ${C(Object.keys(W).indexOf(s.word))}"><img src="${img(w.img)}" alt=""><span class="zh big">${w.h}</span><span class="py">${w.p}</span><span class="hv">Hán Việt: <b>${d.hv}</b></span><span class="mean"><b>${w.v}</b> <i>(${d.pos})</i></span>${spk(w.h)}<span class="tabs">${tabs && uniq.length > 1 ? uniq.map(c => `<button class="btn">${c}</button>`).join("") : ""}</span></div><div class="tu"></div>`;
  return { b, chars: uniq, d, w };
}
function wordTabs(b, chars, draw) {
  const show = (c, i) => { stopAudio(); $$(".tabs .btn", b).forEach((t, k) => t.classList.toggle("on", k === i)); draw(c, i); };
  $$(".tabs .btn", b).forEach((t, i) => t.onclick = () => show(chars[i], i));
  show(chars[0], 0);
}
function writingPad(box, c) {
  const v = $("video", box), glass = $(".glass", box), again = $("#again", box);
  if (again) again.onclick = () => { $$(".trace,canvas", glass).forEach(x => x.remove()); v.style.display = ""; v.currentTime = 0; v.play(); };
  $("#trace", box).onclick = () => {
    if (v) { v.pause(); v.style.display = "none"; } $$(".trace,canvas,.glyph", glass).forEach(x => x.remove());
    glass.append(el(`<div class="trace zh">${c}</div>`), el(`<canvas width="300" height="300" aria-label="Vùng tô chữ"></canvas>`));
    const cv = $("canvas", glass), g = cv.getContext("2d");
    g.lineWidth = 13; g.lineCap = g.lineJoin = "round"; g.strokeStyle = "#7B6FC4";
    const xy = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * 300 / r.width, (e.clientY - r.top) * 300 / r.height]; };
    let down = false;
    cv.onpointerdown = (e) => { down = true; cv.setPointerCapture(e.pointerId); g.beginPath(); g.moveTo(...xy(e)); };
    cv.onpointermove = (e) => { if (down) { g.lineTo(...xy(e)); g.stroke(); } };
    cv.onpointerup = cv.onpointercancel = () => down = false;
  };
}


/* hình minh hoạ cho cách nhớ: biểu tượng của từng bộ ghép lại thành nghĩa */
const ICO = {
  tower: '<path d="M10 52h44l-6-8H16z" fill="#C9A06A"/><rect x="20" y="26" width="24" height="18" fill="#E0705C"/><path d="M12 28q10-2 20-14q10 12 20 14z" fill="#F2B134"/><rect x="28" y="32" width="8" height="12" fill="#7C2A1E"/>',
  star: '<path d="M32 8l7 15 16 2-12 11 3 17-14-8-14 8 3-17L9 25l16-2z" fill="#F2B134"/>',
  check: '<circle cx="32" cy="32" r="24" fill="#5BBE8A"/><path d="M20 33l9 9 17-19" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>',
  thread: '<ellipse cx="32" cy="32" rx="16" ry="22" fill="#F08FA8"/><path d="M18 22l28 8M17 32l30 8M19 42l24 6M46 20q14 4 6 36" fill="none" stroke="#B94A6A" stroke-width="3" stroke-linecap="round"/>',
  join: '<circle cx="24" cy="32" r="15" fill="none" stroke="#2E9E8F" stroke-width="7"/><circle cx="40" cy="32" r="15" fill="none" stroke="#F2B134" stroke-width="7"/>',
  gift: '<rect x="12" y="26" width="40" height="28" rx="4" fill="#E8604F"/><rect x="10" y="20" width="44" height="10" rx="3" fill="#F08070"/><rect x="28" y="20" width="8" height="34" fill="#FFE08A"/><path d="M32 20q-18-4-10-12q8-2 10 12q2-14 10-12q8 8-10 12" fill="#FFE08A"/>',
  speech: '<path d="M8 12h48v30H30L18 54v-12H8z" fill="#7BC6E8"/><path d="M18 22h28M18 31h20" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
  up: '<path d="M32 8l20 22H40v26H24V30H12z" fill="#5BBE8A"/>',
  ok: '<circle cx="32" cy="32" r="25" fill="#FFD56B"/><circle cx="23" cy="26" r="3.500" fill="#5A3A2A"/><circle cx="41" cy="26" r="3.500" fill="#5A3A2A"/><path d="M19 39q13 14 26 0" fill="none" stroke="#5A3A2A" stroke-width="4" stroke-linecap="round"/>',
  hand: '<path d="M18 56V34l-8-8q4-6 10 0l4 4V12q4-5 8 0v16V8q4-5 8 0v20V12q4-5 8 0v20l0-8q4-4 8 0v18q0 14-14 14z" fill="#F5C09A" stroke="#C9825C" stroke-width="2.500" stroke-linejoin="round"/>',
  woman: '<circle cx="32" cy="18" r="11" fill="#F5C09A"/><path d="M20 20q0-16 12-16t12 16q-4-8-12-8t-12 8z" fill="#4A3030"/><path d="M32 30l16 28H16z" fill="#E8708F"/>',
  meet: '<circle cx="18" cy="18" r="9" fill="#F5C09A"/><circle cx="46" cy="18" r="9" fill="#F5C09A"/><path d="M6 56q0-26 12-26t12 26z" fill="#4A7FB5"/><path d="M34 56q0-26 12-26t12 26z" fill="#E8708F"/><path d="M24 40h16" stroke="#F5C09A" stroke-width="6" stroke-linecap="round"/>',
  drops: '<path d="M22 8q14 18 0 24q-14-6 0-24zM42 30q14 18 0 24q-14-6 0-24z" fill="#7BC6E8"/>',
  yawn: '<circle cx="32" cy="30" r="23" fill="#F5C09A"/><ellipse cx="32" cy="40" rx="9" ry="11" fill="#7C2A1E"/><path d="M18 24h10M36 24h10" stroke="#5A3A2A" stroke-width="4" stroke-linecap="round"/>',
  steps: '<path d="M8 56V44h16V32h16V20h16v36z" fill="#9C86D8"/><g fill="#fff" font-size="11" font-weight="900" font-family="sans-serif" text-anchor="middle"><text x="16" y="54">1</text><text x="32" y="48">2</text><text x="48" y="42">3</text></g>',
  flag: '<path d="M16 6v52" stroke="#8C6040" stroke-width="5" stroke-linecap="round"/><path d="M18 10h36l-9 11 9 11H18z" fill="#E8503F"/>',
  pole: '<path d="M32 6v52" stroke="#8C6040" stroke-width="5" stroke-linecap="round"/><path d="M34 10q20 2 14 20q-4-8-14-8z" fill="#F2B134"/>',
  people: '<g fill="#F5C09A"><circle cx="14" cy="24" r="7"/><circle cx="32" cy="18" r="8"/><circle cx="50" cy="24" r="7"/></g><path d="M4 54q0-20 10-20t10 20zM20 54q0-26 12-26t12 26zM40 54q0-20 10-20t10 20z" fill="#4A7FB5"/>',
  suitcase: '<rect x="12" y="18" width="40" height="38" rx="8" fill="#E8708F"/><path d="M24 18v-8h16v8" fill="none" stroke="#7C2A4A" stroke-width="4"/><path d="M22 20v34M42 20v34" stroke="#fff" stroke-width="4"/>',
  water: '<path d="M4 22q7-8 14 0t14 0t14 0t14 0M4 36q7-8 14 0t14 0t14 0t14 0M4 50q7-8 14 0t14 0t14 0t14 0" fill="none" stroke="#4AA8D8" stroke-width="6" stroke-linecap="round"/>',
  child: '<circle cx="32" cy="22" r="14" fill="#F5C09A"/><path d="M32 8q2-6 8-4" fill="none" stroke="#4A3030" stroke-width="4"/><path d="M18 58q0-22 14-22t14 22z" fill="#5BBE8A"/><circle cx="27" cy="21" r="2.500" fill="#3A2A2A"/><circle cx="37" cy="21" r="2.500" fill="#3A2A2A"/>',
  swim: '<circle cx="40" cy="22" r="9" fill="#F5C09A"/><path d="M12 36q12-18 30-4" fill="none" stroke="#F5C09A" stroke-width="7" stroke-linecap="round"/><path d="M4 44q7-8 14 0t14 0t14 0t14 0M4 56q7-8 14 0t14 0t14 0t14 0" fill="none" stroke="#4AA8D8" stroke-width="6" stroke-linecap="round"/>',
  town: '<rect x="6" y="28" width="18" height="28" fill="#F2A65A"/><path d="M4 28l11-12 11 12z" fill="#C8452F"/><rect x="30" y="18" width="26" height="38" fill="#8FB6E8"/><g fill="#fff"><rect x="35" y="24" width="6" height="7"/><rect x="45" y="24" width="6" height="7"/><rect x="35" y="37" width="6" height="7"/><rect x="45" y="37" width="6" height="7"/><rect x="11" y="36" width="8" height="9"/></g>',
  cloth: '<path d="M14 10h36v40q-9 8-18 0t-18 0z" fill="#B7A4F5"/><path d="M14 20h36" stroke="#fff" stroke-width="4"/>',
  help: '<path d="M6 44q10-14 22-6l10 6h-12" fill="none" stroke="#F5C09A" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M58 22q-10-8-20 4L28 40" fill="none" stroke="#C9825C" stroke-width="9" stroke-linecap="round"/><path d="M32 6l3 8 8 1-6 5 2 8-7-5-7 5 2-8-6-5 8-1z" fill="#F2B134"/>',
  heart: '<path d="M32 56C8 40 4 28 10 18q10-12 22 2q12-14 22-2q6 10-22 38z" fill="#F0647F"/>',
  lost: '<circle cx="32" cy="32" r="22" fill="none" stroke="#9AA0B8" stroke-width="5" stroke-dasharray="8 8"/><path d="M26 26q0-8 8-8t6 8q-8 4-8 10" fill="none" stroke="#6B7391" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="46" r="3.500" fill="#6B7391"/>',
  busy: '<circle cx="32" cy="34" r="22" fill="#FFE0C2"/><path d="M32 20v14l10 6" fill="none" stroke="#C8452F" stroke-width="5" stroke-linecap="round"/><path d="M6 14l10 8M58 14l-10 8M32 4v7" stroke="#F2B134" stroke-width="5" stroke-linecap="round"/>',
  seed: '<path d="M6 22h52" stroke="#8C6040" stroke-width="6" stroke-linecap="round"/><path d="M32 24v32M30 26q-6 16-18 22M34 26q6 14 18 18" fill="none" stroke="#5BBE8A" stroke-width="5" stroke-linecap="round"/>',
  no: '<circle cx="32" cy="32" r="23" fill="#fff" stroke="#E8503F" stroke-width="7"/><path d="M17 17l30 30" stroke="#E8503F" stroke-width="7"/>',
  stand: '<circle cx="32" cy="14" r="9" fill="#F5C09A"/><path d="M32 24v20M18 32h28M32 44l-9 14M32 44l9 14" stroke="#4A7FB5" stroke-width="6" stroke-linecap="round"/><path d="M8 60h48" stroke="#8C6040" stroke-width="4"/>',
  sun: '<circle cx="32" cy="32" r="14" fill="#FFB62E"/><path d="M32 4v9M32 51v9M4 32h9M51 32h9M12 12l7 7M45 45l7 7M12 52l7-7M45 19l7-7" stroke="#FFB62E" stroke-width="5" stroke-linecap="round"/>',
  idea: '<path d="M32 6a18 18 0 0 0-9 33q2 3 2 7h14q0-4 2-7a18 18 0 0 0-9-33z" fill="#FFD56B"/><path d="M25 52h14M27 58h10" stroke="#8C7090" stroke-width="5" stroke-linecap="round"/>',
  field: '<rect x="8" y="8" width="48" height="48" rx="5" fill="#9ED9B0"/><path d="M32 8v48M8 32h48" stroke="#8C6040" stroke-width="5"/>',
  coil: '<path d="M46 14H20v18h26v14q0 10-14 10T18 46" fill="none" stroke="#9C86D8" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>',
  loom: '<path d="M10 10h44M10 54h44" stroke="#8C6040" stroke-width="6" stroke-linecap="round"/><path d="M18 12v40M27 12v40M37 12v40M46 12v40" stroke="#F08FA8" stroke-width="3.500"/>',
  arrow: '<path d="M8 40h30v12l20-20-20-20v12H8z" fill="#F2A65A"/>',
  person: '<circle cx="32" cy="16" r="11" fill="#F5C09A"/><path d="M16 58q0-28 16-28t16 28z" fill="#4A7FB5"/>',
  two: '<path d="M20 10q0 30-10 44M44 10v46" fill="none" stroke="#9C86D8" stroke-width="8" stroke-linecap="round"/>',
  call: '<path d="M8 28l32-16v40L8 36z" fill="#F2A65A"/><path d="M46 22q10 10 0 20M52 14q18 18 0 36" fill="none" stroke="#C8452F" stroke-width="4" stroke-linecap="round"/>',
  meat: '<path d="M16 44q-10-18 10-30t28 6q6 16-12 24t-26 0z" fill="#E8806A"/><circle cx="36" cy="26" r="8" fill="#fff"/><path d="M16 46l-8 8" stroke="#F4E3C8" stroke-width="9" stroke-linecap="round"/>',
  ruler: '<rect x="4" y="24" width="56" height="18" rx="4" fill="#FFD56B"/><path d="M12 24v9M20 24v6M28 24v9M36 24v6M44 24v9M52 24v6" stroke="#8C6040" stroke-width="3"/>',
  clock: '<circle cx="32" cy="32" r="25" fill="#fff" stroke="#4A7FB5" stroke-width="6"/><path d="M32 18v14l11 8" fill="none" stroke="#1F2A44" stroke-width="5" stroke-linecap="round"/>',
  sound: '<path d="M8 24h12l16-14v44L20 40H8z" fill="#5BBE8A"/><path d="M44 22q8 10 0 20M52 14q14 18 0 36" fill="none" stroke="#2E7F5A" stroke-width="4" stroke-linecap="round"/>',
  compass: '<circle cx="32" cy="32" r="26" fill="#fff" stroke="#8C6040" stroke-width="4"/><path d="M32 8l9 24H23z" fill="#E8503F"/><path d="M32 56l-9-24h18z" fill="#B9BFD0"/>',
  roof: '<path d="M4 44q14-4 28-28q14 24 28 28z" fill="#F2B134"/><path d="M32 6v10" stroke="#8C6040" stroke-width="5"/>',
  window: '<rect x="12" y="12" width="40" height="40" rx="5" fill="#E0705C"/><rect x="22" y="22" width="20" height="30" fill="#7C2A1E"/>',
  base: '<path d="M22 12v40M12 26l-6 22M52 26l6 22" fill="none" stroke="#C9A06A" stroke-width="8" stroke-linecap="round"/><path d="M6 56h52" stroke="#8C6040" stroke-width="5"/>',
  fire: '<path d="M32 4q22 22 16 40q-4 16-18 16T14 44q-2-12 8-22q0 10 8 10q8-10 2-28z" fill="#F2762E"/><path d="M32 34q10 10 6 18q-6 8-12 0q-3-8 6-18z" fill="#FFD56B"/>',
  elder: '<circle cx="28" cy="18" r="11" fill="#F5C09A"/><path d="M20 22q8 18 16 0" fill="#fff"/><path d="M14 58q0-24 14-24t14 24z" fill="#8C7090"/><path d="M48 28q8 0 6 8v22" fill="none" stroke="#8C6040" stroke-width="4" stroke-linecap="round"/>',
  shell: '<path d="M32 8q24 6 24 28q0 16-24 20Q8 52 8 36Q8 14 32 8z" fill="#7FA86A"/><path d="M32 8v48M12 28h40M14 44h36" stroke="#4A6B3A" stroke-width="3"/>',
  bird: '<ellipse cx="30" cy="36" rx="20" ry="15" fill="#7BC6E8"/><circle cx="45" cy="22" r="10" fill="#7BC6E8"/><path d="M54 20l9 4-9 4z" fill="#F2A65A"/><circle cx="47" cy="20" r="2.500" fill="#1F2A44"/><path d="M24 50v9M36 50v9" stroke="#F2A65A" stroke-width="4"/>',
  calyx: '<path d="M32 62V42" stroke="#4E9E5E" stroke-width="5" stroke-linecap="round"/><path d="M12 18q4 24 20 24t20-24q-10 6-12 12q-2-12-8-18q-6 6-8 18q-2-6-12-12z" fill="#5BBE8A"/><circle cx="32" cy="8" r="6" fill="#F08FA8"/>',
  stop: '<path d="M21 6h22l15 15v22L43 58H21L6 43V21z" fill="#E8604F"/><rect x="18" y="28" width="28" height="8" rx="3" fill="#fff"/>',
  armor: '<path d="M16 10l10 6h12l10-6 10 12-8 8v26H14V30l-8-8z" fill="#8FA0B8"/><path d="M20 32h24M20 40h24M20 48h24M32 22v34" stroke="#fff" stroke-width="3"/>',
  duck: '<ellipse cx="32" cy="40" rx="24" ry="14" fill="#C8602F"/><path d="M44 34q0-24 10-24t2 14" fill="#C8602F"/><path d="M58 14l6 3-6 4z" fill="#F2A65A"/><path d="M6 56h52" stroke="#B9A98F" stroke-width="6" stroke-linecap="round"/><path d="M20 38q12 8 24 0" fill="none" stroke="#F29A5A" stroke-width="3"/>'
};
/* hình cho cách nhớ (bổ sung từ bài 2) */
Object.assign(ICO, {
  split: '<path d="M28 10Q24 38 8 52M36 10q4 28 20 42" fill="none" stroke="#E8604F" stroke-width="8" stroke-linecap="round"/>',
  cross: '<path d="M12 12l40 40M52 12L12 52" stroke="#4A7FB5" stroke-width="10" stroke-linecap="round"/><circle cx="32" cy="32" r="7" fill="#FFD56B"/>',
  car: '<path d="M6 40v-8l10-2 8-12h20l10 12 6 2v8z" fill="#E8604F"/><path d="M24 22h9v9H18zM37 22h6l7 9H37z" fill="#DFF3FF"/><circle cx="18" cy="44" r="8" fill="#33384A"/><circle cx="46" cy="44" r="8" fill="#33384A"/><circle cx="18" cy="44" r="3" fill="#ccc"/><circle cx="46" cy="44" r="3" fill="#ccc"/>',
  dawn: '<path d="M14 40a18 18 0 0 1 36 0z" fill="#FFB62E"/><path d="M6 44h52M14 54h36" stroke="#8C6040" stroke-width="5" stroke-linecap="round"/><path d="M32 6v9M10 18l7 6M54 18l-7 6" stroke="#FFB62E" stroke-width="5" stroke-linecap="round"/>',
  turn: '<path d="M14 50V30q0-14 14-14h14" fill="none" stroke="#9C86D8" stroke-width="9" stroke-linecap="round"/><path d="M38 4l18 12-18 13z" fill="#9C86D8"/>',
  walk: '<circle cx="36" cy="12" r="8" fill="#F5C09A"/><path d="M34 22l-6 18 10 8v12M28 40L16 56M32 28l-14 8M34 28l14 8" fill="none" stroke="#4A7FB5" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>',
  mountain: '<path d="M4 54L24 18l12 20 8-12 16 28z" fill="#6FAE7A"/><path d="M24 18l6 11-6-3-6 3z" fill="#fff"/><circle cx="50" cy="13" r="7" fill="#FFB62E"/>',
  nail: '<rect x="16" y="10" width="32" height="9" rx="3" fill="#8FA0B8"/><path d="M28 19h8v28l-4 11-4-11z" fill="#6B7B93"/>',
  hammer: '<path d="M30 28L10 54" stroke="#B07A4A" stroke-width="9" stroke-linecap="round"/><path d="M22 14l14-9 20 22-13 11z" fill="#6B7B93"/>',
  back: '<path d="M18 22h24q14 0 14 14t-14 14H24" fill="none" stroke="#2E9E8F" stroke-width="9" stroke-linecap="round"/><path d="M24 8L6 22l18 14z" fill="#2E9E8F"/>',
  foot: '<path d="M24 20q16-4 16 14t-4 22q-6 8-12 0t-6-20q-2-14 6-16z" fill="#F5C09A"/><g fill="#F5C09A"><circle cx="20" cy="11" r="6"/><circle cx="32" cy="8" r="5"/><circle cx="42" cy="12" r="4.500"/><circle cx="49" cy="19" r="4"/></g>',
  mouth: '<path d="M8 28q24-22 48 0q-6 28-24 28T8 28z" fill="#C8452F"/><path d="M14 29q18 8 36 0l-3-4q-15 6-30 0z" fill="#fff"/><ellipse cx="32" cy="46" rx="12" ry="6" fill="#F0808F"/>',
  scorpion: '<ellipse cx="30" cy="40" rx="14" ry="10" fill="#C8602F"/><path d="M42 40q18 0 14-18q-2-10-12-8l4 6q6 0 4 6t-12 4" fill="#C8602F"/><path d="M18 34Q6 30 8 18l8 6M18 46Q6 50 8 60l8-6" fill="none" stroke="#C8602F" stroke-width="5" stroke-linecap="round"/><path d="M22 50l-4 8M32 50v9M42 48l6 8" stroke="#C8602F" stroke-width="3"/>',
  coins: '<g fill="#F2B134" stroke="#B97D12" stroke-width="2.500"><ellipse cx="22" cy="48" rx="16" ry="7"/><ellipse cx="22" cy="40" rx="16" ry="7"/><ellipse cx="42" cy="34" rx="16" ry="7"/><ellipse cx="42" cy="26" rx="16" ry="7"/><ellipse cx="42" cy="18" rx="16" ry="7"/></g>',
  moon: '<path d="M40 6a26 26 0 1 0 18 40A22 22 0 0 1 40 6z" fill="#F7C948"/><circle cx="48" cy="16" r="3" fill="#F7C948"/>',
  nametag: '<rect x="8" y="16" width="48" height="36" rx="7" fill="#fff" stroke="#4A7FB5" stroke-width="5"/><rect x="26" y="8" width="12" height="12" rx="3" fill="#4A7FB5"/><circle cx="22" cy="34" r="7" fill="#F5C09A"/><path d="M34 30h14M34 40h14" stroke="#9AA0B8" stroke-width="4" stroke-linecap="round"/>',
  net: '<path d="M10 12h44v40H10zM21 12v40M32 12v40M43 12v40M10 22h44M10 32h44M10 42h44" fill="none" stroke="#2E9E8F" stroke-width="3.500"/><path d="M10 6v52M54 6v52" stroke="#8C6040" stroke-width="5" stroke-linecap="round"/>',
  out: '<path d="M10 10h30v44H10z" fill="none" stroke="#8C6040" stroke-width="6"/><path d="M26 32h24" stroke="#E8604F" stroke-width="8" stroke-linecap="round"/><path d="M46 18l16 14-16 14z" fill="#E8604F"/>',
  crack: '<ellipse cx="32" cy="32" rx="26" ry="22" fill="#D9C39A"/><path d="M30 12l-4 18 8 8-6 16M34 38l14-6" fill="none" stroke="#7C4A2E" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
  fence: '<rect x="8" y="8" width="48" height="48" rx="8" fill="none" stroke="#8C6040" stroke-width="8"/>',
  gem: '<path d="M14 24l10-12h16l10 12-18 30z" fill="#5BBE8A"/><path d="M14 24h36M24 12l8 42 8-42" fill="none" stroke="#fff" stroke-width="2.500"/>',
  door: '<rect x="8" y="10" width="22" height="46" fill="#B07A4A"/><rect x="34" y="10" width="22" height="46" fill="#B07A4A"/><circle cx="25" cy="34" r="3" fill="#FFD56B"/><circle cx="39" cy="34" r="3" fill="#FFD56B"/><path d="M4 9h56" stroke="#8C4A2E" stroke-width="6" stroke-linecap="round"/>',
  house: '<path d="M6 30L32 8l26 22z" fill="#E8604F"/><rect x="13" y="30" width="38" height="26" fill="#FFE0B0"/><rect x="27" y="38" width="11" height="18" fill="#8C6040"/><rect x="17" y="36" width="8" height="8" fill="#7BC6E8"/>',
  stick: '<path d="M12 52L50 12" stroke="#B07A4A" stroke-width="7" stroke-linecap="round"/><path d="M12 24q14-4 16 10l12 12" fill="none" stroke="#F5C09A" stroke-width="10" stroke-linecap="round"/>',
  book: '<path d="M32 16Q20 8 6 12v38q14-4 26 4q12-8 26-4V12q-14-4-26 4z" fill="#fff" stroke="#4A7FB5" stroke-width="4" stroke-linejoin="round"/><path d="M32 16v38M13 23h12M13 33h12M39 23h12M39 33h12" stroke="#9AA0B8" stroke-width="3"/>',
  arrive: '<path d="M32 6v30" stroke="#E8604F" stroke-width="8" stroke-linecap="round"/><path d="M18 28h28L32 46z" fill="#E8604F"/><path d="M10 54h44" stroke="#8C6040" stroke-width="7" stroke-linecap="round"/>',
  ticket: '<path d="M6 18h52v10a6 6 0 0 0 0 12v10H6V40a6 6 0 0 0 0-12z" fill="#F2B134"/><path d="M40 20v28" stroke="#fff" stroke-width="3" stroke-dasharray="4 4"/><path d="M22 26l3 6 6 1-4 4 1 6-6-3-6 3 1-6-4-4 6-1z" fill="#fff"/>',
  knife: '<path d="M46 6q10 22-8 36l-10-8z" fill="#C5CEDB" stroke="#8FA0B8" stroke-width="3"/><path d="M28 36L12 54" stroke="#8C6040" stroke-width="9" stroke-linecap="round"/>',
  bridge: '<path d="M4 30q28-24 56 0v10H4z" fill="#C9825C"/><path d="M14 40v-4q8-12 16 0v4M34 40v-4q8-12 16 0v4" fill="#7BC6E8"/><path d="M4 50q7-7 14 0t14 0t14 0t14 0" fill="none" stroke="#4AA8D8" stroke-width="5"/>',
  wheat: '<path d="M32 60V20" stroke="#B9872E" stroke-width="5" stroke-linecap="round"/><g fill="#F2B134"><ellipse cx="32" cy="12" rx="6" ry="10"/><ellipse cx="21" cy="24" rx="5" ry="10" transform="rotate(-35 21 24)"/><ellipse cx="43" cy="24" rx="5" ry="10" transform="rotate(35 43 24)"/><ellipse cx="21" cy="40" rx="5" ry="10" transform="rotate(-35 21 40)"/><ellipse cx="43" cy="40" rx="5" ry="10" transform="rotate(35 43 40)"/></g>',
  eye: '<path d="M4 32q28-30 56 0q-28 30-56 0z" fill="#fff" stroke="#5A3A2A" stroke-width="4"/><circle cx="32" cy="32" r="11" fill="#5A3A2A"/><circle cx="36" cy="28" r="3.500" fill="#fff"/>',
  ear: '<path d="M18 28q0-20 18-20t18 20q0 10-10 16-4 3-4 9t-10 6q-8 0-8-8" fill="#F5C09A" stroke="#C9825C" stroke-width="4" stroke-linecap="round"/><path d="M28 28q0-9 9-9t8 10q-8 2-8 10" fill="none" stroke="#C9825C" stroke-width="4" stroke-linecap="round"/>',
  tree: '<rect x="28" y="34" width="8" height="24" rx="3" fill="#8C6040"/><circle cx="32" cy="24" r="20" fill="#5BAE6A"/><circle cx="24" cy="18" r="9" fill="#7FCB84"/>',
  grass: '<path d="M10 56q2-22-4-34q14 8 14 34M26 56q0-34 8-46q8 18 0 46M44 56q0-26 14-34q-6 14-4 34" fill="#5BBE8A"/><path d="M4 56h56" stroke="#8C6040" stroke-width="5" stroke-linecap="round"/>',
  rain: '<path d="M18 34a12 12 0 0 1 1-23q10-12 24-2q15-1 14 13t-14 12z" fill="#B9C9E0"/><path d="M20 42l-4 12M34 42l-4 14M48 42l-4 12" stroke="#4AA8D8" stroke-width="5" stroke-linecap="round"/>',
  earth: '<path d="M6 52q26-30 52 0z" fill="#C9965C"/><path d="M32 12v30M20 26h24" stroke="#8C6040" stroke-width="6" stroke-linecap="round"/><path d="M4 54h56" stroke="#8C6040" stroke-width="5" stroke-linecap="round"/>',
  food: '<path d="M8 34h48q-4 22-24 22T8 34z" fill="#E8604F"/><path d="M12 34q4-16 20-16t20 16z" fill="#fff"/><path d="M40 6L28 28M52 10L38 28" stroke="#8C6040" stroke-width="4" stroke-linecap="round"/>',
  metal: '<path d="M14 44l8-22h20l8 22z" fill="#F2B134"/><path d="M22 22l10-8 10 8M20 44h24" fill="none" stroke="#B97D12" stroke-width="4"/><rect x="10" y="44" width="44" height="12" rx="3" fill="#E0A030"/>',
  power: '<path d="M12 40q-2-20 12-24l6 10q-8 4-6 10l10-2q12-18 24-4q8 14-8 22q-20 10-38-12z" fill="#F5C09A" stroke="#C9825C" stroke-width="3"/>',
  cup: '<path d="M14 14h30v34q0 8-8 8H22q-8 0-8-8z" fill="#7BC6E8"/><path d="M44 22h6q8 0 8 9t-8 9h-6" fill="none" stroke="#7BC6E8" stroke-width="6"/><path d="M22 8v-4M32 8v-4" stroke="#9AA0B8" stroke-width="4" stroke-linecap="round"/>',
  music: '<path d="M24 46V12l28-6v34" fill="none" stroke="#9C86D8" stroke-width="6"/><ellipse cx="16" cy="48" rx="10" ry="8" fill="#9C86D8"/><ellipse cx="44" cy="42" rx="10" ry="8" fill="#9C86D8"/>',
  ball: '<circle cx="32" cy="32" r="25" fill="#F28C3C"/><path d="M7 32h50M32 7v50M14 14q16 18 0 36M50 14q-16 18 0 36" fill="none" stroke="#8C4A20" stroke-width="3"/>',
  page: '<circle cx="32" cy="24" r="17" fill="#F5C09A"/><path d="M20 20q4-14 16-12t10 10q-16-2-26 2z" fill="#4A3030"/><circle cx="26" cy="26" r="2.500" fill="#3A2A2A"/><circle cx="38" cy="26" r="2.500" fill="#3A2A2A"/><path d="M26 42v8l-10 10h32L38 50v-8" fill="#7BC6E8"/>',
  horse: '<path d="M14 56V36q0-12 14-14l6-14 4 10 16 14-4 8-12-4v20h-8V44H22v12z" fill="#B07A4A"/><path d="M34 8q-14 6-14 20" fill="none" stroke="#5A3A2A" stroke-width="5" stroke-linecap="round"/><circle cx="42" cy="24" r="2.500" fill="#1F2A44"/>',
  fish: '<path d="M6 18l14 14-14 14zM16 32q16-24 36-8l8 8-8 8q-20 16-36-8z" fill="#F2A65A"/><circle cx="47" cy="29" r="3" fill="#1F2A44"/>',
  nose: '<path d="M26 8q0 22-12 34q-2 10 10 10q4 6 8 6t8-6q12 0 10-10Q38 30 38 8" fill="#F5C09A" stroke="#C9825C" stroke-width="3.500"/><ellipse cx="25" cy="46" rx="3.500" ry="2.500" fill="#8C4A2E"/><ellipse cx="39" cy="46" rx="3.500" ry="2.500" fill="#8C4A2E"/>',
  one: '<path d="M10 32h44" stroke="#E8604F" stroke-width="11" stroke-linecap="round"/>',
  ten: '<path d="M32 8v48M10 28h44" stroke="#4A7FB5" stroke-width="9" stroke-linecap="round"/>',
  elephant: '<ellipse cx="36" cy="30" rx="22" ry="17" fill="#9AA9C0"/><circle cx="17" cy="26" r="13" fill="#9AA9C0"/><path d="M8 30q-6 18 6 26" fill="none" stroke="#9AA9C0" stroke-width="7" stroke-linecap="round"/><path d="M26 42v15M40 44v13M52 40v15" stroke="#9AA9C0" stroke-width="8" stroke-linecap="round"/><circle cx="14" cy="22" r="2.500" fill="#1F2A44"/><path d="M22 16q12 6 4 22" fill="none" stroke="#7B8AA5" stroke-width="3"/>',
  calendar: '<rect x="8" y="12" width="48" height="44" rx="6" fill="#fff" stroke="#E8604F" stroke-width="4"/><path d="M8 24h48" stroke="#E8604F" stroke-width="8"/><path d="M20 7v10M44 7v10" stroke="#8C4A2E" stroke-width="5" stroke-linecap="round"/><g fill="#9AA0B8"><circle cx="19" cy="37" r="3.500"/><circle cx="32" cy="37" r="3.500"/><circle cx="45" cy="37" r="3.500"/><circle cx="19" cy="48" r="3.500"/><circle cx="32" cy="48" r="3.500"/><circle cx="45" cy="48" r="3.500"/></g>',
  clothes: '<path d="M20 8l-16 12 8 12 8-5v31h24V27l8 5 8-12L44 8q-3 8-12 8T20 8z" fill="#E8708F"/>',
  rice: '<g fill="#fff" stroke="#C9A06A" stroke-width="3"><ellipse cx="24" cy="24" rx="8" ry="14" transform="rotate(-30 24 24)"/><ellipse cx="42" cy="28" rx="8" ry="14" transform="rotate(28 42 28)"/><ellipse cx="30" cy="46" rx="14" ry="8"/></g>',
  face: '<circle cx="32" cy="32" r="25" fill="#F5C09A"/><circle cx="23" cy="28" r="3.500" fill="#5A3A2A"/><circle cx="41" cy="28" r="3.500" fill="#5A3A2A"/><path d="M15 19l13 5M49 19l-13 5" stroke="#5A3A2A" stroke-width="3.500" stroke-linecap="round"/><path d="M22 45q10-8 20 0" fill="none" stroke="#C8452F" stroke-width="4" stroke-linecap="round"/><g fill="#F0808F" opacity=".7"><circle cx="16" cy="38" r="5"/><circle cx="48" cy="38" r="5"/></g>',
  axe: '<path d="M42 14L14 56" stroke="#8C6040" stroke-width="7" stroke-linecap="round"/><path d="M30 8q20-4 28 14q-4 14-16 14L26 18z" fill="#8FA0B8"/>',
  smoke: '<path d="M14 58q0-14 10-14t8-12q-10 0-8-12t14-10" fill="none" stroke="#8F8F9A" stroke-width="8" stroke-linecap="round"/><path d="M36 58q14-4 8-16t8-16" fill="none" stroke="#4A4A55" stroke-width="7" stroke-linecap="round"/>',
  brush: '<path d="M46 6L24 38" stroke="#B07A4A" stroke-width="8" stroke-linecap="round"/><path d="M26 36q4 14-16 22q4-8 2-14t8-12z" fill="#2A2430"/><path d="M30 56h28" stroke="#9AA0B8" stroke-width="4" stroke-linecap="round"/>',
  palette: '<path d="M32 6C10 6 4 26 8 40s20 20 28 14q-6-14 8-12t14-8C62 18 48 6 32 6z" fill="#F4D9A8"/><circle cx="20" cy="22" r="5.500" fill="#E8503F"/><circle cx="36" cy="16" r="5.500" fill="#3E9A6B"/><circle cx="49" cy="26" r="5.500" fill="#4A7FB5"/><circle cx="17" cy="37" r="5.500" fill="#F2B134"/>',
  mat: '<rect x="6" y="40" width="52" height="14" rx="5" fill="#D9A56A"/><circle cx="16" cy="30" r="9" fill="#F5C09A"/><path d="M26 40q4-16 26-8v8z" fill="#4A7FB5"/>',
  sheep: '<path d="M16 20q-10-2-8-10q8-4 12 6M48 20q10-2 8-10q-8-4-12 6" fill="none" stroke="#8C6040" stroke-width="5" stroke-linecap="round"/><ellipse cx="32" cy="36" rx="20" ry="22" fill="#F4EBDD"/><ellipse cx="32" cy="42" rx="11" ry="13" fill="#E9C9A8"/><circle cx="27" cy="37" r="2.500" fill="#2A1A10"/><circle cx="37" cy="37" r="2.500" fill="#2A1A10"/><path d="M29 48q3 3 6 0" fill="none" stroke="#2A1A10" stroke-width="2"/>',
  dog: '<circle cx="32" cy="34" r="20" fill="#D9A56A"/><path d="M14 20L6 40q10 4 14-8zM50 20l8 20q-10 4-14-8z" fill="#8C6040"/><circle cx="25" cy="31" r="3" fill="#2A1A10"/><circle cx="39" cy="31" r="3" fill="#2A1A10"/><ellipse cx="32" cy="42" rx="6" ry="4.500" fill="#2A1A10"/>'
});
const ico = (n, s = 76) => `<svg viewBox="0 0 64 64" width="${s}" height="${s}">${ICO[n] || ICO.star}</svg>`;
function memoArt(c, h) {
  const parts = h.parts.length ? h.parts : [c];
  const one = (p) => p.img ? `<img class="cut" src="${p.img}" alt="">` : typeof p === "string" ? `<b class="zh">${p}</b>` : `<svg viewBox="${p.box.join(" ")}" class="cut"><svg x="${p.box[0]}" y="${p.box[1]}" width="${p.box[2]}" height="${p.box[3]}" viewBox="${p.box.join(" ")}"><text x="50" y="88" font-size="100" text-anchor="middle">${p.c}</text></svg></svg>`;
  const s = parts.length > 3 ? 54 : 70;
  return `<div class="art2"><div class="eq n${parts.length}">${parts.map((p, i) => `<span class="${C(i)}">${ico(h.icons[i], s)}${one(p)}</span>`).join('<i>+</i>')}</div>
    <div class="down"></div><div class="res c4">${ico(h.res, 110)}<span><b class="zh">${c}</b><small>${h.short}</small></span></div></div>`;
}

/* ---------- các loại slide ---------- */
const R = {
  cover(s) {
    $("#slide").innerHTML = `<div class="cover2h"><img src="${img("coverbg.jpg")}" alt=""><div class="plaque"><span class="zh no">${L.coverZh}</span><h2 class="zh">${L.title}</h2><p class="py">${L.titlePy}</p><p>${L.titleVi}</p></div>
      <button class="btn solid">${I("ticket", 34)} Bắt đầu tham quan</button></div>`;
    $("#slide .btn").onclick = () => go(cur + 1);
  },

  ticket(s) {
    const b = frame(s, "ticket", "Soát vé", "Bấm “Đóng dấu” để vào cổng");
    b.innerHTML = `<div class="ticket"><div class="main">
      <div class="row"><img src="${img("logo.png")}" style="height:50px" alt=""><span class="py" style="margin-left:auto;font-size:19px">${L.metro.name} · 门票 · HSK 2</span></div>
      <div><div class="zh" style="font-size:56px;line-height:1.2">第${L.no}课 · ${L.title}</div><div class="py" style="font-size:22px">${L.titlePy} — ${L.titleVi}</div></div>
      ${L.goals.map((g, i) => `<div class="goal ${C(i)}"><b>${i + 1}</b>${g}</div>`).join("")}
      <div class="net">${netRow()}</div>
    </div><div class="stub">
      ${gau("ok", "mascot", "height:190px")}
      <div style="text-align:center;font-size:20px"><b>HÀNH KHÁCH</b><br><span style="font-size:31px;font-weight:900">Cả lớp mình</span><br>${L.metro.name} · ${L.metro.stations.length} điểm</div>
      <button class="btn solid" id="stampBtn">${I("check", 28)} Đóng dấu</button></div></div>`;
    $("#stampBtn", b).onclick = (e) => {
      const btn = e.currentTarget; sfx("door");
      $(".stub", b).appendChild(el(`<div class="stamp">出发</div>`));
      star("ticket", btn); btn.innerHTML = `Vào cổng ${I("right", 20)}`; btn.onclick = () => go(cur + 1);
    };
  },

  match(s) {
    const b = frame(s, "suitcase", "Khởi động", "Chọn một lời ở bên phải → bấm vào tranh đúng");
    b.innerHTML = `<div class="matchwrap"><div class="pics">${s.pics.map(([f, k], i) => `<button class="lightbox ${C(i)}" data-k="${k}"><span class="scr"><img src="${img(f)}" alt="Tranh ${i + 1}"></span><span class="cap zh">${i + 1}</span></button>`).join("")}</div>
      <div class="side">${s.opts.map((k, i) => `<button class="opt ${C(i + 2)}" data-k="${k}"><span class="k">${"ABCDEF"[i]}</span><span><span class="zh">${W[k].h}</span><small>${W[k].p}</small></span></button>`).join("")}<button class="btn" id="ans">${I("eye", 26)} Xem đáp án</button></div></div>`;
    let sel = null, n = 0;
    const solve = (p) => {
      const o = $(`.opt[data-k="${p.dataset.k}"]`, b);
      o.classList.add("used"); o.classList.remove("sel"); p.classList.add("ok");
      $(".cap", p).textContent = `${$(".k", o).textContent[0]} · ${W[p.dataset.k].h}`; n++;
    };
    $$(".opt", b).forEach(o => o.onclick = () => { $$(".opt", b).forEach(x => x.classList.remove("sel")); o.classList.add("sel"); sel = o.dataset.k; sayIfAny(W[sel].h); });
    $$(".lightbox", b).forEach(p => p.onclick = () => {
      if (p.classList.contains("ok") || !sel) return;
      if (p.dataset.k === sel) { solve(p); sfx("ok"); react(true); sel = null; if (n === s.pics.length) star(s.key, p); } else wrong(p);
    });
    $("#ans", b).onclick = () => $$(".lightbox:not(.ok)", b).forEach(solve);
  },

  cast(s) {
    const b = frame(s, "heart", "Làm quen", "Những người bạn cùng đi dạo Bắc Kinh");
    b.innerHTML = `<div class="cast">${s.who.map((k, i) => { const p = L.people[k]; return `<div class="pass ${C(i)}"><img src="${img(p.img)}" alt=""><span class="zh">${p.h}</span><span class="py">${p.p}</span><p>${p.v}</p></div>`; }).join("")}</div>`;
  },

  section(s) {
    const sec = L.lines[s.line], box = $("#slide");
    const order = ["l2", "l1", "l10", "l8", "end"].indexOf(s.line);
    const next = L.slides[cur + 1];
    box.innerHTML = `<div class="transfer gate" style="--next:${sec.color}">
      <img class="land" src="../shared/img/${["land", "temple", "lake"][Math.max(0, order) % 3]}.jpg" alt="">
      <svg class="arrive" width="760" height="330" viewBox="0 0 760 330">
        <path d="M30 120Q120 100 170 40Q380 10 590 40Q640 100 730 120Q640 118 610 132H150Q120 118 30 120Z" fill="#F2B134"/>
        <path d="M170 42Q380 14 590 42" fill="none" stroke="#C98A12" stroke-width="10" stroke-linecap="round"/>
        <rect x="150" y="132" width="460" height="26" fill="#2E7F74"/><rect x="150" y="158" width="460" height="172" fill="#D2543C"/>
        <path d="M330 330V250Q330 200 380 200T430 250V330Z" fill="#7C2A1E"/><path d="M190 330V268Q190 236 220 236T250 268V330ZM510 330V268Q510 236 540 236T570 268V330Z" fill="#7C2A1E"/>
        <g fill="#FFE08A">${[200, 250, 300, 360, 400, 450, 500, 550].map(x => `<circle cx="${x}" cy="145" r="5"/>`).join("")}</g>
        <rect x="300" y="60" width="160" height="58" rx="8" fill="#23406E" stroke="#FFE08A" stroke-width="5"/>
        <text x="380" y="101" text-anchor="middle" font-size="34" font-family="KaiW,serif" fill="#FFE08A">${s.st}</text>
      </svg>
      <div class="sign"><span class="badge">${sec.no}</span><span><span class="zh">${sec.zh}</span><small>${s.py} · ${sec.part}</small></span></div>
      ${gau(["vaytay", "reo", "mungro", "hoho", "votay"][Math.max(0, order)])}
      <button class="btn">Đi tiếp ${I("right", 20)}</button></div>`;
    $(".transfer .btn", box).onclick = () => go(cur + 1);
    setTimeout(() => sfx("door"), 600);
  },

  words(s) {
    const b = frame(s, "suitcase", "Hành trang", "Quẹt thẻ (bấm) để lật xem nghĩa");
    b.innerHTML = `<div class="row">${s.full ? `<button class="btn solid" id="all">${I("play", 18)} Nghe cả bảng từ</button>` : `<button class="btn" id="all" hidden></button>`}<button class="btn" id="open">Lật hết</button><button class="btn" id="close">Úp hết</button><button class="btn" id="hidepy">Che pinyin</button></div>
      <div class="rack ${s.words.length > 7 ? "many" : ""}">${s.words.map((k, i) => { const w = W[k]; return `<div class="tcard"><div class="flip" tabindex="0" role="button" aria-label="Lật thẻ ${w.h}">
        <div class="face fr ${C(i)}"><span class="zh">${w.h}</span><span class="py">${w.p}</span></div>
        <div class="face bk ${C(i + 3)}"><img src="${img(w.img)}" alt=""><b>${w.short || w.v}</b></div></div>${spk(w.h)}</div>`; }).join("")}</div>${gau("quyettam", "corner l")}${gau("cuoivay", "corner r")}`;
    const seen = new Set();
    $$(".tcard", b).forEach((card, i) => {
      const f = $(".flip", card);
      const flip = () => { f.classList.toggle("flipped"); sfx("flip"); seen.add(i); sayIfAny(W[s.words[i]].h, card); if (seen.size === s.words.length) star("words" + cur, card); };
      f.onclick = flip;
      f.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); } };
    });
    $("#open", b).onclick = () => $$(".flip", b).forEach(f => f.classList.add("flipped"));
    $("#close", b).onclick = () => $$(".flip", b).forEach(f => f.classList.remove("flipped"));
    $("#hidepy", b).onclick = (e) => { $(".rack", b).classList.toggle("nopy"); e.currentTarget.classList.toggle("on"); };
    $("#all", b).onclick = () => play(s.full);
  },

  word(s) {
    const w = W[s.word];
    const b = frame(s, "suitcase", "Từ mới", clip(w.h) ? "Bấm loa để nghe đọc mẫu" : "");
    const ci = Object.keys(W).indexOf(s.word);
    b.innerHTML = `<div class="wordpage"><div class="main card ${C(ci)}"><div class="py">${w.p}</div><div class="zh">${w.h}</div><div class="vi ${w.v.length > 30 ? "long" : ""}">${w.v}</div>${spk(w.h)}</div>
      <div class="side2"><div class="photo">${[w.img, w.img2, w.img3].filter(Boolean).map(f => `<img src="${img(f)}" alt="">`).join("")}</div>
      <div class="phr">${(w.phrases || []).map((p, i) => `<span class="zh ${C(ci + i + 2)}">${p}${spk(p)}</span>`).join("")}</div></div></div>`;
    const sp = $(".main .spk", b);
    if (sp) sp.addEventListener("click", () => star("word_" + s.word, sp));
  },

  connect(s) {
    const b = frame(s, "link", "Ôn tập", "Bấm một chữ → pinyin của nó → nghĩa của nó");
    const orders = [derange(s.rows.length), derange(s.rows.length), derange(s.rows.length)];
    b.innerHTML = `<div class="connect"><svg width="100%" height="100%"></svg>${[0, 1, 2].map(col => `<div class="col" style="left:${["20px", "calc(50% - 165px)", "calc(100% - 350px)"][col]}">${orders[col].map((r, i) => `<button class="${col === 0 ? "zh " : ""}${C(col * 2 + i)}" data-col="${col}" data-r="${r}">${s.rows[r][col]}</button>`).join("")}</div>`).join("")}</div>`;
    const svg = $("svg", b);
    let chain = [], done = 0;
    const clear = () => { chain.forEach(x => x.classList.remove("sel")); chain = []; };
    $$(".connect button", b).forEach(x => x.onclick = () => {
      if (x.classList.contains("ok")) return;
      const col = +x.dataset.col;
      if (col === 0) { clear(); chain = [x]; x.classList.add("sel"); sayIfAny(s.rows[x.dataset.r][0]); return; }
      if (col !== chain.length || x.dataset.r !== chain[0].dataset.r) { wrong(x); return; }
      chain.push(x); x.classList.add("sel"); sfx(chain.length === 3 ? "ok" : "tap"); if (chain.length === 3) react(true);
      drawLine(svg, chain[col - 1], x, false, LINEC[done % 4]);
      if (chain.length === 3) { chain.forEach(y => { y.classList.remove("sel"); y.classList.add("ok"); }); chain = []; if (++done === s.rows.length) star(s.key, x); }
    });
    /* nếu bỏ dở một chuỗi thì xoá đường đang nối */
    b.addEventListener("click", (e) => { const t = e.target.closest('button[data-col="0"]'); if (t) { const keep = done * 2; $$("path", svg).slice(keep).forEach(p => p.remove()); } }, true);
  },

  video(s) {
    const t = L.texts[s.text];
    const b = frame(s, "eye", "Xem phim", "Xem lần 1 không nhìn chữ, lần 2 nhại theo");
    b.innerHTML = `<div class="videobox"><video src="media/v/${t.video}" controls playsinline preload="metadata"></video>
      <div class="tasks"><div class="card c4"><span class="zh" style="font-size:22px">${t.scene}</span><br>${t.sceneVi}</div>${t.ask ? t.ask.map(([q, a], i) => `<div class="card ${C(i + 3)}"><span class="zh" style="font-size:23px">${q}</span><br><span class="zh blur" style="font-size:23px">${a}</span></div>`).join("") : `<div class="card c3"><b>Lần 1:</b> Ai đang nói với ai?</div><div class="card c0"><b>Lần 2:</b> Nghe được lời nào?</div><div class="card c1"><b>Lần 3:</b> Nhại theo từng câu.</div>`}
      <button class="btn solid" id="vp">${I("play", 18)} Phát video</button></div></div>`;
    const v = $("video", b);
    $("#vp", b).onclick = () => { v.currentTime = 0; v.play(); };
    v.onplay = () => stopAudio();
    v.onended = () => star("video" + s.text, v);
  },

  dialog(s) {
    const t = L.texts[s.text];
    const b = frame(s, "chat", "Câu chuyện", "Bấm vào bong bóng để nghe từng câu");
    const side = (who) => who === t.lines[0].who ? "" : "r";
    const speakers = [...new Set(t.lines.map(l => l.who))];
    const tone = Object.fromEntries(speakers.map((w, i) => [w, ["c0", "c4", "c3"][i % 3]]));
    b.innerHTML = `<div class="dlg"><div class="left"><img src="${img(t.img)}" alt="Cảnh bài khoá ${t.no}"><div class="card c2" style="padding:10px 18px"><span class="zh" style="font-size:21px">${t.scene}</span><br>${t.sceneVi}</div>
      <div class="row"><button class="btn solid" id="all">${I("play", 18)} Nghe bài khoá</button><button class="btn" id="slow">Đọc chậm</button><button class="btn on" id="tpy">Pinyin</button><button class="btn on" id="tvi">Nghĩa</button></div>
      <div class="row"><b>Đóng vai (che lời):</b>${speakers.map(w => `<button class="btn mask" data-w="${w}">${L.people[w].h}</button>`).join("")}</div></div>
      <div class="chat ${t.lines.length > 4 ? "many" : ""}">${t.lines.map((l, i) => `<div class="msg ${side(l.who)}"><div class="av"><img src="${img(L.people[l.who].img)}" alt=""><div class="zh">${L.people[l.who].h}</div></div>
        <div class="bubble ${tone[l.who]}" tabindex="0" data-w="${l.who}"><span class="zh">${l.h}</span><span class="py t">${l.p}</span><span class="vi t">${l.v}</span></div></div>`).join("")}</div></div>`;
    const bubbles = $$(".bubble", b), heard = new Set();
    let run = 0;
    bubbles.forEach((x, i) => {
      x.onclick = () => { run++; x.classList.remove("masked"); play(lineClip(t.lines[i]), x); heard.add(i); if (heard.size === bubbles.length) star("dlg" + s.text, x); };
      x.onkeydown = (e) => { if (e.key === "Enter") x.click(); };
    });
    const playAll = async (rate) => {
      const me = ++run;
      for (let i = 0; i < bubbles.length; i++) {
        if (me !== run || !bubbles[i].isConnected) return;
        await play(lineClip(t.lines[i]), bubbles[i], rate);
        await new Promise(r => setTimeout(r, 450));
      }
      if (me === run) star("dlg" + s.text, bubbles[bubbles.length - 1]);
    };
    cleanup = () => run++;
    $("#all", b).onclick = () => playAll(1);
    $("#slow", b).onclick = () => playAll(.75);
    $("#tpy", b).onclick = (e) => { e.currentTarget.classList.toggle("on"); $(".chat", b).classList.toggle("hide-py"); };
    $("#tvi", b).onclick = (e) => { e.currentTarget.classList.toggle("on"); $(".chat", b).classList.toggle("hide-vi"); };
    $$(".mask", b).forEach(m => m.onclick = () => { m.classList.toggle("on"); bubbles.filter(x => x.dataset.w === m.dataset.w).forEach(x => x.classList.toggle("masked", m.classList.contains("on"))); });
  },

  tip(s) {
    const b = frame(s, "signal", "Bí kíp", "Mỗi bảng chỉ dẫn một điểm");
    b.innerHTML = `<div class="tabs">${s.points.map(p => `<button class="btn" style="font:900 20px VN;padding:9px 22px">${p.tab}</button>`).join("")}</div>
      <div class="tip"><div class="guide"><div class="card c2">${s.mascot}</div>${gau(s.key === "tip1" ? "chibang" : s.key === "tip2" ? "tim" : "doc")}</div><div class="panel"></div></div>`;
    const done = new Set();
    const show = (i) => {
      stopAudio();
      const p = s.points[i], pane = $(".panel", b), order = shuffle(p.q.opts.map((_, k) => k));
      $$(".tabs .btn", b).forEach((t, k) => t.classList.toggle("on", k === i));
      pane.innerHTML = `<h2>${p.head}</h2><div class="blocks">${p.blocks.map((x, k) => `<span class="${C(k * 2 + i)}">${x}</span>`).join("")}</div><div style="font-size:21px">${p.note}</div>
        ${p.ex.map(exLine).join("")}
        <div class="quick">Thử nhanh: ${p.q.ask}<div style="margin-top:8px">${order.map(k => `<button class="btn" data-k="${k}">${p.q.opts[k]}</button>`).join("")}</div></div>`;
      $$(".quick .btn", pane).forEach(o => o.onclick = () => {
        if (+o.dataset.k === p.q.ok) { right(o); done.add(i); if (done.size === s.points.length) star(s.key, o); } else { o.classList.add("no"); wrong(o); }
      });
    };
    $$(".tabs .btn", b).forEach((t, i) => t.onclick = () => show(i));
    show(0);
  },

  quiz(s) {
    const b = frame(s, "gate", "Thử thách", "Đọc tình huống → chọn đúng cửa ra");
    let i = 0; const got = new Set();
    const show = () => {
      stopAudio();
      const q = s.qs[i], order = shuffle(q.opts.map((_, k) => k));
      b.innerHTML = `${pager(s.qs.length, i, got)}<div class="quiz"><div class="ask ${C(i + 4)}">${gau("hoi")}<div class="say"><span class="zh">${q.ask}</span><span class="py">${q.py}</span>${spk(q.ask)}</div></div>
        <div class="answers">${order.map((k, n) => `<button class="opt ${C(n * 2 + i)}" data-k="${k}"><span class="k">${"ABC"[n]}</span><span class="zh">${q.opts[k]}</span></button>`).join("")}<div class="why"></div></div></div>${footNav(i, s.qs.length, got)}`;
      $$(".opt", b).forEach(o => o.onclick = () => {
        if (+o.dataset.k === q.ok) {
          right(o); got.add(i); $(".why", b).textContent = "Chính xác! " + q.why;
          $$(".opt", b).forEach(x => x !== o && x.classList.add("used"));
          $$(".dots span", b)[i].className = "ok"; $(".foot b", b).textContent = `Đúng ${got.size}/${s.qs.length}`;
          if (got.size === s.qs.length) star(s.key, o);
        } else { wrong(o); $(".why", b).textContent = "Chưa đúng cửa, thử lại nhé!"; }
      });
      $("#prev", b).onclick = () => { i--; show(); };
      $("#next", b).onclick = () => { i++; show(); };
    };
    show();
  },

  listen(s) {
    const b = frame(s, "ear", "Nghe", "Nghe loa sân ga rồi chọn đáp án");
    let i = 0; const got = new Set();
    const show = () => {
      stopAudio();
      const [text, opts, ok] = s.rounds[i];
      b.innerHTML = `${pager(s.rounds.length, i, got)}<div class="quiz" style="justify-content:center"><div class="pa"><img class="loa" src="${img("p/loa.jpg")}" alt=""><div class="screen">广播 · Thông báo ${i + 1}<div class="eq">${"<i></i>".repeat(8)}</div><b>请注意听</b></div><button class="spk" aria-label="Phát">${I("play", 46)}</button></div>
        <div class="answers">${opts.map((o, k) => `<button class="opt ${C(k * 2 + i + 1)}" data-k="${k}"><span class="k">${"ABC"[k]}</span><span class="zh">${o}</span></button>`).join("")}<div class="why"></div></div></div>${footNav(i, s.rounds.length, got)}`;
      const pa = $(".pa", b);
      $(".spk", pa).onclick = () => play(clip(text), pa);
      $$(".opt", b).forEach(o => o.onclick = () => {
        if (+o.dataset.k === ok) { right(o); got.add(i); $$(".dots span", b)[i].className = "ok"; $(".why", b).textContent = "Tai thính quá!"; $(".foot b", b).textContent = `Đúng ${got.size}/${s.rounds.length}`; if (got.size === s.rounds.length) star(s.key, o); }
        else { wrong(o); $(".why", b).textContent = "Nghe lại một lần nữa nhé."; }
      });
      $("#prev", b).onclick = () => { i--; show(); };
      $("#next", b).onclick = () => { i++; show(); };
    };
    show();
  },

  roleplay(s) {
    const b = frame(s, "chat", "Dừng chân", "两人一组 · Hai người một cặp, dùng tên thật");
    b.innerHTML = `<div class="role">${["A", "B"].map((x, i) => `<div class="seatcard ${C(i ? 1 : 4)}"><b style="font-size:30px">Ghế ${x}</b><input placeholder="Tên của bạn ${x}" aria-label="Tên bạn ${x}" maxlength="18"><div class="say" id="s${x}">___，你好！</div><div class="py" style="font-size:22px">___, nǐ hǎo!</div></div>`).join("")}
      <div class="seatcard c3" style="flex:0 0 330px">${gau("tim")}<div style="font-size:21px;font-weight:800;line-height:1.7">1. Gõ tên hai bạn<br>2. A chào B bằng tên của B<br>3. B chào lại A<br>4. Đổi: chào “<span class="zh">老师</span>”</div><button class="btn solid" id="done">${I("check", 28)} Đã nói xong</button></div></div>`;
    const inp = $$("input", b);
    inp.forEach((e, i) => e.oninput = () => $("#s" + (i ? "A" : "B"), b).textContent = `${e.value.trim() || "___"}，你好！`);
    $("#done", b).onclick = (e) => star(s.key, e.currentTarget);
  },

  doors(s) {
    const b = frame(s, "gate", "Thử thách", "Chọn một hành khách rồi bấm cửa toa đúng (hoặc kéo thả)");
    const order = shuffle(s.cards.map((_, i) => i));
    b.innerHTML = `<div class="cards">${order.map((i, n) => `<button class="rider ${C(n)}" draggable="true" data-i="${i}"><img src="${img(s.cards[i][0])}" alt="" draggable="false">${s.cards[i][1]}</button>`).join("")}</div>
      <div class="doors">${s.cars.map((c, i) => `<div class="door" tabindex="0" role="button" data-c="${i}"><span class="zh">${c}</span>${spk(c)}<div class="on"></div></div>`).join("")}</div>`;
    let sel = null, left = s.cards.length;
    const pick = (c) => { $$(".rider", b).forEach(x => x.classList.toggle("sel", x === c)); sel = c; };
    const drop = (door) => {
      if (!sel) return;
      const card = s.cards[+sel.dataset.i];
      if (card[2] === +door.dataset.c) {
        $(".on", door).appendChild(el(`<img src="${img(card[0])}" alt="${card[1]}">`)); sel.remove(); sel = null;
        sfx("ok"); react(true); setTimeout(() => sayIfAny(s.cars[+door.dataset.c], door), 380);
        if (--left === 0) star(s.key, door);
      } else wrong(door);
    };
    $$(".rider", b).forEach(c => { c.onclick = () => pick(c); c.ondragstart = (e) => { e.dataTransfer.setData("text", c.dataset.i); pick(c); }; });
    $$(".door", b).forEach(d => { d.onclick = (e) => { if (!e.target.closest(".spk")) drop(d); }; d.onkeydown = (e) => e.key === "Enter" && drop(d); d.ondragover = (e) => e.preventDefault(); d.ondrop = (e) => { e.preventDefault(); drop(d); }; });
  },

  order(s) {
    const b = frame(s, "link", "Thử thách", "Bấm các thẻ ngọc theo đúng thứ tự để thành câu");
    let i = 0; const got = new Set();
    const show = () => {
      stopAudio();
      const [vi, parts] = s.qs[i], answer = parts.join("");
      let mix = shuffle(parts.map((_, k) => k));
      if (mix.every((k, n) => k === n)) mix.reverse();
      const picked = [];
      b.innerHTML = `${pager(s.qs.length, i, got)}<div class="prompt">${vi}</div><div class="slot"></div>
        <div class="row center">${mix.map(k => `<button class="word ${C(k + i)}" data-k="${k}">${parts[k]}</button>`).join("")}</div>
        <div class="row center" style="height:56px;margin-top:14px"><b class="why"></b><span class="spk-here"></span></div>
        ${footNav(i, s.qs.length, got, `<span class="row"><button class="btn" id="undo">${I("redo", 22)} Gỡ mảnh cuối</button><button class="btn" id="hint">Gợi ý</button></span>`)}`;
      const slot = $(".slot", b), why = $(".why", b);
      const draw = () => slot.innerHTML = picked.map(k => `<span class="word ${C(k + i)}">${parts[k]}</span>`).join("");
      $$("button.word", b).forEach(w => w.onclick = () => {
        picked.push(+w.dataset.k); w.disabled = true; draw();
        if (picked.length < parts.length) return;
        if (picked.map(k => parts[k]).join("") === answer) {
          right(slot); got.add(i); $$(".dots span", b)[i].className = "ok"; why.textContent = "Đúng rồi! Đọc to cả câu nhé.";
          $(".spk-here", b).innerHTML = spk(answer); if (got.size === s.qs.length) star(s.key, slot);
        } else { wrong(slot); why.textContent = "Chưa đúng thứ tự, gỡ mảnh cuối để sửa."; }
      });
      $("#undo", b).onclick = () => { if (!picked.length || slot.classList.contains("ok")) return; const k = picked.pop(); $(`button.word[data-k="${k}"]`, b).disabled = false; why.textContent = ""; draw(); };
      $("#hint", b).onclick = () => why.textContent = "Thẻ đầu tiên là: " + parts[0];
      $("#prev", b).onclick = () => { i--; show(); };
      $("#next", b).onclick = () => { i++; show(); };
    };
    show();
  },

  fill(s) {
    const b = frame(s, s.audio ? "ear" : "pencil", s.audio ? "Nghe" : "Điền từ", s.audio ? "Nghe hai lần → chọn ô trống → bấm từ để điền" : "Chọn ô trống → bấm từ để điền");
    b.innerHTML = `<div class="row center">${s.audio ? `<button class="btn solid" id="p">${I("play", 18)} Nghe bài</button>` : ""}${s.bank.map((w, i) => `<button class="btn bank zh ${C(i)}" style="font-size:32px">${w}</button>`).join("")}</div>
      <div style="display:flex;flex-direction:column;gap:16px;margin-top:24px">${s.rows.map(([who, pre, post], i) => `<div class="frow ${C(i + 2)}"><b class="zh">${who}</b><span class="zh">${pre}</span><button class="blank zh" data-i="${i}" aria-label="Ô trống ${i + 1}"></button><span class="zh">${post}</span></div>`).join("")}</div>`;
    let at = 0, left = s.rows.length;
    const blanks = $$(".blank", b);
    const focus = (i) => { at = i; blanks.forEach((x, k) => x.classList.toggle("cur", k === i && !x.classList.contains("ok"))); };
    blanks.forEach((x, i) => x.onclick = () => focus(i));
    $$(".bank", b).forEach(w => w.onclick = () => {
      const x = blanks[at];
      if (x.classList.contains("ok")) return;
      if (w.textContent === s.rows[at][3]) { x.textContent = w.textContent; x.classList.remove("cur"); right(x); if (--left === 0) star(s.key, x); else focus(blanks.findIndex(q => !q.classList.contains("ok"))); }
      else wrong(x);
    });
    if (s.audio) $("#p", b).onclick = () => play(s.audio);
    focus(0);
  },

  lines(s) {
    const b = frame(s, "link", "Luyện tập", "Bấm một hình rồi bấm câu tương ứng để nối dây");
    b.innerHTML = `<div class="lines2"><svg width="100%" height="100%"></svg><div class="top3">${s.pics.map(([f], i) => `<button data-i="${i}"><img src="${img(f)}" alt="Hình ${i + 1}"></button>`).join("")}</div>
      <div class="bot3">${s.order.map((i, n) => `<button class="${C(n * 2)}" data-i="${i}"><span class="py">${s.pics[i][2]}</span><span class="zh">${s.pics[i][1]}</span></button>`).join("")}</div></div>`;
    const svg = $("svg", b);
    let sel = null, left = s.pics.length;
    $$(".top3 button", b).forEach(x => x.onclick = () => { if (x.classList.contains("ok")) return; $$(".top3 button", b).forEach(y => y.classList.remove("sel")); x.classList.add("sel"); sel = x; });
    $$(".bot3 button", b).forEach(y => y.onclick = () => {
      sayIfAny(s.pics[y.dataset.i][1]);
      if (!sel || y.classList.contains("ok")) return;
      if (sel.dataset.i === y.dataset.i) { drawLine(svg, sel, y, true, LINEC[left % 4]); sel.classList.remove("sel"); right(sel); right(y); sel = null; if (--left === 0) star(s.key, y); }
      else wrong(y);
    });
  },

  twister(s) {
    const b = frame(s, "ear", "Luyện đọc", "Nghe → nhại theo → tăng tốc");
    b.innerHTML = `<div class="row center" style="margin-bottom:16px"><button class="btn solid" id="full">${I("play", 18)} Nghe cả bài</button><button class="btn" id="slow">Chậm 0.75×</button><button class="btn" id="fast">Nhanh 1.25×</button><button class="btn" id="hide">Che pinyin</button><button class="btn" id="ok">${I("check", 26)} Cả lớp đọc được</button></div>
      <div class="twist">${s.parts.map(([h, p, v], i) => `<button class="tw ${C(i)}" data-i="${i}"><span class="zh">${h}</span><span class="py t">${p}</span><span class="vi">${v}</span></button>`).join("")}
      ${s.cards.map(([h, p, v, big]) => `<div class="ma"><span class="bignum">${big}</span><span class="zh">${h}</span><strong>${p}</strong><b>${v}</b></div>`).join("")}</div>`;
    $$(".tw", b).forEach((c, i) => c.onclick = () => play("tw" + (i + 1), c));
    $("#full", b).onclick = () => play(s.audio);
    $("#slow", b).onclick = () => play(s.audio, null, .75);
    $("#fast", b).onclick = () => play(s.audio, null, 1.25);
    $("#hide", b).onclick = (e) => { e.currentTarget.classList.toggle("on"); $(".twist", b).classList.toggle("hide-py"); };
    $("#ok", b).onclick = (e) => star(s.key, e.currentTarget);
  },

  egg(s) {
    const b = frame(s, "egg", "Quả trứng vàng", s.hint);
    b.innerHTML = `<div class="videobox"><video src="media/v/caidan.mp4" controls playsinline preload="metadata"></video>
      <div class="tasks">${s.cards.map(([a, v], i) => `<div class="card ${C(i + 1)}"><b class="zh" style="font-size:25px">${a}</b><br>${v}</div>`).join("")}<button class="btn solid" id="vp">${I("egg", 30)} ${s.play}</button></div></div>`;
    const v = $("video", b);
    $("#vp", b).onclick = () => v.play();
    v.onplay = () => { stopAudio(); star(s.key, v); };
  },

  belt(s) {
    const b = frame(s, "suitcase", "Trò chơi", "Bắt đúng chiếc vali trước khi nó chui vào máy soi");
    const keys = Object.keys(W);
    b.innerHTML = `<div class="hud"><span class="box c0">${I("heart", 28)}<span id="hp">3</span></span><div class="order" id="ord">Chuẩn bị…</div><button class="spk" id="hear" aria-label="Nghe lại">${I("sound", 24)}</button><span class="box c3">${I("star", 28)}<span id="sc">0</span></span><span class="box c1">Chuỗi <span id="cb">0</span></span></div>
      <div class="beltzone"><div class="belt"></div><div class="xray">安全检查</div><div class="veil"></div></div>
      <div class="row center" style="margin-top:10px"><button class="btn" id="mode">Chế độ: Đọc nghĩa</button><button class="btn" id="pause">Tạm dừng</button><button class="btn" id="re">${I("redo", 22)} Chơi lại</button></div>`;
    const zone = $(".beltzone", b), veil = $(".veil", b);
    let hp, score, combo, target, bags = [], running = false, raf = 0, last = 0, listen = false, timer = 0;
    const hud = () => { $("#hp", b).textContent = hp; $("#sc", b).textContent = score; $("#cb", b).textContent = combo; };
    const wave = () => {
      bags.forEach(x => x.n.remove()); bags = [];
      target = shuffle(keys.filter(k => k !== target))[0];
      const opts = shuffle([target, ...shuffle(keys.filter(k => k !== target)).slice(0, 3)]);
      opts.forEach((k, i) => {
        const n = el(`<button class="bag ${C(i * 2 + score)}">${W[k].h}</button>`);
        const bag = { k, n, x: -120 + i * 250 };
        n.style.left = bag.x + "px"; zone.appendChild(n); bags.push(bag);
        n.onclick = () => hit(bag);
      });
      $("#ord", b).textContent = listen ? "Nghe và bắt đúng vali" : `Tìm vali: “${W[target].short || W[target].v}”`;
      $("#hear", b).style.visibility = listen ? "visible" : "hidden";
      if (listen) play(clip(W[target].h));
    };
    const miss = () => { hp--; combo = 0; hud(); if (hp <= 0) over(); };
    const hit = (bag) => {
      if (!running) return;
      if (bag.k !== target) { wrong(bag.n); miss(); return; }
      bag.n.classList.add("good"); score++; combo++; hud(); sfx("ok"); react(true); const said = clip(W[target].h); setTimeout(() => play(said), 380);
      $("#ord", b).textContent = `${W[target].h} ${W[target].p}`;
      if (score >= 5) star(s.key, bag.n);
      running = false; cancelAnimationFrame(raf); timer = setTimeout(() => { wave(); start(); }, 1300);
    };
    const step = (t) => {
      if (!running) return;
      const dt = Math.min(.05, (t - last) / 1000); last = t;
      const v = 100 + Math.min(score, 15) * 7;
      bags.forEach(x => { x.x += v * dt; x.n.style.left = x.x + "px"; });
      const tb = bags.find(x => x.k === target);
      if (tb && tb.x > zone.clientWidth - 150) { miss(); if (hp > 0) wave(); }
      if (running) raf = requestAnimationFrame(step);
    };
    const start = () => { running = true; last = performance.now(); raf = requestAnimationFrame(step); };
    const halt = () => { running = false; cancelAnimationFrame(raf); clearTimeout(timer); };
    const over = () => { halt(); veil.style.display = ""; veil.innerHTML = `${gau("khoc", "", "height:160px")}<div>Hết lượt! Bạn soi đúng ${score} vali.</div><button class="btn solid">Chơi lại</button>`; $(".btn", veil).onclick = reset; };
    const reset = () => { halt(); $$(".nap", zone).forEach(x => x.remove()); hp = 3; score = combo = 0; hud(); veil.style.display = "none"; wave(); start(); };
    const intro = () => {
      hp = 3; score = combo = 0; hud(); $("#hear", b).style.visibility = "hidden";
      veil.innerHTML = `${gau("kinhram", "", "height:160px")}<div>Vali chạy trên băng chuyền. Bắt đúng chữ Hán mà máy soi yêu cầu.<br>Có 3 mạng, bắt đúng 5 vali là được sao.</div><button class="btn solid">${I("play", 18)} Bắt đầu soi</button>`;
      $(".btn", veil).onclick = reset;
    };
    $("#re", b).onclick = reset;
    $("#hear", b).onclick = () => play(clip(W[target].h));
    $("#mode", b).onclick = (e) => { listen = !listen; e.currentTarget.textContent = "Chế độ: " + (listen ? "Nghe âm" : "Đọc nghĩa"); halt(); intro(); veil.style.display = ""; bags.forEach(x => x.n.remove()); bags = []; $("#ord", b).textContent = "Chuẩn bị…"; };
    $("#pause", b).onclick = (e) => {
      if (running) { halt(); e.currentTarget.textContent = "Đi tiếp"; zone.appendChild(el(gau("ngap", "nap"))); }
      else if (hp > 0 && bags.length && veil.style.display === "none") { clearTimeout(timer); $$(".nap", zone).forEach(x => x.remove()); if (bags.some(x => x.n.classList.contains("good"))) wave(); start(); e.currentTarget.textContent = "Tạm dừng"; }
    };
    cleanup = halt;
    intro();
  },

  vending(s) {
    const b = frame(s, "ticket", "Vận dụng", "Mua vé → hai bạn diễn tình huống → xem đáp án mẫu");
    let deck = [], opened = 0;
    b.innerHTML = `<div class="vend"><div class="machine"><div class="screen"><span class="zh">售票处</span>Mỗi vé là một tình huống</div><div class="keys">${"<i></i>".repeat(9)}</div><button class="btn" id="buy" style="background:#FFE27A;font-size:24px">${I("ticket", 34)} Mua vé</button><div class="slotline"></div>${gau("nhaymat", "", "height:140px")}</div>
      <div class="printout"><div style="color:var(--soft)">Bấm “Mua vé” để in tình huống đầu tiên</div></div></div>`;
    const out = $(".printout", b);
    $("#buy", b).onclick = () => {
      stopAudio();
      if (!deck.length) deck = shuffle(s.cards);
      const [q, a] = deck.pop(); sfx("door");
      out.innerHTML = `<div>${q}</div><div class="zh blur">${a}</div><div class="row center"><button class="btn" id="a">${I("eye", 26)} Đáp án mẫu</button><span class="here"></span></div>`;
      out.classList.remove("new"); void out.offsetWidth; out.classList.add("new");
      $("#a", out).onclick = () => { $(".zh", out).classList.add("show"); $(".here", out).innerHTML = spk(a); if (++opened >= 3) star(s.key, out); };
    };
  },

  review(s) {
    const b = frame(s, "suitcase", "Ôn lại", "Nhìn tranh, đọc to, rồi bấm thẻ để nghe");
    const keys = Object.keys(W), pages = Array.from({ length: Math.ceil(keys.length / 12) }, (_, i) => keys.slice(i * 12, i * 12 + 12)), seen = new Set();
    let hidden = false;
    b.innerHTML = `<div class="row center" style="margin-bottom:12px">${pages.map((p, i) => `<button class="btn tabp">Trang ${i + 1} · ${p.length} từ</button>`).join("")}<button class="btn" id="hide">Che chữ để đố</button></div><div class="board2"></div>`;
    const show = (n) => {
      stopAudio();
      $$(".tabp", b).forEach((t, i) => t.classList.toggle("on", i === n));
      $(".board2", b).innerHTML = pages[n].map((k, i) => `<button class="wcard ${C(i)}" data-k="${k}"><img src="${img(W[k].img)}" alt=""><span><span class="zh">${W[k].h}</span><span class="py">${W[k].p}</span><b>${W[k].short || W[k].v}</b></span></button>`).join("");
      $(".board2", b).classList.toggle("hid", hidden);
      $$(".wcard", b).forEach(x => x.onclick = () => { x.classList.add("open"); sayIfAny(W[x.dataset.k].h, x); seen.add(x.dataset.k); if (seen.size === keys.length) star(s.key, x); });
    };
    $$(".tabp", b).forEach((t, i) => t.onclick = () => show(i));
    $("#hide", b).onclick = (e) => { hidden = !hidden; e.currentTarget.classList.toggle("on", hidden); $$(".wcard", b).forEach(x => x.classList.remove("open")); $(".board2", b).classList.toggle("hid", hidden); };
    show(0);
  },

  sents(s) {
    const b = frame(s, "chat", s.reverse ? "Luyện dịch" : "例句", s.reverse ? "Nói bằng tiếng Trung, rồi bấm vào chỗ mờ để kiểm tra" : "Đọc to câu tiếng Trung, rồi bấm vào chỗ mờ để kiểm tra nghĩa");
    b.innerHTML = `<div class="sents ${s.rows.length > 4 ? "tight" : ""} ${s.wide ? "wide" : ""}"><div class="pics">${(s.imgs || [s.img]).map(f => `<img src="${img(f)}" alt="">`).join("")}</div><div class="list">${s.rows.map(([h, v], i) => `<div class="ex ${C(i + s.rows.length)}">${s.reverse ? `<span class="vn">${v}</span><span class="zh sub blur">${h}</span>` : `<span class="zh">${h}</span><span class="sub blur">${v}</span>`}${spk(h)}</div>`).join("")}</div></div>`;
    const seen = new Set();
    $$(".sub", b).forEach((x, i) => x.addEventListener("click", () => { seen.add(i); if (seen.size === s.rows.length) star(s.key, x); }));
  },

  intro(s) {
    const b = frame(s, "chat", "Cùng nói", "Gõ tên thật của hai bạn rồi đóng vai");
    const lines = [["a", "你好！我叫{A}。", "Nǐ hǎo! Wǒ jiào {A}."], ["b", "你好！我叫{B}。", "Nǐ hǎo! Wǒ jiào {B}."], ["a", "很高兴认识你。", "Hěn gāoxìng rènshi nǐ."], ["b", "认识你我也很高兴。", "Rènshi nǐ wǒ yě hěn gāoxìng."]];
    b.innerHTML = `<div class="intro"><div class="who c4"><img src="${img("pair_a.png")}" alt=""><input placeholder="Tên bạn A" aria-label="Tên bạn A" maxlength="14"></div>
      <div class="talk">${lines.map(([w, h], i) => `<div class="say2 ${w} ${C(i + 1)}"><span class="zh" data-i="${i}"></span><span class="py" data-p="${i}"></span>${spk(h)}</div>`).join("")}
      <div class="row center"><button class="btn solid" id="done">${I("check", 26)} Đã nói xong</button><button class="btn" id="hp">Che pinyin</button></div></div>
      <div class="who c1"><img src="${img("pair_b.png")}" alt=""><input placeholder="Tên bạn B" aria-label="Tên bạn B" maxlength="14"></div></div>`;
    const inp = $$("input", b);
    const draw = () => {
      const A = inp[0].value.trim() || "XX", B = inp[1].value.trim() || "XXX";
      lines.forEach(([, h, p], i) => {
        $(`[data-i="${i}"]`, b).textContent = h.replace("{A}", A).replace("{B}", B);
        $(`[data-p="${i}"]`, b).textContent = p.replace("{A}", A).replace("{B}", B);
      });
    };
    inp.forEach(e => e.oninput = draw); draw();
    $("#done", b).onclick = (e) => star(s.key, e.currentTarget);
    $("#hp", b).onclick = (e) => { e.currentTarget.classList.toggle("on"); $(".talk", b).classList.toggle("nop"); };
  },

  group(s) {
    const b = frame(s, "chat", "Cùng nói", "Điền thông tin, đọc to cả đoạn, rồi mời một nhóm lên trình bày");
    b.innerHTML = `<div class="group"><div class="form card c2">${s.fields.map(([k, label, ph]) => `<label>${label}<input data-k="${k}" maxlength="16" placeholder="${ph || ""}"></label>`).join("")}</div>
      <div class="out"><img class="grpimg" src="${img(s.img)}" alt=""><div class="card c4"><b>Ví dụ</b><br><span class="zh" style="font-size:28px">${s.example}</span></div>
      <div class="card c0 mine zh"></div><div class="row center"><button class="btn solid" id="done">${I("check", 26)} Nhóm đã trình bày</button></div></div></div>`;
    const draw = () => { $(".mine", b).textContent = s.fields.reduce((t, [k]) => t.split("{" + k + "}").join($(`[data-k="${k}"]`, b).value.trim() || "___"), s.template); };
    $$("input", b).forEach(e => e.oninput = draw);
    $("#done", b).onclick = (e) => star(s.key, e.currentTarget);
    draw();
  },

  summary(s) {
    const b = frame(s, "check", "Tự đánh giá", "我理解并会用 · Em hiểu và em dùng được chưa?");
    b.innerHTML = `<div class="summary">${s.rows.map(([k, ex], i) => `<div class="srow ${C(i)}"><b>${k}</b><span class="zh">${ex}</span><button class="btn" aria-pressed="false">Hiểu</button><button class="btn" aria-pressed="false">Dùng được</button></div>`).join("")}</div>`;
    $$(".srow .btn", b).forEach(x => x.onclick = () => {
      const on = x.classList.toggle("on"); x.setAttribute("aria-pressed", on);
      if ($$(".srow .btn.on", b).length >= s.rows.length) star(s.key, x);
    });
  },

  /* mỗi từ mới hai slide: (1) viết & nhớ, (2) câu ví dụ & từ liên quan */
  tu(s) {
    const { b, chars, d } = wordFrame(s, "brush", "Từ mới", "Xem nét → ghép bộ → cách nhớ → ghi thêm lên bảng", true);
    const seen = new Set();
    wordTabs(b, chars, (c, idx) => {
      const h = window.CHARS[c], box = $(".tu", b);
      const part = (p) => p.img ? `<img class="cut" src="${p.img}" alt="">` : typeof p === "string" ? `<span class="zh">${p}</span>` : `<svg viewBox="${p.box.join(" ")}" class="cut"><svg x="${p.box[0]}" y="${p.box[1]}" width="${p.box[2]}" height="${p.box[3]}" viewBox="${p.box.join(" ")}"><text x="50" y="88" font-size="100" text-anchor="middle">${p.c}</text></svg></svg>`;
      box.className = "tu tu2";
      box.innerHTML = `<div class="col a">
          <div class="glass">${h.gif ? `<video src="media/gif/${h.u}.mp4" poster="media/gif/${h.u}.jpg" muted playsinline autoplay></video>` : `<div class="zh glyph">${c}</div>`}</div>
          <div class="row center">${h.gif ? `<button class="btn" id="again">Xem lại nét</button>` : ""}<button class="btn" id="trace">Tự tô</button></div>
          ${h.kind ? `<span class="kind c3">Lục thư: ${h.kind}</span>` : ""}
        </div>
        <div class="col m">
          ${h.parts.length ? `<div class="coupler">${h.parts.map((p, i) => `<span class="wg ${C(i + idx)}">${part(p)}</span>`).join("")}<span class="wg res"><span class="zh">${c}</span></span></div>
          <div class="row center"><button class="btn" id="merge">${I("link", 24)} Ghép bộ</button></div>` : `<div class="coupler single"><span class="wg ${C(idx)}"><span class="zh">${c}</span></span></div>`}
          <div class="strokes"></div>
        </div>
        <div class="col z memo2 card c3">${memoArt(c, h)}<p class="memotext"><b>Cách nhớ:</b> ${(window.MEMO || {})[c] || ""}</p>${d.tip ? `<p class="usage c1">${d.tip}</p>` : ""}</div>`;
      writingPad(box, c);
      const m = $("#merge", box); if (m) m.onclick = () => $(".coupler", box).classList.toggle("merged");
      seen.add(c); if (seen.size === chars.length) setTimeout(() => star("tu_" + s.word, $(".whead", b)), 300);
    });
  },

  vd(s) {
    const { b, d, w } = wordFrame(s, "chat", "Ví dụ", "Đọc to từng câu · bấm thẻ để che nghĩa, hoặc bật Tự dịch", false);
    const box = $(".tu", b), acts = d.act || [];
    box.className = "tu vd2";
    box.innerHTML = `<div class="vphoto"><img src="${img(d.main)}" alt=""></div>
      <div class="vright"><div class="exwrap v2">${d.ex.map(([h, p, v], i) => `<button class="excard ${C(i)}"><span class="tx"><span class="zh">${h}</span><span class="py">${p}</span><span class="vi">${v}</span></span></button>`).join("")}</div>
      ${d.rel.length ? `<div class="rel3"><h3>Từ vựng liên quan</h3><div>${d.rel.map(([h, p, v], i) => `<span class="${C(i + 3)}"><span class="zh">${h}</span><span class="py">${p}</span><b>${v}</b></span>`).join("")}</div></div>` : ""}
      ${acts.length ? `<div class="acts"><h3>Luyện nhanh</h3>${acts.map(([q, qp, a, ap], i) => `<button class="act ${C(i + 4)}"><span class="q">${q}<small>${qp}</small><em class="gapline">Em nói / viết: ______________</em></span><span class="a blur"><span class="zh">${a}</span><small>${ap}</small></span></button>`).join("")}</div>` : ""}</div>`;
    $$(".excard", box).forEach(x => x.onclick = () => x.classList.toggle("hidvi"));
    $$(".act", box).forEach(x => x.onclick = () => $(".blur", x).classList.toggle("show"));
    setTimeout(() => { if (b.isConnected) star("vd_" + s.word, $(".whead", b)); }, 2500);
  },

  complete(s) {
    const b = frame(s, "pencil", "练一练", "Học sinh nói trước, rồi bấm xem đáp án mẫu");
    b.innerHTML = `<div class="cpl ${s.imgs ? "pics" : ""} n${s.items.length}">${s.items.map(([q, a], i) => `<div class="cq ${C(i + 1)}">${s.imgs ? `<img src="${img(s.imgs[i])}" alt="">` : `<b>${i + 1}</b>`}<div class="qq"><p class="zh">${q.replace(/\n/g, "<br>").replace(/([^>])\s*B：/, "$1<br>B：").replace(/，(?=.{5,})/, s.imgs && q.length > 15 ? "，<br>" : "，").replace(/_{2,}/g, "<u></u>")}</p><span class="py">${s.pys[i][0].replace(/_{2,}/g, "……")}</span></div><button class="ans"><span class="blur"><span class="zh">${a}</span><span class="py">${s.pys[i][1]}</span></span><small>Đáp án mẫu</small></button></div>`).join("")}</div>`;
    const seen = new Set();
    $$(".cpl .ans", b).forEach((x, i) => x.onclick = () => { $(".blur", x).classList.toggle("show"); seen.add(i); if (seen.size === s.items.length) star(s.key, x); });
  },

  finale(s) {
    const b = frame(s, "flag", "Về đích", `游览结束 · Đã tham quan xong ${L.metro.name}!`);
    b.innerHTML = `<div class="finale"><div class="l"><h2 class="zh">下课！</h2><div class="card c3" style="font-size:40px;font-weight:900;display:flex;gap:12px;align-items:center">${I("star", 50)} ${save.stars.length} sao</div>
      ${gau("anmung")}
      <button class="btn" id="reset">${I("redo", 24)} Đi dạo lại từ đầu</button></div>
      <div class="r">${snake()}${netRow()}</div></div>`;
    $("#reset", b).onclick = () => { save = { i: 0, stars: [] }; persist(); drawStars(); go(0); };
    for (let i = 0; i < 60; i++) {
      const c = el(`<i class="confetti c${i % 6}" style="left:${Math.random() * 1600}px;filter:saturate(2);animation-duration:${2.4 + Math.random() * 2}s;animation-delay:${Math.random()}s"></i>`);
      $("#stage").appendChild(c); setTimeout(() => c.remove(), 6000);
    }
    setTimeout(() => sfx("win"), 300);
  },

  bye(s) {
    $("#slide").innerHTML = `<div class="cover2h bye"><img src="${img("coverbg.jpg")}" alt=""><div class="plaque"><h2 class="zh">同学们，再见！</h2><p class="py">Tóngxuémen, zàijiàn!</p><p>Hẹn gặp lại ở điểm tham quan tiếp theo</p></div></div>`;
  }
};

/* ---------- toa tàu: cửa sổ hai bên, tay vịn, cảnh Bắc Kinh chạy qua ---------- */
function drawCar() {
  const roof = Array.from({ length: 41 }, (_, i) => `<circle cx="${i * 40}" cy="112" r="11" fill="#E9A93A"/><circle cx="${i * 40}" cy="112" r="5" fill="#FFE08A"/>`).join("");
  const lantern = (x, len, d, c) => `<g class="sway" style="animation-delay:${d}s;transform-origin:${x}px 112px"><path d="M${x} 112v${len}" stroke="#B5762C" stroke-width="3"/><g transform="translate(${x} ${112 + len})"><rect x="-10" y="0" width="20" height="6" rx="2" fill="#E9A93A"/><ellipse cx="0" cy="24" rx="21" ry="19" fill="${c}"/><path d="M0 6v36M-10 8q-9 16 0 32M10 8q9 16 0 32" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2"/><rect x="-9" y="41" width="18" height="6" rx="2" fill="#E9A93A"/><path d="M-4 47v13M0 47v16M4 47v13" stroke="#E9A93A" stroke-width="2"/></g></g>`;
  const pillar = (x) => `<rect x="${x}" y="116" width="34" height="690" rx="8" fill="#E0705C"/><rect x="${x + 6}" y="116" width="6" height="690" fill="#fff" opacity=".25"/><rect x="${x - 7}" y="116" width="48" height="26" rx="6" fill="#3E9A8B"/><rect x="${x - 7}" y="146" width="48" height="9" rx="4" fill="#F2C14E"/><rect x="${x - 8}" y="780" width="50" height="30" rx="10" fill="#D9D3E8"/>`;
  const rail = Array.from({ length: 17 }, (_, i) => `<rect x="${i * 100 - 2}" y="800" width="16" height="40" rx="6" fill="#fff"/><circle cx="${i * 100 + 6}" cy="798" r="9" fill="#fff"/><rect x="${i * 100 + 18}" y="812" width="78" height="26" rx="8" fill="#F1ECF7"/>`).join("");
  $("#car").innerHTML = `<svg width="1600" height="900" viewBox="0 0 1600 900">
    <rect x="0" y="100" width="1600" height="12" fill="#F2C14E"/>${roof}
    ${pillar(14)}${pillar(1552)}
    ${lantern(86, 8, 0, "#E8604F")}${lantern(1514, 8, -1.2, "#E8604F")}
    ${rail}</svg>`;
}

/* ---------- điều hướng ---------- */
/* 15 bài = 15 tuyến */
function netRow() {
  return `<div class="netrow places"><b>HSK2</b>${L.places.map((p, i) => `<span class="zh ${String(i + 1) === L.metro.badge ? "on" : ""}" style="--c:${L.network[i]}" title="Bài ${i + 1}">${p}</span>`).join("")}</div>`;
}
const firstAt = (n) => L.slides.findIndex(x => x.n === n);
/* bản đồ cả tuyến, uốn 4 hàng, mỗi hàng 9 ga */
function snake() {
  const N = L.metro.stations.length, per = L.metro.loop ? Math.ceil(N / 2) : N <= 10 ? N : 9, rows = Math.ceil(N / per);
  const gap = L.metro.loop ? 170 : 100, W0 = per * 100;
  const cell = (n) => { const r = n / per | 0, c = n % per; return [(r % 2 ? per - 1 - c : c) * 100 + 50, r * gap + 32]; };
  const pts = L.metro.stations.map((_, n) => cell(n));
  const bend = (a, x, y) => { const d = x > W0 / 2 ? 60 : -60; return `C${a[0] + d} ${a[1]} ${x + d} ${y} ${x} ${y}`; };
  let path = pts.map(([x, y], n) => n === 0 ? `M${x} ${y}` : pts[n - 1][1] === y ? `L${x} ${y}` : bend(pts[n - 1], x, y)).join("");
  if (L.metro.loop) path += bend(pts[N - 1], pts[0][0], pts[0][1]);
  const here = L.slides[cur].n;
  return `<svg class="snake" viewBox="-30 0 ${W0 + 60} ${(rows - 1) * gap + 92}"><path d="${path}" fill="none" stroke="${L.metro.color}" stroke-width="10" stroke-linecap="round"/>
    ${L.metro.loop ? `<text x="${W0 / 2}" y="${gap / 2 + 52}" text-anchor="middle" font-size="26" font-family="KaiW,serif" fill="${L.metro.color}">${L.metro.name} · 环线</text>` : ""}
    ${L.metro.stations.map(([zh], n) => { const [x, y] = pts[n], at = firstAt(n), sl = L.slides[at], c = L.lines[sl.line].color, label = sl.type === "section" ? L.slides[at + 1] : sl;
      return `<g data-go="${at}" class="st" tabindex="0" role="button" aria-label="${zh}"><rect x="${x - 48}" y="${y - 18}" width="96" height="72" fill="transparent"/>
        <circle cx="${x}" cy="${y}" r="${n === here ? 17 : 12}" fill="${n === here ? "#FFE27A" : n < here ? c : "#fff"}" stroke="${c}" stroke-width="6"/>
        <text x="${x}" y="${y + 34}" text-anchor="middle" font-size="${zh.length > 4 ? 13 : 16}" font-family="KaiW,serif" fill="#43355E">${zh}</text>
        <text x="${x}" y="${y + 50}" text-anchor="middle" font-size="10" font-weight="800" fill="${c}">${label.title.split(" · ")[0]}</text></g>`; }).join("")}</svg>`;
}
/* bảng LED trong toa: hiện 9 ga quanh ga hiện tại */
const WIN = Math.min(9, window.LESSON.metro.stations.length);
let drawnFrom = -1;
function drawRoute(s) {
  const m = L.metro, sec = L.lines[s.line], N = m.stations.length;
  const from = Math.max(0, Math.min(N - WIN, s.n - 4)), at = s.n - from;
  const stage = $("#stage");
  stage.style.setProperty("--line", sec.color); stage.style.setProperty("--metro", m.color);
  sec.wall.forEach((c, i) => stage.style.setProperty("--w" + (i + 1), c));
  $("#badge").textContent = m.badge;
  $("#lname").innerHTML = `<b>${m.name}</b><span>第 ${s.n + 1}/${N} 处</span><span>${s.py}</span>`;
  const x = (i) => `calc(70px + (100% - 140px) * ${i / Math.max(1, WIN - 1)})`;
  const route = $("#route");
  if (drawnFrom !== from) {
    drawnFrom = from;
    route.innerHTML = `${from > 0 ? '<em class="more l">‹‹</em>' : ""}${from + WIN < N ? '<em class="more r">››</em>' : ""}<div class="rail"><div class="done"></div></div>
      ${m.stations.slice(from, from + WIN).map(([zh], i) => `<button class="stn" style="left:${x(i)}" data-go="${firstAt(from + i)}" title="${zh}"><i>${zh}</i></button>`).join("")}
      <svg id="train" viewBox="0 0 30 34" style="left:${x(at)}"><path d="M15 0v5" stroke="#FFE08A" stroke-width="2"/><rect x="8" y="4" width="14" height="4" rx="1.500" fill="#FFE08A"/><ellipse cx="15" cy="17" rx="13" ry="10.500" fill="#E8503F" stroke="#FFE08A" stroke-width="1.600"/><path d="M15 7v20M8 9q-5 8 0 16M22 9q5 8 0 16" fill="none" stroke="#FFC55C" stroke-width="1.200"/><rect x="9" y="26" width="12" height="3.500" rx="1.500" fill="#FFE08A"/><path d="M12 30v4M15 30v4M18 30v4" stroke="#FFC55C" stroke-width="1.400"/></svg>
      <div class="whole"><div></div></div>`;
    void route.offsetWidth;
  }
  $$(".stn", route).forEach((d, i) => { d.classList.toggle("past", i < at); d.classList.toggle("now", i === at); });
  $("#train").style.left = x(at);
  $(".done", route).style.width = at / Math.max(1, WIN - 1) * 100 + "%";
  $(".whole div", route).style.width = (s.n + 1) / N * 100 + "%";
}

/* ---------- đoạn văn có phiên âm: bài khoá 4, điền chỗ trống, kể lại ---------- */
const PUN = /^[，。！？：“”、；]+$/;
function paraUnits(tk) {          /* dấu câu dính vào từ đứng trước để không rơi xuống đầu dòng */
  const out = [];
  for (let i = 0; i < tk.length; i++) {
    const [h, p, blank] = tk[i];
    if (PUN.test(h)) { out.push(`<span class="w"><span class="pu">${h}</span></span>`); continue; }
    const u = blank ? `<button class="u cz" aria-label="Ô trống, bấm để xem đáp án"><span class="p">${p}</span><span class="h">${h}</span></button>` : `<span class="u"><span class="p">${p}</span><span class="h">${h}</span></span>`;
    let pu = "";
    while (tk[i + 1] && PUN.test(tk[i + 1][0])) pu += tk[++i][0];
    out.push(`<span class="w">${u}${pu ? `<span class="pu">${pu}</span>` : ""}</span>`);
  }
  return out.join("");
}
function gaps(b, key) {
  const all = $$(".cz", b);
  const count = () => {
    const n = all.filter(x => x.classList.contains("show")).length;
    $(".czn", b).textContent = `Đã mở ${n}/${all.length}`;
    if (n === all.length) star(key, all[all.length - 1]);
  };
  all.forEach(x => x.onclick = () => { x.classList.toggle("show"); sfx("flip"); count(); });
  $("#czall", b).onclick = () => { const on = all.some(x => !x.classList.contains("show")); all.forEach(x => x.classList.toggle("show", on)); count(); };
  $("#czre", b).onclick = () => { all.forEach(x => x.classList.remove("show")); count(); };
  count();
}
/* thu nhỏ đoạn văn cho vừa khung */
function fitPara(box) {
  const inner = box.firstElementChild;
  const fit = () => {
    if (!box.isConnected) return;
    let k = 1.2; box.style.setProperty("--f", k);
    while (inner.offsetHeight > box.clientHeight - 28 && k > .6) { k -= .02; box.style.setProperty("--f", k.toFixed(2)); }
  };
  fit(); document.fonts.ready.then(fit);
}
const gapBar = (extra = "") => `<div class="row"><button class="btn solid" id="czall">Hiện / ẩn tất cả</button><button class="btn" id="czre">Làm lại</button>${extra}<b class="czn"></b></div>`;

R.story = function (s) {
  const t = L.texts[s.text];
  const b = frame(s, "chat", "Kể lại", "Nhìn tranh, dùng lời của mình kể lại → bấm ô trống để xem đáp án");
  b.innerHTML = `<div class="story"><div class="side"><img src="${img(t.img)}" alt="Tranh bài khoá ${t.no}"><div class="card c2"><span class="zh">${t.scene}</span><br>${t.sceneVi}</div></div>
    <div class="main"><div class="ptext card"><div class="flow">${paraUnits(s.para)}</div></div>${gapBar()}</div></div>`;
  gaps(b, s.key);
  fitPara($(".ptext", b));
};

R.cloze = function (s) {
  const t = L.texts[s.text];
  const b = frame(s, "brush", "Điền từ", "Tự đoán từ còn thiếu, đọc cả đoạn → bấm ô trống để xem đáp án");
  b.innerHTML = `<div class="story four"><div class="main"><div class="ptext card"><div class="flow">${paraUnits(t.para.flat())}</div></div>${gapBar(`<button class="btn" id="czpy">Pinyin ô trống</button>`)}</div>
    <div class="side"><img src="${img(t.img)}" alt="Tranh bài khoá 4"></div></div>`;
  gaps(b, s.key);
  $("#czpy", b).onclick = (e) => { e.currentTarget.classList.toggle("on"); $(".flow", b).classList.toggle("gpy"); };
  fitPara($(".ptext", b));
};

R.para = function (s) {
  const t = L.texts[s.text];
  const b = frame(s, "chat", "Câu chuyện", "Bấm vào câu nào để nghe câu đó rồi đọc lại");
  b.innerHTML = `<div class="story four"><div class="main"><div class="ptext card"><div class="flow">${t.para.map((tk, i) => `<span class="sent" tabindex="0" data-i="${i}">${paraUnits(tk.map(([h, p]) => [h, p, 0]))}</span>`).join("")}</div></div>
      <div class="vline card c2" aria-live="polite">Bấm một câu để nghe · bật Nghĩa để xem bản dịch từng câu</div>
      <div class="row"><button class="btn solid" id="all">${I("play", 18)} Nghe cả đoạn</button><button class="btn" id="stop">Dừng</button><button class="btn on" id="ppy">Pinyin</button><button class="btn" id="pvi">Nghĩa</button><button class="btn" id="pself">Tự dịch (ẩn Hán + pinyin)</button></div></div>
    <div class="side"><img src="${img(t.img)}" alt="Tranh bài khoá 4"><div class="card c2"><span class="zh">${t.scene}</span><br>${t.sceneVi}</div></div></div>`;
  const sents = $$(".sent", b), flow = $(".flow", b), vline = $(".vline", b), heard = new Set();
  let run = 0, vi = false, self = false, at = 0;
  const show = () => {
    vline.hidden = false;
    vline.classList.toggle("full", vi || self);
    vline.innerHTML = vi || self ? t.lines.map((l, i) => `<span class="${i === at ? "cur" : ""}">${l.v}</span>`).join(" ") : "Bấm một câu để nghe · bật Nghĩa để xem bản dịch";
    fitPara($(".ptext", b));
  };
  const one = (i) => {
    at = i; sents.forEach((x, k) => x.classList.toggle("cur", k === i));
    $$("span", vline).forEach((x, k) => x.classList.toggle("cur", k === i));
    heard.add(i); if (heard.size === sents.length) star("dlg" + s.text, sents[i]);
    return play(lineClip(t.lines[i]), sents[i]);
  };
  sents.forEach((x, i) => {
    x.onclick = () => { run++; if (self) x.classList.toggle("peek"); one(i); };
    x.onkeydown = (e) => { if (e.key === "Enter") { e.stopPropagation(); x.click(); } };
  });
  $("#all", b).onclick = async () => {
    const me = ++run;
    for (let i = 0; i < sents.length; i++) {
      if (me !== run || !sents[i].isConnected) return;
      await one(i);
      await new Promise(r => setTimeout(r, 450));
    }
  };
  $("#stop", b).onclick = () => { run++; stopAudio(); };
  $("#ppy", b).onclick = (e) => { e.currentTarget.classList.toggle("on"); flow.classList.toggle("nopy"); };
  $("#pvi", b).onclick = (e) => { vi = e.currentTarget.classList.toggle("on"); show(); };
  $("#pself", b).onclick = (e) => { self = e.currentTarget.classList.toggle("on"); flow.classList.toggle("selftest", self); sents.forEach(x => x.classList.remove("peek")); show(); };
  cleanup = () => run++;
  fitPara($(".ptext", b));
};

/* trình nghe cả bài: phát / tạm dừng, lùi, tới, kéo thanh tua */
const quizBase = R.quiz;
R.quiz = function (s) {
  quizBase.call(R, s);
  if (!s.audio) return;
  const box = $("#slide");
  $(".head .hint", box).textContent = s.hint;
  const bar = el(`<div class="abar card c4"><button class="btn solid" data-a="play">${I("play", 22)} <span>Nghe cả bài</span></button><button class="btn" data-a="back">−3 giây</button><input type="range" min="0" max="1000" value="0" aria-label="Thanh tua bài nghe"><button class="btn" data-a="fwd">+3 giây</button><b class="tm">0:00 / 0:00</b></div>`);
  box.insertBefore(bar, $(".body", box));
  const a = new Audio(`media/a/${s.audio}.mp3`), range = $("input", bar), label = $('[data-a="play"] span', bar);
  a.preload = "auto";
  const mm = (x) => isFinite(x) ? `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, "0")}` : "0:00";
  const draw = () => {
    const d = a.duration || 0;
    range.value = d ? Math.round(a.currentTime / d * 1000) : 0;
    range.style.setProperty("--p", range.value / 10 + "%");
    $(".tm", bar).textContent = `${mm(a.currentTime)} / ${mm(d)}`;
    label.textContent = a.paused ? (a.currentTime > 0 && !a.ended ? "Nghe tiếp" : "Nghe cả bài") : "Tạm dừng";
  };
  ["loadedmetadata", "timeupdate", "play", "pause", "ended", "seeked"].forEach(ev => a.addEventListener(ev, draw));
  $('[data-a="play"]', bar).onclick = () => { if (a.paused) { stopAudio(); a.play().catch(() => {}); } else a.pause(); };
  $('[data-a="back"]', bar).onclick = () => { a.currentTime = Math.max(0, a.currentTime - 3); };
  $('[data-a="fwd"]', bar).onclick = () => { a.currentTime = Math.min(a.duration || 0, a.currentTime + 3); };
  range.oninput = () => { if (a.duration) a.currentTime = range.value / 1000 * a.duration; };
  bar.addEventListener("keydown", (e) => e.stopPropagation());
  $(".body", box).addEventListener("click", (e) => { if (e.target.closest(".spk,.opt,#prev,#next")) a.pause(); });
  cleanup = () => a.pause();
};

function go(i, quiet) {
  i = Math.max(0, Math.min(L.slides.length - 1, i));
  const back = i < cur;
  if (cleanup) { cleanup(); cleanup = null; }
  stopAudio(); $$("#slide video").forEach(v => { v.onpause = v.onplay = v.onended = null; v.pause(); });
  $$(".confetti, .react, .zoom").forEach(c => c.remove());
  cur = i; save.i = i; persist();
  const s = L.slides[i], box = $("#slide");
  drawRoute(s);
  box.className = "";
  R[s.type](s);
  void box.offsetWidth; if (!quiet) box.className = back ? "back" : "in";
  $("#count").textContent = `${i + 1} / ${L.slides.length}`;
  $("#prevBtn").disabled = !i; $("#nextBtn").disabled = i === L.slides.length - 1;
  history.replaceState(null, "", "#" + (i + 1));
}
window.goSlide = go;

function drawMap() {
  $("#map .lines").innerHTML = snake() + netRow();
}
function fit() {
  const k = Math.min(innerWidth / 1600, innerHeight / 900);
  $("#stage").style.transform = `translate(-50%,-50%) scale(${k})`;
}
document.addEventListener("click", (e) => {
  const sp = e.target.closest("[data-clip]"); if (sp) play(sp.dataset.clip, sp);
}, true);
document.addEventListener("click", (e) => {
  const bl = e.target.closest(".blur"); if (bl) bl.classList.add("show");
  const g = e.target.closest("[data-go]"); if (g) { $("#map").hidden = true; go(+g.dataset.go); }
});
$("#prevBtn").innerHTML = I("left", 28); $("#nextBtn").innerHTML = I("right", 28); $("#fsBtn").innerHTML = I("expand", 26); 
$("#mapBtn").innerHTML = `${I("map", 32)}<span>Bản đồ</span>`;
$("#prevBtn").onclick = () => go(cur - 1);
$("#nextBtn").onclick = () => go(cur + 1);
$("#mapBtn").onclick = () => { drawMap(); $("#map").hidden = false; };
$("#mapClose").onclick = () => $("#map").hidden = true;
$("#fsBtn").onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
const sfxIcon = () => { $("#sfxBtn").innerHTML = I(sfxOn ? "speaker" : "mute", 30); };
$("#sfxBtn").onclick = () => { sfxOn = !sfxOn; try { localStorage.setItem("sfx", sfxOn ? "on" : "off"); } catch (e) {} sfxIcon(); sfx("ok"); };
sfxIcon();
$("#contact").innerHTML = `<a class="hub" href="../index.html" title="Về trang 15 danh thắng">${I("map", 24)}15 ĐIỂM</a><span>${I("fb", 26)}TIẾNG TRUNG NHẬT ANH</span><span>${I("phone", 26)}0817716296</span><span>${I("tiktok", 26)}ANH NHẬT DẠY TIẾNG TRUNG</span>`;
/* tiếng "tách" khi bấm nút; không đè lên tiếng đúng/sai hay tiếng đọc */
document.addEventListener("click", (e) => {
  const t = e.target.closest("button, [role=button], .blur, .bubble");
  if (!t || t.closest("[data-clip], .bubble, .pa, .tw, #sfxBtn")) return;
  const page = t.matches("#prevBtn, #nextBtn");
  const since = performance.now();
  setTimeout(() => { if (lastSfx < since - 5) sfx(page ? "page" : "tap"); }, 0);
}, true);
document.addEventListener("keydown", (e) => {
  if (/INPUT|VIDEO|TEXTAREA/.test(e.target.tagName)) return;
  if (e.key === "Escape") { $("#map").hidden = true; return; }
  if (!$("#map").hidden) return;
  if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); sfx("page"); go(cur + 1); }
  if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); sfx("page"); go(cur - 1); }
});
addEventListener("resize", fit);
drawCar(); fit(); drawStars();
const fromHash = parseInt(location.hash.slice(1), 10);
go(fromHash ? fromHash - 1 : 0);
})();

/* bấm logo ở bất kỳ trang nào -> về trang chủ */
(() => {
  const css = document.createElement("style");
  css.textContent = 'img[src$="logo.png"]{cursor:pointer;transition:transform .15s}img[src$="logo.png"]:hover{transform:scale(1.06)}';
  document.head.appendChild(css);
  const mark = () => document.querySelectorAll('img[src$="logo.png"]').forEach(i => { i.title = "Về trang chủ"; i.tabIndex = 0; i.setAttribute("role", "link"); });
  const home = (e) => { if (e.target.matches && e.target.matches('img[src$="logo.png"]')) { e.preventDefault(); location.href = "../index.html"; } };
  document.addEventListener("click", home, true);
  document.addEventListener("keydown", (e) => { if (e.key === "Enter") home(e); }, true);
  document.addEventListener("pointerover", mark, true);
  mark();
})();
