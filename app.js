const DATA_URL = "https://raw.githubusercontent.com/openfootball/worldcup.json/master/2026/worldcup.json";

const TEAM_NAMES = {
  "Algeria": "阿尔及利亚",
  "Argentina": "阿根廷",
  "Australia": "澳大利亚",
  "Austria": "奥地利",
  "Belgium": "比利时",
  "Bosnia & Herzegovina": "波黑",
  "Brazil": "巴西",
  "Canada": "加拿大",
  "Cape Verde": "佛得角",
  "Colombia": "哥伦比亚",
  "Croatia": "克罗地亚",
  "Curaçao": "库拉索",
  "Czech Republic": "捷克",
  "DR Congo": "刚果（金）",
  "Ecuador": "厄瓜多尔",
  "Egypt": "埃及",
  "England": "英格兰",
  "France": "法国",
  "Germany": "德国",
  "Ghana": "加纳",
  "Haiti": "海地",
  "Iran": "伊朗",
  "Iraq": "伊拉克",
  "Ivory Coast": "科特迪瓦",
  "Japan": "日本",
  "Jordan": "约旦",
  "Mexico": "墨西哥",
  "Morocco": "摩洛哥",
  "Netherlands": "荷兰",
  "New Zealand": "新西兰",
  "Norway": "挪威",
  "Panama": "巴拿马",
  "Paraguay": "巴拉圭",
  "Portugal": "葡萄牙",
  "Qatar": "卡塔尔",
  "Saudi Arabia": "沙特阿拉伯",
  "Scotland": "苏格兰",
  "Senegal": "塞内加尔",
  "South Africa": "南非",
  "South Korea": "韩国",
  "Spain": "西班牙",
  "Sweden": "瑞典",
  "Switzerland": "瑞士",
  "Tunisia": "突尼斯",
  "Turkey": "土耳其",
  "USA": "美国",
  "Uruguay": "乌拉圭",
  "Uzbekistan": "乌兹别克斯坦",
};

const GROUND_NAMES = {
  "Atlanta": "亚特兰大",
  "Boston (Foxborough)": "波士顿（福克斯堡）",
  "Dallas (Arlington)": "达拉斯（阿灵顿）",
  "Guadalajara (Zapopan)": "瓜达拉哈拉（萨波潘）",
  "Houston": "休斯敦",
  "Kansas City": "堪萨斯城",
  "Los Angeles (Inglewood)": "洛杉矶（英格尔伍德）",
  "Mexico City": "墨西哥城",
  "Miami (Miami Gardens)": "迈阿密（迈阿密花园）",
  "Monterrey (Guadalupe)": "蒙特雷（瓜达卢佩）",
  "New York/New Jersey (East Rutherford)": "纽约/新泽西（东卢瑟福）",
  "Philadelphia": "费城",
  "San Francisco Bay Area (Santa Clara)": "旧金山湾区（圣克拉拉）",
  "Seattle": "西雅图",
  "Toronto": "多伦多",
  "Vancouver": "温哥华",
};

const MATRIX_LABELS = {
  "HW-FW": "半胜 → 全胜",
  "HW-FD": "半胜 → 全平",
  "HW-FL": "半胜 → 全负",
  "HD-FW": "半平 → 全胜",
  "HD-FD": "半平 → 全平",
  "HD-FL": "半平 → 全负",
  "HL-FW": "半负 → 全胜",
  "HL-FD": "半负 → 全平",
  "HL-FL": "半负 → 全负",
};

const MATRIX_ORDER = ["HW-FW", "HW-FD", "HW-FL", "HD-FW", "HD-FD", "HD-FL", "HL-FW", "HL-FD", "HL-FL"];

const state = {
  matches: [],
  matrixKey: "all",
  distribution: {
    type: "all",
    value: "all",
  },
  filters: {
    status: "all",
    stage: "all",
    group: "all",
    query: "",
  },
};

const dom = {
  status: document.querySelector("#load-status"),
  refresh: document.querySelector("#refresh-button"),
  summary: document.querySelector("#summary"),
  matrix: document.querySelector("#matrix"),
  distributions: document.querySelector("#score-distributions"),
  matches: document.querySelector("#matches"),
  count: document.querySelector("#list-count"),
  activeFilter: document.querySelector("#active-filter"),
  statusFilter: document.querySelector("#status-filter"),
  stageFilter: document.querySelector("#stage-filter"),
  groupFilter: document.querySelector("#group-filter"),
  teamSearch: document.querySelector("#team-search"),
  reset: document.querySelector("#reset-filters"),
};

