import {
  DEFAULT_STATE,
  clearAllSavedProgress,
  deleteReflectionCheckpoint,
  getReflectionCheckpoints,
  loadLocalState,
  saveLocalState,
  saveReflectionCheckpoint
} from "./storage.js";
import { playTasbihSound, triggerHaptic } from "./audio-haptics.js";
import { animateBeadStep, renderBeadRailSVG } from "./tasbih-beads.js";
import { renderReflectionVisualSVG } from "./svg-scenes.js";
import {
  escapeHtml,
  getOrderedDhikr,
  renderDhikrDrawer,
  renderDhikrDrawerList,
  renderDhikrView,
  renderGameModeView,
  renderHomeView,
  renderNameDetailModal,
  renderNamesView,
  renderProfileView,
  renderReflectionView,
  renderSettingsView
} from "./views.js";

const osReduceMotionMedia = window.matchMedia("(prefers-reduced-motion: reduce)");

const app = {
  state: loadLocalState(),
  data: null,
  deferredInstallPrompt: null,
  swRegistration: null,
  toastTimer: null,
  isDrawerOpen: false
};

const els = {
  viewContainer: document.getElementById("viewContainer"),
  offlineBadge: document.getElementById("offlineBadge"),
  libraryMenuBtn: document.getElementById("libraryMenuBtn"),
  dhikrDrawerOverlay: document.getElementById("dhikrDrawerOverlay"),
  dhikrDrawer: document.getElementById("dhikrDrawer"),
  dhikrDrawerCount: document.getElementById("dhikrDrawerCount"),
  dhikrDrawerBody: document.getElementById("dhikrDrawerBody"),
  dhikrDrawerCloseBtn: document.getElementById("dhikrDrawerCloseBtn"),
  modalOverlay: document.getElementById("modalOverlay"),
  modalTitle: document.getElementById("modalTitle"),
  modalBody: document.getElementById("modalBody"),
  modalCloseBtn: document.getElementById("modalCloseBtn"),
  toastBanner: document.getElementById("toastBanner"),
  srAnnouncer: document.getElementById("srAnnouncer"),
  navItems: Array.from(document.querySelectorAll(".bottom-nav .nav-item"))
};

function isEffectiveReduceMotion() {
  if (app.state.settings.reduceMotion === true) return true;
  if (app.state.settings.reduceMotion === false) return false;
  return osReduceMotionMedia.matches;
}

function applyPreferencesToDOM() {
  const reduced = isEffectiveReduceMotion();
  const theme = app.state.settings.theme || app.data?.appConfig?.ui?.defaultTheme || "dark";
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.reduceMotion = String(reduced);
  document.documentElement.dataset.contrast =
    app.state.settings.highContrast || theme === "high-contrast" ? "high" : "normal";

  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute("content", theme === "light" ? "#f6f3ec" : "#0e1430");
  }

  if (app.data?.appConfig?.typography) {
    const typography = app.data.appConfig.typography;
    const scale = typography.arabicFontSizeScale.find(
      (s) => s.id === app.state.settings.arabicFontSize
    );
    const contentScale = (typography.contentFontSizeScale || []).find(
      (s) => s.id === (app.state.settings.contentFontSize || "medium")
    );
    const lh = typography.lineHeightPresets.find(
      (l) => l.id === app.state.settings.lineHeight
    );
    if (contentScale) {
      document.documentElement.style.setProperty("--base-font-size", `${contentScale.px}px`);
      document.documentElement.style.setProperty("--content-scale", String(contentScale.scale));
    }
    if (scale) document.documentElement.style.setProperty("--arabic-size", `${scale.rem}rem`);
    if (lh) {
      document.documentElement.style.setProperty("--arabic-lh", String(lh.value));
      const bodyLh = (1.22 + (lh.value - 1.5) * 0.65).toFixed(2);
      document.documentElement.style.setProperty("--body-lh", bodyLh);
    }
  }
}

function showToast(message) {
  if (!message) return;
  els.toastBanner.textContent = message;
  els.toastBanner.classList.remove("hidden");
  clearTimeout(app.toastTimer);
  app.toastTimer = setTimeout(() => {
    els.toastBanner.classList.add("hidden");
  }, 2800);
}

function announceSR(text) {
  if (!app.state.settings.screenReaderAnnouncements) return;
  els.srAnnouncer.textContent = "";
  requestAnimationFrame(() => {
    els.srAnnouncer.textContent = text;
  });
}

function openModal(title, html, focusId = null) {
  els.modalTitle.textContent = title;
  els.modalBody.innerHTML = html;
  els.modalOverlay.classList.remove("hidden");
  const focusTarget = focusId ? document.getElementById(focusId) : null;
  (focusTarget || els.modalCloseBtn).focus();
}

function closeModal() {
  app.activeModalNameId = null;
  els.modalOverlay.classList.add("hidden");
  els.modalBody.innerHTML = "";
}

function openNameDetailById(id, focusId = null) {
  const names = app.data?.namesData?.names || [];
  const idx = names.findIndex((n) => n.id === id);
  if (idx < 0) return;
  const item = names[idx];
  const prevItem = names[(idx - 1 + names.length) % names.length];
  const nextItem = names[(idx + 1) % names.length];
  const fav = app.state.favoriteNameIds.includes(item.id);
  const savedNote = app.state.nameNotes?.[item.id] || "";
  app.activeModalNameId = item.id;
  openModal(
    `${item.transliteration} — ${item.translation}`,
    renderNameDetailModal(item, fav, savedNote, {
      prevId: prevItem.id,
      nextId: nextItem.id,
      total: names.length
    }),
    focusId
  );
  els.modalBody.scrollTop = 0;
}

function persistAndRender(skipRouteScroll = true) {
  saveLocalState(app.state);
  applyPreferencesToDOM();
  renderCurrentTab(skipRouteScroll);
}

function isGameModeEnabled() {
  return app.data?.appConfig?.features?.enableGameMode === true;
}

function isDrawerAvailableTab(tab = app.state.activeTab) {
  return tab === "dhikr" || tab === "reflection";
}

function renderDrawerContent() {
  if (!app.data || !els.dhikrDrawerBody) return;
  const listEl = document.getElementById("dhikrDrawerList");
  if (listEl) {
    const { count, total, html } = renderDhikrDrawerList(app.data, app.state);
    listEl.innerHTML = html;
    if (els.dhikrDrawerCount) {
      els.dhikrDrawerCount.textContent = count === total ? `${total} items` : `${count} of ${total} items`;
    }
    return;
  }

  const { count, total, html } = renderDhikrDrawer(app.data, app.state);
  els.dhikrDrawerBody.innerHTML = html;
  if (els.dhikrDrawerCount) {
    els.dhikrDrawerCount.textContent = count === total ? `${total} items` : `${count} of ${total} items`;
  }
}

function openDhikrDrawer() {
  if (!app.data || !els.dhikrDrawerOverlay) return;
  if (!isDrawerAvailableTab()) return;
  app.isDrawerOpen = true;
  if (els.dhikrDrawerBody) {
    const { count, total, html } = renderDhikrDrawer(app.data, app.state);
    els.dhikrDrawerBody.innerHTML = html;
    if (els.dhikrDrawerCount) {
      els.dhikrDrawerCount.textContent = count === total ? `${total} items` : `${count} of ${total} items`;
    }
  }
  els.dhikrDrawerOverlay.classList.add("is-open");
  els.dhikrDrawerOverlay.setAttribute("aria-hidden", "false");
  els.libraryMenuBtn?.setAttribute("aria-expanded", "true");
  document.body.classList.add("drawer-open");
  (document.getElementById("dhikrDrawerSearchInput") || els.dhikrDrawerCloseBtn)?.focus({ preventScroll: true });
}

