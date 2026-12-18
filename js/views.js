import { renderBeadRailSVG, renderBeadSwatchSVG } from "./tasbih-beads.js";
import { renderGameSceneSVG, renderNameMotifSVG, renderReflectionVisualSVG } from "./svg-scenes.js";

export function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function getOrderedDhikr(data) {
  const list = Array.isArray(data?.dhikrData?.dhikr) ? [...data.dhikrData.dhikr] : [];
  return list.sort(
    (a, b) =>
      (a.arabic || "").trim().length - (b.arabic || "").trim().length ||
      (a.transliteration || "").length - (b.transliteration || "").length
  );
}

function getActiveDhikr(data, state) {
  const ordered = getOrderedDhikr(data);
  return ordered.find((d) => d.id === state.activeDhikrId) || ordered[0];
}

function isGameModeEnabled(data) {
  return data?.appConfig?.features?.enableGameMode === true;
}

export function renderHomeView(data, state) {
  const allDhikr = getOrderedDhikr(data);
  const active = getActiveDhikr(data, state);
  const count = state.countsByDhikr?.[active.id] || 0;
  const target = state.targetsByDhikr?.[active.id] ?? active.defaultTarget ?? 33;
  const pct = target > 0 ? Math.min(100, Math.round((count / target) * 100)) : 0;
  const hasProgress = count > 0;
  const totalRemembrances = state.totalRemembrances || 0;
  const sessionsCompleted = state.sessionsCompleted || 0;
  const reflDhikr =
    allDhikr.find((d) => d.id === state.activeReflectionDhikrId) || active;
  const gameEnabled = isGameModeEnabled(data);

  return `
    <section class="home-shell" aria-label="Home sanctuary">
      <article class="home-hero-card">
        <div class="home-hero-top">
          <span class="home-eyebrow">${hasProgress ? "Resume Last Session" : "Quick Tasbih"}</span>
          ${totalRemembrances > 0
      ? `<span class="home-stat-pill">${totalRemembrances} total &middot; ${sessionsCompleted} completed</span>`
      : `<span class="home-stat-pill">Offline Sanctuary</span>`
    }
        </div>

        <p class="arabic-text home-hero-arabic" dir="rtl" lang="ar">${escapeHtml(active.arabic)}</p>
        <p class="home-hero-translit">${escapeHtml(active.transliteration)}</p>
        <p class="home-hero-translation">${escapeHtml(active.translation)}</p>

        <div class="home-hero-progress">
          <div class="progress-track" aria-hidden="true">
            <div class="progress-fill" style="width:${pct}%"></div>
          </div>
          <span class="home-hero-count">${count} / ${target}</span>
        </div>

        <div class="home-hero-actions">
          <button type="button" class="btn btn-primary home-hero-cta" data-action="resume-tasbih">
            ${hasProgress ? "Resume Tasbih" : "Start Quick Tasbih"}
          </button>
          <button type="button" class="btn btn-soft" data-action="pair-reflection" data-dhikr-id="${escapeHtml(active.id)}">
            Reflect on This
          </button>
        </div>
      </article>

      <div class="home-feature-grid" aria-label="Explore remembrance modes">
        <button type="button" class="home-feature-card home-tone-reflection" data-action="switch-tab" data-tab="reflection">
          <div class="home-feature-head">
            <span class="home-feature-icon" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 3l1.9 5.3L19 10l-5.1 1.7L12 17l-1.9-5.3L5 10l5.1-1.7L12 3z" />
              </svg>
            </span>
            <span class="home-feature-badge">Tafsir &amp; Counter</span>
          </div>
          <h2 class="home-feature-title">Reflection Mode</h2>
          <p class="home-feature-desc">Contemplate meanings, Quranic roots, and guided insights alongside a side-mounted tasbih.</p>
          <span class="home-feature-meta">Current: ${escapeHtml(reflDhikr.transliteration)}</span>
        </button>

        <button type="button" class="home-feature-card home-tone-library" data-action="open-dhikr-library">
          <div class="home-feature-head">
            <span class="home-feature-icon" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="8" />
                <circle cx="12" cy="4" r="1.5" fill="currentColor" />
                <circle cx="19" cy="12" r="1.5" fill="currentColor" />
                <circle cx="12" cy="20" r="1.5" fill="currentColor" />
                <circle cx="5" cy="12" r="1.5" fill="currentColor" />
              </svg>
            </span>
            <span class="home-feature-badge">${allDhikr.length} Authentic Adhkar</span>
          </div>
          <h2 class="home-feature-title">Dhikr Library</h2>
          <p class="home-feature-desc">Browse morning, evening, salah, and daily remembrance with verified sources.</p>
          <span class="home-feature-meta">Open library &rarr;</span>
        </button>

        <button type="button" class="home-feature-card home-tone-names" data-action="switch-tab" data-tab="99-names">
          <div class="home-feature-head">
            <span class="home-feature-icon" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
              </svg>
            </span>
            <span class="home-feature-badge">99 Names</span>
          </div>
          <h2 class="home-feature-title">Asmaul Husna</h2>
          <p class="home-feature-desc">Explore the 99 Names of Allah with serene cosmos &amp; nature motifs and personal notes.</p>
          <span class="home-feature-meta">99 Names &amp; meanings &rarr;</span>
        </button>

        ${gameEnabled
      ? `<button type="button" class="home-feature-card home-tone-game" data-action="switch-tab" data-tab="game-mode">
                <div class="home-feature-head">
                  <span class="home-feature-icon" aria-hidden="true">&#10047;</span>
                  <span class="home-feature-badge">Visual Mode</span>
                </div>
                <h2 class="home-feature-title">Visual Scenes</h2>
                <p class="home-feature-desc">Interactive nature-inspired scenes that bloom as you count.</p>
                <span class="home-feature-meta">Open scenes &rarr;</span>
              </button>`
      : ""
    }
      </div>
    </section>
  `;
}

const ARABIC_DIACRITICS_RE = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g;

export function isShortDhikrHeuristic(arabicText) {
  const cleanLen = String(arabicText || "").replace(ARABIC_DIACRITICS_RE, "").trim().length;
  return cleanLen <= 55;
}