document.addEventListener("DOMContentLoaded", init);

function init() {
  dom.status.textContent = "正在加载 2026 世界杯数据...";
  bindEvents();
  loadAndRender();
}

function bindEvents() {
  dom.refresh.addEventListener("click", loadAndRender);
  dom.statusFilter.addEventListener("change", () => {
    state.filters.status = dom.statusFilter.value;
    renderMatches();
  });
  dom.stageFilter.addEventListener("change", () => {
    state.filters.stage = dom.stageFilter.value;
    renderMatches();
  });
  dom.groupFilter.addEventListener("change", () => {
    state.filters.group = dom.groupFilter.value;
    renderMatches();
  });
  dom.teamSearch.addEventListener("input", () => {
    state.filters.query = dom.teamSearch.value.trim().toLowerCase();
    renderMatches();
  });
  dom.reset.addEventListener("click", resetFilters);
}

async function loadAndRender() {
  dom.status.textContent = "正在加载 2026 世界杯数据...";
  dom.matches.innerHTML = "";
  dom.summary.innerHTML = "";
  dom.matrix.innerHTML = "";
  dom.distributions.innerHTML = "";

  try {
    const data = await fetchWorldCupData();
    state.matches = data.matches.map(normalizeMatch);
    populateGroupFilter(state.matches);
    resetFilters(false);
    render();
    dom.status.textContent = `已加载 ${state.matches.length} 场比赛 · 数据源 GitHub`;
  } catch (error) {
    dom.status.textContent = "数据加载失败";
    dom.matches.innerHTML = `<div class="error-state">${escapeHtml(error.message)}</div>`;
  }
}

function render() {
  renderSummary();
  renderMatrix();
  renderScoreDistributions();
  renderMatches();
}

function getSummary() {
  const total = state.matches.length;
  const completed = state.matches.filter((match) => match.completed).length;
  const pending = total - completed;
  const recapReady = state.matches.filter((match) => Boolean(match.matrixKey)).length;
  return { total, completed, pending, recapReady };
}

function getMatrixCounts() {
  return state.matches.reduce((counts, match) => {
    if (match.matrixKey) counts[match.matrixKey] = (counts[match.matrixKey] || 0) + 1;
    return counts;
  }, {});
}

function getScorelineCounts() {
  const counts = new Map();
  for (const match of state.matches) {
    if (!match.completed) continue;
    const value = getScoreline(match);
    counts.set(value, (counts.get(value) || 0) + 1);
  }
  return [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value, "zh-Hans-CN"));
}

function getGoalTotalCounts() {
  const counts = new Map();
  for (const match of state.matches) {
    if (!match.completed) continue;
    const value = getGoalTotal(match);
    counts.set(value, (counts.get(value) || 0) + 1);
  }
  return [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value - b.value);
}

function renderSummary() {
  const summary = getSummary();
  const metrics = [
    ["总比赛", summary.total, "完整赛程覆盖"],
    ["已完赛", summary.completed, "有半场和全场比分"],
    ["待比分", summary.pending, "待赛或对阵待定"],
    ["可复盘", summary.recapReady, "纳入半全场矩阵"],
  ];

  dom.summary.innerHTML = metrics.map(([label, value, note]) => `
    <article class="metric">
      <span>${label}</span>
      <strong>${value}</strong>
      <span>${note}</span>
    </article>
  `).join("");
}

function renderMatrix() {
  const counts = getMatrixCounts();
  dom.matrix.innerHTML = MATRIX_ORDER.map((key) => {
    const count = counts[key] || 0;
    const active = state.matrixKey === key ? " active" : "";
    return `
      <button class="matrix-cell${active}" type="button" data-matrix-key="${key}">
        <span>${MATRIX_LABELS[key]}</span>
        <strong>${count}</strong>
        <span>点击查看对应比赛</span>
      </button>
    `;
  }).join("");

  dom.matrix.querySelectorAll(".matrix-cell").forEach((button) => {
    button.addEventListener("click", () => {
      const key = button.dataset.matrixKey;
      state.matrixKey = state.matrixKey === key ? "all" : key;
      renderMatrix();
      renderMatches();
    });
  });
}

