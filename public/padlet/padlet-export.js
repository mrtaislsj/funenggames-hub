// Printable A4 Classroom Worksheet / Handout Exporter for Class Pinboard
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatAuthorTag(p) {
  const cls = p.author_class || "";
  const num =
    p.author_class_number !== null && p.author_class_number !== undefined && String(p.author_class_number).trim() !== ""
      ? `No. ${String(p.author_class_number).padStart(2, "0")}`
      : "";
  const name = p.author_display_name || "Student";
  return [cls, num, "—", name].filter(Boolean).join(" ");
}

function renderCardHtml(p) {
  const badges = [];
  if (Number(p.is_golden_pin) === 1) badges.push('<span class="badge gold">GOLDEN PIN</span>');
  if (Number(p.vocab_matched) === 1) badges.push('<span class="badge vocab">VOCAB STAR</span>');
  if (Number(p.word_wizard) === 1) badges.push('<span class="badge wizard">WORD WIZARD</span>');
  if (Number(p.is_hall_of_fame) === 1) badges.push('<span class="badge hof">HALL OF FAME</span>');

  const imgHtml = p.image_url
    ? `<div class="note-img-wrap"><img src="${esc(p.image_url)}" alt="Student illustration" referrerpolicy="no-referrer" /></div>`
    : "";

  return `
    <article class="note-card${Number(p.is_golden_pin) === 1 ? " is-golden" : ""}">
      <div class="note-head">
        <strong>${esc(formatAuthorTag(p))}</strong>
        <span class="likes">${Number(p.likes_count || 0)} Likes</span>
      </div>
      ${badges.length > 0 ? `<div class="badge-row">${badges.join(" ")}</div>` : ""}
      ${imgHtml}
      <p class="note-body">${esc(p.body_text)}</p>
    </article>`;
}

