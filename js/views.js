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
  const detailsExpanded = Boolean(state.dhikrDetailsExpanded);

  const presetTargets = Array.from(
    new Set([...(active.allowedTargets || []), 33, 100].filter((n) => Number.isFinite(n) && n > 0))
  ).sort((a, b) => a - b);
  const isCustomTargetActive = !presetTargets.includes(target);

  const allTags = Array.from(new Set(allDhikr.flatMap((d) => d.tags || []))).sort();
  const filteredDhikr = allDhikr.filter((d) => {
    const catOk =
      state.activeCategoryFilter === "all" || (d.categoryIds || []).includes(state.activeCategoryFilter);
    const tagOk = state.activeTagFilter === "all" || (d.tags || []).includes(state.activeTagFilter);
    return catOk && tagOk;
  });

  const sourceVerifyBadge = active.source?.needsVerification
    ? `<span class="verify-badge" title="${escapeHtml(active.source.verificationNote || "Reference flagged for manual verification")}">Ref Check</span>`
    : "";

  const sourceSummary = `${active.source?.collection || ""} ${active.source?.reference || ""}`.trim();
  const toggleLabel = detailsExpanded ? "Hide Translation & Transliteration" : "Translation & Transliteration";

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
            <span class="dhikr-meta-badge">${escapeHtml(active.timingWindow || "Anytime")}</span>
            ${sourceVerifyBadge}
          </div>

          <button type="button" class="icon-btn icon-btn-sm" id="dhikrNextBtn" data-action="next-dhikr" aria-label="Next dhikr" title="Next dhikr">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        </div>

        <p class="arabic-text dhikr-arabic-stage" dir="rtl" lang="ar">${escapeHtml(active.arabic)}</p>

        <div class="dhikr-collapse-bar">
          <button type="button" class="dhikr-collapse-toggle ${detailsExpanded ? "is-open" : ""}" id="dhikrDetailsToggle" data-action="toggle-dhikr-details" aria-expanded="${detailsExpanded}">
            <span>${toggleLabel}</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="${detailsExpanded ? "18 15 12 9 6 15" : "6 9 12 15 18 9"}" />
            </svg>
          </button>
          <button type="button" class="btn btn-soft dhikr-visual-mini" data-action="launch-game-with-dhikr" data-theme="${escapeHtml(active.visuals?.recommendedGameTheme || "garden")}">
            Visual
          </button>
        </div>

        ${
          detailsExpanded
            ? `<div class="dhikr-collapsible-panel" id="dhikrDetailsPanel">
                ${state.settings.showTransliteration ? `<p class="translit-text">${escapeHtml(active.transliteration)}</p>` : ""}
                ${state.settings.showTranslation ? `<p class="translation-text">${escapeHtml(active.translation)}</p>` : ""}
                <details class="dhikr-source-details">
                  <summary class="source-caption">Context &amp; Source (${escapeHtml(sourceSummary)})</summary>
                  <p class="source-caption" style="margin:4px 0 0;">${escapeHtml(active.briefNote)}</p>
                  ${active.source?.needsVerification ? `<p class="source-caption" style="margin:4px 0 0;color:var(--accent);">${escapeHtml(active.source.verificationNote || "Source numbering queued for verification.")}</p>` : ""}
                </details>
              </div>`
            : ""
        }
      </article>

      <div class="thumb-zone-stack">
        <div class="bead-rail-wrap ${isAtMilestone ? "is-milestone" : ""}" id="dhikrBeadRail">
          ${renderBeadRailSVG(beadStyle, count, target)}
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

        <button type="button" class="thumb-pad" id="dhikrTapPad" data-action="increment-dhikr" data-dhikr-id="${escapeHtml(active.id)}" aria-label="Tap to count ${escapeHtml(active.transliteration)}. Current count ${count} of ${target}.">
          <span class="thumb-pad-count" id="dhikrCountNum">${count}</span>
          <span class="thumb-pad-target" id="dhikrCountTarget">of ${target}</span>
          <span class="thumb-pad-hint">Tap to slide next bead</span>
        </button>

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

    <section class="card" aria-label="Dhikr Library">
      <div class="section-row" style="margin-bottom:8px;">
        <h2 style="margin:0;font-size:1rem;">Dhikr Library</h2>
        <span class="section-label">${filteredDhikr.length} items</span>
      </div>

      <div class="chip-scroll" role="tablist" aria-label="Dhikr categories">
        <button type="button" class="chip ${state.activeCategoryFilter === "all" ? "is-active" : ""}" data-action="filter-category" data-category="all">All</button>
        ${data.dhikrData.categories
          .map(
            (cat) =>
              `<button type="button" class="chip ${state.activeCategoryFilter === cat.id ? "is-active" : ""}" data-action="filter-category" data-category="${escapeHtml(cat.id)}">${escapeHtml(cat.label)}</button>`
          )
          .join("")}
      </div>

      <div class="chip-scroll" style="margin-top:6px;" aria-label="Filter by theme tag">
        <button type="button" class="chip ${state.activeTagFilter === "all" ? "is-active" : ""}" data-action="filter-dhikr-tag" data-tag="all">All tags</button>
        ${allTags
          .map(
            (tag) =>
              `<button type="button" class="chip ${state.activeTagFilter === tag ? "is-active" : ""}" data-action="filter-dhikr-tag" data-tag="${escapeHtml(tag)}">#${escapeHtml(tag)}</button>`
          )
          .join("")}
      </div>

      <div class="library-list" style="margin-top:10px;">
        ${filteredDhikr
          .map((item) => {
            const selected = item.id === active.id;
            const savedCount = state.countsByDhikr[item.id] || 0;
            return `
              <button type="button" class="dhikr-item-card ${selected ? "is-selected" : ""}" data-action="select-dhikr" data-dhikr-id="${escapeHtml(item.id)}">
                <div class="section-row" style="width:100%;">
                  <span style="font-weight:700;font-size:0.88rem;color:var(--primary);">${escapeHtml(item.transliteration)}</span>
                  <span class="dhikr-meta-badge">${savedCount}/${state.targetsByDhikr[item.id] ?? item.defaultTarget ?? 33} &middot; ${escapeHtml(item.source?.grading || "")}</span>
                </div>
                <div class="arabic-text dhikr-library-arabic" dir="rtl" lang="ar">${escapeHtml(item.arabic)}</div>
                <div style="font-size:0.8rem;color:var(--text-muted);line-height:1.42;">${escapeHtml(item.translation)}</div>
              </button>
            `;
          })
          .join("")}
      </div>
    </section>
  `;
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
            <span class="scene-dhikr-label">${activeIdx + 1}/${allDhikr.length} &middot; ${escapeHtml(activeDhikr.transliteration)}</span>
            <span class="dhikr-meta-badge" id="gameActiveDhikrCountBadge">Dhikr ${dhikrCount}/${dhikrTarget}</span>
          </div>
          <button type="button" class="icon-btn icon-btn-sm" data-action="next-dhikr" aria-label="Next dhikr">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        </div>
        <p class="arabic-text scene-dhikr-arabic" dir="rtl" lang="ar">${escapeHtml(activeDhikr.arabic)}</p>
        ${state.settings.showTranslation ? `<p class="scene-dhikr-translation">${escapeHtml(activeDhikr.translation)}</p>` : ""}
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

  const track =
    tracks.find((t) => t.dhikrId === selectedDhikr.id || t.id === selectedDhikr.visuals?.reflectionTrackId) ||
    tracks[0];

  const count = state.reflectionCountsByDhikr?.[selectedDhikr.id] || 0;
  const target = track?.recommendedTarget || selectedDhikr.defaultTarget || 33;
  const pct = target > 0 ? Math.min(100, Math.round((count / target) * 100)) : 0;

  const steps = track?.steps || [];
  const activeStepIdx = steps.length > 0 ? Math.min(steps.length - 1, Math.floor((pct / 100) * steps.length)) : 0;
  const activeStep = steps[activeStepIdx] || {
    title: "Guided Reflection",
    prompt: track?.meaningSummary || selectedDhikr.briefNote,
    meaning: selectedDhikr.translation,
    blessingFocus: "Gratitude and stillness",
    visualCue: "Quiet light expanding step by step"
  };

  const noteKey = `reflection-${selectedDhikr.id}-step-${activeStepIdx + 1}`;
  const savedNote = state.reflectionNotes?.[noteKey] || "";
  const litBeads = Math.min(6, Math.max(0, Math.round((pct / 100) * 6)));

  return `
    <div class="reflection-workspace">
      <section class="card reflection-picker-bar" aria-label="Choose dhikr for reflection">
        <div class="section-row" style="margin-bottom:6px;">
          <h2 style="margin:0;font-size:0.95rem;">Guided Reflection</h2>
          <span class="section-label">${pct}% &middot; Step ${activeStepIdx + 1}/${Math.max(1, steps.length)}</span>
        </div>
        <div class="chip-scroll" aria-label="Select dhikr to reflect upon">
          ${allDhikr
            .map((d) => {
              const label = d.transliteration.length > 24 ? `${d.transliteration.slice(0, 22)}…` : d.transliteration;
              return `<button type="button" class="chip ${d.id === selectedDhikr.id ? "is-active" : ""}" style="min-height:36px;padding:5px 11px;font-size:0.76rem;" data-action="select-reflection-dhikr" data-dhikr-id="${escapeHtml(d.id)}">${escapeHtml(label)}</button>`;
            })
            .join("")}
        </div>
      </section>

      <div class="reflection-split">
        <section class="reflection-card" data-mood="${escapeHtml(track?.themeMood || "calm-twilight")}" aria-label="Active reflection scene">
          <div class="section-row" style="flex-wrap:wrap;gap:6px;">
            <span class="dhikr-meta-badge">${escapeHtml(activeStep.title)}</span>
            <span class="section-label">${escapeHtml((track?.themeMood || "calm twilight").replace("-", " "))}</span>
          </div>

          <div>
            <h3 style="margin:0 0 2px;font-size:1.02rem;">${escapeHtml(track?.title || selectedDhikr.transliteration)}</h3>
            <p style="margin:0;font-size:0.82rem;line-height:var(--body-lh);color:var(--text-muted);">${escapeHtml(track?.meaningSummary || selectedDhikr.briefNote)}</p>
          </div>

          <div class="reflection-visual-frame" id="reflectionVisualFrame">
            ${renderReflectionVisualSVG(track, count, target)}
          </div>
          <div style="font-size:0.74rem;color:var(--accent);font-weight:600;text-align:center;">
            ${escapeHtml(activeStep.visualCue)}
          </div>

          <div class="card" style="background:var(--bg-inset);box-shadow:none;padding:10px 12px;">
            <p class="arabic-text" dir="rtl" lang="ar" style="margin:0 0 4px;">${escapeHtml(selectedDhikr.arabic)}</p>
            ${state.settings.showTransliteration ? `<p class="translit-text" style="margin:2px 0;">${escapeHtml(selectedDhikr.transliteration)}</p>` : ""}
            ${state.settings.showTranslation ? `<p class="translation-text" style="margin:2px 0;">${escapeHtml(selectedDhikr.translation)}</p>` : ""}
          </div>

          <div class="card" style="background:var(--primary-soft);border-color:rgba(102,194,163,0.3);box-shadow:none;padding:10px 12px;">
            <div class="section-label" style="color:var(--primary);">Reflective Prompt</div>
            <p style="margin:4px 0 3px;font-size:0.88rem;line-height:var(--body-lh);">${escapeHtml(activeStep.prompt)}</p>
            <p class="source-caption" style="margin:0;">Focus: ${escapeHtml(activeStep.blessingFocus)}</p>
          </div>

          ${
            track?.keyWords?.length
              ? `<div class="reflection-keywords" aria-label="Key words">
                   ${track.keyWords
                     .map(
                       (kw) => `
                         <div class="keyword-pill">
                           <span class="keyword-arabic" dir="rtl" lang="ar">${escapeHtml(kw.arabic)}</span>
                           <strong style="font-size:0.78rem;color:var(--primary);">${escapeHtml(kw.transliteration)}</strong>
                           <span style="font-size:0.72rem;color:var(--text-muted);">${escapeHtml(kw.meaning)}</span>
                         </div>
                       `
                     )
                     .join("")}
                 </div>`
              : ""
          }
        </section>

        <aside class="reflection-counter-sidebar" aria-label="Side-mounted reflection tasbih counter">
          <div class="reflection-side-head">
            <span class="section-label">Tasbih</span>
            <span class="reflection-side-pct" id="reflectionPercentLabel">${pct}%</span>
          </div>

          <div class="reflection-side-beads" aria-hidden="true">
            ${Array.from({ length: 6 }, (_, i) => `<span class="reflection-side-bead ${i < litBeads ? "is-lit" : ""}"></span>`).join("")}
          </div>

          <div class="progress-track" style="height:6px;" aria-hidden="true">
            <div class="progress-fill" id="reflectionProgressFill" style="width:${pct}%"></div>
          </div>

          <button type="button" class="reflection-side-pad" id="reflectionTapPad" data-action="increment-reflection" data-dhikr-id="${escapeHtml(selectedDhikr.id)}" aria-label="Tap to count reflection for ${escapeHtml(selectedDhikr.transliteration)}. Current count ${count} of ${target}.">
            <span class="reflection-side-count" id="reflectionCountNum">${count}</span>
            <span class="reflection-side-target">of ${target}</span>
            <span class="reflection-side-hint">Tap +1</span>
          </button>

          <div class="reflection-side-actions">
            <button type="button" class="btn" id="reflectionUndoBtn" data-action="undo-reflection" data-dhikr-id="${escapeHtml(selectedDhikr.id)}" ${count <= 0 ? "disabled" : ""}>Undo</button>
            <button type="button" class="btn btn-danger-soft" id="reflectionResetBtn" data-action="confirm-reset-reflection" data-dhikr-id="${escapeHtml(selectedDhikr.id)}" ${count <= 0 ? "disabled" : ""}>Reset</button>
          </div>
        </aside>
      </div>

      <section class="card" aria-label="Offline reflection note">
        <div class="section-row">
          <span class="section-label">Reflection Note (Step ${activeStepIdx + 1})</span>
          <span class="source-caption">Visible in Profile</span>
        </div>
        <textarea class="reflection-note-input" id="reflectionNoteInput" data-stage-key="${escapeHtml(noteKey)}" placeholder="Write a quiet blessing reflection or dua note for this step (saved locally offline)…">${escapeHtml(savedNote)}</textarea>
        <div style="display:flex;justify-content:flex-end;margin-top:8px;">
          <button type="button" class="btn btn-soft" data-action="save-reflection-note" data-stage-key="${escapeHtml(noteKey)}" data-dhikr-id="${escapeHtml(selectedDhikr.id)}">Save Checkpoint</button>
        </div>
      </section>

      <details class="card" aria-label="All reflection steps for this dhikr">
        <summary class="section-label" style="cursor:pointer;">All Reflection Steps (${steps.length})</summary>
        <div class="reflection-steps">
          ${steps
            .map((st, idx) => {
              const current = idx === activeStepIdx;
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
      ${
        filtered.length === 0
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
      ${
        favoriteNames.length === 0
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
      ${
        totalNotes === 0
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
      ${
        dhikrProgress.length + reflectionProgress.length + gameProgress.length === 0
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

export function renderNameDetailModal(nameItem, isFavorite, savedNote = "") {
  return `
    <div style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;">
      ${renderNameMotifSVG(nameItem, 96, `-modal-${nameItem.id}`)}
      <span class="meta-badge">Asma al-Husna #${nameItem.id}</span>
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
