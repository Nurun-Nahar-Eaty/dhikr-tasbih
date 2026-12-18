const STORAGE_KEY = "tasbih_pwa_state_v1";
const DB_NAME = "tasbih_sanctuary_db";
const DB_VERSION = 1;

export const DEFAULT_STATE = {
  activeTab: "home",
  activeDhikrId: "tasbih-allahu-akbar",
  activeGameModeId: "garden",
  activeBeadId: "olive-wood",
  activeCategoryFilter: "all",
  activeTagFilter: "all",
  dhikrSearchQuery: "",
  translitExpanded: true,
  translationExpanded: true,
  translitOverridesByDhikr: {},
  translationOverridesByDhikr: {},
  countsByDhikr: {},
  targetsByDhikr: {},
  gameCounts: {},
  activeReflectionDhikrId: "tasbih-alhamdulillah",
  reflectionCountsByDhikr: {},
  reflectionTargetsByDhikr: {},
  reflectionStepByDhikr: {},
  reflectionShuffleQueues: {},
  reflectionSessionByDhikr: {},
  reflectionDockSide: "right",
  reflectionNotes: {},
  activeNameId: 1,
  nameContemplations: {},
  nameNotes: {},
  totalRemembrances: 0,
  sessionsCompleted: 0,
  settings: {
    theme: "dark", // "dark" (default) | "light" | "high-contrast"
    soundPreset: "soft-wood-click",
    soundEnabled: true,
    hapticEnabled: true,
    hapticPreset: "gentle-tap",
    arabicFontSize: "medium",
    contentFontSize: "medium",
    lineHeight: "comfortable",
    showTransliteration: true,
    showTranslation: true,
    reduceMotion: null, // null = follow OS prefers-reduced-motion
    highContrast: false,
    screenReaderAnnouncements: true
  },
  namesSearchQuery: "",
  namesTagFilter: "all",
  favoriteNameIds: []
};

function mergeState(saved) {
  if (!saved || typeof saved !== "object") return structuredClone(DEFAULT_STATE);
  return {
    ...structuredClone(DEFAULT_STATE),
    ...saved,
    settings: {
      ...DEFAULT_STATE.settings,
      ...(saved.settings || {})
    }
  };
}

export function loadLocalState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    return mergeState(JSON.parse(raw));
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

export function saveLocalState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota/private-mode errors
  }
}

function openDB() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("checkpoints")) {
        db.createObjectStore("checkpoints", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("meta")) {
        db.createObjectStore("meta", { keyPath: "key" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveReflectionCheckpoint(entry) {
  try {
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction("checkpoints", "readwrite");
      tx.objectStore("checkpoints").put(entry);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Fallback already mirrored in localStorage state.reflectionNotes
  }
}

export async function getReflectionCheckpoints() {
  try {
    const db = await openDB();
    const rows = await new Promise((resolve, reject) => {
      const tx = db.transaction("checkpoints", "readonly");
      const req = tx.objectStore("checkpoints").getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return rows.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  } catch {
    return [];
  }
}

export async function deleteReflectionCheckpoint(id) {
  try {
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction("checkpoints", "readwrite");
      tx.objectStore("checkpoints").delete(id);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
}

export async function clearAllSavedProgress() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  try {
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(["checkpoints", "meta"], "readwrite");
      tx.objectStore("checkpoints").clear();
      tx.objectStore("meta").clear();
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
}