export function exportPadletBoardHandout(board, posts = []) {
  if (!board) return;
  const approved = (posts || []).filter((p) => p.status === "approved" && !p.sealed);
  const dateStr = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });

  let contentHtml = "";
  if (board.layout_type === "split_2" || board.layout_type === "columns") {
    const cols = Array.isArray(board.columns) && board.columns.length > 0 ? board.columns : ["Column 1", "Column 2"];
    const colHtml = cols
      .map((colTitle, idx) => {
        const colPosts = approved.filter((p) => Number(p.column_index || 0) === idx);
        return `
          <section class="lane">
            <h3 class="lane-title">${esc(colTitle)} (${colPosts.length})</h3>
            <div class="lane-cards">
              ${colPosts.length > 0 ? colPosts.map(renderCardHtml).join("") : '<div class="empty">No notes in this column.</div>'}
            </div>
          </section>`;
      })
      .join("");
    contentHtml = `<div class="lanes lanes-${cols.length}">${colHtml}</div>`;
  } else if (board.layout_type === "comic_4") {
    const labels =
      Array.isArray(board.columns) && board.columns.length === 4
        ? board.columns
        : ["Beginning", "Next", "Problem", "Ending"];
    const maxRow = Math.max(
      0,
      Number(board.comic_rows || 1) - 1,
      ...approved.map((p) => Number(p.comic_row || 0))
    );
    const rows = [];
    for (let r = 0; r <= maxRow; r += 1) {
      const panels = [0, 1, 2, 3].map((cIdx) => {
        const match = approved.find((p) => Number(p.comic_row || 0) === r && Number(p.column_index || 0) === cIdx);
        return `
          <div class="comic-panel">
            <div class="comic-panel-label">Panel ${cIdx + 1}: ${esc(labels[cIdx])}</div>
            ${match ? renderCardHtml(match) : '<div class="empty">Open panel</div>'}
          </div>`;
      });
      rows.push(`
        <section class="comic-strip">
          <h3 class="lane-title">Comic Strip #${r + 1}</h3>
          <div class="comic-grid">${panels.join("")}</div>
        </section>`);
    }
    contentHtml = rows.join("");
  } else {
    contentHtml = `
      <div class="wall-grid">
        ${approved.length > 0 ? approved.map(renderCardHtml).join("") : '<div class="empty">No approved notes yet.</div>'}
      </div>`;
  }

  const vocabHtml =
    Array.isArray(board.vocab) && board.vocab.length > 0
      ? `<div class="vocab-box"><strong>Target Vocabulary Bank:</strong> ${board.vocab.map((w) => `<span class="vchip">${esc(w)}</span>`).join(" ")}</div>`
      : "";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${esc(board.class_name)} — ${esc(board.title)} (Class Pinboard Handout)</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: "Nunito", "Segoe UI", Arial, sans-serif;
      color: #0f172a;
      background: #f8fafc;
      margin: 0;
      padding: 20px;
    }
    .toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #0f172a;
      color: #f8fafc;
      padding: 10px 16px;
      border-radius: 10px;
      margin-bottom: 18px;
    }
    .toolbar button {
      font-family: inherit;
      font-weight: 800;
      font-size: 14px;
      padding: 8px 16px;
      border-radius: 8px;
      border: 0;
      cursor: pointer;
      margin-left: 8px;
    }
    .btn-print { background: #10b981; color: #ffffff; }
    .btn-close { background: #334155; color: #f8fafc; }
    .sheet {
      max-width: 980px;
      margin: 0 auto;
      background: #ffffff;
      border: 2px solid #cbd5e1;
      border-radius: 12px;
      padding: 24px;
    }
    .school-kicker {
      font-size: 12px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #475569;
    }
    .head-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      border-bottom: 2px solid #0f172a;
      padding-bottom: 12px;
      margin-bottom: 14px;
    }
    h1 { margin: 4px 0 0; font-size: 22px; }
    .meta { text-align: right; font-size: 13px; font-weight: 700; color: #334155; }
    .student-lines {
      display: flex;
      gap: 24px;
      font-size: 13px;
      font-weight: 700;
      margin-bottom: 12px;
      color: #334155;
    }
    .prompt-box {
      background: #f1f5f9;
      border-left: 4px solid #0284c7;
      padding: 10px 14px;
      border-radius: 6px;
      font-size: 15px;
      font-weight: 700;
      margin-bottom: 12px;
    }
    .vocab-box {
      margin-bottom: 16px;
      font-size: 13px;
    }
    .vchip {
      display: inline-block;
      background: #ecfdf5;
      border: 1px solid #10b981;
      color: #065f46;
      font-weight: 800;
      padding: 2px 8px;
      border-radius: 999px;
      margin: 2px 3px;
    }
    .wall-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 12px;
    }
    .lanes {
      display: grid;
      gap: 12px;
    }
    .lanes-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .lanes-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .lanes-4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
    .lane {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      padding: 10px;
    }
    .lane-title {
      margin: 0 0 10px;
      font-size: 15px;
      border-bottom: 2px solid #94a3b8;
      padding-bottom: 5px;
    }
    .lane-cards { display: flex; flex-direction: column; gap: 10px; }
    .comic-strip { margin-bottom: 16px; }
    .comic-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 10px;
    }
    .comic-panel {
      border: 2px solid #1e293b;
      border-radius: 8px;
      padding: 8px;
      background: #fffbeb;
    }
    .comic-panel-label {
      font-size: 12px;
      font-weight: 900;
      text-transform: uppercase;
      margin-bottom: 6px;
      color: #1e293b;
    }
    .note-card {
      border: 1.5px solid #94a3b8;
      border-radius: 8px;
      padding: 10px;
      background: #fffef5;
      break-inside: avoid;
    }
    .note-card.is-golden {
      border: 2px solid #d97706;
      background: #fefce8;
    }
    .note-head {
      display: flex;
      justify-content: space-between;
      font-size: 12px;
      color: #334155;
      margin-bottom: 6px;
    }
    .badge-row { margin-bottom: 6px; }
    .badge {
      display: inline-block;
      font-size: 10px;
      font-weight: 900;
      padding: 2px 6px;
      border-radius: 4px;
      margin-right: 3px;
    }
    .badge.gold { background: #fef08a; color: #854d0e; border: 1px solid #eab308; }
    .badge.vocab { background: #d1fae5; color: #065f46; border: 1px solid #10b981; }
    .badge.wizard { background: #ede9fe; color: #5b21b6; border: 1px solid #8b5cf6; }
    .badge.hof { background: #ffedd5; color: #9a3412; border: 1px solid #f97316; }
    .note-img-wrap img {
      width: 100%;
      max-height: 130px;
      object-fit: cover;
      border-radius: 6px;
      margin-bottom: 6px;
      border: 1px solid #cbd5e1;
    }
    .note-body {
      margin: 0;
      font-size: 14px;
      line-height: 1.45;
      white-space: pre-wrap;
      word-break: break-word;
    }
    .empty {
      font-size: 12px;
      color: #64748b;
      font-style: italic;
      padding: 8px 0;
    }
    @media print {
      body { background: #ffffff; padding: 0; }
      .toolbar { display: none !important; }
      .sheet { border: 0; padding: 0; max-width: 100%; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <span><strong>Class Pinboard Printable Handout</strong> — ${esc(board.class_name)} (${approved.length} approved notes)</span>
    <div>
      <button type="button" class="btn-print" onclick="window.print()">Print / Save as PDF</button>
      <button type="button" class="btn-close" onclick="window.close()">Close</button>
    </div>
  </div>

  <div class="sheet">
    <div class="head-row">
      <div>
        <div class="school-kicker">Shek Lei St. John's Catholic Primary School · English Pinboard</div>
        <h1>Class ${esc(board.class_name)} — ${esc(board.title)}</h1>
      </div>
      <div class="meta">
        <div>Date: ${esc(dateStr)}</div>
        <div>Approved Notes: ${approved.length}</div>
      </div>
    </div>

    <div class="student-lines">
      <span>Name: ___________________________</span>
      <span>Class: ${esc(board.class_name)} ( No. ____ )</span>
      <span>Favourite Note #: ________</span>
    </div>

    ${board.prompt_text ? `<div class="prompt-box">Writing Prompt: ${esc(board.prompt_text)}</div>` : ""}
    ${vocabHtml}
    ${contentHtml}
  </div>
</body>
</html>`;

  const win = window.open("", "_blank", "noopener,width=1020,height=800");
  if (!win) {
    // Fallback downloadable HTML handout if popup blocker prevents window.open
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pinboard-${board.class_name}-${board.id}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
}