function renderScoreDistributions() {
  const scorelines = getScorelineCounts();
  const goalTotals = getGoalTotalCounts();
  dom.distributions.innerHTML = `
    ${renderDistributionCard("比分出现次数", "scoreline", scorelines, (item) => item.value)}
    ${renderDistributionCard("总进球数出现次数", "goals", goalTotals, (item) => `${item.value} 球`)}
  `;

  dom.distributions.querySelectorAll(".distribution-button").forEach((button) => {
    button.addEventListener("click", () => {
      const type = button.dataset.distributionType;
      const value = button.dataset.distributionValue;
      const isSame = state.distribution.type === type && String(state.distribution.value) === String(value);
      state.distribution = isSame ? { type: "all", value: "all" } : { type, value };
      renderScoreDistributions();
      renderMatches();
    });
  });
}

function renderDistributionCard(title, type, items, labelFor) {
  const max = Math.max(...items.map((item) => item.count), 1);
  return `
    <article class="distribution-card">
      <h3>${title}</h3>
      <div class="distribution-list">
        ${items.map((item) => renderDistributionButton(type, item, labelFor(item), max)).join("")}
      </div>
    </article>
  `;
}

function renderDistributionButton(type, item, label, max) {
  const active = state.distribution.type === type && String(state.distribution.value) === String(item.value) ? " active" : "";
  const width = Math.max(6, Math.round((item.count / max) * 100));
  return `
    <button class="distribution-button${active}" type="button" data-distribution-type="${type}" data-distribution-value="${escapeHtml(item.value)}">
      <span class="distribution-value">${escapeHtml(label)}</span>
      <span class="distribution-bar"><span style="width:${width}%"></span></span>
      <span class="distribution-count">${item.count} 次</span>
    </button>
  `;
}

function renderMatches() {
  const filtered = getFilteredMatches();
  dom.count.textContent = `当前显示 ${filtered.length} / ${state.matches.length} 场`;
  dom.activeFilter.textContent = getActiveFilterText(filtered.length);

  if (!filtered.length) {
    dom.matches.innerHTML = "<div class=\"empty-state\">没有符合筛选条件的比赛。</div>";
    return;
  }

  dom.matches.innerHTML = filtered.map(renderMatchCard).join("");
}

function getFilteredMatches() {
  return state.matches.filter((match) => {
    if (state.filters.status === "completed" && !match.completed) return false;
    if (state.filters.status === "pending" && match.completed) return false;
    if (state.filters.stage !== "all" && match.stage !== state.filters.stage) return false;
    if (state.filters.group !== "all" && match.group !== state.filters.group) return false;
    if (state.matrixKey !== "all" && match.matrixKey !== state.matrixKey) return false;
    if (state.distribution.type === "scoreline" && getScoreline(match) !== state.distribution.value) return false;
    if (state.distribution.type === "goals" && String(getGoalTotal(match)) !== String(state.distribution.value)) return false;
    if (state.filters.query) {
      const haystack = [match.team1.zh, match.team1.source, match.team2.zh, match.team2.source].join(" ").toLowerCase();
      if (!haystack.includes(state.filters.query)) return false;
    }
    return true;
  });
}

function renderMatchCard(match) {
  const score = match.completed ? `${match.score.ft[0]} - ${match.score.ft[1]}` : (match.team1.unresolved || match.team2.unresolved ? "对阵待定" : "待比分");
  const scoreClass = match.completed ? "scoreline" : "scoreline pending-score";
  const cardClass = match.completed ? "match-card" : "match-card pending";
  const halfTime = match.completed ? `<span class="pill strong">半场 ${match.score.ht[0]} - ${match.score.ht[1]}</span>` : "";
  const goalTotal = match.completed ? `<span class="pill strong">总进球 ${getGoalTotal(match)} 球</span>` : "";
  const matrix = match.matrixKey ? `<span class="pill strong">${MATRIX_LABELS[match.matrixKey]}</span>` : "";
  const status = match.completed ? "已完赛" : getPendingStatus(match.team1, match.team2);
  const goalHtml = match.completed ? renderGoals(match) : `<div class="goals">赛程信息已保留，等待数据源更新比分。</div>`;

  return `
    <article class="${cardClass}" data-match-id="${match.id}">
      <div class="match-topline">
        <span>#${match.id} · ${escapeHtml(match.roundZh)}</span>
        <span>${escapeHtml(match.date)} ${escapeHtml(match.time)}</span>
      </div>
      <div class="teams">
        ${renderTeam(match.team1)}
        <div class="${scoreClass}">${escapeHtml(score)}</div>
        ${renderTeam(match.team2)}
      </div>
      <div class="details">
        <span class="pill ${match.completed ? "strong" : "pending-pill"}">${escapeHtml(status)}</span>
        ${halfTime}
        ${goalTotal}
        ${matrix}
        <span class="pill">${escapeHtml(match.groupZh)}</span>
        <span class="pill">${escapeHtml(match.groundZh)}</span>
        ${match.labels.map((label) => `<span class="pill">${escapeHtml(label)}</span>`).join("")}
      </div>
      ${goalHtml}
    </article>
  `;
}