function closeDhikrDrawer(restoreFocus = false) {
  if (!els.dhikrDrawerOverlay) return;
  const wasOpen = app.isDrawerOpen;
  app.isDrawerOpen = false;
  els.dhikrDrawerOverlay.classList.remove("is-open");
  els.dhikrDrawerOverlay.setAttribute("aria-hidden", "true");
  els.libraryMenuBtn?.setAttribute("aria-expanded", "false");
  document.body.classList.remove("drawer-open");
  if (restoreFocus && wasOpen && isDrawerAvailableTab()) {
    els.libraryMenuBtn?.focus({ preventScroll: true });
  }
}

function updateNavUI() {
  const gameEnabled = isGameModeEnabled();
  const drawerAllowed = isDrawerAvailableTab();
  if (els.libraryMenuBtn) {
    els.libraryMenuBtn.classList.toggle("hidden", !drawerAllowed);
    els.libraryMenuBtn.setAttribute("aria-hidden", String(!drawerAllowed));
    if (drawerAllowed) els.libraryMenuBtn.removeAttribute("tabindex");
    else els.libraryMenuBtn.setAttribute("tabindex", "-1");
  }
  if (!drawerAllowed && app.isDrawerOpen) {
    closeDhikrDrawer(false);
  }
  els.navItems.forEach((btn) => {
    if (btn.dataset.tab === "game-mode") {
      btn.classList.toggle("hidden", !gameEnabled);
      btn.setAttribute("aria-hidden", String(!gameEnabled));
      if (!gameEnabled) btn.setAttribute("tabindex", "-1");
      else btn.removeAttribute("tabindex");
    }
    const active = btn.dataset.tab === app.state.activeTab;
    btn.classList.toggle("is-active", active);
    if (active) btn.setAttribute("aria-current", "page");
    else btn.removeAttribute("aria-current");
  });
}

function getReflectionTarget(dhikrId) {
  const track = app.data?.reflectionData?.tracks?.find((t) => t.dhikrId === dhikrId);
  const rawTarget = app.state.reflectionTargetsByDhikr?.[dhikrId];
  return rawTarget === 0 ? 0 : (rawTarget ?? track?.recommendedTarget ?? 33);
}

function getReflectionStageIndex(count, target, sessionLen) {
  if (sessionLen <= 1) return 0;
  if (target === 0) {
    return Math.min(sessionLen - 1, Math.floor((count % 33) / 11));
  }
  if (target >= 3) {
    return Math.min(sessionLen - 1, Math.min(2, Math.floor((count * 3) / target)));
  }
  return 0;
}