export function renderDhikrView(data, state) {
  const allDhikr = getOrderedDhikr(data);
  const active = getActiveDhikr(data, state);
  const activeIdx = Math.max(0, allDhikr.findIndex((d) => d.id === active.id));
  const count = state.countsByDhikr[active.id] || 0;
  const target = state.targetsByDhikr[active.id] ?? active.defaultTarget ?? 33;
  const pct = target > 0 ? Math.min(100, Math.round((count / target) * 100)) : 0;
  const beadStyle =
    data.beadsData.beadStyles.find((b) => b.id === state.activeBeadId) || data.beadsData.beadStyles[0];
  const isAtMilestone = count > 0 && (count % 33 === 0 || count === 100 || count === target);
  const defaultExpanded = isShortDhikrHeuristic(active.arabic);
  const translitOverride = state.translitOverridesByDhikr?.[active.id];
  const translationOverride = state.translationOverridesByDhikr?.[active.id];
  const hasTranslitOverride = typeof translitOverride === "boolean";
  const hasTranslationOverride = typeof translationOverride === "boolean";
  const translitOpen = hasTranslitOverride ? translitOverride : defaultExpanded;
  const translationOpen = hasTranslationOverride ? translationOverride : defaultExpanded;

  const presetTargets = Array.from(
    new Set([...(active.allowedTargets || []), 33, 100].filter((n) => Number.isFinite(n) && n > 0))
  ).sort((a, b) => a - b);
  const isCustomTargetActive = !presetTargets.includes(target);

  const sourceVerifyBadge = active.source?.needsVerification
    ? `<span class="verify-badge" title="${escapeHtml(active.source.verificationNote || "Reference flagged for manual verification")}">Ref Check</span>`
    : "";

  const sourceSummary = `${active.source?.collection || ""} ${active.source?.reference || ""}`.trim();

  return `
    <section class="tasbih-stage" aria-label="Tasbih counter">
      <article class="card dhikr-focus-card">
        <div class="dhikr-nav-header">
          <button type="button" class="icon-btn icon-btn-sm" id="dhikrPrevBtn" data-action="prev-dhikr" aria-label="Previous dhikr" title="Previous dhikr">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>

          <div class="dhikr-nav-meta">
            <span class="dhikr-index-pill">${activeIdx + 1}/${allDhikr.length}</span>
            ${sourceVerifyBadge}
          </div>

          <button type="button" class="icon-btn icon-btn-sm" id="dhikrNextBtn" data-action="next-dhikr" aria-label="Next dhikr" title="Next dhikr">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        </div>

        <p class="arabic-text dhikr-arabic-stage" dir="rtl" lang="ar">${escapeHtml(active.arabic)}</p>

        <div class="dhikr-toggles-stack">
          ${state.settings.showTransliteration
      ? `<details class="dhikr-sub-details dhikr-inline-details" id="dhikrTranslitDetails" data-dhikr-id="${escapeHtml(active.id)}" data-has-override="${hasTranslitOverride}" ${translitOpen ? "open" : ""}>
                  <summary class="dhikr-details-summary dhikr-icon-summary" aria-label="Toggle transliteration" title="Toggle transliteration">
                    <svg class="dhikr-toggle-arrow" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <polyline points="9 6 15 12 9 18" />
                    </svg>
                    <span class="dhikr-toggle-label">transliteration</span>
                  </summary>
                  <p class="translit-text dhikr-toggle-body">${escapeHtml(active.transliteration)}</p>
                </details>`
      : ""
    }
          ${state.settings.showTranslation
      ? `<details class="dhikr-sub-details dhikr-inline-details" id="dhikrTranslationDetails" data-dhikr-id="${escapeHtml(active.id)}" data-has-override="${hasTranslationOverride}" ${translationOpen ? "open" : ""}>
                  <summary class="dhikr-details-summary dhikr-icon-summary" aria-label="Toggle translation" title="Toggle translation">
                    <svg class="dhikr-toggle-arrow" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <polyline points="9 6 15 12 9 18" />
                    </svg>
                    <span class="dhikr-toggle-label">translation</span>
                  </summary>
                  <p class="translation-text dhikr-toggle-body">${escapeHtml(active.translation)}</p>
                </details>`
      : ""
    }
          <div class="dhikr-source-row">
            <details class="dhikr-sub-details dhikr-source-details" id="dhikrSourceDetails">
              <summary class="dhikr-details-summary source-caption">Context &amp; Source (${escapeHtml(sourceSummary)})</summary>
              <p class="source-caption" style="margin:4px 0 0;">${escapeHtml(active.briefNote)}</p>
              ${active.source?.needsVerification ? `<p class="source-caption" style="margin:4px 0 0;color:var(--accent);">${escapeHtml(active.source.verificationNote || "Source numbering queued for verification.")}</p>` : ""}
            </details>
            ${isGameModeEnabled(data)
      ? `<button type="button" class="btn btn-soft dhikr-visual-mini" data-action="launch-game-with-dhikr" data-theme="${escapeHtml(active.visuals?.recommendedGameTheme || "garden")}">
                    Visual
                  </button>`
      : ""
    }
          </div>
        </div>
      </article>

      <div class="thumb-zone-stack">
        <div class="bead-counter-row">
          <div class="bead-rail-wrap ${isAtMilestone ? "is-milestone" : ""}" id="dhikrBeadRail" data-dhikr-id="${escapeHtml(active.id)}" role="slider" tabindex="0" aria-label="Slide beads to count ${escapeHtml(active.transliteration)}" aria-valuemin="0" aria-valuemax="${target}" aria-valuenow="${count}">
            ${renderBeadRailSVG(beadStyle, count, target)}
          </div>

          <button type="button" class="thumb-pad thumb-pad-compact" id="dhikrTapPad" data-action="increment-dhikr" data-dhikr-id="${escapeHtml(active.id)}" aria-label="Tap to count ${escapeHtml(active.transliteration)}. Current count ${count} of ${target}.">
            <span class="thumb-pad-count" id="dhikrCountNum">${count}</span>
            <span class="thumb-pad-target" id="dhikrCountTarget">of ${target}</span>
            <span class="thumb-pad-hint">Tap pad or slide beads</span>
          </button>
        </div>

        <div class="thumb-progress-row">
          <div class="chip-row" aria-label="Target presets">
            ${presetTargets
      .map(
        (t) =>
          `<button type="button" class="chip chip-compact ${target === t ? "is-active" : ""}" data-action="set-target" data-dhikr-id="${escapeHtml(active.id)}" data-target="${t}">${t}</button>`
      )
      .join("")}
            <button type="button" id="customTargetBtn" class="chip chip-compact ${isCustomTargetActive ? "is-active is-custom-active" : ""}" data-action="open-custom-target" data-dhikr-id="${escapeHtml(active.id)}">${isCustomTargetActive ? `Custom (${target})` : "Custom"}</button>
          </div>
          <span class="section-label" id="dhikrPercentLabel">${pct}%</span>
        </div>

        <div class="progress-track" aria-hidden="true">
          <div class="progress-fill" id="dhikrProgressFill" style="width:${pct}%"></div>
        </div>

        <div class="counter-controls">
          <button type="button" class="btn" data-action="pair-reflection" data-dhikr-id="${escapeHtml(active.id)}">Reflect</button>
          <button type="button" class="icon-btn" data-action="switch-tab" data-tab="settings" title="Choose bead style in Settings" aria-label="Bead and audio settings">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <circle cx="12" cy="12" r="4" />
              <circle cx="5" cy="12" r="2.2" />
              <circle cx="19" cy="12" r="2.2" />
            </svg>
          </button>
          <button type="button" class="btn" id="dhikrUndoBtn" data-action="undo-dhikr" data-dhikr-id="${escapeHtml(active.id)}" ${count <= 0 ? "disabled" : ""}>Undo</button>
          <button type="button" class="btn btn-danger-soft" id="dhikrResetBtn" data-action="confirm-reset-dhikr" data-dhikr-id="${escapeHtml(active.id)}" ${count <= 0 ? "disabled" : ""}>Reset</button>
        </div>
      </div>
    </section>
  `;
}

function normalizeArabicForSearch(text) {
  return String(text || "")
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .toLowerCase();
}

export function renderDhikrDrawerList(data, state) {
  const allDhikr = getOrderedDhikr(data);
  const rawQuery = (state.dhikrSearchQuery || "").trim();
  const qLower = rawQuery.toLowerCase();
  const qArabic = normalizeArabicForSearch(rawQuery);
  const activeId =
    state.activeTab === "reflection"
      ? state.activeReflectionDhikrId || state.activeDhikrId
      : state.activeDhikrId;

  const filteredDhikr = allDhikr.filter((d) => {
    const catOk =
      state.activeCategoryFilter === "all" || (d.categoryIds || []).includes(state.activeCategoryFilter);
    const tagOk = state.activeTagFilter === "all" || (d.tags || []).includes(state.activeTagFilter);
    if (!catOk || !tagOk) return false;
    if (!rawQuery) return true;
    const textHaystack = [
      d.id,
      d.transliteration,
      d.translation,
      d.briefNote,
      d.source?.collection,
      ...(d.tags || []),
      ...(d.categoryIds || [])
    ]
      .join(" ")
      .toLowerCase();
    if (textHaystack.includes(qLower)) return true;
    return normalizeArabicForSearch(d.arabic).includes(qArabic);
  });

  const html = filteredDhikr.length
    ? filteredDhikr
        .map((item) => {
          const selected = item.id === activeId;
          const sourceLabel = item.source?.grading || item.source?.collection || "Authentic";
          return `
            <button type="button" class="dhikr-item-card ${selected ? "is-selected" : ""}" data-action="select-dhikr" data-dhikr-id="${escapeHtml(item.id)}">
              <div class="section-row" style="width:100%;">
                <span style="font-weight:700;font-size:0.88rem;color:var(--primary);">${escapeHtml(item.transliteration)}</span>
                <span class="dhikr-library-actions">
                  <span class="dhikr-meta-badge">${escapeHtml(sourceLabel)}</span>
                  <span class="dhikr-select-pill">${selected ? "Active" : "Select"}</span>
                </span>
              </div>
              <div class="arabic-text dhikr-library-arabic" dir="rtl" lang="ar">${escapeHtml(item.arabic)}</div>
              <div style="font-size:0.8rem;color:var(--text-muted);line-height:1.42;">${escapeHtml(item.translation)}</div>
            </button>
          `;
        })
        .join("")
    : `<div class="card" style="text-align:center;color:var(--text-muted);font-size:0.86rem;">No matching dhikr found. Try clearing search or filters.</div>`;

  return { count: filteredDhikr.length, total: allDhikr.length, html };
}