function renderTeam(team) {
  const source = team.zh === team.source ? "" : `<span class="team-source">${escapeHtml(team.source)}</span>`;
  return `
    <div class="team">
      <span class="team-name">${escapeHtml(team.zh)}</span>
      ${source}
    </div>
  `;
}

function renderGoals(match) {
  const rows = [];
  for (const goal of match.goals1) {
    rows.push(`${escapeHtml(goal.minute || "?")}' ${escapeHtml(match.team1.zh)} · ${escapeHtml(goal.name || "未知球员")}`);
  }
  for (const goal of match.goals2) {
    rows.push(`${escapeHtml(goal.minute || "?")}' ${escapeHtml(match.team2.zh)} · ${escapeHtml(goal.name || "未知球员")}`);
  }
  if (!rows.length) return "<div class=\"goals\">暂无进球记录。</div>";
  return `<div class="goals">${rows.map((row) => `<span>${row}</span>`).join("")}</div>`;
}

function getActiveFilterText(count) {
  const parts = [];
  if (state.filters.status !== "all") parts.push(state.filters.status === "completed" ? "已完赛" : "待比分");
  if (state.filters.stage !== "all") parts.push(state.filters.stage === "group" ? "小组赛" : "淘汰赛");
  if (state.filters.group !== "all") parts.push(localizeGroup(state.filters.group));
  if (state.matrixKey !== "all") parts.push(MATRIX_LABELS[state.matrixKey]);
  if (state.distribution.type === "scoreline") parts.push(`比分 ${state.distribution.value}`);
  if (state.distribution.type === "goals") parts.push(`总进球 ${state.distribution.value} 球`);
  if (state.filters.query) parts.push(`搜索：${state.filters.query}`);
  if (!parts.length) return `当前为完整列表：${count} 场。`;
  return `当前筛选：${parts.join(" · ")}，共 ${count} 场。`;
}

function resetFilters(shouldRender = true) {
  state.matrixKey = "all";
  state.distribution = { type: "all", value: "all" };
  state.filters = { status: "all", stage: "all", group: "all", query: "" };
  dom.statusFilter.value = "all";
  dom.stageFilter.value = "all";
  dom.groupFilter.value = "all";
  dom.teamSearch.value = "";
  if (shouldRender) render();
}

function getScoreline(match) {
  if (!match.completed) return "";
  return `${match.score.ft[0]}-${match.score.ft[1]}`;
}

function getGoalTotal(match) {
  if (!match.completed) return 0;
  return match.score.ft[0] + match.score.ft[1];
}