function shuffleIndices(length) {
  const arr = Array.from({ length }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function startReflectionSession(dhikrId) {
  if (!dhikrId || !app.data?.reflectionData?.tracks) return;
  const track = app.data.reflectionData.tracks.find((t) => t.dhikrId === dhikrId);
  const poolLen = track?.steps?.length || 0;
  if (poolLen === 0) return;

  const target = getReflectionTarget(dhikrId);
  const needed = target === 0 || target >= 3 ? Math.min(3, poolLen) : 1;

  app.state.reflectionShuffleQueues = app.state.reflectionShuffleQueues || {};
  let queue = Array.isArray(app.state.reflectionShuffleQueues[dhikrId])
    ? app.state.reflectionShuffleQueues[dhikrId].filter(
        (idx) => Number.isInteger(idx) && idx >= 0 && idx < poolLen
      )
    : [];

  const picked = [];
  while (picked.length < needed) {
    if (queue.length === 0) {
      queue = shuffleIndices(poolLen).filter((idx) => !picked.includes(idx));
      if (queue.length === 0) queue = shuffleIndices(poolLen);
    }
    const nextIdx = queue.shift();
    if (!picked.includes(nextIdx)) {
      picked.push(nextIdx);
    }
  }

  app.state.reflectionShuffleQueues[dhikrId] = queue;
  app.state.reflectionSessionByDhikr = app.state.reflectionSessionByDhikr || {};
  app.state.reflectionSessionByDhikr[dhikrId] = picked;

  const count = app.state.reflectionCountsByDhikr?.[dhikrId] || 0;
  app.state.reflectionStepByDhikr = app.state.reflectionStepByDhikr || {};
  app.state.reflectionStepByDhikr[dhikrId] = getReflectionStageIndex(count, target, picked.length);
}

function updateReflectionDhikrOverflow() {
  const boxEl = document.getElementById("reflectionArabicBox");
  const scrollEl = document.getElementById("reflectionArabicScroll");
  if (!boxEl || !scrollEl) return;

  const hasOverflow = scrollEl.scrollHeight > scrollEl.clientHeight + 2;
  boxEl.classList.toggle("has-overflow", hasOverflow);

  const atEnd = !hasOverflow || scrollEl.scrollTop + scrollEl.clientHeight >= scrollEl.scrollHeight - 4;
  boxEl.classList.toggle("is-scrolled-end", atEnd);

  if (!scrollEl.dataset.overflowBound) {
    scrollEl.dataset.overflowBound = "1";
    scrollEl.addEventListener(
      "scroll",
      () => {
        const end = scrollEl.scrollTop + scrollEl.clientHeight >= scrollEl.scrollHeight - 4;
        boxEl.classList.toggle("is-scrolled-end", end);
      },
      { passive: true }
    );
  }
}

function renderCurrentTab(preserveFocus = false) {
  if (!app.data) return;
  if (app.state.activeTab === "game-mode" && !isGameModeEnabled()) {
    app.state.activeTab = "home";
  }
  updateNavUI();

  let html = "";
  switch (app.state.activeTab) {
    case "home":
      html = renderHomeView(app.data, app.state);
      break;
    case "game-mode":
      html = renderGameModeView(app.data, app.state);
      break;
    case "reflection":
      html = renderReflectionView(app.data, app.state);
      break;
    case "99-names":
      html = renderNamesView(app.data, app.state);
      break;
    case "settings":
      html = renderSettingsView(app.data, app.state, isEffectiveReduceMotion());
      break;
    case "profile":
      html = renderProfileView(app.data, app.state);
      break;
    case "dhikr":
    default:
      html = renderDhikrView(app.data, app.state);
      break;
  }

  const prevFocusId = preserveFocus ? document.activeElement?.id : null;
  const prevCursorPos =
    prevFocusId === "namesSearchInput" && document.activeElement instanceof HTMLInputElement
      ? document.activeElement.selectionStart
      : null;

  const prevReflectionStageKey =
    app.state.activeTab === "reflection"
      ? document.getElementById("reflectionTafsirBody")?.dataset.stageKey || null
      : null;

  els.viewContainer.innerHTML = html;

  if (app.state.activeTab === "dhikr") {
    syncDhikrFocusCardDefaults();
  }

  if (app.state.activeTab === "reflection") {
    requestAnimationFrame(updateReflectionDhikrOverflow);
  }

  if (app.state.activeTab === "reflection" && prevReflectionStageKey && !isEffectiveReduceMotion()) {
    const bodyEl = document.getElementById("reflectionTafsirBody");
    if (bodyEl && bodyEl.dataset.stageKey && bodyEl.dataset.stageKey !== prevReflectionStageKey) {
      bodyEl.classList.add("is-stage-fading");
    }
  }

  const installBtn = document.getElementById("installAppBtn");
  if (installBtn) {
    installBtn.classList.toggle("hidden", !app.deferredInstallPrompt);
  }

  if (prevFocusId) {
    const target = document.getElementById(prevFocusId);
    if (target) {
      target.focus({ preventScroll: true });
      if (prevCursorPos !== null && target instanceof HTMLInputElement) {
        target.setSelectionRange(prevCursorPos, prevCursorPos);
      }
    }
  }
}

function measureArabicRenderedLines(arabicEl) {
  if (!arabicEl) return 1;
  const cs = window.getComputedStyle(arabicEl);
  let lh = parseFloat(cs.lineHeight);
  if (!Number.isFinite(lh) || lh <= 0) {
    const fs = parseFloat(cs.fontSize) || 28;
    lh = fs * 2.05;
  }
  const padTop = parseFloat(cs.paddingTop) || 0;
  const padBottom = parseFloat(cs.paddingBottom) || 0;
  const contentH = Math.max(0, arabicEl.getBoundingClientRect().height - padTop - padBottom);
  if (contentH <= 0) return 1;
  return contentH / lh;
}

function syncDhikrFocusCardDefaults() {
  if (app.state.activeTab !== "dhikr") return;
  const arabicEl = document.querySelector(".dhikr-focus-card .dhikr-arabic-stage");
  if (!arabicEl) return;
  const shouldExpandByDefault = measureArabicRenderedLines(arabicEl) <= 2.35;

  for (const id of ["dhikrTranslitDetails", "dhikrTranslationDetails"]) {
    const detailsEl = document.getElementById(id);
    if (!detailsEl) continue;
    if (detailsEl.dataset.hasOverride === "true") continue;
    if (detailsEl.open !== shouldExpandByDefault) {
      detailsEl.dataset.syncingOpen = "1";
      detailsEl.open = shouldExpandByDefault;
    }
  }
}

function updateDhikrCounterInPlace(dhikrObj, count, target, direction = 1, { skipRailAnimation = false } = {}) {
  const railEl = document.getElementById("dhikrBeadRail");
  const countEl = document.getElementById("dhikrCountNum");
  const targetEl = document.getElementById("dhikrCountTarget");
  const fillEl = document.getElementById("dhikrProgressFill");
  const pctEl = document.getElementById("dhikrPercentLabel");
  const padEl = document.getElementById("dhikrTapPad");
  const undoBtn = document.getElementById("dhikrUndoBtn");
  const resetBtn = document.getElementById("dhikrResetBtn");

  if (!railEl || !countEl) {
    renderCurrentTab(true);
    return;
  }

  const beadStyle =
    app.data.beadsData.beadStyles.find((b) => b.id === app.state.activeBeadId) || app.data.beadsData.beadStyles[0];
  const pct = target > 0 ? Math.min(100, Math.round((count / target) * 100)) : 0;
  const isAtMilestone = count > 0 && (count % 33 === 0 || count === 100 || count === target);

  railEl.classList.toggle("is-milestone", isAtMilestone);
  railEl.setAttribute("aria-valuemax", String(target));
  railEl.setAttribute("aria-valuenow", String(count));
  railEl.innerHTML = renderBeadRailSVG(beadStyle, count, target);
  if (!skipRailAnimation) {
    animateBeadStep(railEl, direction, isEffectiveReduceMotion());
  }

  countEl.textContent = String(count);
  if (targetEl) targetEl.textContent = `of ${target}`;
  if (fillEl) fillEl.style.width = `${pct}%`;
  if (pctEl) pctEl.textContent = `${pct}%`;
  if (padEl) {
    padEl.setAttribute(
      "aria-label",
      `Tap to count ${dhikrObj?.transliteration || "dhikr"}. Current count ${count} of ${target}.`
    );
  }
  if (undoBtn) undoBtn.disabled = count <= 0;
  if (resetBtn) resetBtn.disabled = count <= 0;
}

function stepDhikrCounter(dhikrId, delta, { skipRailAnimation = false } = {}) {
  if (!dhikrId || !delta || !app.data) return false;
  const dhikrObj = app.data.dhikrData.dhikr.find((d) => d.id === dhikrId);
  const curr = app.state.countsByDhikr[dhikrId] || 0;
  const target = app.state.targetsByDhikr[dhikrId] ?? dhikrObj?.defaultTarget ?? 33;

  if (delta > 0) {
    const next = curr + 1;
    app.state.countsByDhikr[dhikrId] = next;
    app.state.totalRemembrances = (app.state.totalRemembrances || 0) + 1;
    handleCountFeedback(next, target);
    saveLocalState(app.state);
    updateDhikrCounterInPlace(dhikrObj, next, target, 1, { skipRailAnimation });
    return true;
  }

  if (delta < 0 && curr > 0) {
    const next = curr - 1;
    app.state.countsByDhikr[dhikrId] = next;
    saveLocalState(app.state);
    updateDhikrCounterInPlace(dhikrObj, next, target, -1, { skipRailAnimation });
    return true;
  }

  return false;
}

function handleCountFeedback(newCount, target) {
  const { hapticPatterns, soundPresets } = app.data.beadsData;
  const isTargetReached = target > 0 && newCount === target;
  const is33Milestone = newCount > 0 && newCount % 33 === 0;

  if (isTargetReached && target >= 100) {
    triggerHaptic("completion-100", hapticPatterns, app.state.settings.hapticEnabled);
    playTasbihSound(app.state.settings.soundPreset, soundPresets, app.state.settings.soundEnabled, true);
    app.state.sessionsCompleted = (app.state.sessionsCompleted || 0) + 1;
    showToast(`Completed ${target}. May your heart find calm.`);
    announceSR(`Completed ${target} remembrances`);
  } else if (isTargetReached || is33Milestone) {
    triggerHaptic("milestone-33", hapticPatterns, app.state.settings.hapticEnabled);
    playTasbihSound(app.state.settings.soundPreset, soundPresets, app.state.settings.soundEnabled, true);
    if (isTargetReached) {
      app.state.sessionsCompleted = (app.state.sessionsCompleted || 0) + 1;
      showToast(`Target ${target} reached.`);
      announceSR(`Target ${target} reached`);
    } else {
      showToast(`Milestone ${newCount} reached.`);
      announceSR(`Milestone ${newCount} reached`);
    }
  } else {
    triggerHaptic(app.state.settings.hapticPreset || "gentle-tap", hapticPatterns, app.state.settings.hapticEnabled);
    playTasbihSound(app.state.settings.soundPreset, soundPresets, app.state.settings.soundEnabled, false);
    if (newCount % 5 === 0) {
      announceSR(`Count ${newCount} of ${target}`);
    }
  }
}

async function handleAction(el) {
  const action = el.dataset.action;
  if (!action) return;

  switch (action) {
    case "switch-tab": {
      const targetTab = el.dataset.tab || "home";
      app.state.activeTab = targetTab === "game-mode" && !isGameModeEnabled() ? "home" : targetTab;
      if (app.state.activeTab === "reflection") {
        const activeDhikr = app.state.activeReflectionDhikrId || "tasbih-alhamdulillah";
        startReflectionSession(activeDhikr);
      }
      persistAndRender(false);
      window.scrollTo({ top: 0, behavior: "instant" });
      break;
    }

    case "resume-tasbih": {
      app.state.activeTab = "dhikr";
      persistAndRender(false);
      window.scrollTo({ top: 0, behavior: "instant" });
      document.getElementById("dhikrTapPad")?.focus({ preventScroll: true });
      break;
    }

    case "open-dhikr-library": {
      app.state.activeTab = "dhikr";
      persistAndRender(false);
      openDhikrDrawer();
      break;
    }

    case "open-dhikr-drawer": {
      openDhikrDrawer();
      break;
    }

    case "close-dhikr-drawer": {
      closeDhikrDrawer(true);
      break;
    }

    case "increment-dhikr": {
      stepDhikrCounter(el.dataset.dhikrId, 1);
      break;
    }

    case "undo-dhikr": {
      stepDhikrCounter(el.dataset.dhikrId, -1);
      break;
    }

    case "confirm-reset-dhikr": {
      const id = el.dataset.dhikrId;
      openModal(
        "Reset Counter?",
        `<p style="margin:0;font-size:0.9rem;color:var(--text-muted);">Reset current count for this dhikr back to 0? Your overall remembrance total stays preserved.</p>
         <div style="display:flex;justify-content:flex-end;gap:8px;">
           <button type="button" class="btn" data-action="close-modal">Cancel</button>
           <button type="button" class="btn btn-danger-soft" data-action="execute-reset-dhikr" data-dhikr-id="${escapeHtml(id)}">Reset to 0</button>
         </div>`
      );
      break;
    }

    case "execute-reset-dhikr": {
      const id = el.dataset.dhikrId;
      app.state.countsByDhikr[id] = 0;
      closeModal();
      persistAndRender(false);
      break;
    }

    case "set-target": {
      const id = el.dataset.dhikrId;
      const targetVal = Number(el.dataset.target);
      if (Number.isFinite(targetVal) && targetVal > 0) {
        app.state.targetsByDhikr[id] = targetVal;
        persistAndRender(true);
      }
      break;
    }

    case "open-custom-target": {
      const id = el.dataset.dhikrId;
      const currentTarget = app.state.targetsByDhikr[id] || 33;
      openModal(
        "Set Custom Target",
        `<form id="customTargetForm" style="display:flex;flex-direction:column;gap:12px;">
           <label style="font-size:0.86rem;font-weight:600;">Target count (1 to 10000):
             <input id="customTargetInput" type="number" min="1" max="10000" value="${currentTarget}" required style="margin-top:6px;width:100%;padding:10px 12px;border-radius:12px;border:1px solid var(--border);background:var(--bg-subtle);" />
           </label>
           <div style="display:flex;justify-content:flex-end;gap:8px;">
             <button type="button" class="btn" data-action="close-modal">Cancel</button>
             <button type="submit" class="btn btn-primary" data-dhikr-id="${escapeHtml(id)}">Apply Target</button>
           </div>
         </form>`
      );
      document.getElementById("customTargetForm")?.addEventListener("submit", (evt) => {
        evt.preventDefault();
        const val = Number(document.getElementById("customTargetInput")?.value);
        if (Number.isFinite(val) && val >= 1 && val <= 10000) {
          app.state.targetsByDhikr[id] = Math.round(val);
          closeModal();
          persistAndRender(false);
        }
      });
      break;
    }

    case "filter-category": {
      app.state.activeCategoryFilter = el.dataset.category || "all";
      saveLocalState(app.state);
      if (app.isDrawerOpen) renderDrawerContent(false);
      else persistAndRender(false);
      break;
    }

    case "filter-dhikr-tag": {
      app.state.activeTagFilter = el.dataset.tag || "all";
      saveLocalState(app.state);
      if (app.isDrawerOpen) renderDrawerContent(false);
      else persistAndRender(false);
      break;
    }

    case "prev-dhikr":
    case "next-dhikr": {
      const ordered = getOrderedDhikr(app.data);
      if (ordered.length === 0) break;
      const idx = ordered.findIndex((d) => d.id === app.state.activeDhikrId);
      const currIdx = idx >= 0 ? idx : 0;
      const step = action === "next-dhikr" ? 1 : -1;
      const nextIdx = (currIdx + step + ordered.length) % ordered.length;
      app.state.activeDhikrId = ordered[nextIdx].id;
      persistAndRender(true);
      break;
    }

    case "install-app": {
      if (!app.deferredInstallPrompt) break;
      app.deferredInstallPrompt.prompt();
      await app.deferredInstallPrompt.userChoice;
      app.deferredInstallPrompt = null;
      document.getElementById("installAppBtn")?.classList.add("hidden");
      break;
    }

    case "check-update": {
      if (!navigator.onLine) {
        showToast("Offline: connect to internet to check updates.");
        break;
      }
      if (!app.swRegistration) {
        showToast("Offline service not active in this browser.");
        break;
      }
      showToast("Checking for updates…");
      try {
        await app.swRegistration.update();
        if (app.swRegistration.waiting) {
          app.swRegistration.waiting.postMessage({ type: "SKIP_WAITING" });
        } else if (!app.swRegistration.installing) {
          showToast("App is already on the latest version.");
        }
      } catch {
        showToast("Could not reach server for update check.");
      }
      break;
    }

    case "select-dhikr": {
      const selectedId = el.dataset.dhikrId;
      if (!selectedId) break;
      if (app.state.activeTab === "reflection") {
        app.state.activeReflectionDhikrId = selectedId;
        app.state.reflectionDhikrExpanded = false;
        startReflectionSession(selectedId);
      } else {
        app.state.activeDhikrId = selectedId;
      }
      closeDhikrDrawer(false);
      persistAndRender(false);
      window.scrollTo({ top: 0, behavior: isEffectiveReduceMotion() ? "instant" : "smooth" });
      break;
    }

    case "pair-reflection": {
      app.state.activeReflectionDhikrId = el.dataset.dhikrId || app.state.activeDhikrId;
      app.state.activeTab = "reflection";
      startReflectionSession(app.state.activeReflectionDhikrId);
      persistAndRender(false);
      window.scrollTo({ top: 0, behavior: "instant" });
      break;
    }

    case "launch-game-with-dhikr": {
      if (!isGameModeEnabled()) break;
      app.state.activeGameModeId = el.dataset.theme || "garden";
      app.state.activeTab = "game-mode";
      persistAndRender(false);
      window.scrollTo({ top: 0, behavior: "instant" });
      break;
    }

    case "select-game-mode": {
      app.state.activeGameModeId = el.dataset.modeId;
      persistAndRender(false);
      break;
    }

    case "set-game-target": {
      const modeId = el.dataset.modeId;
      const targetVal = Number(el.dataset.target);
      if (Number.isFinite(targetVal) && targetVal > 0) {
        app.state.targetsByDhikr[`game-${modeId}`] = targetVal;
        persistAndRender(false);
      }
      break;
    }

    case "increment-game": {
      const modeId = el.dataset.modeId;
      const mode = app.data.gameModesData.gameModes.find((m) => m.id === modeId);
      const next = (app.state.gameCounts[modeId] || 0) + 1;
      const target = app.state.targetsByDhikr[`game-${modeId}`] ?? mode?.defaultTarget ?? 33;
      const ordered = getOrderedDhikr(app.data);
      const activeDhikr = ordered.find((d) => d.id === app.state.activeDhikrId) || ordered[0];
      if (activeDhikr) {
        app.state.countsByDhikr[activeDhikr.id] = (app.state.countsByDhikr[activeDhikr.id] || 0) + 1;
      }
      app.state.gameCounts[modeId] = next;
      app.state.totalRemembrances = (app.state.totalRemembrances || 0) + 1;
      const milestone = mode?.milestones?.find((ms) => ms.atCount === next);
      if (milestone) showToast(`${milestone.title}: ${milestone.message}`);
      handleCountFeedback(next, target);
      persistAndRender(true);
      break;
    }

    case "undo-game": {
      const modeId = el.dataset.modeId;
      const curr = app.state.gameCounts[modeId] || 0;
      if (curr > 0) {
        app.state.gameCounts[modeId] = curr - 1;
        const ordered = getOrderedDhikr(app.data);
        const activeDhikr = ordered.find((d) => d.id === app.state.activeDhikrId) || ordered[0];
        if (activeDhikr && (app.state.countsByDhikr[activeDhikr.id] || 0) > 0) {
          app.state.countsByDhikr[activeDhikr.id] -= 1;
        }
        persistAndRender(true);
      }
      break;
    }

    case "confirm-reset-game": {
      const modeId = el.dataset.modeId;
      openModal(
        "Reset Visual Scene?",
        `<p style="margin:0;font-size:0.9rem;color:var(--text-muted);">Start this visual scene gently from count 0 again?</p>
         <div style="display:flex;justify-content:flex-end;gap:8px;">
           <button type="button" class="btn" data-action="close-modal">Cancel</button>
           <button type="button" class="btn btn-danger-soft" data-action="execute-reset-game" data-mode-id="${escapeHtml(modeId)}">Reset Scene</button>
         </div>`
      );
      break;
    }

    case "execute-reset-game": {
      const modeId = el.dataset.modeId;
      app.state.gameCounts[modeId] = 0;
      closeModal();
      persistAndRender(false);
      break;
    }

    case "select-reflection-dhikr": {
      app.state.activeReflectionDhikrId = el.dataset.dhikrId;
      app.state.reflectionDhikrExpanded = false;
      startReflectionSession(app.state.activeReflectionDhikrId);
      persistAndRender(false);
      break;
    }

    case "prev-reflection":
    case "next-reflection": {
      const ordered = getOrderedDhikr(app.data);
      if (ordered.length === 0) break;
      const activeId = app.state.activeReflectionDhikrId || app.state.activeDhikrId || ordered[0].id;
      const idx = ordered.findIndex((d) => d.id === activeId);
      const currIdx = idx >= 0 ? idx : 0;
      const step = action === "next-reflection" ? 1 : -1;
      const nextIdx = (currIdx + step + ordered.length) % ordered.length;
      app.state.activeReflectionDhikrId = ordered[nextIdx].id;
      app.state.reflectionDhikrExpanded = false;
      startReflectionSession(app.state.activeReflectionDhikrId);
      persistAndRender(true);
      break;
    }

    case "toggle-dhikr-expand": {
      app.state.reflectionDhikrExpanded = !app.state.reflectionDhikrExpanded;
      renderCurrentTab(false);
      break;
    }

    case "increment-reflection": {
      app.state.reflectionDhikrExpanded = false;
      const dhikrId = el.dataset.dhikrId || app.state.activeReflectionDhikrId || "tasbih-alhamdulillah";
      app.state.reflectionCountsByDhikr = app.state.reflectionCountsByDhikr || {};
      const next = (app.state.reflectionCountsByDhikr[dhikrId] || 0) + 1;
      app.state.reflectionCountsByDhikr[dhikrId] = next;
      app.state.totalRemembrances = (app.state.totalRemembrances || 0) + 1;
      const target = getReflectionTarget(dhikrId);
      if (!Array.isArray(app.state.reflectionSessionByDhikr?.[dhikrId])) {
        startReflectionSession(dhikrId);
      }
      if (target === 0 && next % 33 === 0) {
        startReflectionSession(dhikrId);
      } else if (target > 0 && next % target === 0) {
        startReflectionSession(dhikrId);
      } else {
        const sessionLen = app.state.reflectionSessionByDhikr?.[dhikrId]?.length || 1;
        app.state.reflectionStepByDhikr = app.state.reflectionStepByDhikr || {};
        app.state.reflectionStepByDhikr[dhikrId] = getReflectionStageIndex(next, target, sessionLen);
      }
      handleCountFeedback(next, target || 33);
      persistAndRender(true);
      break;
    }

    case "set-reflection-target": {
      const dhikrId = el.dataset.dhikrId || app.state.activeReflectionDhikrId;
      const targetVal = Number(el.dataset.target);
      if (dhikrId && Number.isFinite(targetVal) && targetVal >= 0) {
        app.state.reflectionTargetsByDhikr = app.state.reflectionTargetsByDhikr || {};
        app.state.reflectionTargetsByDhikr[dhikrId] = targetVal;
        startReflectionSession(dhikrId);
        persistAndRender(false);
      }
      break;
    }

    case "open-custom-reflection-target": {
      const dhikrId = el.dataset.dhikrId || app.state.activeReflectionDhikrId;
      const currentTarget = app.state.reflectionTargetsByDhikr?.[dhikrId] || 33;
      openModal(
        "Set Reflection Target",
        `<form id="customReflectionTargetForm" style="display:flex;flex-direction:column;gap:12px;">
           <label style="font-size:0.86rem;font-weight:600;">Target count (1 to 10000):
             <input id="customReflectionTargetInput" type="number" min="1" max="10000" value="${currentTarget}" required style="margin-top:6px;width:100%;padding:10px 12px;border-radius:12px;border:1px solid var(--border);background:var(--bg-subtle);" />
           </label>
           <div style="display:flex;justify-content:flex-end;gap:8px;">
             <button type="button" class="btn" data-action="close-modal">Cancel</button>
             <button type="submit" class="btn btn-primary">Apply Target</button>
           </div>
         </form>`
      );
      document.getElementById("customReflectionTargetForm")?.addEventListener("submit", (evt) => {
        evt.preventDefault();
        const val = Number(document.getElementById("customReflectionTargetInput")?.value);
        if (Number.isFinite(val) && val >= 1 && val <= 10000) {
          app.state.reflectionTargetsByDhikr = app.state.reflectionTargetsByDhikr || {};
          app.state.reflectionTargetsByDhikr[dhikrId] = Math.round(val);
          startReflectionSession(dhikrId);
          closeModal();
          persistAndRender(false);
        }
      });
      break;
    }

    case "toggle-reflection-dock": {
      app.state.reflectionDockSide = app.state.reflectionDockSide === "left" ? "right" : "left";
      persistAndRender(true);
      break;
    }

    case "prev-reflection-step":
    case "next-reflection-step": {
      const dhikrId = el.dataset.dhikrId || app.state.activeReflectionDhikrId;
      const track = app.data.reflectionData?.tracks?.find((t) => t.dhikrId === dhikrId);
      const sessionIndices = app.state.reflectionSessionByDhikr?.[dhikrId];
      const sessionLen = Array.isArray(sessionIndices) && sessionIndices.length
        ? sessionIndices.length
        : (track?.steps?.length || 1);
      const count = app.state.reflectionCountsByDhikr?.[dhikrId] || 0;
      const target = getReflectionTarget(dhikrId);
      const autoIdx = getReflectionStageIndex(count, target, sessionLen);
      const currIdx = Number.isInteger(app.state.reflectionStepByDhikr?.[dhikrId])
        ? app.state.reflectionStepByDhikr[dhikrId]
        : autoIdx;
      const delta = el.dataset.action === "next-reflection-step" ? 1 : -1;
      app.state.reflectionStepByDhikr = app.state.reflectionStepByDhikr || {};
      app.state.reflectionStepByDhikr[dhikrId] = Math.max(0, Math.min(sessionLen - 1, currIdx + delta));
      persistAndRender(true);
      break;
    }

    case "undo-reflection": {
      const dhikrId = el.dataset.dhikrId || app.state.activeReflectionDhikrId || "tasbih-alhamdulillah";
      const curr = app.state.reflectionCountsByDhikr?.[dhikrId] || 0;
      if (curr > 0) {
        const next = curr - 1;
        app.state.reflectionCountsByDhikr[dhikrId] = next;
        const target = getReflectionTarget(dhikrId);
        const sessionLen = app.state.reflectionSessionByDhikr?.[dhikrId]?.length || 1;
        app.state.reflectionStepByDhikr = app.state.reflectionStepByDhikr || {};
        app.state.reflectionStepByDhikr[dhikrId] = getReflectionStageIndex(next, target, sessionLen);
        persistAndRender(true);
      }
      break;
    }

    case "confirm-reset-reflection": {
      const dhikrId = el.dataset.dhikrId || app.state.activeReflectionDhikrId || "tasbih-alhamdulillah";
      openModal(
        "Reset Reflection Count?",
        `<p style="margin:0;font-size:0.9rem;color:var(--text-muted);">Reset the reflection count for this dhikr back to 0? Your written notes stay saved.</p>
         <div style="display:flex;justify-content:flex-end;gap:8px;">
           <button type="button" class="btn" data-action="close-modal">Cancel</button>
           <button type="button" class="btn btn-danger-soft" data-action="execute-reset-reflection" data-dhikr-id="${escapeHtml(dhikrId)}">Reset Count</button>
         </div>`
      );
      break;
    }

    case "execute-reset-reflection": {
      const dhikrId = el.dataset.dhikrId || app.state.activeReflectionDhikrId || "tasbih-alhamdulillah";
      app.state.reflectionCountsByDhikr = app.state.reflectionCountsByDhikr || {};
      app.state.reflectionCountsByDhikr[dhikrId] = 0;
      startReflectionSession(dhikrId);
      closeModal();
      persistAndRender(false);
      break;
    }

    case "save-reflection-note": {
      const key = el.dataset.stageKey;
      const dhikrId = el.dataset.dhikrId || app.state.activeReflectionDhikrId;
      const input = document.getElementById("reflectionNoteInput");
      const text = input?.value?.trim() || "";
      app.state.reflectionNotes[key] = text;
      saveLocalState(app.state);
      await saveReflectionCheckpoint({
        id: key,
        dhikrId,
        note: text,
        count: app.state.reflectionCountsByDhikr?.[dhikrId] || 0,
        updatedAt: Date.now()
      });
      showToast("Reflection checkpoint saved offline.");
      break;
    }

    case "filter-names-tag": {
      app.state.namesTagFilter = el.dataset.tag || "all";
      persistAndRender(false);
      break;
    }

    case "open-name-detail": {
      openNameDetailById(Number(el.dataset.nameId));
      break;
    }

    case "nav-name-detail": {
      openNameDetailById(Number(el.dataset.nameId), el.id || null);
      break;
    }

    case "save-name-note": {
      const id = Number(el.dataset.nameId);
      const input = document.getElementById("nameNoteInput");
      const text = input?.value?.trim() || "";
      app.state.nameNotes = app.state.nameNotes || {};
      if (text) app.state.nameNotes[id] = text;
      else delete app.state.nameNotes[id];
      saveLocalState(app.state);
      renderCurrentTab(false);
      showToast(text ? "Name note saved in Profile." : "Name note cleared.");
      break;
    }

    case "toggle-favorite-name": {
      const id = Number(el.dataset.nameId);
      const exists = app.state.favoriteNameIds.includes(id);
      app.state.favoriteNameIds = exists
        ? app.state.favoriteNameIds.filter((x) => x !== id)
        : [...app.state.favoriteNameIds, id];
      saveLocalState(app.state);
      openNameDetailById(id);
      renderCurrentTab(false);
      break;
    }

    case "remove-favorite-name": {
      const id = Number(el.dataset.nameId);
      app.state.favoriteNameIds = app.state.favoriteNameIds.filter((x) => x !== id);
      persistAndRender(false);
      showToast("Removed from Saved Names.");
      break;
    }

    case "delete-name-note": {
      const id = Number(el.dataset.nameId);
      if (app.state.nameNotes) delete app.state.nameNotes[id];
      persistAndRender(false);
      showToast("Name note deleted.");
      break;
    }

    case "delete-reflection-note": {
      const key = el.dataset.stageKey;
      if (key && app.state.reflectionNotes) {
        delete app.state.reflectionNotes[key];
      }
      if (key) await deleteReflectionCheckpoint(key);
      persistAndRender(false);
      showToast("Reflection note deleted.");
      break;
    }

    case "open-reflection-from-profile": {
      app.state.activeReflectionDhikrId = el.dataset.dhikrId || app.state.activeReflectionDhikrId;
      app.state.activeTab = "reflection";
      startReflectionSession(app.state.activeReflectionDhikrId);
      persistAndRender(false);
      window.scrollTo({ top: 0, behavior: "instant" });
      break;
    }

    case "resume-dhikr-from-profile": {
      app.state.activeDhikrId = el.dataset.dhikrId || app.state.activeDhikrId;
      app.state.activeTab = "dhikr";
      persistAndRender(false);
      window.scrollTo({ top: 0, behavior: "instant" });
      break;
    }

    case "set-theme": {
      const theme = el.dataset.theme || "dark";
      app.state.settings.theme = theme;
      app.state.settings.highContrast = theme === "high-contrast";
      persistAndRender(false);
      break;
    }

    case "select-bead": {
      app.state.activeBeadId = el.dataset.beadId;
      persistAndRender(false);
      showToast("Tasbih bead style updated.");
      break;
    }

    case "set-sound-preset": {
      const preset = el.dataset.preset;
      app.state.settings.soundPreset = preset;
      app.state.settings.soundEnabled = preset !== "silent";
      playTasbihSound(preset, app.data.beadsData.soundPresets, app.state.settings.soundEnabled, false);
      persistAndRender(false);
      break;
    }

    case "toggle-haptic": {
      app.state.settings.hapticEnabled = !app.state.settings.hapticEnabled;
      persistAndRender(false);
      break;
    }

    case "set-haptic-preset": {
      app.state.settings.hapticPreset = el.dataset.preset;
      triggerHaptic(el.dataset.preset, app.data.beadsData.hapticPatterns, app.state.settings.hapticEnabled);
      persistAndRender(false);
      break;
    }

    case "preview-feedback": {
      triggerHaptic(app.state.settings.hapticPreset, app.data.beadsData.hapticPatterns, app.state.settings.hapticEnabled);
      playTasbihSound(app.state.settings.soundPreset, app.data.beadsData.soundPresets, app.state.settings.soundEnabled, false);
      showToast("Feedback preview played.");
      break;
    }

    case "set-arabic-size": {
      app.state.settings.arabicFontSize = el.dataset.size;
      persistAndRender(false);
      break;
    }

    case "set-content-size": {
      app.state.settings.contentFontSize = el.dataset.size;
      persistAndRender(false);
      break;
    }

    case "set-line-height": {
      app.state.settings.lineHeight = el.dataset.lh;
      persistAndRender(false);
      break;
    }

    case "toggle-translit": {
      app.state.settings.showTransliteration = !app.state.settings.showTransliteration;
      persistAndRender(false);
      break;
    }

    case "toggle-translation": {
      app.state.settings.showTranslation = !app.state.settings.showTranslation;
      persistAndRender(false);
      break;
    }

    case "toggle-motion": {
      app.state.settings.reduceMotion = !isEffectiveReduceMotion();
      persistAndRender(false);
      break;
    }

    case "toggle-contrast": {
      app.state.settings.highContrast = !app.state.settings.highContrast;
      persistAndRender(false);
      break;
    }

    case "export-progress": {
      const checkpoints = await getReflectionCheckpoints();
      const payload = {
        exportedAt: new Date().toISOString(),
        state: app.state,
        checkpoints
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "dhikr-tasbih-backup.json";
      a.click();
      URL.revokeObjectURL(url);
      showToast("Backup JSON downloaded.");
      break;
    }

    case "confirm-clear-all": {
      openModal(
        "Clear Local Progress?",
        `<p style="margin:0;font-size:0.9rem;color:var(--text-muted);">This clears all local counts, reflection notes, and settings on this device.</p>
         <div style="display:flex;justify-content:flex-end;gap:8px;">
           <button type="button" class="btn" data-action="close-modal">Cancel</button>
           <button type="button" class="btn btn-danger-soft" data-action="execute-clear-all">Clear Everything</button>
         </div>`
      );
      break;
    }

    case "execute-clear-all": {
      await clearAllSavedProgress();
      app.state = structuredClone(DEFAULT_STATE);
      closeModal();
      persistAndRender(false);
      showToast("Local progress cleared.");
      break;
    }

    case "close-modal": {
      closeModal();
      break;
    }
  }
}

function bindEvents() {
  document.addEventListener("click", (evt) => {
    const actionEl = evt.target.closest("[data-action]");
    if (actionEl) {
      handleAction(actionEl);
      return;
    }

    const navEl = evt.target.closest(".bottom-nav .nav-item, .brand-btn[data-nav]");
    if (navEl) {
      app.state.activeTab = navEl.dataset.tab || navEl.dataset.nav || "dhikr";
      persistAndRender(false);
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  });

  let beadDrag = null;

  const getBeadStepPx = (railEl) => {
    const w = railEl?.getBoundingClientRect().width || 390;
    return Math.max(24, Math.min(42, w / 12));
  };

  const setBeadSliderTransform = (railEl, px, animate = false) => {
    const slider = railEl?.querySelector("[data-bead-slider]");
    if (!slider) return;
    slider.style.transition = animate ? "transform 0.16s cubic-bezier(0.22, 1, 0.36, 1)" : "none";
    slider.style.transform = `translateX(${px.toFixed(1)}px)`;
  };

  document.addEventListener("pointerdown", (evt) => {
    const railEl = evt.target.closest("#dhikrBeadRail");
    if (!railEl) return;
    if (evt.pointerType === "mouse" && evt.button !== 0) return;
    const dhikrId = railEl.dataset.dhikrId || app.state.activeDhikrId;
    try {
      railEl.setPointerCapture(evt.pointerId);
    } catch {
      // Ignore synthetic pointer events without active capture
    }
    beadDrag = {
      pointerId: evt.pointerId,
      railEl,
      dhikrId,
      anchorX: evt.clientX,
      startX: evt.clientX,
      startY: evt.clientY,
      didStep: false,
      stepPx: getBeadStepPx(railEl)
    };
    railEl.classList.add("is-dragging");
  });

  window.addEventListener("pointermove", (evt) => {
    if (!beadDrag || evt.pointerId !== beadDrag.pointerId) return;
    const railEl = document.getElementById("dhikrBeadRail") || beadDrag.railEl;
    let dx = evt.clientX - beadDrag.anchorX;

    while (dx <= -beadDrag.stepPx) {
      stepDhikrCounter(beadDrag.dhikrId, 1, { skipRailAnimation: true });
      beadDrag.anchorX -= beadDrag.stepPx;
      beadDrag.didStep = true;
      dx = evt.clientX - beadDrag.anchorX;
    }

    while (dx >= beadDrag.stepPx) {
      const currCount = app.state.countsByDhikr[beadDrag.dhikrId] || 0;
      if (currCount <= 0) break;
      stepDhikrCounter(beadDrag.dhikrId, -1, { skipRailAnimation: true });
      beadDrag.anchorX += beadDrag.stepPx;
      beadDrag.didStep = true;
      dx = evt.clientX - beadDrag.anchorX;
    }

    const currCount = app.state.countsByDhikr[beadDrag.dhikrId] || 0;
    const clampedDx =
      currCount === 0 && dx > 0
        ? Math.min(14, dx * 0.28)
        : Math.max(-beadDrag.stepPx * 0.9, Math.min(beadDrag.stepPx * 0.9, dx));
    setBeadSliderTransform(railEl, clampedDx, false);
  });

  const endBeadDrag = (evt) => {
    if (!beadDrag || evt.pointerId !== beadDrag.pointerId) return;
    const railEl = document.getElementById("dhikrBeadRail") || beadDrag.railEl;
    railEl?.classList.remove("is-dragging");
    try {
      railEl?.releasePointerCapture(evt.pointerId);
    } catch {
      // Ignore if pointer capture already released
    }

    const totalDx = evt.clientX - beadDrag.startX;
    const totalDy = evt.clientY - beadDrag.startY;
    if (!beadDrag.didStep && Math.abs(totalDx) >= 18 && Math.abs(totalDx) > Math.abs(totalDy)) {
      if (totalDx < 0) {
        stepDhikrCounter(beadDrag.dhikrId, 1);
      } else {
        stepDhikrCounter(beadDrag.dhikrId, -1);
      }
    } else {
      setBeadSliderTransform(railEl, 0, !isEffectiveReduceMotion());
    }
    beadDrag = null;
  };

  window.addEventListener("pointerup", endBeadDrag);
  window.addEventListener("pointercancel", endBeadDrag);

  document.addEventListener("keydown", (evt) => {
    if (evt.key === "Escape") {
      if (!els.modalOverlay.classList.contains("hidden")) {
        closeModal();
        return;
      }
      if (app.isDrawerOpen) {
        closeDhikrDrawer(true);
        return;
      }
    }
    if ((evt.key === "Enter" || evt.key === " ") && evt.target.matches(".name-card[data-action]")) {
      evt.preventDefault();
      handleAction(evt.target);
    }
    if (evt.target.id === "dhikrBeadRail") {
      const dhikrId = evt.target.dataset.dhikrId || app.state.activeDhikrId;
      if (evt.key === "ArrowLeft" || evt.key === " ") {
        evt.preventDefault();
        stepDhikrCounter(dhikrId, 1);
      } else if (evt.key === "ArrowRight") {
        evt.preventDefault();
        stepDhikrCounter(dhikrId, -1);
      }
    }
  });

  document.addEventListener("input", (evt) => {
    if (evt.target.id === "namesSearchInput") {
      app.state.namesSearchQuery = evt.target.value;
      saveLocalState(app.state);
      renderCurrentTab(true);
    } else if (evt.target.id === "dhikrDrawerSearchInput") {
      app.state.dhikrSearchQuery = evt.target.value;
      saveLocalState(app.state);
      renderDrawerContent(true);
    }
  });

  document.addEventListener("change", (evt) => {
    if (evt.target.id === "dhikrCategorySelect") {
      app.state.activeCategoryFilter = evt.target.value || "all";
      saveLocalState(app.state);
      renderDrawerContent(false);
    } else if (evt.target.id === "dhikrTagSelect") {
      app.state.activeTagFilter = evt.target.value || "all";
      saveLocalState(app.state);
      renderDrawerContent(false);
    }
  });

  document.addEventListener(
    "toggle",
    (evt) => {
      const target = evt.target;
      if (!(target instanceof HTMLDetailsElement)) return;
      if (target.dataset.syncingOpen === "1") {
        delete target.dataset.syncingOpen;
        return;
      }
      const dhikrId = target.dataset.dhikrId || app.state.activeDhikrId;
      if (target.id === "dhikrTranslitDetails") {
        app.state.translitOverridesByDhikr = app.state.translitOverridesByDhikr || {};
        app.state.translitOverridesByDhikr[dhikrId] = target.open;
        target.dataset.hasOverride = "true";
        saveLocalState(app.state);
      } else if (target.id === "dhikrTranslationDetails") {
        app.state.translationOverridesByDhikr = app.state.translationOverridesByDhikr || {};
        app.state.translationOverridesByDhikr[dhikrId] = target.open;
        target.dataset.hasOverride = "true";
        saveLocalState(app.state);
      }
    },
    true
  );

  els.modalCloseBtn.addEventListener("click", closeModal);
  els.modalOverlay.addEventListener("click", (evt) => {
    if (evt.target === els.modalOverlay) closeModal();
  });

  osReduceMotionMedia.addEventListener("change", () => {
    if (app.state.settings.reduceMotion === null) {
      applyPreferencesToDOM();
    }
  });

  const syncOnlineStatus = () => {
    els.offlineBadge.classList.toggle("hidden", navigator.onLine);
  };
  window.addEventListener("online", syncOnlineStatus);
  window.addEventListener("offline", syncOnlineStatus);
  syncOnlineStatus();

  window.addEventListener("beforeinstallprompt", (evt) => {
    evt.preventDefault();
    app.deferredInstallPrompt = evt;
    document.getElementById("installAppBtn")?.classList.remove("hidden");
  });
}

async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  try {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let refreshing = false;

    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hadController || refreshing) return;
      refreshing = true;
      window.location.reload();
    });

    const reg = await navigator.serviceWorker.register("./sw.js", {
      scope: "./",
      updateViaCache: "none"
    });
    app.swRegistration = reg;

    const watchWorker = (worker) => {
      if (!worker) return;
      worker.addEventListener("statechange", () => {
        if (worker.state === "installed" && navigator.serviceWorker.controller) {
          showToast("New version ready — updating app…");
          worker.postMessage({ type: "SKIP_WAITING" });
        }
      });
    };

    if (reg.waiting && navigator.serviceWorker.controller) {
      reg.waiting.postMessage({ type: "SKIP_WAITING" });
    }
    if (reg.installing) {
      watchWorker(reg.installing);
    }

    reg.addEventListener("updatefound", () => {
      watchWorker(reg.installing);
    });

    const checkUpdate = () => {
      if (navigator.onLine) reg.update().catch(() => {});
    };

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") checkUpdate();
    });
    window.addEventListener("online", checkUpdate);
    setInterval(checkUpdate, 30 * 60 * 1000);
  } catch {
    // Ignore SW errors in restricted environments
  }
}