export function renderDhikrDrawer(data, state) {
  const allDhikr = getOrderedDhikr(data);
  const allTags = Array.from(new Set(allDhikr.flatMap((d) => d.tags || []))).sort();
  const categories = data?.dhikrData?.categories || [];
  const list = renderDhikrDrawerList(data, state);

  return {
    count: list.count,
    total: list.total,
    html: `
      <div class="drawer-controls" id="dhikrLibrarySection" aria-label="Dhikr Library filters">
        <div class="search-bar drawer-search-bar">
          <span aria-hidden="true">&#128269;</span>
          <input type="search" id="dhikrDrawerSearchInput" value="${escapeHtml(state.dhikrSearchQuery || "")}" placeholder="Search Arabic, transliteration, meaning…" aria-label="Search dhikr library" />
        </div>

        <div class="drawer-filter-grid">
          <label class="drawer-filter-field">
            <span class="section-label">Category</span>
            <select id="dhikrCategorySelect" class="drawer-select" aria-label="Filter dhikr by category">
              <option value="all" ${state.activeCategoryFilter === "all" ? "selected" : ""}>All categories</option>
              ${categories
                .map(
                  (cat) =>
                    `<option value="${escapeHtml(cat.id)}" ${state.activeCategoryFilter === cat.id ? "selected" : ""}>${escapeHtml(cat.label)}</option>`
                )
                .join("")}
            </select>
          </label>

          <label class="drawer-filter-field">
            <span class="section-label">Tag</span>
            <select id="dhikrTagSelect" class="drawer-select" aria-label="Filter dhikr by tag">
              <option value="all" ${state.activeTagFilter === "all" ? "selected" : ""}>All tags</option>
              ${allTags
                .map(
                  (tag) =>
                    `<option value="${escapeHtml(tag)}" ${state.activeTagFilter === tag ? "selected" : ""}>#${escapeHtml(tag)}</option>`
                )
                .join("")}
            </select>
          </label>
        </div>
      </div>

      <div class="library-list" id="dhikrDrawerList">
        ${list.html}
      </div>
    `
  };
}

export function renderGameModeView(data, state) {
  const mode =
    data.gameModesData.gameModes.find((m) => m.id === state.activeGameModeId) || data.gameModesData.gameModes[0];
  const allDhikr = getOrderedDhikr(data);
  const activeDhikr = getActiveDhikr(data, state);
  const activeIdx = Math.max(0, allDhikr.findIndex((d) => d.id === activeDhikr.id));
  const dhikrCount = state.countsByDhikr[activeDhikr.id] || 0;
  const dhikrTarget = state.targetsByDhikr[activeDhikr.id] ?? activeDhikr.defaultTarget ?? 33;

  const count = state.gameCounts[mode.id] || 0;
  const target = state.targetsByDhikr[`game-${mode.id}`] ?? mode.defaultTarget ?? 33;
  const activeMilestone = [...mode.milestones].reverse().find((m) => count >= m.atCount);
  const nextMilestone = mode.milestones.find((m) => count < m.atCount);

  return `
    <section class="card scene-mode-picker" aria-label="Select calm visual mode">
      <div class="section-row" style="margin-bottom:6px;">
        <span class="section-label">Calm Visual Mode</span>
        <span class="section-label">No timers &middot; No streaks</span>
      </div>
      <div class="chip-scroll">
        ${data.gameModesData.gameModes
      .map(
        (m) =>
          `<button type="button" class="chip chip-compact ${m.id === mode.id ? "is-active" : ""}" data-action="select-game-mode" data-mode-id="${escapeHtml(m.id)}">${escapeHtml(m.name)}</button>`
      )
      .join("")}
      </div>
    </section>

    <section class="scene-shell" data-theme="${escapeHtml(mode.id)}" aria-label="${escapeHtml(mode.name)} scene">
      <div class="section-row">
        <div>
          <h2 style="margin:0;font-size:1.05rem;">${escapeHtml(mode.name)}</h2>
          <p style="margin:2px 0 0;font-size:0.78rem;opacity:0.88;">${escapeHtml(mode.tagline)}</p>
        </div>
        <span class="dhikr-meta-badge">
          ${activeMilestone ? escapeHtml(activeMilestone.title) : "Beginning"}
        </span>
      </div>

      <div class="scene-dhikr-box" aria-label="Active remembrance in game mode">
        <div class="scene-dhikr-bar">
          <button type="button" class="icon-btn icon-btn-sm" data-action="prev-dhikr" aria-label="Previous dhikr">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <div class="scene-dhikr-info">
            <span class="scene-dhikr-index">${activeIdx + 1}/${allDhikr.length}</span>
          </div>
          <button type="button" class="icon-btn icon-btn-sm" data-action="next-dhikr" aria-label="Next dhikr">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        </div>
        <p class="arabic-text scene-dhikr-arabic" dir="rtl" lang="ar">${escapeHtml(activeDhikr.arabic)}</p>
        ${state.settings.showTranslation ? `<p class="scene-dhikr-translation">${escapeHtml(activeDhikr.translation)}</p>` : ""}
        ${state.settings.showTransliteration ? `<p class="scene-dhikr-translit">${escapeHtml(activeDhikr.transliteration)}</p>` : ""}
      </div>

      <div class="scene-svg-frame" id="gameSceneFrame">
        ${renderGameSceneSVG(mode, count, target)}
      </div>

      <div class="section-row" style="margin-bottom:8px;">
        <div class="chip-row">
          ${mode.supportedTargets
      .map(
        (t) =>
          `<button type="button" class="chip chip-compact ${target === t ? "is-active" : ""}" data-action="set-game-target" data-mode-id="${escapeHtml(mode.id)}" data-target="${t}">${t}</button>`
      )
      .join("")}
        </div>
        <span style="font-size:0.78rem;font-weight:700;">${nextMilestone ? `Next: ${nextMilestone.atCount}` : "Complete"}</span>
      </div>

      <button type="button" class="thumb-pad" data-action="increment-game" data-mode-id="${escapeHtml(mode.id)}" aria-label="Tap to recite ${escapeHtml(activeDhikr.transliteration)} and grow ${escapeHtml(mode.name)}. Scene count ${count} of ${target}.">
        <span class="thumb-pad-count" id="gameCountNum">${count}</span>
        <span class="thumb-pad-target">of ${target} scene &middot; Dhikr ${dhikrCount}/${dhikrTarget}</span>
        <span class="thumb-pad-hint">${activeMilestone ? escapeHtml(activeMilestone.message) : escapeHtml(mode.description)}</span>
      </button>

      <div class="counter-controls" style="margin-top:8px;grid-template-columns:1fr auto auto;">
        <span style="font-size:0.76rem;opacity:0.88;">${escapeHtml(data.visualThemesData.modeVisuals?.[mode.id]?.ambientMotion || "")}</span>
        <button type="button" class="btn" data-action="undo-game" data-mode-id="${escapeHtml(mode.id)}" ${count <= 0 ? "disabled" : ""}>Undo</button>
        <button type="button" class="btn btn-danger-soft" data-action="confirm-reset-game" data-mode-id="${escapeHtml(mode.id)}" ${count <= 0 ? "disabled" : ""}>Reset</button>
      </div>
    </section>

    <section class="card" aria-label="Visual layer progression">
      <div class="section-label" style="margin-bottom:8px;">Layer Progression &amp; Milestones</div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${mode.milestones
      .map((ms) => {
        const reached = count >= ms.atCount;
        return `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px;border-radius:12px;background:${reached ? "var(--primary-soft)" : "var(--bg-subtle)"};border:1px solid ${reached ? "var(--primary)" : "var(--border)"};">
                <div>
                  <strong style="font-size:0.86rem;">${escapeHtml(ms.title)}</strong>
                  <div style="font-size:0.78rem;color:var(--text-muted);">${escapeHtml(ms.message)}</div>
                </div>
                <span class="dhikr-meta-badge">${ms.atCount}</span>
              </div>
            `;
      })
      .join("")}
      </div>
    </section>
  `;
}

export function renderReflectionView(data, state) {
  const allDhikr = getOrderedDhikr(data);
  const tracks = data.reflectionData?.tracks || [];
  const selectedDhikr =
    allDhikr.find((d) => d.id === state.activeReflectionDhikrId) ||
    allDhikr.find((d) => d.id === state.activeDhikrId) ||
    allDhikr[0];
  const selectedIdx = Math.max(0, allDhikr.findIndex((d) => d.id === selectedDhikr.id));

  const track =
    tracks.find((t) => t.dhikrId === selectedDhikr.id || t.id === selectedDhikr.visuals?.reflectionTrackId) ||
    tracks[0];

  const count = state.reflectionCountsByDhikr?.[selectedDhikr.id] || 0;
  const rawTarget = state.reflectionTargetsByDhikr?.[selectedDhikr.id];
  const target = rawTarget === 0 ? 0 : (rawTarget ?? track?.recommendedTarget ?? selectedDhikr.defaultTarget ?? 33);
  const isUnlimited = target === 0;
  const pct = !isUnlimited && target > 0 ? Math.min(100, Math.round((count / target) * 100)) : 0;

  const presetTargets = [10, 33, 100, 0];
  const isCustomTarget = !presetTargets.includes(target);

  const steps = track?.steps || [];
  const showStageIndicator = isUnlimited || target >= 3;
  const rawSession = state.reflectionSessionByDhikr?.[selectedDhikr.id];
  const validSession = Array.isArray(rawSession)
    ? rawSession.filter((idx) => Number.isInteger(idx) && idx >= 0 && idx < steps.length)
    : [];
  const fallbackCount = showStageIndicator ? Math.min(3, steps.length) : Math.min(1, steps.length);
  const sessionIndices =
    validSession.length > 0 ? validSession : steps.slice(0, fallbackCount).map((_, i) => i);
  const sessionSteps = sessionIndices.map((idx) => steps[idx]).filter(Boolean);
  const sessionLen = sessionSteps.length;

  const autoStageIdx =
    sessionLen > 1
      ? isUnlimited
        ? Math.min(sessionLen - 1, Math.floor((count % 33) / 11))
        : target >= 3
          ? Math.min(sessionLen - 1, Math.min(2, Math.floor((count * 3) / target)))
          : 0
      : 0;
  const storedStepIdx = state.reflectionStepByDhikr?.[selectedDhikr.id];
  const activeStageIdx =
    sessionLen > 0
      ? Math.max(0, Math.min(sessionLen - 1, Number.isInteger(storedStepIdx) ? storedStepIdx : autoStageIdx))
      : 0;
  const activePoolIdx = sessionIndices[activeStageIdx] ?? 0;
  const activeStep = sessionSteps[activeStageIdx] || {
    title: "Guided Reflection",
    prompt: track?.meaningSummary || selectedDhikr.briefNote,
    meaning: selectedDhikr.translation,
    blessingFocus: "Gratitude and stillness",
    visualCue: "Quiet light expanding step by step"
  };

  const noteKey = `reflection-${selectedDhikr.id}-step-${activePoolIdx + 1}`;
  const savedNote = state.reflectionNotes?.[noteKey] || "";
  const isLeftDock = state.reflectionDockSide === "left";

  const tafsirInsight = activeStep.tafsirInsight || track?.tafsirInsight || "";
  const rootDepth = activeStep.rootDepth || track?.rootDepth || "";
  const quranConnection = activeStep.quranConnection || track?.quranConnection || "";
  const dailyApplication = activeStep.dailyApplication || track?.dailyApplication || "";

  const stageDotsHtml = showStageIndicator
    ? `<span class="reflection-stage-indicator" aria-label="Reflection stage ${activeStageIdx + 1} of ${Math.max(1, sessionLen)}">
         <span class="reflection-stage-dots" aria-hidden="true">
           ${Array.from({ length: Math.max(1, sessionLen) }, (_, idx) => `<span class="reflection-stage-dot ${idx === activeStageIdx ? "is-active" : ""}"></span>`).join("")}
         </span>
         <span class="reflection-stage-count">${activeStageIdx + 1} / ${Math.max(1, sessionLen)}</span>
       </span>`
    : "";

  const stageRangeLabel = (() => {
    if (isUnlimited) {
      const windowIdx = Math.floor(Math.max(0, count) / 11);
      const start = windowIdx * 11 + 1;
      const end = (windowIdx + 1) * 11;
      return `Count ${start} to ${end}`;
    }
    if (target <= 1) return "Count 1";
    if (target === 2) return "Count 1 to 2";
    const stage1End = Math.floor(target / 3);
    const stage2End = Math.floor((target * 2) / 3);
    if (activeStageIdx === 0) return `Count 1 to ${stage1End}`;
    if (activeStageIdx === 1) return `Count ${stage1End + 1} to ${stage2End}`;
    return `Count ${stage2End + 1} to ${target}`;
  })();

  const combinedDhikrLen =
    (selectedDhikr.arabic?.length || 0) +
    (state.settings.showTranslation ? selectedDhikr.translation?.length || 0 : 0);
  const isLongDhikr = combinedDhikrLen > 140;
  const isDhikrExpanded = Boolean(state.reflectionDhikrExpanded);

  return `
    <div class="reflection-workspace">
      <section class="card reflection-arabic-box ${isLongDhikr ? "is-long-dhikr" : ""} ${isDhikrExpanded ? "is-expanded" : ""}" id="reflectionArabicBox" aria-label="Selected dhikr text">
        <div class="dhikr-nav-header reflection-nav-header">
          <button type="button" class="icon-btn icon-btn-sm" id="reflectionPrevBtn" data-action="prev-reflection" aria-label="Previous reflection dhikr" title="Previous reflection dhikr">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>

          <div class="dhikr-nav-meta">
            <span class="dhikr-index-pill" id="reflectionIndexPill">${selectedIdx + 1}/${allDhikr.length}</span>
          </div>

          <button type="button" class="icon-btn icon-btn-sm" id="reflectionNextBtn" data-action="next-reflection" aria-label="Next reflection dhikr" title="Next reflection dhikr">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        </div>

        <div class="reflection-arabic-scroll" id="reflectionArabicScroll">
          <p class="arabic-text" dir="rtl" lang="ar">${escapeHtml(selectedDhikr.arabic)}</p>
          ${state.settings.showTransliteration ? `<p class="translit-text">${escapeHtml(selectedDhikr.transliteration)}</p>` : ""}
          ${state.settings.showTranslation ? `<p class="translation-text">${escapeHtml(selectedDhikr.translation)}</p>` : ""}
        </div>
        <div class="reflection-arabic-footer">
          <button type="button" class="reflection-expand-btn" id="reflectionExpandBtn" data-action="toggle-dhikr-expand" aria-expanded="${isDhikrExpanded ? "true" : "false"}" aria-controls="reflectionArabicScroll">
            ${isDhikrExpanded ? "Collapse &#9652;" : "Expand &#9662;"}
          </button>
        </div>
      </section>

      <div class="reflection-split ${isLeftDock ? "is-left-dock" : ""}">
        <div class="reflection-visual-col">
          <section class="card reflection-target-bar" aria-label="Reflection target count">
            <div class="section-row" style="margin-bottom:6px;">
              <span class="section-label">Target Count</span>
              <span class="source-caption">${isUnlimited ? "Unlimited" : `${target} counts`}</span>
            </div>
            <div class="reflection-target-rail" role="group" aria-label="Select reflection target count">
              ${presetTargets
      .map(
        (t) =>
          `<button type="button" class="reflection-target-chip ${target === t ? "is-active" : ""}" data-action="set-reflection-target" data-dhikr-id="${escapeHtml(selectedDhikr.id)}" data-target="${t}">${t === 0 ? "&infin;" : t}</button>`
      )
      .join("")}
              <button type="button" class="reflection-target-chip ${isCustomTarget ? "is-active" : ""}" data-action="open-custom-reflection-target" data-dhikr-id="${escapeHtml(selectedDhikr.id)}" title="Set custom target">${isCustomTarget ? target : "Custom"}</button>
            </div>
          </section>

          <section class="reflection-card" data-mood="${escapeHtml(track?.themeMood || "calm-twilight")}" aria-label="Active reflection scene">
            <div class="reflection-visual-frame" id="reflectionVisualFrame">
              ${renderReflectionVisualSVG(track, count, isUnlimited ? 33 : target)}
            </div>
          </section>

          <details class="card reflection-tafsir-card" open>
            <summary class="reflection-tafsir-summary">
              <span>Reflection</span>
              <span class="reflection-tafsir-summary-right">
                <span class="dhikr-meta-badge" id="reflectionRangeLabel">${escapeHtml(stageRangeLabel)}</span>
                ${stageDotsHtml}
              </span>
            </summary>
            <div class="reflection-tafsir-body" id="reflectionTafsirBody" data-stage-key="${escapeHtml(selectedDhikr.id)}-${activeStageIdx}-${activePoolIdx}">
              ${activeStep.blessingFocus ? `<p class="reflection-focus-kicker">${escapeHtml(activeStep.blessingFocus)}</p>` : ""}
              <p class="reflection-tafsir-prompt">${escapeHtml(activeStep.prompt)}</p>
            </div>
          </details>
        </div>

        <aside class="reflection-counter-sidebar" aria-label="Side-mounted reflection tasbih counter">
          <div class="reflection-side-head">
            <button type="button" class="reflection-dock-swap" data-action="toggle-reflection-dock" title="Swap counter dock side" aria-label="Move counter dock to ${isLeftDock ? "right" : "left"} side">&#8644;</button>
            <span class="reflection-side-pct" id="reflectionPercentLabel">${isUnlimited ? "&infin;" : `${pct}%`}</span>
          </div>

          <button type="button" class="reflection-side-pad" id="reflectionTapPad" data-action="increment-reflection" data-dhikr-id="${escapeHtml(selectedDhikr.id)}" aria-label="Tap to count reflection for ${escapeHtml(selectedDhikr.transliteration)}. Current count ${count}${isUnlimited ? "" : ` of ${target}`}.">
            <span class="reflection-side-count" id="reflectionCountNum">${count}</span>
            <span class="reflection-side-target">${isUnlimited ? "/ &infin;" : `/ ${target}`}</span>
            <span class="reflection-side-hint">+1</span>
          </button>

          <div class="reflection-side-actions">
            <button type="button" class="btn reflection-side-btn" id="reflectionUndoBtn" data-action="undo-reflection" data-dhikr-id="${escapeHtml(selectedDhikr.id)}" ${count <= 0 ? "disabled" : ""} aria-label="Undo count">&#8630;</button>
            <button type="button" class="btn btn-danger-soft reflection-side-btn" id="reflectionResetBtn" data-action="confirm-reset-reflection" data-dhikr-id="${escapeHtml(selectedDhikr.id)}" ${count <= 0 ? "disabled" : ""} aria-label="Reset count">&#10005;</button>
          </div>
        </aside>
      </div>

      ${activeStep.meaning || tafsirInsight || rootDepth || quranConnection || dailyApplication
        ? `<details class="card reflection-full-section reflection-tafsir-details" open aria-label="Dhikr meaning and tafsir insights">
             <summary class="section-label" style="cursor:pointer;">Meaning &amp; Tafsir Context</summary>
             <div class="reflection-tafsir-body" style="margin-top:8px;">
               ${activeStep.meaning ? `<p class="reflection-tafsir-meta"><strong>Meaning:</strong> ${escapeHtml(activeStep.meaning)}</p>` : ""}
               ${tafsirInsight ? `<p class="reflection-tafsir-meta"><strong>Tafsir Insight:</strong> ${escapeHtml(tafsirInsight)}</p>` : ""}
               ${rootDepth ? `<p class="reflection-tafsir-meta"><strong>Arabic Root:</strong> ${escapeHtml(rootDepth)}</p>` : ""}
               ${quranConnection ? `<p class="reflection-tafsir-meta"><strong>Quranic Connection:</strong> ${escapeHtml(quranConnection)}</p>` : ""}
               ${dailyApplication ? `<p class="reflection-tafsir-meta"><strong>Daily Practice:</strong> ${escapeHtml(dailyApplication)}</p>` : ""}
             </div>
           </details>`
        : ""}

      <section class="card reflection-full-section" aria-label="Offline reflection note">
        <div class="section-row">
          <span class="section-label">Reflection Note (Step ${activePoolIdx + 1})</span>
          <span class="source-caption">Visible in Profile</span>
        </div>
        <textarea class="reflection-note-input" id="reflectionNoteInput" data-stage-key="${escapeHtml(noteKey)}" placeholder="Write a quiet blessing reflection or dua note for this step (saved locally offline)…">${escapeHtml(savedNote)}</textarea>
        <div style="display:flex;justify-content:flex-end;margin-top:8px;">
          <button type="button" class="btn btn-soft" data-action="save-reflection-note" data-stage-key="${escapeHtml(noteKey)}" data-dhikr-id="${escapeHtml(selectedDhikr.id)}">Save Checkpoint</button>
        </div>
      </section>

      <details class="card reflection-full-section" aria-label="All reflection steps for this dhikr">
        <summary class="section-label" style="cursor:pointer;">All Reflection Steps (${steps.length})</summary>
        <div class="reflection-steps">
          ${steps
      .map((st, idx) => {
        const current = idx === activePoolIdx;
        return `
                <div class="reflection-step-card ${current ? "is-current" : ""}">
                  <div class="section-row">
                    <strong style="font-size:0.86rem;">${st.step}. ${escapeHtml(st.title)}</strong>
                    <span class="dhikr-meta-badge">${escapeHtml(st.blessingFocus)}</span>
                  </div>
                  <p style="margin:5px 0 0;font-size:0.82rem;color:var(--text-muted);line-height:var(--body-lh);">${escapeHtml(st.prompt)}</p>
                </div>
              `;
      })
      .join("")}
        </div>
      </details>
    </div>
  `;
}

export function renderNamesView(data, state) {
  const allNames = data.namesData.names || [];
  const q = (state.namesSearchQuery || "").trim().toLowerCase();
  const topTags = ["mercy", "peace", "forgiveness", "strength", "guidance", "provision", "protection", "love"];

  const filtered = allNames.filter((n) => {
    const tagOk =
      state.namesTagFilter === "all"
        ? true
        : state.namesTagFilter === "favorites"
          ? state.favoriteNameIds.includes(n.id)
          : (n.tags || []).includes(state.namesTagFilter);
    if (!tagOk) return false;
    if (!q) return true;
    const haystack = [
      String(n.id),
      n.transliteration,
      n.translation,
      n.arabic?.plain,
      n.arabic?.script,
      ...(n.searchKeywords || []),
      ...(n.tags || [])
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });

  return `
    <section class="card" aria-label="Explore Asma al-Husna, the 99 Names of Allah">
      <div class="section-row" style="margin-bottom:8px;">
        <div>
          <h2 style="margin:0;font-size:1.02rem;">Asma al-Husna</h2>
          <p class="source-caption" style="margin:2px 0 0;">The 99 Beautiful Names of Allah &mdash; meaning, tafsir &amp; contemplation</p>
        </div>
        <span class="section-label">${filtered.length} / ${allNames.length}</span>
      </div>

      <label class="search-bar">
        <span aria-hidden="true">&#x1F50D;</span>
        <input type="search" id="namesSearchInput" value="${escapeHtml(state.namesSearchQuery)}" placeholder="Search Arabic, transliteration, meaning, theme…" aria-label="Search 99 Names of Allah" />
      </label>

      <div class="chip-scroll" style="margin-top:8px;">
        <button type="button" class="chip ${state.namesTagFilter === "all" ? "is-active" : ""}" data-action="filter-names-tag" data-tag="all">All (99)</button>
        <button type="button" class="chip ${state.namesTagFilter === "favorites" ? "is-active" : ""}" data-action="filter-names-tag" data-tag="favorites">Saved (${state.favoriteNameIds.length})</button>
        ${topTags
      .map(
        (t) =>
          `<button type="button" class="chip ${state.namesTagFilter === t ? "is-active" : ""}" data-action="filter-names-tag" data-tag="${t}">${t}</button>`
      )
      .join("")}
      </div>
    </section>

    <section class="names-grid" aria-label="Asma al-Husna directory">
      ${filtered.length === 0
      ? `<div class="card" style="grid-column:1 / -1;text-align:center;color:var(--text-muted);">No Names match that filter.</div>`
      : filtered
        .map((n) => {
          const fav = state.favoriteNameIds.includes(n.id);
          const hasNote = Boolean((state.nameNotes?.[n.id] || "").trim());
          return `
                  <article class="name-card" tabindex="0" role="button" data-action="open-name-detail" data-name-id="${n.id}" aria-label="${escapeHtml(n.transliteration)}: ${escapeHtml(n.translation)}">
                    <div class="name-card-top">
                      <span>#${n.id}</span>
                      <span>${hasNote ? "Note " : ""}${fav ? "&#9733;" : ""}</span>
                    </div>
                    ${renderNameMotifSVG(n, 58, `-card-${n.id}`)}
                    <div class="name-arabic" dir="rtl" lang="ar">${escapeHtml(n.arabic.script)}</div>
                    <div class="name-translit">${escapeHtml(n.transliteration)}</div>
                    <div class="name-meaning">${escapeHtml(n.translation)}</div>
                  </article>
                `;
        })
        .join("")
    }
    </section>
  `;
}

export function renderSettingsView(data, state, effectiveReduceMotion) {
  const { beadStyles, hapticPatterns, soundPresets } = data.beadsData;
  const { typography, ui } = data.appConfig;
  const themeOptions = ui?.themes || [
    { id: "dark", label: "Calm Night (Dark)" },
    { id: "light", label: "Warm Parchment (Light)" },
    { id: "high-contrast", label: "High Contrast" }
  ];
  const activeTheme = state.settings.theme || "dark";

  return `
    <section class="card settings-group" aria-label="Profile and saved progress">
      <div class="section-row">
        <div>
          <h2 style="margin:0;font-size:0.98rem;">Profile &amp; Saved Progress</h2>
          <p style="margin:2px 0 0;font-size:0.78rem;color:var(--text-muted);">View favorite names, progress totals, and reflection notes</p>
        </div>
        <button type="button" class="btn btn-primary" data-action="switch-tab" data-tab="profile">Open Profile</button>
      </div>
    </section>

    <section class="card settings-group" aria-label="Appearance theme">
      <div class="section-row">
        <h2 style="margin:0;font-size:0.98rem;">Theme &amp; Contrast</h2>
        <span class="section-label">Dark default</span>
      </div>
      <div class="chip-row">
        ${themeOptions
      .map(
        (th) =>
          `<button type="button" class="chip ${activeTheme === th.id ? "is-active" : ""}" data-action="set-theme" data-theme="${escapeHtml(th.id)}">${escapeHtml(th.label)}</button>`
      )
      .join("")}
      </div>
    </section>

    <section class="card settings-group" aria-label="Tasbih beads selection">
      <div class="section-row">
        <h2 style="margin:0;font-size:0.98rem;">Bead Material</h2>
        <span class="section-label">Shown visually on strand</span>
      </div>
      <div class="bead-grid">
        ${beadStyles
      .map(
        (b) => `
              <button type="button" class="bead-option ${state.activeBeadId === b.id ? "is-active" : ""}" data-action="select-bead" data-bead-id="${escapeHtml(b.id)}">
                ${renderBeadSwatchSVG(b)}
                <div>
                  <div style="font-weight:700;font-size:0.84rem;">${escapeHtml(b.name)}</div>
                  <div style="font-size:0.74rem;color:var(--text-muted);text-transform:capitalize;">${escapeHtml(b.beadShape)} bead</div>
                </div>
              </button>
            `
      )
      .join("")}
      </div>
    </section>

    <section class="card settings-group" aria-label="Sound and haptic preferences">
      <div class="section-row">
        <h2 style="margin:0;font-size:0.98rem;">Sound &amp; Haptics</h2>
        <button type="button" class="btn btn-soft" data-action="preview-feedback">Test Tap</button>
      </div>

      <div class="chip-row">
        ${(Array.isArray(soundPresets) ? soundPresets : [])
      .map(
        (sp) =>
          `<button type="button" class="chip ${state.settings.soundPreset === sp.id ? "is-active" : ""}" data-action="set-sound-preset" data-preset="${escapeHtml(sp.id)}">${escapeHtml(sp.label)}</button>`
      )
      .join("")}
      </div>

      <div class="section-row" style="padding-top:6px;border-top:1px solid var(--border);">
        <span style="font-size:0.88rem;font-weight:600;">Gentle Vibration (Haptics)</span>
        <button type="button" class="chip ${state.settings.hapticEnabled ? "is-active" : ""}" data-action="toggle-haptic">${state.settings.hapticEnabled ? "Enabled" : "Muted"}</button>
      </div>

      <div class="chip-row">
        ${(Array.isArray(hapticPatterns) ? hapticPatterns : [])
      .map(
        (hp) =>
          `<button type="button" class="chip ${state.settings.hapticPreset === hp.id ? "is-active" : ""}" data-action="set-haptic-preset" data-preset="${escapeHtml(hp.id)}" title="${escapeHtml(hp.description)}">${escapeHtml(hp.label)}</button>`
      )
      .join("")}
      </div>
    </section>

    <section class="card settings-group" aria-label="Typography settings">
      <h2 style="margin:0;font-size:0.98rem;">Font Sizes &amp; Reading</h2>
      <div class="section-label">Arabic Script Size</div>
      <div class="chip-row">
        ${typography.arabicFontSizeScale
      .map(
        (s) =>
          `<button type="button" class="chip ${state.settings.arabicFontSize === s.id ? "is-active" : ""}" data-action="set-arabic-size" data-size="${escapeHtml(s.id)}">${escapeHtml(s.label)}</button>`
      )
      .join("")}
      </div>

      <div class="section-label">English &amp; App Content Size</div>
      <div class="chip-row">
        ${(typography.contentFontSizeScale || [
      { id: "small", label: "Small" },
      { id: "medium", label: "Medium" },
      { id: "large", label: "Large" },
      { id: "extra-large", label: "Extra Large" }
    ])
      .map(
        (s) =>
          `<button type="button" class="chip ${(state.settings.contentFontSize || "medium") === s.id ? "is-active" : ""}" data-action="set-content-size" data-size="${escapeHtml(s.id)}">${escapeHtml(s.label)}</button>`
      )
      .join("")}
      </div>

      <div class="section-label">Line Spacing</div>
      <div class="chip-row">
        ${typography.lineHeightPresets
      .map(
        (lh) =>
          `<button type="button" class="chip ${state.settings.lineHeight === lh.id ? "is-active" : ""}" data-action="set-line-height" data-lh="${escapeHtml(lh.id)}">${escapeHtml(lh.label)}</button>`
      )
      .join("")}
      </div>

      <div class="section-row">
        <span style="font-size:0.88rem;">Show Transliteration</span>
        <button type="button" class="chip ${state.settings.showTransliteration ? "is-active" : ""}" data-action="toggle-translit">${state.settings.showTransliteration ? "Shown" : "Hidden"}</button>
      </div>
      <div class="section-row">
        <span style="font-size:0.88rem;">Show Translation</span>
        <button type="button" class="chip ${state.settings.showTranslation ? "is-active" : ""}" data-action="toggle-translation">${state.settings.showTranslation ? "Shown" : "Hidden"}</button>
      </div>
    </section>

    <section class="card settings-group" aria-label="Accessibility and local data">
      <h2 style="margin:0;font-size:0.98rem;">Accessibility &amp; Offline Data</h2>
      <div class="section-row">
        <span style="font-size:0.88rem;">Reduce Motion</span>
        <button type="button" class="chip ${effectiveReduceMotion ? "is-active" : ""}" data-action="toggle-motion">${effectiveReduceMotion ? "Reduced" : "Ambient On"}</button>
      </div>
      <div class="section-row">
        <span style="font-size:0.88rem;">High Contrast Boost</span>
        <button type="button" class="chip ${state.settings.highContrast ? "is-active" : ""}" data-action="toggle-contrast">${state.settings.highContrast ? "High Contrast" : "Standard"}</button>
      </div>

      <div style="padding:12px;border-radius:12px;background:var(--bg-subtle);font-size:0.84rem;color:var(--text-muted);">
        Total counts recorded locally: <strong>${state.totalRemembrances || 0}</strong><br />
        Completed cycles: <strong>${state.sessionsCompleted || 0}</strong>
      </div>

      <div class="chip-row">
        <button type="button" class="btn btn-soft hidden" id="installAppBtn" data-action="install-app">Install App (PWA)</button>
        <button type="button" class="btn btn-soft" data-action="check-update">Check for Update</button>
        <button type="button" class="btn btn-soft" data-action="export-progress">Export Backup JSON</button>
        <button type="button" class="btn btn-danger-soft" data-action="confirm-clear-all">Clear Local Progress</button>
      </div>
    </section>
  `;
}

export function renderProfileView(data, state) {
  const allDhikr = data.dhikrData.dhikr || [];
  const allNames = data.namesData.names || [];
  const allModes = data.gameModesData.gameModes || [];
  const reflectionTracks = data.reflectionData?.tracks || [];

  const favoriteNames = (state.favoriteNameIds || [])
    .map((id) => allNames.find((n) => n.id === id))
    .filter(Boolean);

  const reflectionNotesEntries = Object.entries(state.reflectionNotes || {})
    .filter(([, text]) => String(text || "").trim().length > 0)
    .map(([key, text]) => {
      const m = key.match(/^reflection-(.+)-step-(\d+)$/);
      const dhikrId = m ? m[1] : "";
      const stepNum = m ? Number(m[2]) : null;
      const dhikrObj = allDhikr.find((d) => d.id === dhikrId);
      return {
        key,
        dhikrId,
        stepNum,
        title: dhikrObj ? dhikrObj.transliteration : key,
        text: String(text).trim()
      };
    });

  const nameNotesEntries = Object.entries(state.nameNotes || {})
    .filter(([, text]) => String(text || "").trim().length > 0)
    .map(([idStr, text]) => {
      const id = Number(idStr);
      const item = allNames.find((n) => n.id === id);
      return {
        id,
        title: item ? `#${item.id} ${item.transliteration} — ${item.translation}` : `Name #${idStr}`,
        text: String(text).trim()
      };
    });

  const dhikrProgress = allDhikr
    .map((d) => ({
      item: d,
      count: state.countsByDhikr?.[d.id] || 0,
      target: state.targetsByDhikr?.[d.id] ?? d.defaultTarget ?? 33
    }))
    .filter((row) => row.count > 0);

  const reflectionProgress = allDhikr
    .map((d) => {
      const track = reflectionTracks.find((t) => t.dhikrId === d.id || t.id === d.visuals?.reflectionTrackId);
      const count = state.reflectionCountsByDhikr?.[d.id] || 0;
      const target = track?.recommendedTarget || d.defaultTarget || 33;
      return { item: d, count, target };
    })
    .filter((row) => row.count > 0);

  const gameProgress = allModes
    .map((m) => ({
      mode: m,
      count: state.gameCounts?.[m.id] || 0,
      target: state.targetsByDhikr?.[`game-${m.id}`] ?? m.defaultTarget ?? 33
    }))
    .filter((row) => row.count > 0);

  const totalNotes = reflectionNotesEntries.length + nameNotesEntries.length;

  return `
    <section class="card" aria-label="Profile remembrance summary">
      <div class="section-row" style="margin-bottom:10px;">
        <div>
          <h2 style="margin:0;font-size:1.05rem;">Your Sanctuary Profile</h2>
          <p class="source-caption" style="margin:2px 0 0;">Saved names, contemplation notes &amp; offline progress</p>
        </div>
        <button type="button" class="btn btn-soft" style="min-height:38px;padding:6px 12px;font-size:0.78rem;" data-action="switch-tab" data-tab="settings">Settings</button>
      </div>

      <div class="profile-stats-grid">
        <div class="profile-stat-card">
          <span class="profile-stat-value">${state.totalRemembrances || 0}</span>
          <span class="profile-stat-label">Total Remembrances</span>
        </div>
        <div class="profile-stat-card">
          <span class="profile-stat-value">${state.sessionsCompleted || 0}</span>
          <span class="profile-stat-label">Completed Cycles</span>
        </div>
        <div class="profile-stat-card">
          <span class="profile-stat-value">${favoriteNames.length}</span>
          <span class="profile-stat-label">Saved Names</span>
        </div>
        <div class="profile-stat-card">
          <span class="profile-stat-value">${totalNotes}</span>
          <span class="profile-stat-label">Saved Notes</span>
        </div>
      </div>
    </section>

    <section class="card" aria-label="Saved 99 Names">
      <div class="section-row" style="margin-bottom:10px;">
        <h3 style="margin:0;font-size:0.96rem;">Saved Names (${favoriteNames.length})</h3>
        <button type="button" class="btn" style="min-height:36px;padding:5px 12px;font-size:0.76rem;" data-action="switch-tab" data-tab="99-names">Browse Names</button>
      </div>
      ${favoriteNames.length === 0
      ? `<p class="source-caption" style="margin:0;">No Names saved yet. Open any Name in Asma al-Husna and tap Save Name &#9734;.</p>`
      : `<div class="profile-list">
               ${favoriteNames
        .map((n) => {
          const note = (state.nameNotes?.[n.id] || "").trim();
          return `
                     <div class="profile-item-card">
                       <div class="section-row">
                         <div>
                           <strong style="font-size:0.9rem;color:var(--primary);">#${n.id} ${escapeHtml(n.transliteration)}</strong>
                           <div style="font-size:0.8rem;color:var(--text-muted);">${escapeHtml(n.translation)}</div>
                         </div>
                         <span class="arabic-text" dir="rtl" lang="ar" style="margin:0;font-size:calc(var(--arabic-size) * 0.86);">${escapeHtml(n.arabic.script)}</span>
                       </div>
                       ${note ? `<p style="margin:4px 0 0;font-size:0.82rem;color:var(--text);">${escapeHtml(note)}</p>` : ""}
                       <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px;">
                         <button type="button" class="btn btn-soft" style="min-height:36px;padding:5px 12px;font-size:0.76rem;" data-action="open-name-detail" data-name-id="${n.id}">Open</button>
                         <button type="button" class="btn btn-danger-soft" style="min-height:36px;padding:5px 12px;font-size:0.76rem;" data-action="remove-favorite-name" data-name-id="${n.id}">Remove</button>
                       </div>
                     </div>
                   `;
        })
        .join("")}
             </div>`
    }
    </section>

    <section class="card" aria-label="Saved notes and reflection checkpoints">
      <div class="section-row" style="margin-bottom:10px;">
        <h3 style="margin:0;font-size:0.96rem;">Saved Notes (${totalNotes})</h3>
        <span class="section-label">Reflection &amp; Names</span>
      </div>
      ${totalNotes === 0
      ? `<p class="source-caption" style="margin:0;">No personal notes saved yet. Write a Reflection checkpoint note or save a contemplation note on any Name.</p>`
      : `<div class="profile-list">
               ${reflectionNotesEntries
        .map(
          (entry) => `
                     <div class="profile-item-card">
                       <div class="section-row">
                         <strong style="font-size:0.86rem;color:var(--primary);">${escapeHtml(entry.title)}${entry.stepNum ? ` &middot; Step ${entry.stepNum}` : ""}</strong>
                         <span class="dhikr-meta-badge">Reflection</span>
                       </div>
                       <p style="margin:2px 0;font-size:0.84rem;line-height:var(--body-lh);">${escapeHtml(entry.text)}</p>
                       <div style="display:flex;justify-content:flex-end;gap:8px;">
                         ${entry.dhikrId ? `<button type="button" class="btn btn-soft" style="min-height:36px;padding:5px 12px;font-size:0.76rem;" data-action="open-reflection-from-profile" data-dhikr-id="${escapeHtml(entry.dhikrId)}">Open Reflection</button>` : ""}
                         <button type="button" class="btn btn-danger-soft" style="min-height:36px;padding:5px 12px;font-size:0.76rem;" data-action="delete-reflection-note" data-stage-key="${escapeHtml(entry.key)}">Delete</button>
                       </div>
                     </div>
                   `
        )
        .join("")}
               ${nameNotesEntries
        .map(
          (entry) => `
                     <div class="profile-item-card">
                       <div class="section-row">
                         <strong style="font-size:0.86rem;color:var(--primary);">${escapeHtml(entry.title)}</strong>
                         <span class="dhikr-meta-badge">99 Names</span>
                       </div>
                       <p style="margin:2px 0;font-size:0.84rem;line-height:var(--body-lh);">${escapeHtml(entry.text)}</p>
                       <div style="display:flex;justify-content:flex-end;gap:8px;">
                         <button type="button" class="btn btn-soft" style="min-height:36px;padding:5px 12px;font-size:0.76rem;" data-action="open-name-detail" data-name-id="${entry.id}">Open Name</button>
                         <button type="button" class="btn btn-danger-soft" style="min-height:36px;padding:5px 12px;font-size:0.76rem;" data-action="delete-name-note" data-name-id="${entry.id}">Delete</button>
                       </div>
                     </div>
                   `
        )
        .join("")}
             </div>`
    }
    </section>

    <section class="card" aria-label="Saved dhikr and reflection progress">
      <div class="section-row" style="margin-bottom:10px;">
        <h3 style="margin:0;font-size:0.96rem;">Dhikr &amp; Visual Progress</h3>
        <span class="section-label">${dhikrProgress.length + reflectionProgress.length + gameProgress.length} active</span>
      </div>
      ${dhikrProgress.length + reflectionProgress.length + gameProgress.length === 0
      ? `<p class="source-caption" style="margin:0;">Start counting in Dhikr, Game Mode, or Reflection to see your saved progress here.</p>`
      : `<div class="profile-list">
               ${dhikrProgress
        .map(({ item, count, target }) => {
          const pct = target > 0 ? Math.min(100, Math.round((count / target) * 100)) : 0;
          return `
                     <div class="profile-item-card">
                       <div class="section-row">
                         <strong style="font-size:0.86rem;">${escapeHtml(item.transliteration)}</strong>
                         <span class="dhikr-meta-badge">Dhikr &middot; ${count}/${target}</span>
                       </div>
                       <div class="progress-track" style="height:6px;"><div class="progress-fill" style="width:${pct}%"></div></div>
                       <div style="display:flex;justify-content:flex-end;">
                         <button type="button" class="btn btn-soft" style="min-height:36px;padding:5px 12px;font-size:0.76rem;" data-action="resume-dhikr-from-profile" data-dhikr-id="${escapeHtml(item.id)}">Resume</button>
                       </div>
                     </div>
                   `;
        })
        .join("")}
               ${reflectionProgress
        .map(({ item, count, target }) => {
          const pct = target > 0 ? Math.min(100, Math.round((count / target) * 100)) : 0;
          return `
                     <div class="profile-item-card">
                       <div class="section-row">
                         <strong style="font-size:0.86rem;">${escapeHtml(item.transliteration)}</strong>
                         <span class="dhikr-meta-badge">Reflection &middot; ${count}/${target}</span>
                       </div>
                       <div class="progress-track" style="height:6px;"><div class="progress-fill" style="width:${pct}%"></div></div>
                       <div style="display:flex;justify-content:flex-end;">
                         <button type="button" class="btn btn-soft" style="min-height:36px;padding:5px 12px;font-size:0.76rem;" data-action="open-reflection-from-profile" data-dhikr-id="${escapeHtml(item.id)}">Resume</button>
                       </div>
                     </div>
                   `;
        })
        .join("")}
               ${gameProgress
        .map(({ mode, count, target }) => {
          const pct = target > 0 ? Math.min(100, Math.round((count / target) * 100)) : 0;
          return `
                     <div class="profile-item-card">
                       <div class="section-row">
                         <strong style="font-size:0.86rem;">${escapeHtml(mode.name)}</strong>
                         <span class="dhikr-meta-badge">Game &middot; ${count}/${target}</span>
                       </div>
                       <div class="progress-track" style="height:6px;"><div class="progress-fill" style="width:${pct}%"></div></div>
                       <div style="display:flex;justify-content:flex-end;">
                         <button type="button" class="btn btn-soft" style="min-height:36px;padding:5px 12px;font-size:0.76rem;" data-action="launch-game-with-dhikr" data-theme="${escapeHtml(mode.id)}">Resume</button>
                       </div>
                     </div>
                   `;
        })
        .join("")}
             </div>`
    }
    </section>
  `;
}

export function renderNameDetailModal(nameItem, isFavorite, savedNote = "", navInfo = null) {
  const total = navInfo?.total || 99;
  const prevId = navInfo?.prevId ?? (nameItem.id <= 1 ? total : nameItem.id - 1);
  const nextId = navInfo?.nextId ?? (nameItem.id >= total ? 1 : nameItem.id + 1);

  return `
    <div class="name-detail-nav" role="navigation" aria-label="Navigate Names of Allah">
      <button type="button" class="btn btn-soft name-nav-btn" id="namePrevBtn" data-action="nav-name-detail" data-name-id="${prevId}" aria-label="Previous Name (#${prevId})">&larr; #${prevId}</button>
      <span class="meta-badge">Asma al-Husna #${nameItem.id} / ${total}</span>
      <button type="button" class="btn btn-soft name-nav-btn" id="nameNextBtn" data-action="nav-name-detail" data-name-id="${nextId}" aria-label="Next Name (#${nextId})">#${nextId} &rarr;</button>
    </div>

    <div style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;">
      ${renderNameMotifSVG(nameItem, 96, `-modal-${nameItem.id}`)}
      <div class="arabic-text name-detail-arabic" dir="rtl" lang="ar">${escapeHtml(nameItem.arabic.script)}</div>
      <div style="font-size:1.18rem;font-weight:700;color:var(--primary);">${escapeHtml(nameItem.transliteration)}</div>
      <div style="font-size:0.96rem;color:var(--text-muted);">${escapeHtml(nameItem.translation)}</div>
    </div>

    <div class="card" style="background:var(--bg-subtle);box-shadow:none;">
      <div class="section-label">Meaning &amp; Tafsir</div>
      <p style="margin:6px 0 0;font-size:0.88rem;line-height:var(--body-lh);">${escapeHtml(nameItem.tafsir)}</p>
    </div>

    <div class="card" style="background:var(--primary-soft);border-color:rgba(102,194,163,0.28);box-shadow:none;">
      <div class="section-label" style="color:var(--primary);">Quiet Contemplation</div>
      <p style="margin:6px 0 0;font-size:0.88rem;line-height:var(--body-lh);">${escapeHtml(nameItem.reflection)}</p>
    </div>

    <div class="card" style="background:var(--bg-inset);box-shadow:none;">
      <div class="section-row" style="margin-bottom:4px;">
        <span class="section-label">Personal Note</span>
        <span class="source-caption">Saved in Profile</span>
      </div>
      <textarea class="reflection-note-input" id="nameNoteInput" data-name-id="${nameItem.id}" placeholder="Write a quiet reflection or note on ${escapeHtml(nameItem.transliteration)}…">${escapeHtml(savedNote)}</textarea>
      <div style="display:flex;justify-content:flex-end;margin-top:8px;">
        <button type="button" class="btn btn-soft" style="min-height:38px;padding:6px 14px;" data-action="save-name-note" data-name-id="${nameItem.id}">Save Note</button>
      </div>
    </div>

    <div class="chip-row">
      ${(nameItem.tags || []).map((t) => `<span class="chip" style="min-height:36px;padding:4px 10px;">#${escapeHtml(t)}</span>`).join("")}
    </div>

    <div style="display:flex;justify-content:space-between;gap:8px;margin-top:4px;">
      <button type="button" class="btn" style="flex:1;" data-action="toggle-favorite-name" data-name-id="${nameItem.id}">
        ${isFavorite ? "Saved &#9733;" : "Save Name &#9734;"}
      </button>
      <button type="button" class="btn btn-soft" data-action="close-modal">Done</button>
    </div>
  `;
}
