/* Bản sửa chung cho 15 bài: xếp thẻ từ, tự dịch, phiên âm bài tập, bảng viết */
(() => {
  if (!window.APP) return;
  const HAN = /[㐀-鿿]/, LATIN = /[A-Za-zÀ-ỹ]/;
  const lex = window.PYLEX || {};
  const PUNC = { "，": ",", "。": ".", "！": "!", "？": "?", "、": ",", "：": ":", "；": ";" };
  const NUM = "零一二两三四五六七八九十百";
  const tone = (syl) => { const m = syl.normalize("NFD").match(/[̄́̌̀]/); return m ? { "̄": 1, "́": 2, "̌": 3, "̀": 4 }[m[0]] : 5; };
  const pinyin = (s) => {
    const t = [];
    for (let i = 0; i < s.length;) {
      let n = 0;
      for (let k = 8; k > 0; k--) if (i + k <= s.length && lex[s.substr(i, k)] !== undefined) { n = k; break; }
      if (n) { t.push({ h: s.substr(i, n), p: lex[s.substr(i, n)] }); i += n; continue; }
      if (HAN.test(s[i])) return "";           /* thiếu chữ thì không hiện còn hơn hiện sai */
      let j = i; while (j < s.length && !HAN.test(s[j])) j++;
      t.push({ x: s.slice(i, j) }); i = j;
    }
    t.forEach((a, k) => {                       /* biến điệu 一 / 不 */
      const b = t[k + 1], prev = t[k - 1];
      if (!a.h || !b || !b.h) return;
      const nt = tone(b.p.split(" ")[0]);
      if (a.h === "不") a.p = nt === 4 ? "bú" : "bù";
      if (a.h === "一" && !(prev && prev.h && /[第十月期]$/.test(prev.h)) && !NUM.includes(b.h[0])) a.p = b.h === "个" || nt === 4 ? "yí" : "yì";
    });
    let out = "";
    t.forEach(a => {
      if (a.x === undefined) { out += a.p + " "; return; }
      const x = a.x.replace(/……/g, "…").replace(/[，。！？、：；]/g, c => PUNC[c]);
      if (/^[,.!?:;…”）)]/.test(x)) out = out.replace(/ $/, "");
      out += x + (/[“(（]$/.test(x) ? "" : " ");
    });
    return out.replace(/\s+/g, " ").trim().replace(/(^|[.!?]\s+|“)([a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ])/g, (m, a, c) => a + c.toUpperCase());
  };
  window.PY_OF = pinyin;

  const $1 = (s, r = document) => r.querySelector(s), $all = (s, r = document) => [...r.querySelectorAll(s)];
  const make = (h) => { const d = document.createElement("div"); d.innerHTML = h.trim(); return d.firstElementChild; };
  const slide = $1("#slide");

  /* 1. thẻ từ: chia hàng và thu nhỏ cho vừa khung, không đè lên đề mục */
  function rack() {
    const r = $1(".rack", slide);
    if (!r) return;
    const cards = $all(".tcard", r), n = cards.length;
    if (n < 5 || cards[0].classList.contains("big")) return;
    const body = r.parentElement, bar = r.previousElementSibling;
    const H = body.clientHeight - (bar ? bar.offsetHeight : 0) - 18, Wd = r.clientWidth;
    if (H < 100 || Wd < 100) return;
    const cols = n <= 6 ? 3 : n <= 8 ? 4 : n <= 15 ? 5 : 6, rows = Math.ceil(n / cols), gap = 16;
    const h = Math.min(204, Math.floor((H - gap * (rows - 1)) / rows)), w = Math.min(300, Math.floor((Wd - gap * (cols - 1)) / cols));
    r.classList.add("fit");
    r.style.height = H + "px";
    r.style.gridTemplateColumns = `repeat(${cols},${w}px)`;
    r.style.gridAutoRows = h + "px";
    r.style.setProperty("--k", Math.min(1, h / 190).toFixed(3));
    /* gấu ở góc chỉ giữ lại khi không che thẻ */
    const gridW = cols * w + (cols - 1) * gap;
    $all(".corner", body).forEach(g => g.style.display = (Wd - gridW) / 2 < 170 ? "none" : "");
  }

  /* 2. câu ví dụ: tự dịch */
  function selfBtn(host, target, label = "Tự dịch: ẩn chữ Hán + pinyin") {
    const b = make(`<button class="btn selfbtn" aria-pressed="false">${label}</button>`);
    b.onclick = () => {
      const on = target.classList.toggle("selftest");
      b.classList.toggle("on", on); b.setAttribute("aria-pressed", on);
      b.textContent = on ? "Hiện chữ Hán + pinyin" : label;
      $all(".peek", target).forEach(x => x.classList.remove("peek"));
      $all(".hidvi", target).forEach(x => x.classList.remove("hidvi"));
    };
    host.appendChild(b);
    target.addEventListener("click", (e) => {
      if (!target.classList.contains("selftest")) return;
      const item = e.target.closest(".excard,.ex,.bubble");
      if (!item) return;
      item.classList.toggle("peek");
      if (item.classList.contains("excard")) e.stopImmediatePropagation();
    }, true);
    return b;
  }
  function examples() {
    const wrap = $1(".exwrap", slide);
    if (wrap && !wrap.dataset.self) {
      wrap.dataset.self = 1;
      const head = $1(".whead", slide);
      if (head) selfBtn($1(".tabs", head) || head, wrap);
      const hint = $1(".head .hint", slide);
      if (hint) hint.textContent = "Đọc to từng câu · bấm thẻ để che nghĩa, hoặc bật Tự dịch";
    }
    const s = window.APP.slide(), sents = $1(".sents", slide);
    if (s && s.type === "sents" && !s.reverse && sents && !sents.dataset.self) {
      sents.dataset.self = 1;
      selfBtn($1(".head", slide), $1(".list", sents));
    }
  }

  /* 3. bài khoá: bỏ đọc chậm, thêm tự dịch */
  function dialog() {
    const d = $1(".dlg", slide);
    if (!d || d.dataset.self) return;
    d.dataset.self = 1;
    const slow = $1("#slow", d); if (slow) slow.remove();
    const row = $1("#tvi", d).parentElement, chat = $1(".chat", d);
    const b = selfBtn(row, chat, "Tự dịch (ẩn Hán + pinyin)");
    b.addEventListener("click", () => {          /* khi tự dịch phải thấy tiếng Việt */
      if (chat.classList.contains("selftest") && chat.classList.contains("hide-vi")) $1("#tvi", d).click();
    });
  }

  /* 5. phiên âm nhỏ dưới chữ Hán trong phần luyện tập */
  const AREA = {
    quiz: ".answers .opt", listen: ".answers .opt", order: ".word", fill: ".bank,.frow,.blank", doors: ".rider,.door",
    vending: ".printout", sents: ".sents .list", tip: ".quick", summary: ".srow",
    group: ".group .out .card", belt: ".bag"
  };
  function addPy() {
    const s = window.APP.slide();
    const sel = s && AREA[s.type];
    if (!sel) return;
    slide.classList.add("practice", "p-" + s.type);
    $all(sel, slide).forEach(area => {
      const walker = document.createTreeWalker(area, NodeFilter.SHOW_TEXT), nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach(node => {
        let host = node.parentElement;
        const text = node.textContent.trim();
        if (!host || host.closest(".py,.vi,.k,small,.spk,.vn,.dich") || !HAN.test(text) || LATIN.test(text.replace(/\{\w+\}/g, ""))) return;
        const py = pinyin(text);
        if (!py) return;
        const alone = host.childNodes.length === 1 && !host.matches(".rider,.door");
        if (!alone) {
          const span = document.createElement("span");
          node.replaceWith(span); span.appendChild(node); host = span;
        }
        if (host.dataset.py !== py) host.dataset.py = py;
        host.classList.add("haspy");
      });
    });
    $all(".haspy", slide).forEach(h => { if (!HAN.test(h.textContent)) { h.classList.remove("haspy"); delete h.dataset.py; } });
    $all(".blank", slide).forEach(h => { if (!h.textContent.trim()) { h.classList.remove("haspy"); delete h.dataset.py; } });
  }

  /* 6. thay ô thứ tự nét bằng bảng viết cho giáo viên */
  function board() {
    const box = $1(".strokes", slide);
    if (!box) return;
    const wrap = make(`<div class="wboard">
      <div class="wbar"><b>Bảng ghi chú</b>
        ${["#3C3158", "#D93A5C", "#1F7FC4", "#1C9A6C"].map((c, i) => `<button class="dot${i ? "" : " on"}" data-c="${c}" style="--d:${c}" aria-label="Bút màu ${i + 1}"></button>`).join("")}
        <button class="wb" data-m="type">Gõ chữ</button><button class="wb" data-m="clear">Xoá bảng</button></div>
      <div class="wsheet"><div class="wtext" spellcheck="false" aria-label="Chữ ghi trên bảng"></div><canvas aria-label="Bảng viết tay"></canvas></div></div>`);
    box.replaceWith(wrap);
    const hint = $1(".head .hint", slide);
    
    const cv = $1("canvas", wrap), text = $1(".wtext", wrap), g = cv.getContext("2d");
    let color = "#3C3158", down = false;
    const size = () => {
      const w = cv.offsetWidth * 2, h = cv.offsetHeight * 2;
      if (w && h && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; }
    };
    const xy = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
    cv.onpointerdown = (e) => {
      size(); down = true; cv.setPointerCapture(e.pointerId);
      g.lineWidth = 8; g.lineCap = g.lineJoin = "round"; g.strokeStyle = color;
      const [x, y] = xy(e); g.beginPath(); g.moveTo(x, y); g.lineTo(x + .1, y); g.stroke();
    };
    cv.onpointermove = (e) => { if (down) { g.lineTo(...xy(e)); g.stroke(); } };
    cv.onpointerup = cv.onpointercancel = () => down = false;
    const typing = (on) => {
      wrap.classList.toggle("typing", on); $1('[data-m="type"]', wrap).classList.toggle("on", on);
      text.contentEditable = on; if (on) text.focus(); else text.blur();
    };
    $all(".dot", wrap).forEach(d => d.onclick = () => {
      color = d.dataset.c; text.style.color = color;
      $all(".dot", wrap).forEach(x => x.classList.toggle("on", x === d));
      if (wrap.classList.contains("typing")) text.focus();
    });
    $1('[data-m="type"]', wrap).onclick = () => typing(!wrap.classList.contains("typing"));
    $1('[data-m="clear"]', wrap).onclick = () => { g.clearRect(0, 0, cv.width, cv.height); text.textContent = ""; };
    /* gõ trên bảng thì không lật slide */
    ["keydown", "keyup", "keypress"].forEach(ev => wrap.addEventListener(ev, (e) => { if (text.isContentEditable) e.stopPropagation(); }));
    requestAnimationFrame(size);
  }

  /* máy bán vé: thêm vé luyện dịch (câu trong PPT, bài 8-15) */
  function translate() {
    const s = window.APP.slide(), vend = $1(".vend", slide);
    const rows = (window.DICH || {})[window.LESSON.no];
    if (!s || s.type !== "vending" || !vend || !rows || vend.dataset.dich) return;
    vend.dataset.dich = 1;
    const out = $1(".printout", vend), head = $1(".head", slide), hint = $1(".hint", head), start = out.innerHTML;
    const tabs = make(`<span class="vtabs"><button class="btn on" data-m="sit">Vé tình huống</button><button class="btn" data-m="tr">Vé luyện dịch · ${rows.length} câu</button></span>`);
    head.insertBefore(tabs, hint);
    let mode = "sit", i = -1, saved = null;
    const ticket = (k) => {
      i = (k + rows.length) % rows.length;
      const [vi, zh, py] = rows[i];
      out.className = "printout dich";
      out.innerHTML = `<div class="no">Luyện dịch · Vé ${i + 1}/${rows.length}</div><div class="q">${vi}</div><div class="ans blur"><div class="zh">${zh}</div><div class="py">${py}</div></div>
        <div class="row center"><button class="btn" data-a="prev">Câu trước</button><button class="btn solid" data-a="show">Đáp án mẫu</button><button class="btn" data-a="next">Câu sau</button><button class="btn" data-a="all">Cả danh sách</button></div>`;
      void out.offsetWidth; out.classList.add("new");
    };
    const list = () => {
      out.className = "printout dich all";
      out.innerHTML = `<div class="no">Luyện dịch các câu sau</div><ol class="${rows.length > 10 ? "many" : ""}">${rows.map((r, k) => `<li><button data-k="${k}">${k + 1}. ${r[0]}</button></li>`).join("")}</ol>`;
    };
    out.addEventListener("click", (e) => {
      if (mode !== "tr") return;
      const b = e.target.closest("button"), ans = e.target.closest(".ans");
      if (ans) ans.classList.toggle("show");
      if (!b) return;
      if (b.dataset.k !== undefined) ticket(+b.dataset.k);
      else if (b.dataset.a === "prev") ticket(i - 1);
      else if (b.dataset.a === "next") ticket(i + 1);
      else if (b.dataset.a === "show") $1(".ans", out).classList.toggle("show");
      else if (b.dataset.a === "all") list();
    });
    vend.addEventListener("click", (e) => {           /* nút Mua vé in câu dịch kế tiếp */
      if (mode === "tr" && e.target.closest("#buy")) { e.stopPropagation(); ticket(i + 1); }
    }, true);
    $all(".btn", tabs).forEach(b => b.onclick = () => {
      if (b.dataset.m === mode) return;
      mode = b.dataset.m;
      $all(".btn", tabs).forEach(x => x.classList.toggle("on", x === b));
      vend.classList.toggle("tr", mode === "tr");
      if (mode === "tr") { saved = [...out.childNodes]; out.replaceChildren(); list(); }
      else { out.className = "printout"; if (saved && saved.length) out.replaceChildren(...saved); else out.innerHTML = start; }
    });
  }

  /* thanh đầu từ vựng: giữ một hàng, chữ dài thì thu nhỏ đều */
  function fitHead() {
    const h = $1(".whead", slide);
    if (!h) return;
    let k = 1; h.style.setProperty("--k", k);
    while (h.scrollWidth > h.clientWidth + 1 && k > .55) { k -= .03; h.style.setProperty("--k", k.toFixed(2)); }
  }

  /* hội thoại dài: thu nhỏ đều các bong bóng cho vừa khung */
  function fitChat() {
    const c = $1(".chat", slide);
    if (!c) return;
    const msgs = $all(".msg", c);
    if (!msgs.length) return;
    const over = () => msgs[msgs.length - 1].getBoundingClientRect().bottom > c.getBoundingClientRect().bottom + 1;
    let k = 1; msgs.forEach(m => m.style.zoom = 1);
    while (over() && k > .6) { k -= .025; msgs.forEach(m => m.style.zoom = k.toFixed(3)); }
  }

  let busy = false;
  const decorate = () => {
    if (busy) return;
    busy = true;
    try { rack(); examples(); dialog(); board(); translate(); addPy(); fitHead(); fitChat(); } catch (e) { console.error(e); }
    busy = false;
  };
  new MutationObserver(() => {
    const s = window.APP.slide();
    if (!(s && AREA[s.type])) slide.classList.remove("practice");
    [...slide.classList].filter(c => c.startsWith("p-") && c !== "p-" + (s && s.type)).forEach(c => slide.classList.remove(c));
    decorate();
  }).observe(slide, { childList: true, subtree: true });
  document.fonts && document.fonts.ready.then(decorate);
  decorate();
})();
