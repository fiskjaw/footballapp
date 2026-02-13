import { initDB, save, getAll, remove } from "./db.js";
import { balanceTeams } from "./balance.js";
import { drawPitch, drawPlayers } from "./pitch.js";
import { uid, toast, calcOVR, downloadImage } from "./utils.js";

// STATE
let currentMatchId = null;
let currentSquad = [];
let currentMatchData = null;
let isListView = false;
let isDark = true;
let isCreatingForMatch = false; 

// DOM HELPERS
const get = (id) => document.getElementById(id);

const views = {
  home: get("view-home"),
  roster: get("view-roster"),
  match: get("view-match")
};

const dialogs = {
  match: get("dialog-match"),
  player: get("dialog-player"),
  import: get("dialog-import")
};

const canvas = get("pitchCanvas");
const ctx = canvas ? canvas.getContext("2d") : null;

// --- INITIALIZATION ---
// FIX: Wait for DOMContentLoaded to ensure buttons exist
document.addEventListener("DOMContentLoaded", async () => {
  console.log("App Initializing...");
  await initDB();
  loadMatches();
  loadTheme();
  setupEventListeners();
});

function setupEventListeners() {
  console.log("Setting up event listeners...");

  // Helper to safely bind clicks
  const bind = (id, fn) => { 
      const el = get(id);
      if(el) {
          el.onclick = fn; 
          // console.log(`Bound event to: ${id}`); // Debugging
      } else {
          console.warn(`Button not found: ${id}`); // Warn if missing
      }
  };

  // 1. MENU & NAVIGATION
  bind("menu-toggle", toggleSidebar);
  bind("sidebar-overlay", closeSidebar);
  
  bind("nav-home", () => { showView("home"); closeSidebar(); });
  bind("nav-roster", () => { showView("roster"); closeSidebar(); });
  bind("btn-back-home", () => showView("home"));

  // 2. THEME & VIEW
  bind("theme-toggle", toggleTheme);
  bind("view-toggle", toggleView);

  // 3. MATCH ACTIONS
  bind("btn-new-match", () => dialogs.match.showModal());
  if(get("form-match")) get("form-match").onsubmit = handleMatchSubmit;
  
  bind("btn-create-in-match", () => {
    isCreatingForMatch = true;
    openPlayerForm(null);
  });
  
  bind("btn-import", openImportDialog);
  bind("btn-balance", handleBalance);
  bind("btn-download-pitch", () => {
      if(currentMatchData) downloadImage(canvas, `Match_${currentMatchData.stadium}.png`);
  });

  // 4. ROSTER ACTIONS (THE FIX)
  const addPlayerBtn = get("btn-add-player-roster");
  if (addPlayerBtn) {
    addPlayerBtn.onclick = () => {
      console.log("Add Player Clicked!"); 
      isCreatingForMatch = false;
      openPlayerForm(null);
    };
  } else {
    console.error("CRITICAL: 'btn-add-player-roster' NOT FOUND");
  }

  // 5. PLAYER FORM
  if(get("form-player")) get("form-player").onsubmit = handlePlayerSubmit;
  bind("btn-delete-player", handleDeletePlayer);

  // 6. SLIDERS (Fail-safe)
  ["spd", "sho", "pas", "def", "phy"].forEach(stat => {
    const slider = get("p-" + stat);
    const label = get("val-" + stat);
    if(slider && label) {
      slider.oninput = (e) => {
        label.innerText = e.target.value;
      };
    }
  });
}

// --- SIDEBAR ---
function toggleSidebar() {
  const sidebar = get("sidebar");
  const overlay = get("sidebar-overlay");
  if(sidebar) sidebar.classList.toggle("open");
  if(overlay) overlay.classList.toggle("open");
}

function closeSidebar() {
  const sidebar = get("sidebar");
  const overlay = get("sidebar-overlay");
  if(sidebar) sidebar.classList.remove("open");
  if(overlay) overlay.classList.remove("open");
}

// --- THEME ---
function loadTheme() {
  const saved = localStorage.getItem("theme") || "dark";
  isDark = saved === "dark";
  applyTheme();
}

function toggleTheme() {
  isDark = !isDark;
  localStorage.setItem("theme", isDark ? "dark" : "light");
  applyTheme();
}

function applyTheme() {
  document.body.setAttribute("data-theme", isDark ? "dark" : "light");
  const icon = document.querySelector("#theme-toggle span");
  if(icon) icon.textContent = isDark ? "light_mode" : "dark_mode";
}