function populateGroupFilter(matches) {
  const groups = [...new Set(matches.map((match) => match.group).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  dom.groupFilter.innerHTML = `<option value="all">全部小组</option>${groups.map((group) => `<option value="${escapeHtml(group)}">${escapeHtml(localizeGroup(group))}</option>`).join("")}`;
}

async function fetchWorldCupData() {
  const response = await fetch(`${DATA_URL}?t=${Date.now()}`, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`无法读取 GitHub 数据：HTTP ${response.status}`);
  }

  const data = await response.json();
  if (!data || !Array.isArray(data.matches)) {
    throw new Error("数据格式不正确：没有找到 matches 数组");
  }
  return data;
}

function normalizeMatch(match, index) {
  const team1 = normalizeTeam(match.team1);
  const team2 = normalizeTeam(match.team2);
  const hasHt = Array.isArray(match.score?.ht);
  const hasFt = Array.isArray(match.score?.ft);
  const completed = hasHt && hasFt;
  const stage = match.group ? "group" : "knockout";
  const matrixKey = completed ? getMatrixKey(match.score.ht, match.score.ft) : null;

  return {
    id: match.num || index + 1,
    sourceIndex: index,
    round: match.round || "",
    roundZh: localizeRound(match.round),
    date: match.date || "",
    time: match.time || "",
    team1,
    team2,
    score: match.score || null,
    completed,
    stage,
    group: match.group || "",
    groupZh: match.group ? localizeGroup(match.group) : "淘汰赛",
    ground: match.ground || "",
    groundZh: GROUND_NAMES[match.ground] || match.ground || "场地待定",
    goals1: Array.isArray(match.goals1) ? match.goals1 : [],
    goals2: Array.isArray(match.goals2) ? match.goals2 : [],
    matrixKey,
    labels: completed ? getRecapLabels(match.score, match.goals1 || [], match.goals2 || []) : [getPendingStatus(team1, team2)],
  };
}

function normalizeTeam(name) {
  return {
    source: name || "TBD",
    zh: localizeTeam(name || "TBD"),
    unresolved: isPlaceholderTeam(name || ""),
  };
}

function localizeTeam(name) {
  if (TEAM_NAMES[name]) return TEAM_NAMES[name];
  const winner = name.match(/^W(\d+)$/);
  if (winner) return `第 ${winner[1]} 场胜者`;
  const loser = name.match(/^L(\d+)$/);
  if (loser) return `第 ${loser[1]} 场负者`;
  const rank = name.match(/^([12])([A-L])$/);
  if (rank) return `${localizeGroup(`Group ${rank[2]}`)}第 ${rank[1]} 名`;
  const third = name.match(/^3([A-L](?:\/[A-L])+)$/);
  if (third) return `${third[1].split("/").map((group) => `${group}组`).join("/")}第三名之一`;
  return name;
}

function isPlaceholderTeam(name) {
  return /^[WL]\d+$/.test(name) || /^[123][A-L](?:\/[A-L])*$/.test(name);
}

function localizeGroup(group) {
  const letter = group.replace("Group ", "");
  return `${letter} 组`;
}

function localizeRound(round = "") {
  if (round.startsWith("Matchday ")) return `小组赛第 ${round.replace("Matchday ", "")} 比赛日`;
  const labels = {
    "Round of 32": "三十二强赛",
    "Round of 16": "十六强赛",
    "Quarter-final": "四分之一决赛",
    "Semi-final": "半决赛",
    "Match for third place": "三四名决赛",
    "Final": "决赛",
  };
  return labels[round] || round || "轮次待定";
}

function getMatrixKey(ht, ft) {
  return `${resultCode(ht[0], ht[1], "H")}-${resultCode(ft[0], ft[1], "F")}`;
}

function resultCode(a, b, prefix) {
  if (a > b) return `${prefix}W`;
  if (a < b) return `${prefix}L`;
  return `${prefix}D`;
}

function getRecapLabels(score, goals1, goals2) {
  const labels = [];
  const [ht1, ht2] = score.ht;
  const [ft1, ft2] = score.ft;
  const key = getMatrixKey(score.ht, score.ft);

  if (key === "HW-FW") labels.push("半场领先守住");
  if (key === "HW-FD") labels.push("领先被扳平");
  if (key === "HW-FL") labels.push("被逆转");
  if (key === "HD-FW") labels.push("半平变胜");
  if (key === "HD-FD") labels.push("半全场平局");
  if (key === "HD-FL") labels.push("下半场失守");
  if (key === "HL-FW") labels.push("逆转取胜");
  if (key === "HL-FD") labels.push("下半场扳平");
  if (key === "HL-FL") labels.push("半场落后未追回");
  if (ft1 === 0 || ft2 === 0) labels.push("零封");
  if (goals1.length + goals2.length >= 4) labels.push("多进球");
  if (ht1 === ft1 && ht2 === ft2) labels.push("下半场无进球");
  return labels;
}

function getPendingStatus(team1, team2) {
  return team1.unresolved || team2.unresolved ? "对阵待定" : "待比分";
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
