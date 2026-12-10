// triage-studio.js — Standalone Visual Level Authoring Tool for Code Blue: Xenomed
let parsedSentences = [];
let tagMode = "target"; // "target" | "trap"
let targetIds = new Set();
let trapMap = {};
let questions = [];

const nodesWrap = document.getElementById("parsedNodesWrap");
const queueInfo = document.getElementById("studioQueueInfo");
const previewEl = document.getElementById("studioJsonPreview");

function parseText() {
  const raw = document.getElementById("studioRawText").value.trim();
  const chunks = raw.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [];
  parsedSentences = chunks.map((txt, idx) => ({
    id: `s${idx + 1}`,
    text: txt.trim()
  })).filter((s) => s.text.length > 0);
  targetIds.clear();
  trapMap = {};
  renderNodes();
  refreshPreview();
}

function renderNodes() {
  nodesWrap.textContent = "";
  for (const s of parsedSentences) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "studio-sentence-node";
    if (targetIds.has(s.id)) btn.classList.add("target");
    else if (trapMap[s.id]) btn.classList.add("trap");
    btn.textContent = `[${s.id}] ${s.text}`;
    btn.addEventListener("click", () => {
      if (tagMode === "target") {
        delete trapMap[s.id];
        if (targetIds.has(s.id)) targetIds.delete(s.id);
        else targetIds.add(s.id);
      } else {
        targetIds.delete(s.id);
        if (trapMap[s.id]) delete trapMap[s.id];
        else trapMap[s.id] = document.getElementById("studioTrapHint").value.trim() || "Red herring distractor!";
      }
      renderNodes();
    });
    nodesWrap.appendChild(btn);
  }
}

function buildWardJson() {
  const title = document.getElementById("studioTitle").value.trim() || "Custom Ward";
  return {
    id: "ward_custom_" + Date.now(),
    title,
    difficulty: `CUSTOM · ${questions.length} Qs`,
    brief: "Teacher-authored clinical close-reading ward exported from Visual Triage Studio.",
    tabs: [{ id: "main", label: "PASSAGE" }],
    sections: [
      {
        id: "sec_main",
        tabId: "main",
        phase: "onset",
        phaseLabel: "CLINICAL CASE",
        title,
        paragraphs: [{ sentences: parsedSentences }]
      }
    ],
    questions
  };
}

function refreshPreview() {
  queueInfo.textContent = `${questions.length} QUESTION${questions.length === 1 ? "" : "S"} QUEUED`;
  previewEl.textContent = JSON.stringify(buildWardJson(), null, 2);
}

document.getElementById("btnParsePassage").addEventListener("click", parseText);
document.getElementById("modeBiomarker").addEventListener("click", () => { tagMode = "target"; });
document.getElementById("modeTrap").addEventListener("click", () => { tagMode = "trap"; });

document.getElementById("btnAddQuestion").addEventListener("click", () => {
  if (parsedSentences.length === 0) parseText();
  const prompt = document.getElementById("studioPrompt").value.trim();
  const options = document.getElementById("studioOptions").value.split("\n").map((s) => s.trim()).filter(Boolean);
  const req = targetIds.size > 0 ? [...targetIds] : [parsedSentences[0]?.id || "s1"];
  questions.push({
    id: `cq_${questions.length + 1}`,
    skill: "Literal Recall",
    prompt,
    requiredSentenceIds: req,
    redHerrings: { ...trapMap },
    options: options.slice(0, 4),
    correctIndex: 0,
    explanation: `Supported by sentence(s): ${req.join(", ")}.`
  });
  targetIds.clear();
  trapMap = {};
  renderNodes();
  refreshPreview();
});

document.getElementById("btnExportJson").addEventListener("click", () => {
  const data = JSON.stringify(buildWardJson(), null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "custom_ward_xenomed.json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

parseText();