// --- VIEW TOGGLE ---
function toggleView() {
  isListView = !isListView;
  const list = get("match-list");
  if(list) {
    if(isListView) {
      list.classList.add("list-view");
      document.querySelector("#view-toggle span").textContent = "grid_view"; 
    } else {
      list.classList.remove("list-view");
      document.querySelector("#view-toggle span").textContent = "view_list"; 
    }
  }
}

// --- NAVIGATION ---
function showView(viewName) {
  Object.values(views).forEach(el => { if(el) el.classList.remove("active"); });
  if(views[viewName]) views[viewName].classList.add("active");
  
  // Update Sidebar Active State
  document.querySelectorAll(".sidebar-item").forEach(b => b.classList.remove("active"));
  const navItem = get("nav-" + viewName);
  if(navItem) navItem.classList.add("active");

  if (viewName === 'roster') loadRoster();
  if (viewName === 'home') loadMatches();
}

// --- MATCH LOGIC ---
async function handleMatchSubmit(e) {
  e.preventDefault();
  const match = {
    id: uid(),
    stadium: get("inp-stadium").value,
    date: get("inp-date").value,
    squad: [],
    isBalanced: false
  };
  await save("matches", match);
  dialogs.match.close();
  get("form-match").reset();
  loadMatches();
  openMatch(match.id);
}

async function loadMatches() {
  const list = get("match-list");
  if(!list) return;
  list.innerHTML = "";
  const matches = await getAll("matches");
  matches.sort((a,b) => new Date(b.date) - new Date(a.date));

  matches.forEach(m => {
    const el = document.createElement("div");
    el.className = "card";
    const dateStr = new Date(m.date).toLocaleDateString();
    el.innerHTML = `
      <div>
        <b style="font-size:1.1rem">${m.stadium}</b>
        <div style="font-size:0.9rem; color:var(--text-dim); margin-top:5px">
          <span class="material-icons-round" style="font-size:14px; vertical-align:middle">calendar_today</span> ${dateStr}
        </div>
      </div>
    `;
    el.onclick = () => openMatch(m.id);
    list.appendChild(el);
  });
}

async function openMatch(id) {
  currentMatchId = id;
  const matches = await getAll("matches");
  currentMatchData = matches.find(m => m.id === id);

  if (!currentMatchData) return toast("Error: Match not found");

  currentSquad = currentMatchData.squad || [];
  get("match-title").textContent = currentMatchData.stadium;
  
  renderSquadUI();
  
  const pitchContainer = get("pitch-container");
  if(pitchContainer) {
    pitchContainer.classList.add("hidden");
    if (currentMatchData.teamA && currentMatchData.teamB) {
      pitchContainer.classList.remove("hidden");
      renderBalancedUI(currentMatchData.teamA, currentMatchData.teamB);
    }
  }
  showView("match");
}

function renderSquadUI() {
  const container = get("current-squad");
  const count = get("squad-count");
  if(!container) return;

  container.innerHTML = "";
  if(count) count.textContent = currentSquad.length;

  currentSquad.forEach((p, idx) => {
    const chip = document.createElement("div");
    chip.className = "chip";
    chip.innerHTML = `
      ${p.name} <span style="color:var(--accent); font-weight:bold;">${p.ovr}</span>
      <span class="material-icons-round chip-remove" style="font-size:16px">close</span>
    `;
    chip.querySelector(".chip-remove").onclick = async (e) => {
      e.stopPropagation();
      currentSquad.splice(idx, 1);
      await saveSquad();
    };
    container.appendChild(chip);
  });
}

async function saveSquad() {
  currentMatchData.squad = currentSquad;
  currentMatchData.teamA = null;
  currentMatchData.teamB = null;
  get("pitch-container").classList.add("hidden");
  await save("matches", currentMatchData);
  renderSquadUI();
}

// --- PLAYER MANAGEMENT ---
function openPlayerForm(p = null) {
  get("form-player").reset();
  
  // Reset Sliders UI
  ["spd","sho","pas","def","phy"].forEach(stat => {
    if(get("val-"+stat)) get("val-"+stat).innerText = "50";
    if(get("p-"+stat)) get("p-"+stat).value = 50;
  });

  if (p) {
    // Edit Mode
    get("p-id").value = p.id;
    get("p-name").value = p.name;
    get("p-pos").value = p.pos;
    ["spd","sho","pas","def","phy"].forEach(stat => {
      get("p-"+stat).value = p[stat];
      get("val-"+stat).innerText = p[stat];
    });
    get("player-form-title").textContent = "Edit Player";
    get("btn-delete-player").classList.remove("hidden");
  } else {
    // Create Mode
    get("p-id").value = "";
    get("player-form-title").textContent = "New Player";
    get("btn-delete-player").classList.add("hidden");
  }
  
  const dialog = dialogs.player;
  if (dialog) {
      dialog.showModal();
  } else {
      console.error("Player dialog not found in DOM");
  }
}