async function init() {
  bindEvents();
  registerServiceWorker();

  try {
    const [appConfig, dhikrData, gameModesData, beadsData, visualThemesData, namesData, reflectionData] =
      await Promise.all([
        fetch("./data/app-config.json").then((r) => r.json()),
        fetch("./data/dhikr.json").then((r) => r.json()),
        fetch("./data/game-modes.json").then((r) => r.json()),
        fetch("./data/tasbih-beads.json").then((r) => r.json()),
        fetch("./data/visual-themes.json").then((r) => r.json()),
        fetch("./data/asmaul_husna_99.json").then((r) => r.json()),
        fetch("./data/reflection.json").then((r) => r.json())
      ]);

    app.data = {
      appConfig,
      dhikrData,
      gameModesData,
      beadsData,
      visualThemesData,
      namesData,
      reflectionData
    };
    applyPreferencesToDOM();
    window.addEventListener("resize", () => {
      updateReflectionDhikrOverflow();
      syncDhikrFocusCardDefaults();
    }, { passive: true });
    document.fonts?.ready?.then(() => {
      if (app.state.activeTab === "dhikr") syncDhikrFocusCardDefaults();
    });

    document.addEventListener("keydown", (evt) => {
      if (!app.activeModalNameId || els.modalOverlay.classList.contains("hidden")) return;
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (evt.key === "ArrowLeft") {
        evt.preventDefault();
        document.getElementById("namePrevBtn")?.click();
      } else if (evt.key === "ArrowRight") {
        evt.preventDefault();
        document.getElementById("nameNextBtn")?.click();
      }
    });

    let modalTouchStartX = null;
    let modalTouchStartY = null;
    els.modalBody.addEventListener(
      "touchstart",
      (evt) => {
        if (!app.activeModalNameId || evt.touches.length !== 1) return;
        modalTouchStartX = evt.touches[0].clientX;
        modalTouchStartY = evt.touches[0].clientY;
      },
      { passive: true }
    );
    els.modalBody.addEventListener(
      "touchend",
      (evt) => {
        if (!app.activeModalNameId || modalTouchStartX === null || evt.changedTouches.length !== 1) return;
        const dx = evt.changedTouches[0].clientX - modalTouchStartX;
        const dy = evt.changedTouches[0].clientY - modalTouchStartY;
        modalTouchStartX = null;
        modalTouchStartY = null;
        if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          if (dx > 0) document.getElementById("namePrevBtn")?.click();
          else document.getElementById("nameNextBtn")?.click();
        }
      },
      { passive: true }
    );
    if (app.state.activeTab === "reflection") {
      startReflectionSession(app.state.activeReflectionDhikrId || "tasbih-alhamdulillah");
    }
    renderCurrentTab(false);
  } catch (err) {
    els.viewContainer.innerHTML = `
      <div class="card" style="text-align:center;">
        <h2>Unable to Load Datasets</h2>
        <p style="color:var(--text-muted);font-size:0.9rem;">Serve the PWA over HTTP (e.g. <code>npx serve .</code>) so JSON files and the service worker can load cleanly.</p>
      </div>
    `;
  }
}

init();
