// La page des exemples : data/examples.json (matthew/vitrine.py → examples), la copie exacte du
// dernier envoi à Kaggle, filtrée par la liste blanche. Les libellés d'outils viennent de
// data/vitrine.json (tools[]). Rien n'est inventé ici : on trie, on cherche, on affiche.
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function pickLang() {
  const q = new URLSearchParams(location.search).get("lang");
  if (q === "en" || q === "fr") return q;
  try { const s = localStorage.getItem("matthew-lang"); if (s === "en" || s === "fr") return s; } catch { /* rien */ }
  return (navigator.language || "fr").toLowerCase().startsWith("fr") ? "fr" : "en";
}
const LANG = pickLang();
const I18N = {
  fr: {
    title: "Matthew — ce qu'il apprend, exemple par exemple",
    h: "Ce qu'il apprend, <em>exemple par exemple.</em>",
    lede: (d) => `Voici les vrais exemples du dernier entraînement (envoi du ${d}) : une demande, et ce que Matthew doit apprendre à faire — appeler le bon outil avec les bons réglages, répondre simplement, ou refuser. Les demandes sont inventées par des modèles ouverts puis vérifiées par un second modèle : aucune ne vient de la vie réelle de son utilisateur.`,
    f_total: "exemples envoyés", f_shown: "publiés ici", f_train: "pour apprendre", f_eval: "gardés pour l'examen", f_base: "modèle de base",
    q: "Chercher une demande, un outil, un mot…", all_tools: "Tous les savoir-faire", all_kinds: "Tous les genres", all_splits: "Apprentissage et examen",
    k_tool: "Appel d'outil", k_conv: "Conversation", k_refus: "Refus", k_renamed: "Outil renommé (exercice)",
    s_train: "Apprentissage", s_eval: "Examen", rand: "Un au hasard", more: (n) => `Voir ${n} de plus`,
    count: (n, t) => `${n.toLocaleString("fr-FR")} exemple${n > 1 ? "s" : ""} sur ${t.toLocaleString("fr-FR")}`,
    eval: "examen — jamais appris", train: "apprentissage", conv: "Il répond simplement :", refus: "Il refuse :",
    renamed: "Le nom de l'outil est tiré au hasard : Matthew doit le reconnaître à sa description, pas à son nom.",
    note: (d) => `Retirés de cette page par prudence, alors qu'ils servent à l'entraînement : ${d}. Les demandes « examen » ne sont jamais apprises : elles mesurent ce que Matthew a retenu. L'ancien nom de l'assistant est remplacé par « Matthew ».`,
    none: "aucun", back: "← Matthew", empty: "Aucun exemple publié pour l'instant.",
    why: { "chemin ou lien": "chemin ou lien", "coordonnée ou secret": "coordonnée", "trop long": "trop long", "nom de l'hôte": "ancien nom",
      "texte du journal réel": "trop proche d'une vraie conversation", "pas synthétique": "pas synthétique", "outil inconnu": "outil inconnu", "vide": "vide" },
  },
  en: {
    title: "Matthew — what it learns, example by example",
    h: "What it learns, <em>example by example.</em>",
    lede: (d) => `These are the real examples from the latest training run (sent on ${d}): a request, and what Matthew has to learn to do — call the right tool with the right settings, simply answer, or decline. Requests are written by open models and checked by a second model: none comes from its user's real life. Examples are in French, like Matthew.`,
    f_total: "examples sent", f_shown: "published here", f_train: "to learn from", f_eval: "kept for the exam", f_base: "base model",
    q: "Search a request, a tool, a word…", all_tools: "All skills", all_kinds: "All kinds", all_splits: "Training and exam",
    k_tool: "Tool call", k_conv: "Conversation", k_refus: "Decline", k_renamed: "Renamed tool (drill)",
    s_train: "Training", s_eval: "Exam", rand: "Random one", more: (n) => `Show ${n} more`,
    count: (n, t) => `${n.toLocaleString("en-GB")} example${n > 1 ? "s" : ""} of ${t.toLocaleString("en-GB")}`,
    eval: "exam — never learned", train: "training", conv: "It simply answers:", refus: "It declines:",
    renamed: "The tool's name is random: Matthew has to recognise it from its description, not its name.",
    note: (d) => `Left off this page out of caution, though they are used for training: ${d}. Exam requests are never learned: they measure what Matthew kept. The assistant's old name is replaced with "Matthew".`,
    none: "none", back: "← Matthew", empty: "No examples published yet.",
    why: { "chemin ou lien": "path or link", "coordonnée ou secret": "contact detail", "trop long": "too long", "nom de l'hôte": "old name",
      "texte du journal réel": "too close to a real conversation", "pas synthétique": "not synthetic", "outil inconnu": "unknown tool", "vide": "empty" },
  },
};
const T = (k, ...a) => { const v = I18N[LANG][k] ?? I18N.fr[k]; return typeof v === "function" ? v(...a) : v; };
const LOC = LANG === "fr" ? "fr-FR" : "en-GB";
const PAGE = 40;
const RENAMED = /^fn_[0-9a-f]{6}$/;
let ALL = [], VIEW = [], shown = 0, LABELS = {};

const kindOf = (e) => (e.tool ? (RENAMED.test(e.tool) ? "renamed" : "tool") : e.kind === "refus" ? "refus" : "conv");
const toolName = (id) => LABELS[id] || id;

