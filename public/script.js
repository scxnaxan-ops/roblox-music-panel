// ─── State ───────────────────────────────────────────────────────────────────
let allMusic = [];
let isLoading = false;
let toastQueue = [];

// ─── Init ─────────────────────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  loadMusic();
  setupCharCounter();

  // Auto-refresh every 30 seconds
  setInterval(loadMusic, 30000);
});

// ─── API Key Helper ───────────────────────────────────────────────────────────
function getApiKey() {
  return document.getElementById("api-key").value.trim();
}

function toggleApiKey() {
  const input = document.getElementById("api-key");
  const icon = document.getElementById("eye-icon");
  if (input.type === "password") {
    input.type = "text";
    icon.innerHTML = `<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>`;
  } else {
    input.type = "password";
    icon.innerHTML = `<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>`;
  }
}

// ─── Char Counter ─────────────────────────────────────────────────────────────
function setupCharCounter() {
  const input = document.getElementById("song-name");
  const counter = document.getElementById("name-count");
  input.addEventListener("input", () => {
    counter.textContent = `${input.value.length} / 100`;
    counter.className = input.value.length > 80
      ? "text-xs mt-1.5 text-amber-500"
      : "text-xs text-slate-600 mt-1.5";
  });
}

// ─── Load Music ───────────────────────────────────────────────────────────────
async function loadMusic() {
  const key = getApiKey();
  if (!key) {
    showToast("Masukkan API Key terlebih dahulu", "warning");
    return;
  }

  setRefreshIcon(true);

  try {
    const res = await fetch("/api/music", {
      headers: { "x-api-key": key }
    });

    const json = await res.json();

    if (!res.ok) {
      throw new Error(json.error || "Gagal memuat data");
    }

    allMusic = json.data || [];
    updateStats();
    filterMusic();
    hideSkeleton();
  } catch (err) {
    showToast(err.message, "error");
    hideSkeleton();
    showEmptyState();
  } finally {
    setRefreshIcon(false);
  }
}

function setRefreshIcon(spinning) {
  const icon = document.getElementById("refresh-icon");
  if (icon) {
    icon.style.animation = spinning ? "spin 0.7s linear infinite" : "none";
  }
}

// ─── Add Music ────────────────────────────────────────────────────────────────
async function addMusic() {
  const key = getApiKey();
  const name = document.getElementById("song-name").value.trim();
  const id = document.getElementById("audio-id").value.trim();
  const btn = document.getElementById("submit-btn");

  if (!key) {
    showToast("Masukkan API Key terlebih dahulu", "warning");
    return;
  }

  if (!name) {
    showToast("Nama lagu tidak boleh kosong", "warning");
    document.getElementById("song-name").focus();
    return;
  }

  if (!id) {
    showToast("Audio ID tidak boleh kosong", "warning");
    document.getElementById("audio-id").focus();
    return;
  }

  if (!/^\d+$/.test(id)) {
    showToast("Audio ID hanya boleh berisi angka", "error");
    document.getElementById("audio-id").focus();
    return;
  }

  // Set loading state
  btn.disabled = true;
  btn.innerHTML = `<span class="flex items-center justify-center gap-2"><div class="spinner"></div>Mengirim...</span>`;

  try {
    const res = await fetch("/api/add-music", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": key
      },
      body: JSON.stringify({ name, id })
    });

    const json = await res.json();

    if (!res.ok) {
      throw new Error(json.error || "Gagal menambahkan musik");
    }

    showToast(`"${name}" berhasil ditambahkan!`, "success");
    document.getElementById("song-name").value = "";
    document.getElementById("audio-id").value = "";
    document.getElementById("name-count").textContent = "0 / 100";
    await loadMusic();
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    btn.disabled = false;
    btn.innerHTML = `<span class="flex items-center justify-center gap-2">
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
      </svg>
      Kirim ke Database
    </span>`;
  }
}

