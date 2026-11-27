/* Bộ icon vẽ riêng cho bài giảng (không dùng emoji). I("tên") trả về SVG hai tông màu. */
(() => {
const D = "var(--ic,#4A3B63)", A = "var(--ia,#FF9EBB)", B = "#FFD56B", C = "#7FD6C2", W = "#fff";
const s = `stroke="${D}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"`;
const P = {
  ticket: `<path d="M4 9h24v5a3 3 0 0 0 0 6v4H4v-4a3 3 0 0 0 0-6z" fill="${B}" ${s}/><path d="M20 10v13" stroke="${D}" stroke-width="2" stroke-dasharray="2 3"/><path d="M8 14h8M8 19h6" ${s}/>`,
  suitcase: `<rect x="6" y="10" width="20" height="17" rx="4" fill="${A}" ${s}/><path d="M12 10V6h8v4M11 15v8M21 15v8" fill="none" ${s}/><circle cx="10" cy="29" r="1.6" fill="${D}"/><circle cx="22" cy="29" r="1.6" fill="${D}"/>`,
  brush: `<path d="M20 4l8 8-11 11-8-8z" fill="${C}" ${s}/><path d="M9 15l8 8c-1 5-7 6-13 5 3-2 1-5 2-8 .6-2.6 1.6-4 3-5z" fill="${D}" ${s}/>`,
  chat: `<path d="M3 6h19v13H12l-6 5v-5H3z" fill="${C}" ${s}/><path d="M24 12h5v12h-3v4l-5-4h-7v-3" fill="${B}" ${s}/><path d="M8 12h9" ${s}/>`,
  signal: `<rect x="10" y="3" width="12" height="22" rx="6" fill="${D}"/><circle cx="16" cy="9" r="3" fill="${A}"/><circle cx="16" cy="16" r="3" fill="${B}"/><path d="M16 25v4M11 29h10" ${s}/>`,
  gate: `<path d="M4 28V8a3 3 0 0 1 3-3h4v23zM28 28V8a3 3 0 0 0-3-3h-4v23z" fill="${C}" ${s}/><path d="M11 15l5 2-5 2zM21 15l-5 2 5 2z" fill="${A}" ${s}/>`,
  ear: `<path d="M6 20v-4a10 10 0 0 1 20 0v4" fill="none" ${s}/><rect x="3" y="18" width="8" height="10" rx="4" fill="${A}" ${s}/><rect x="21" y="18" width="8" height="10" rx="4" fill="${A}" ${s}/>`,
  train: `<rect x="6" y="3" width="20" height="22" rx="7" fill="${A}" ${s}/><rect x="10" y="8" width="12" height="7" rx="2" fill="${W}" ${s}/><circle cx="11.5" cy="20" r="1.8" fill="${D}"/><circle cx="20.5" cy="20" r="1.8" fill="${D}"/><path d="M11 25l-4 5M21 25l4 5M9 28h14" fill="none" ${s}/>`,
  map: `<path d="M3 8l8-3 10 4 8-3v19l-8 3-10-4-8 3z" fill="${B}" ${s}/><path d="M11 5v19M21 9v19" ${s}/><circle cx="16" cy="15" r="3" fill="${A}" ${s}/>`,
  play: `<path d="M10 6l17 10-17 10z" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>`,
  sound: `<path d="M4 12h6l8-7v22l-8-7H4z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M22 11q4 5 0 10M25 7q8 9 0 18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>`,
  music: `<path d="M12 23V7l15-3v16" fill="none" ${s}/><ellipse cx="8.5" cy="23.5" rx="5" ry="4" fill="${A}" ${s}/><ellipse cx="23.5" cy="20.5" rx="5" ry="4" fill="${C}" ${s}/>`,
  redo: `<path d="M26 12a11 11 0 1 0 1 8" fill="none" ${s}/><path d="M27 4v9h-9" fill="none" ${s}/>`,
  eye: `<path d="M2 16q14-16 28 0-14 16-28 0z" fill="${W}" ${s}/><circle cx="16" cy="16" r="5" fill="${C}" ${s}/>`,
  pencil: `<path d="M5 27l2-8L21 5l6 6-14 14z" fill="${B}" ${s}/><path d="M18 8l6 6M7 19l6 6" ${s}/>`,
  link: `<rect x="2" y="9" width="13" height="13" rx="4" fill="${A}" ${s}/><rect x="17" y="9" width="13" height="13" rx="4" fill="${C}" ${s}/><path d="M12 15.500h8" ${s}/>`,
  star: `<path d="M16 3l3.800 8.200 9 1-6.700 6.100 1.900 8.900L16 22.700l-8 4.500 1.900-8.900-6.700-6.100 9-1z" fill="${B}" ${s}/>`,
  check: `<circle cx="16" cy="16" r="13" fill="${C}" ${s}/><path d="M9 16l5 5 9-10" fill="none" stroke="${W}" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round"/>`,
  left: `<path d="M20 7l-10 9 10 9" fill="none" stroke="currentColor" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/>`,
  right: `<path d="M12 7l10 9-10 9" fill="none" stroke="currentColor" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/>`,
  expand: `<path d="M4 11V4h7M21 4h7v7M28 21v7h-7M11 28H4v-7" fill="none" stroke="currentColor" stroke-width="3.200" stroke-linecap="round"/>`,
  flag: `<path d="M7 3v27" ${s}/><path d="M7 5h20l-4 6 4 6H7z" fill="${A}" ${s}/>`,
  egg: `<path d="M16 3c6 0 11 11 11 17a11 10 0 0 1-22 0C5 14 10 3 16 3z" fill="${B}" ${s}/><path d="M6 18l5 3 5-4 5 4 5-3" fill="none" ${s}/>`,
  gift: `<rect x="5" y="12" width="22" height="16" rx="3" fill="${C}" ${s}/><path d="M3 12h26M16 12v16M16 11c-8 0-10-8-4-7 3 1 4 7 4 7s1-6 4-7c6-1 4 7-4 7z" fill="${A}" ${s}/>`,
  speaker: `<path d="M5 12h5l7-6v20l-7-6H5z" fill="${A}" ${s}/><path d="M21 12q3 4 0 8M24.5 8q6 8 0 16" fill="none" ${s}/>`,
  mute: `<path d="M5 12h5l7-6v20l-7-6H5z" fill="#D9D4E8" ${s}/><path d="M21 12l8 8M29 12l-8 8" fill="none" ${s}/>`,
  fb: `<rect x="2" y="2" width="28" height="28" rx="8" fill="#4C7BE0"/><path d="M19 30V19h4l.600-4.500H19v-2.600q0-2.200 2.500-2.200H24V6q-1.500-.300-3.300-.300-5 0-5 5.100v3.700H11.500V19h4.200v11z" fill="#fff"/>`,
  phone: `<circle cx="16" cy="16" r="14" fill="#35B779"/><path d="M11 8l3.500 5-2 2.500q2.500 5 7.500 7.500l2.500-2 5 3.500q-1 4-5 3.500C13 27 5 19 4.500 10.500q0-3 6.500-2.500z" fill="#fff" transform="translate(2 1) scale(.86)"/>`,
  tiktok: `<circle cx="16" cy="16" r="14" fill="#16131F"/><path d="M17 7h3q.500 4.500 5 5v3.200q-2.800 0-5-1.500v6.800a6 6 0 1 1-6-6h.800v3.300a2.800 2.800 0 1 0 2.200 2.700z" fill="#fff" stroke="#25F4EE" stroke-width=".8"/>`,
  heart: `<path d="M16 28C-4 16 6 0 16 10 26 0 36 16 16 28z" fill="${A}" ${s}/>`,
  book: `<path d="M3 6q7-3 13 1 6-4 13-1v20q-7-3-13 1-6-4-13-1z" fill="${W}" ${s}/><path d="M16 7v20" ${s}/>`
};
window.I = (name, size = 28) => `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true">${P[name] || ""}</svg>`;
})();