function card(e) {
  const k = kindOf(e);
  let out;
  if (e.tool) {
    const args = Object.entries(e.args || {}).map(([a, v]) =>
      `<li><b>${esc(a)}</b> ${esc(typeof v === "string" ? v : JSON.stringify(v))}</li>`).join("");
    out = `<p class="mono tool">→ ${esc(k === "renamed" ? e.tool : toolName(e.tool))}</p>
      <ul class="args">${args}</ul>${k === "renamed" ? `<p class="why">${esc(T("renamed"))}</p>` : ""}`;
  } else {
    out = `<p class="mono tool">${esc(T(k === "refus" ? "refus" : "conv"))}</p><p class="reply">${esc(e.reply)}</p>`;
  }
  return `<li class="ex" id="ex-${esc(e.id)}"><div><q>${esc(e.request)}</q>
    <p class="meta mono"><span class="${e.split === "eval" ? "eval" : ""}">${esc(T(e.split === "eval" ? "eval" : "train"))}</span><span>#${esc(e.id)}</span></p></div>
    <div class="out">${out}</div></li>`;
}

function apply() {
  const q = $("q").value.trim().toLowerCase(), tool = $("f-tool").value, kind = $("f-kind").value, split = $("f-split").value;
  VIEW = ALL.filter((e) => (!tool || e.tool === tool) && (!kind || kindOf(e) === kind) && (!split || e.split === split) &&
    (!q || `${e.request} ${e.reply || ""} ${e.tool || ""} ${toolName(e.tool || "")} ${JSON.stringify(e.args || {})}`.toLowerCase().includes(q)));
  shown = 0;
  $("list").innerHTML = "";
  more();
}

function more() {
  const next = VIEW.slice(shown, shown + PAGE);
  $("list").insertAdjacentHTML("beforeend", next.map(card).join(""));
  shown += next.length;
  $("count").textContent = T("count", VIEW.length, ALL.length);
  const left = VIEW.length - shown;
  $("more").hidden = left <= 0;
  $("more").textContent = T("more", Math.min(PAGE, left));
}

async function main() {
  document.documentElement.lang = LANG;
  document.title = T("title");
  $("h").innerHTML = T("h");
  $("back").textContent = T("back");
  $("back").href = `./?lang=${LANG}`;
  $("lang").textContent = LANG === "fr" ? "EN" : "FR";
  $("lang").onclick = () => {
    try { localStorage.setItem("matthew-lang", LANG === "fr" ? "en" : "fr"); } catch { /* rien */ }
    const u = new URL(location.href); u.searchParams.set("lang", LANG === "fr" ? "en" : "fr"); location.href = u.toString();
  };
  $("q").placeholder = T("q");
  $("rand").textContent = T("rand");
  const [ex, vit] = await Promise.all([
    fetch("data/examples.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    fetch("data/vitrine.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
  ]);
  for (const t of (vit && vit.tools) || []) LABELS[t.id] = LANG === "en" ? t.label_en || t.label : t.label;
  if (!ex || !ex.examples) { $("count").textContent = T("empty"); return; }
  // Les identifiants sont des empreintes : trier par identifiant mélange les genres, toujours pareil.
  ALL = ex.examples.slice().sort((a, b) => (a.id < b.id ? -1 : 1));
  const s = ex.stamp || "", day = s.length >= 8 ? new Date(`${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}T12:00`) : null;
  $("lede").textContent = T("lede", day ? day.toLocaleDateString(LOC, { day: "numeric", month: "long", year: "numeric" }) : "—");
  const n = (x) => Number(x).toLocaleString(LOC);
  const train = ALL.filter((e) => e.split === "train").length;
  $("facts").innerHTML = [[T("f_total"), n(ex.total)], [T("f_shown"), n(ex.shown)], [T("f_train"), n(train)],
    [T("f_eval"), n(ALL.length - train)], [T("f_base"), esc(ex.base || "—")]]
    .map(([k, v]) => `<div><dt class="mono">${k}</dt><dd>${v}</dd></div>`).join("");
  const tools = [...new Set(ALL.filter((e) => e.tool && !RENAMED.test(e.tool)).map((e) => e.tool))]
    .sort((a, b) => toolName(a).localeCompare(toolName(b), LOC));
  $("f-tool").innerHTML = `<option value="">${esc(T("all_tools"))}</option>` +
    tools.map((t) => `<option value="${esc(t)}">${esc(toolName(t))}</option>`).join("");
  $("f-kind").innerHTML = [["", "all_kinds"], ["tool", "k_tool"], ["conv", "k_conv"], ["refus", "k_refus"], ["renamed", "k_renamed"]]
    .map(([v, k]) => `<option value="${v}">${esc(T(k))}</option>`).join("");
  $("f-split").innerHTML = [["", "all_splits"], ["train", "s_train"], ["eval", "s_eval"]]
    .map(([v, k]) => `<option value="${v}">${esc(T(k))}</option>`).join("");
  const why = Object.entries(ex.dropped || {}).map(([k, v]) => `${v} — ${(I18N[LANG].why[k] || k)}`).join(", ");
  $("note").textContent = T("note", why || T("none"));
  for (const id of ["q", "f-tool", "f-kind", "f-split"]) $(id).addEventListener("input", apply);
  $("more").onclick = more;
  $("rand").onclick = () => {
    const e = ALL[Math.floor(Math.random() * ALL.length)];
    $("q").value = ""; $("f-tool").value = ""; $("f-kind").value = ""; $("f-split").value = "";
    VIEW = [e]; shown = 0; $("list").innerHTML = ""; more();
  };
  // Un lien direct vers un exemple : #ex-<id>
  const want = location.hash.startsWith("#ex-") ? location.hash.slice(4) : "";
  if (want && ALL.some((e) => e.id === want)) { VIEW = ALL.filter((e) => e.id === want); shown = 0; more(); }
  else apply();
}
main();