// ─── Delete Music ─────────────────────────────────────────────────────────────
async function deleteMusic(id, name, btn) {
  const key = getApiKey();
  if (!key) {
    showToast("Masukkan API Key terlebih dahulu", "warning");
    return;
  }

  if (!confirm(`Hapus "${name}"?\n\nTindakan ini tidak bisa dibatalkan.`)) return;

  const originalHTML = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = `<div class="spinner" style="width:14px;height:14px;border-width:1.5px"></div>`;

  try {
    const res = await fetch("/api/delete", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": key
      },
      body: JSON.stringify({ id })
    });

    const json = await res.json();

    if (!res.ok) {
      throw new Error(json.error || "Gagal menghapus");
    }

    showToast(`"${name}" berhasil dihapus`, "success");
    await loadMusic();
  } catch (err) {
    showToast(err.message, "error");
    btn.disabled = false;
    btn.innerHTML = originalHTML;
  }
}

// ─── Copy to Clipboard ────────────────────────────────────────────────────────
async function copyId(id, btn) {
  try {
    await navigator.clipboard.writeText(id);
    const orig = btn.innerHTML;
    btn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg> Copied!`;
    btn.style.color = "#22c55e";
    btn.style.borderColor = "rgba(34,197,94,0.4)";
    setTimeout(() => {
      btn.innerHTML = orig;
      btn.style.color = "";
      btn.style.borderColor = "";
    }, 1500);
    showToast(`Audio ID ${id} disalin!`, "info");
  } catch {
    showToast("Gagal menyalin ke clipboard", "error");
  }
}

function copyRobloxCode() {
  const code = document.getElementById("roblox-code").textContent;
  navigator.clipboard.writeText(code).then(() => {
    showToast("Kode Roblox disalin!", "success");
  });
}

// ─── Filter & Sort ────────────────────────────────────────────────────────────
function filterMusic() {
  const query = document.getElementById("search-input").value.toLowerCase().trim();
  const sort = document.getElementById("sort-select").value;

  let filtered = [...allMusic];

  // Filter
  if (query) {
    filtered = filtered.filter(m =>
      m.name.toLowerCase().includes(query) ||
      m.id.toLowerCase().includes(query)
    );
  }

  // Sort
  switch (sort) {
    case "newest":
      filtered.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      break;
    case "oldest":
      filtered.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
      break;
    case "az":
      filtered.sort((a, b) => a.name.localeCompare(b.name));
      break;
    case "za":
      filtered.sort((a, b) => b.name.localeCompare(a.name));
      break;
  }

  renderMusic(filtered, query);
}

// ─── Render Music List ────────────────────────────────────────────────────────
function renderMusic(list, query = "") {
  const container = document.getElementById("music-list");
  const emptyState = document.getElementById("empty-state");
  const noResults = document.getElementById("no-results");
  const countEl = document.getElementById("music-count");

  container.innerHTML = "";

  if (allMusic.length === 0) {
    container.classList.add("hidden");
    emptyState.classList.remove("hidden");
    noResults.classList.add("hidden");
    countEl.textContent = "0 lagu";
    return;
  }

  if (list.length === 0 && query) {
    container.classList.add("hidden");
    emptyState.classList.add("hidden");
    noResults.classList.remove("hidden");
    document.getElementById("search-query").textContent = query;
    countEl.textContent = "0 hasil";
    return;
  }

  container.classList.remove("hidden");
  emptyState.classList.add("hidden");
  noResults.classList.add("hidden");
  countEl.textContent = `${list.length} lagu`;

  list.forEach((song, index) => {
    const card = createMusicCard(song, query, index);
    container.appendChild(card);
  });
}

function highlight(text, query) {
  if (!query) return escapeHtml(text);
  const regex = new RegExp(`(${escapeRegex(query)})`, "gi");
  return escapeHtml(text).replace(regex, '<mark class="bg-indigo-500/30 text-indigo-300 rounded px-0.5">$1</mark>');
}

function escapeHtml(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function createMusicCard(song, query, index) {
  const card = document.createElement("div");
  card.className = "glass-card rounded-2xl p-4 music-card";
  card.style.animationDelay = `${index * 0.04}s`;

  const date = new Date(song.created_at);
  const relativeTime = getRelativeTime(date);
  const fullDate = date.toLocaleDateString("id-ID", {
    day: "numeric", month: "long", year: "numeric",
    hour: "2-digit", minute: "2-digit"
  });

  const isNew = (Date.now() - date.getTime()) < 60 * 60 * 1000; // within 1 hour

  card.innerHTML = `
    <div class="flex items-center justify-between gap-3">
      <div class="flex items-center gap-3 min-w-0">
        <div class="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center flex-shrink-0">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-indigo-400">
            <path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>
          </svg>
        </div>
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <p class="font-medium text-sm text-white truncate">${highlight(song.name, query)}</p>
            ${isNew ? '<span class="badge-new text-white flex-shrink-0">NEW</span>' : ''}
          </div>
          <div class="flex items-center gap-2 mt-0.5">
            <code class="text-xs text-indigo-300 font-mono bg-indigo-500/10 px-2 py-0.5 rounded-md">${highlight(song.id, query)}</code>
          </div>
        </div>
      </div>
      <div class="flex items-center gap-2 flex-shrink-0">
        <button
          onclick="copyId('${escapeHtml(song.id)}', this)"
          class="copy-btn flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
          </svg>
          Copy
        </button>
        <button
          onclick="deleteMusic('${escapeHtml(song.id)}', '${escapeHtml(song.name).replace(/'/g, "\\'")}', this)"
          class="delete-btn flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
          </svg>
          Hapus
        </button>
      </div>
    </div>
    <div class="mt-2 pt-2 border-t border-white/5 flex items-center gap-1.5">
      <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="text-slate-600">
        <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
      </svg>
      <span class="text-xs text-slate-600" title="${fullDate}">${relativeTime}</span>
    </div>
  `;

  return card;
}

// ─── Stats ────────────────────────────────────────────────────────────────────
function updateStats() {
  const total = allMusic.length;
  const today = allMusic.filter(m => {
    const d = new Date(m.created_at);
    const now = new Date();
    return d.getDate() === now.getDate() &&
      d.getMonth() === now.getMonth() &&
      d.getFullYear() === now.getFullYear();
  }).length;

  document.getElementById("stat-total").textContent = total;
  document.getElementById("stat-today").textContent = today;
  document.getElementById("stat-updated").textContent = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}

// ─── UI Helpers ───────────────────────────────────────────────────────────────
function hideSkeleton() {
  document.getElementById("skeleton-container").remove();
}

function showEmptyState() {
  document.getElementById("empty-state").classList.remove("hidden");
  document.getElementById("music-list").classList.add("hidden");
}

function getRelativeTime(date) {
  const diff = Date.now() - date.getTime();
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 60) return "Baru saja";
  if (minutes < 60) return `${minutes} menit lalu`;
  if (hours < 24) return `${hours} jam lalu`;
  if (days < 7) return `${days} hari lalu`;
  return date.toLocaleDateString("id-ID");
}

// ─── Toast System ─────────────────────────────────────────────────────────────
function showToast(message, type = "info") {
  const container = document.getElementById("toast-container");
  const toast = document.createElement("div");

  const config = {
    success: {
      bg: "bg-green-500/90",
      border: "border-green-400/30",
      icon: `<polyline points="20 6 9 17 4 12"/>`,
      iconColor: "text-green-200"
    },
    error: {
      bg: "bg-red-500/90",
      border: "border-red-400/30",
      icon: `<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>`,
      iconColor: "text-red-200"
    },
    warning: {
      bg: "bg-amber-500/90",
      border: "border-amber-400/30",
      icon: `<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>`,
      iconColor: "text-amber-200"
    },
    info: {
      bg: "bg-indigo-500/90",
      border: "border-indigo-400/30",
      icon: `<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>`,
      iconColor: "text-indigo-200"
    }
  };

  const c = config[type] || config.info;

  toast.className = `toast pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl ${c.bg} ${c.border} border backdrop-blur-md text-white text-sm shadow-2xl max-w-xs`;
  toast.innerHTML = `
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="${c.iconColor} flex-shrink-0">
      ${c.icon}
    </svg>
    <span class="flex-1">${escapeHtml(message)}</span>
    <button onclick="this.parentElement.remove()" class="text-white/60 hover:text-white transition-colors ml-1">
      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
        <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
      </svg>
    </button>
  `;

  container.appendChild(toast);

  // Auto remove after 4 seconds
  setTimeout(() => {
    if (toast.parentElement) {
      toast.classList.add("hide");
      setTimeout(() => toast.remove(), 300);
    }
  }, 4000);
}

// ─── Enter Key Support ────────────────────────────────────────────────────────
document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && (
    document.activeElement.id === "song-name" ||
    document.activeElement.id === "audio-id"
  )) {
    addMusic();
  }
});
