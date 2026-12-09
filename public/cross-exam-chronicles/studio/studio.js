// Cross-Exam Chronicles — Standalone Educator Case Studio Logic (ZERO SVG, ZERO Line Numbers)

let sentences = [];
let clickMode = "evidence"; // evidence | trap
let selectedEvidence = new Set();
let selectedTraps = new Map();
const questions = [];

const rawEl = document.getElementById("raw-passage");
const previewEl = document.getElementById("parsed-preview");
const summaryEl = document.getElementById("tag-summary");
const qListEl = document.getElementById("q-list");
const qCountEl = document.getElementById("q-count");

function renderPreview() {
  previewEl.innerHTML = "";
  sentences.forEach((s, idx) => {
    const span = document.createElement("span");
    span.className = "parsed-sent";
    if (selectedEvidence.has(s.id)) span.classList.add("sel-ev");
    else if (selectedTraps.has(s.id)) span.classList.add("sel-trap");
    span.textContent = s.text;
    span.addEventListener("click", () => {
      if (clickMode === "evidence") {
        selectedTraps.delete(s.id);
        if (selectedEvidence.has(s.id)) selectedEvidence.delete(s.id);
        else selectedEvidence.add(s.id);
      } else {
        selectedEvidence.delete(s.id);
        if (selectedTraps.has(s.id)) selectedTraps.delete(s.id);
        else {
          const msg = prompt("Enter custom witness counter-argument for this keyword trap:", "Aha! That's a distractor—look closer!");
          if (msg) selectedTraps.set(s.id, msg);
        }
      }
      renderPreview();
    });
    previewEl.appendChild(span);
    if (idx < sentences.length - 1) previewEl.appendChild(document.createTextNode(" "));
  });
  summaryEl.textContent = `Evidence: ${selectedEvidence.size} | Traps: ${selectedTraps.size}`;
}

document.getElementById("btn-parse").addEventListener("click", () => {
  const raw = rawEl.value.trim();
  if (!raw) return;
  const parts = raw.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g) || [raw];
  sentences = parts
    .map((t) => t.trim())
    .filter(Boolean)
    .map((text, i) => ({ id: `s${i + 1}`, text }));
  selectedEvidence.clear();
  selectedTraps.clear();
  renderPreview();
});

document.getElementById("btn-mode-ev").addEventListener("click", (e) => {
  clickMode = "evidence";
  e.currentTarget.classList.add("px-btn-gold");
  document.getElementById("btn-mode-trap").classList.remove("px-btn-gold");
});

document.getElementById("btn-mode-trap").addEventListener("click", (e) => {
  clickMode = "trap";
  e.currentTarget.classList.add("px-btn-gold");
  document.getElementById("btn-mode-ev").classList.remove("px-btn-gold");
});

document.getElementById("btn-add-q").addEventListener("click", () => {
  if (selectedEvidence.size === 0) {
    alert("Select at least one Evidence sentence in the passage first!");
    return;
  }
  const promptText = document.getElementById("q-prompt").value.trim();
  if (!promptText) {
    alert("Enter a question prompt!");
    return;
  }
  const qNum = questions.length + 1;
  questions.push({
    id: `q${qNum}`,
    number: qNum,
    part: "Custom Cross-Examination",
    skill: document.getElementById("q-skill").value,
    witness: "grandpa",
    evidenceType: selectedEvidence.size > 1 ? "dual" : "single",
    requiredEvidence: [...selectedEvidence],
    targetParagraph: "p1",
    testimony: document.getElementById("q-testimony").value.trim() || "Prove your claim with exact evidence!",
    prompt: promptText,
    options: [
      { key: "A", text: document.getElementById("opt-a").value.trim() || "Option A" },
      { key: "B", text: document.getElementById("opt-b").value.trim() || "Option B" },
      { key: "C", text: document.getElementById("opt-c").value.trim() || "Option C" },
      { key: "D", text: document.getElementById("opt-d").value.trim() || "Option D" }
    ],
    correctKey: document.getElementById("q-correct").value,
    explanation: document.getElementById("q-expl").value.trim() || "Verified by textual evidence.",
    traps: Object.fromEntries(selectedTraps.entries())
  });

  selectedEvidence.clear();
  selectedTraps.clear();
  renderPreview();
  qCountEl.textContent = String(questions.length);
  qListEl.innerHTML = questions
    .map((q) => `<div style="padding:4px 0; border-bottom:1px solid #4a2e1b;"><strong>Q${q.number}:</strong> ${q.prompt} (${q.requiredEvidence.join(", ")})</div>`)
    .join("");
});

document.getElementById("btn-export-case").addEventListener("click", () => {
  const payload = {
    id: "custom_case_" + Date.now(),
    caseNumber: "CUSTOM CASE",
    title: document.getElementById("case-title").value.trim() || "Custom Case",
    bossComposureMax: Math.max(400, questions.length * 100),
    sections: [
      {
        id: "sec_custom",
        heading: document.getElementById("case-title").value.trim() || "Reading Passage",
        witness: "grandpa",
        paragraphs: [{ id: "p1", sentences }]
      }
    ],
    questions
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "custom_case.json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
});