async function handlePlayerSubmit(e) {
  e.preventDefault();
  
  const p = {
    id: get("p-id").value || uid(),
    name: get("p-name").value,
    pos: get("p-pos").value,
    spd: +get("p-spd").value,
    sho: +get("p-sho").value,
    pas: +get("p-pas").value,
    def: +get("p-def").value,
    phy: +get("p-phy").value
  };
  p.ovr = calcOVR(p);
  
  // 1. Save to Global Roster
  await save("players", p);

  // 2. If creating from inside a match, add to squad
  if (isCreatingForMatch && currentMatchId) {
    if (currentSquad.length >= 10) {
      toast("Player saved, but Squad is full!");
    } else {
      if(!currentSquad.find(s => s.id === p.id)){
        currentSquad.push(p);
        await saveSquad();
        toast("Player created & added to match");
      }
    }
  } else {
    toast("Player Saved to Roster");
  }
  
  dialogs.player.close();
  
  if(views.roster.classList.contains("active")) loadRoster();
  if(views.match.classList.contains("active")) renderSquadUI();
}

async function handleDeletePlayer() {
  const id = get("p-id").value;
  if(id) {
    await remove("players", id);
    toast("Player Deleted");
    dialogs.player.close();
    loadRoster();
  }
}

// --- IMPORT PLAYERS ---
async function openImportDialog() {
  const allPlayers = await getAll("players");
  const list = get("import-list");
  list.innerHTML = "";

  if(allPlayers.length === 0) {
    list.innerHTML = "<p style='text-align:center;color:var(--text-dim)'>No players found.</p>";
  }

  allPlayers.forEach(p => {
    if (currentSquad.find(s => s.id === p.id)) return;
    
    const btn = document.createElement("button");
    btn.innerHTML = `${p.name} <span style="float:right; color:var(--accent); font-weight:bold">${p.ovr}</span>`;
    btn.onclick = async () => {
      if (currentSquad.length >= 10) return toast("Squad Full");
      currentSquad.push(p);
      await saveSquad();
      btn.remove();
      toast("Added");
    };
    list.appendChild(btn);
  });
  dialogs.import.showModal();
}

// --- BALANCING ---
async function handleBalance() {
  if (currentSquad.length < 2) return toast("Need at least 2 players");
  
  const { teamA, teamB } = balanceTeams(currentSquad);
  currentMatchData.teamA = teamA;
  currentMatchData.teamB = teamB;
  
  await save("matches", currentMatchData);
  
  const pitchContainer = get("pitch-container");
  pitchContainer.classList.remove("hidden");
  renderBalancedUI(teamA, teamB);
  
  setTimeout(() => pitchContainer.scrollIntoView({ behavior: 'smooth' }), 100);
}

function renderBalancedUI(A, B) {
  const renderList = (team, elId, scoreId) => {
    const el = get(elId);
    const scoreEl = get(scoreId);
    el.innerHTML = "";
    let total = 0;
    team.forEach(p => {
      total += p.ovr;
      const d = document.createElement("div");
      d.textContent = `${p.name} (${p.ovr})`;
      d.style.marginBottom = "5px";
      el.appendChild(d);
    });
    scoreEl.textContent = team.length ? Math.round(total / team.length) : 0;
  };

  renderList(A, "list-team-a", "score-team-a");
  renderList(B, "list-team-b", "score-team-b");

  if(ctx) {
    drawPitch(ctx, canvas.width, canvas.height);
    drawPlayers(ctx, A, B, canvas.width, canvas.height);
  }
}

// --- ROSTER LOAD ---
async function loadRoster() {
  const list = get("roster-list");
  if(!list) return;
  list.innerHTML = "";
  const players = await getAll("players");
  
  players.forEach(p => {
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <b>${p.name}</b>
        <span class="chip" style="background:var(--surface-2); font-weight:bold; color:var(--accent)">${p.ovr}</span>
      </div>
      <small style="color:var(--text-dim); text-transform:uppercase; letter-spacing:1px; font-size:0.7rem;">${p.pos}</small>
    `;
    card.onclick = () => {
      isCreatingForMatch = false;
      openPlayerForm(p);
    };
    list.appendChild(card);
  });
}