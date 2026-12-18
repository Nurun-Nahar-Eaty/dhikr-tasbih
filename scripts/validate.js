import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { renderGameSceneSVG, renderNameMotifSVG, renderReflectionVisualSVG } from "../js/svg-scenes.js";
import { renderBeadRailSVG, renderBeadSwatchSVG } from "../js/tasbih-beads.js";
import {
  renderDhikrDrawer,
  renderDhikrView,
  renderGameModeView,
  renderHomeView,
  renderNameDetailModal,
  renderNamesView,
  renderProfileView,
  renderReflectionView,
  renderSettingsView
} from "../js/views.js";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// 1. Verify required JSON files parse cleanly
const jsonFiles = [
  "manifest.webmanifest",
  "data/app-config.json",
  "data/asmaul_husna_99.json",
  "data/dhikr.json",
  "data/game-modes.json",
  "data/reflection.json",
  "data/tasbih-beads.json",
  "data/visual-themes.json"
];

const parsed = {};
for (const rel of jsonFiles) {
  const full = path.join(rootDir, rel);
  assert.ok(fs.existsSync(full), `Missing file: ${rel}`);
  parsed[rel] = JSON.parse(fs.readFileSync(full, "utf8"));
}

// 2. Verify sw.js PRECACHE_ASSETS match files on disk
const swText = fs.readFileSync(path.join(rootDir, "sw.js"), "utf8");
const matches = [...swText.matchAll(/"(\.\/[^"]+)"/g)].map((m) => m[1]);
for (const asset of matches) {
  if (asset === "./") continue;
  const target = path.join(rootDir, asset.replace(/^\.\//, ""));
  assert.ok(fs.existsSync(target), `Pre-cached asset missing on disk: ${asset}`);
}

// 3. Cross-file schema integrity checks
const appCfg = parsed["data/app-config.json"];
assert.equal(appCfg.ui?.defaultTheme, "dark");
assert.ok(appCfg.storageKeys?.settings && appCfg.storageKeys?.reflectionCheckpoints);
assert.ok(appCfg.offlineCache.coreDataFiles.includes("/data/asmaul_husna_99.json"));
assert.ok(appCfg.offlineCache.coreDataFiles.includes("/data/reflection.json"));

const names = parsed["data/asmaul_husna_99.json"].names;
assert.equal(names.length, 99, "Expected 99 names");
assert.equal(new Set(names.map((n) => n.slug)).size, 99, "Slugs must be unique");
assert.equal(names.find((n) => n.id === 65)?.slug, "al-majid-noble");
assert.equal(names.find((n) => n.id === 11)?.arabic.plain, "الخالق");
assert.equal(names.find((n) => n.id === 80)?.arabic.script, "التَّوَّابُ");
assert.equal(names.find((n) => n.id === 80)?.arabic.plain, "التواب");
assert.equal(names.find((n) => n.id === 83)?.arabic.script, "الرَّءُوفُ");
assert.equal(names.find((n) => n.id === 83)?.arabic.plain, "الرءوف");

const vt = parsed["data/visual-themes.json"];
assert.ok(!JSON.stringify(vt).includes("Al-Mizan"), "Al-Mizan must be removed");
const motifIds = new Set(vt.nameVisualMotifs.map((m) => m.id));
for (const n of names) {
  assert.ok(n.tags?.length > 0 && n.searchKeywords?.length > 0, `Missing metadata on #${n.id}`);
  assert.ok(motifIds.has(n.visual?.motifId), `Unknown motifId ${n.visual?.motifId} on #${n.id}`);
  assert.ok(n.tasbih?.recommendedCounts?.length > 0 && n.tasbih?.defaultGameTheme, `Missing tasbih info on #${n.id}`);
}

const beadsCfg = parsed["data/tasbih-beads.json"];
assert.equal(beadsCfg.showBeadLabelOnCounter, false);
assert.ok(Array.isArray(beadsCfg.hapticPatterns) && beadsCfg.hapticPatterns.every((p) => p.id && p.label));
assert.ok(Array.isArray(beadsCfg.soundPresets) && beadsCfg.soundPresets.every((p) => p.id && p.label));

const dhikrList = parsed["data/dhikr.json"].dhikr;
const reflectionTracks = parsed["data/reflection.json"].tracks;
assert.equal(reflectionTracks.length, dhikrList.length, "Reflection tracks must cover every dhikr");

const reflectionById = new Map(reflectionTracks.map((t) => [t.id, t]));
for (const d of dhikrList) {
  assert.ok(!d.source.reference.includes("VERIFY_SOURCE"), `VERIFY_SOURCE still inside reference for ${d.id}`);
  assert.ok(!d.transliteration.includes("...") && !d.translation.includes("..."), `Truncation remains on ${d.id}`);
  const track = reflectionById.get(d.visuals?.reflectionTrackId);
  assert.ok(track && track.dhikrId === d.id, `Missing reflection track for ${d.id}`);
  assert.ok(track.meaningSummary && track.waves?.length > 0 && track.steps?.every((s) => s.visualCue));
}

// 4. Verify all 5 Game Mode SVGs & layerProgression rules
for (const mode of parsed["data/game-modes.json"].gameModes) {
  assert.ok(Array.isArray(mode.layerProgressions) && mode.layerProgressions.length === mode.svgLayerIds.length);
  for (const count of [0, 33, 100]) {
    const svg = renderGameSceneSVG(mode, count, mode.defaultTarget || 100);
    assert.ok(svg.includes("<svg"), `Missing <svg> for mode ${mode.id}`);
    for (const layerId of mode.svgLayerIds) {
      assert.ok(svg.includes(`id="${layerId}"`), `Missing layer ${layerId} in mode ${mode.id}`);
    }
  }
}

// 5. Verify all 6 bead styles, inverted downward curve, & divider rendering
for (const bead of beadsCfg.beadStyles) {
  const rail = renderBeadRailSVG(bead, 33, 33);
  const swatch = renderBeadSwatchSVG(bead);
  assert.ok(rail.includes("<svg") && swatch.includes("<svg"), `Invalid bead SVG for ${bead.id}`);
  assert.ok(rail.includes('d="M 4 16 Q 230 52 456 16"'), `Expected full-width inverted downward curve for ${bead.id}`);
}

// 6. Verify all 99 names render motifs cleanly
for (const n of names) {
  const motif = renderNameMotifSVG(n, 48);
  assert.ok(motif.includes("<svg"), `Invalid motif SVG for #${n.id}`);
}

// 7. Verify UI renderers satisfy UX constraints
const mockData = {
  appConfig: appCfg,
  dhikrData: parsed["data/dhikr.json"],
  gameModesData: parsed["data/game-modes.json"],
  beadsData: beadsCfg,
  visualThemesData: vt,
  namesData: parsed["data/asmaul_husna_99.json"],
  reflectionData: parsed["data/reflection.json"]
};

const mockState = {
  activeTab: "dhikr",
  activeDhikrId: "tasbih-subhanallah",
  activeGameModeId: "garden",
  activeBeadId: "olive-wood",
  activeCategoryFilter: "all",
  activeTagFilter: "all",
  countsByDhikr: { "tasbih-subhanallah": 33 },
  targetsByDhikr: { "tasbih-subhanallah": 33 },
  gameCounts: { garden: 33 },
  activeReflectionDhikrId: "tasbih-alhamdulillah",
  reflectionCountsByDhikr: { "tasbih-alhamdulillah": 15 },
  reflectionNotes: { "reflection-tasbih-alhamdulillah-step-1": "Grateful for peace" },
  nameContemplations: { 1: 12 },
  nameNotes: { 1: "Quiet reflection note" },
  totalRemembrances: 61,
  sessionsCompleted: 1,
  settings: {
    theme: "dark",
    soundPreset: "soft-wood-click",
    soundEnabled: true,
    hapticEnabled: true,
    hapticPreset: "gentle-tap",
    arabicFontSize: "medium",
    contentFontSize: "medium",
    lineHeight: "comfortable",
    showTransliteration: true,
    showTranslation: true,
    reduceMotion: false,
    highContrast: false,
    screenReaderAnnouncements: true
  },
  namesSearchQuery: "mercy",
  namesTagFilter: "all",
  favoriteNameIds: [1]
};

const dhikrHtml = renderDhikrView(mockData, mockState);
assert.ok(dhikrHtml.includes("tasbih-stage"));
assert.ok(!dhikrHtml.includes("Olive Wood"), "Counter must not show bead material label");
assert.ok(dhikrHtml.includes("dhikrPrevBtn") && dhikrHtml.includes("dhikrNextBtn"), "Counter needs prev/next arrows");
assert.ok(dhikrHtml.includes("bead-counter-row"), "Bead rail and counter tap pad must remain grouped");
assert.ok(!dhikrHtml.includes("dhikrLibrarySection"), "Dhikr Library must live in side drawer, not main Dhikr view");

const drawerAll = renderDhikrDrawer(mockData, mockState);
assert.ok(drawerAll.count === dhikrList.length, "Drawer must include all dhikr items by default");
assert.ok(
  drawerAll.html.includes("dhikrDrawerSearchInput") &&
    drawerAll.html.includes("dhikrCategorySelect") &&
    drawerAll.html.includes("dhikrTagSelect"),
  "Drawer must include search input and category/tag dropdowns"
);
const drawerSearch = renderDhikrDrawer(mockData, { ...mockState, dhikrSearchQuery: "سبحان" });
assert.ok(drawerSearch.count >= 1 && drawerSearch.count < dhikrList.length, "Drawer Arabic search must filter dhikr items");
const focusCardHtml = dhikrHtml.match(/<article class="card dhikr-focus-card">[\s\S]*?<\/article>/)?.[0] || "";
assert.ok(focusCardHtml && !focusCardHtml.includes("dhikr-meta-badge"), "Counter card must not show timing/category pill");
assert.ok(
  dhikrHtml.includes('id="dhikrTranslitDetails"') &&
    dhikrHtml.includes('id="dhikrTranslationDetails"') &&
    dhikrHtml.includes("dhikr-toggle-arrow") &&
    dhikrHtml.includes("dhikr-toggle-label"),
  "Transliteration and Translation must be separate <details> with directional arrow and closed label"
);
assert.ok(
  /id="dhikrTranslitDetails"[^>]*\bopen\b/.test(dhikrHtml) &&
    /id="dhikrTranslationDetails"[^>]*\bopen\b/.test(dhikrHtml),
  "Short dhikr must default transliteration and translation to expanded"
);
assert.ok(dhikrHtml.includes('id="dhikrSourceDetails">'), "Context & Source must be separate collapsed <details>");

const longDhikrHtml = renderDhikrView(mockData, {
  ...mockState,
  activeDhikrId: "sayyid-al-istighfar"
});
assert.ok(
  !/id="dhikrTranslitDetails"[^>]*\bopen\b/.test(longDhikrHtml) &&
    !/id="dhikrTranslationDetails"[^>]*\bopen\b/.test(longDhikrHtml),
  "Long dhikr must default transliteration and translation to collapsed"
);

const overriddenDhikrHtml = renderDhikrView(mockData, {
  ...mockState,
  translitOverridesByDhikr: { "tasbih-subhanallah": false },
  translationOverridesByDhikr: { "tasbih-subhanallah": false },
  targetsByDhikr: { "tasbih-subhanallah": 77 }
});
assert.ok(
  !/id="dhikrTranslitDetails"[^>]*\bopen\b/.test(overriddenDhikrHtml) &&
    !/id="dhikrTranslationDetails"[^>]*\bopen\b/.test(overriddenDhikrHtml),
  "Transliteration/translation overrides must support collapsing per dhikr"
);
assert.ok(overriddenDhikrHtml.includes("is-custom-active") && overriddenDhikrHtml.includes("Custom (77)"), "Custom target chip must highlight active custom count");

// Verify dhikr.json shortest-first ordering
for (let i = 1; i < dhikrList.length; i++) {
  assert.ok(
    dhikrList[i - 1].arabic.trim().length <= dhikrList[i].arabic.trim().length,
    `dhikr.json not sorted shortest first at index ${i}: ${dhikrList[i - 1].id} vs ${dhikrList[i].id}`
  );
}

// Verify header hamburger button & drawer overlay (no profile or motion controls in header)
const indexHtml = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
const headerBlock = indexHtml.match(/<header[\s\S]*?<\/header>/)?.[0] || "";
assert.ok(!headerBlock.includes("profileNavBtn") && !headerBlock.includes("motionToggleBtn"), "Header must only show hamburger menu and brand button");
assert.ok(
  headerBlock.includes("libraryMenuBtn") && headerBlock.indexOf("brand-btn") < headerBlock.indexOf("libraryMenuBtn"),
  "Header must have hamburger menu button on the right side"
);
assert.ok(indexHtml.includes("dhikrDrawerOverlay") && indexHtml.includes("dhikrDrawer"), "Side drawer markup must exist in index.html");

const gameHtml = renderGameModeView(mockData, mockState);
assert.ok(gameHtml.includes("scene-shell"));
assert.ok(gameHtml.includes("scene-dhikr-box") && gameHtml.includes(dhikrList.find((d) => d.id === mockState.activeDhikrId).arabic), "Game Mode must display active dhikr");
assert.ok(!gameHtml.includes("gameActiveDhikrCountBadge"), "Game Mode must not render Dhikr count pill badge in top bar");
assert.ok(
  gameHtml.indexOf("scene-dhikr-translation") < gameHtml.indexOf("scene-dhikr-translit"),
  "Game Mode must place full transliteration below meaning"
);

// Verify every single dhikr renders a valid Reflection tab + side-mounted counter + visual SVG (without Guided Reflection picker section)
for (const d of dhikrList) {
  const s = { ...mockState, activeReflectionDhikrId: d.id };
  const reflHtml = renderReflectionView(mockData, s);
  assert.ok(!reflHtml.includes("reflection-picker-bar") && !reflHtml.includes("Guided Reflection"), "Guided Reflection section must be removed from Reflection view");
  assert.ok(reflHtml.includes("reflectionPrevBtn") && reflHtml.includes("reflectionNextBtn") && reflHtml.includes("reflectionIndexPill"), "Reflection view must include nav arrows");
  assert.ok(reflHtml.includes("reflection-split") && reflHtml.includes("reflection-counter-sidebar"));
  assert.ok(reflHtml.includes("reflection-card") && reflHtml.includes("reflection-visual-frame"));
  assert.ok(renderReflectionVisualSVG(reflectionById.get(d.visuals.reflectionTrackId), 10, 33).includes("<svg"));
}

const namesHtml = renderNamesView(mockData, mockState);
const modalHtml = renderNameDetailModal(names[0], true, "Quiet reflection note");
assert.ok(namesHtml.includes("names-grid"));
assert.ok(!/dhikr/i.test(namesHtml), "99 Names view must not call Names dhikr");
assert.ok(!/dhikr/i.test(modalHtml), "99 Names modal must not call Names dhikr");
assert.ok(!modalHtml.includes("increment-name-count"), "Tasbih counter must not be rendered in 99 Names");
assert.ok(modalHtml.includes("nameNoteInput"), "Name detail modal must allow saving notes");
assert.ok(modalHtml.includes(names[0].transliteration));

const settingsHtml = renderSettingsView(mockData, mockState, false);
assert.ok(settingsHtml.includes("bead-grid") && settingsHtml.includes("Calm Night (Dark)"));
assert.ok(settingsHtml.includes("set-arabic-size") && settingsHtml.includes("set-content-size"));
assert.ok(settingsHtml.includes("check-update"), "Settings must include manual Check for Update button");
assert.ok(swText.includes('cache: "reload"') && swText.includes("SKIP_WAITING"), "sw.js must bypass HTTP cache on install and support SKIP_WAITING");

const profileHtml = renderProfileView(mockData, mockState);
assert.ok(profileHtml.includes("Saved Names") && profileHtml.includes("Saved Notes"));
assert.ok(profileHtml.includes("Grateful for peace") && profileHtml.includes("Quiet reflection note"));
assert.ok(profileHtml.includes("Ar-Rahman"));

console.log(
  JSON.stringify(
    {
      status: "ok",
      jsonFilesValidated: jsonFiles.length,
      precacheAssetsVerified: matches.length,
      gameModesVerified: parsed["data/game-modes.json"].gameModes.length,
      beadStylesVerified: beadsCfg.beadStyles.length,
      namesMotifsVerified: names.length,
      dhikrItemsVerified: dhikrList.length,
      reflectionTracksVerified: reflectionTracks.length,
      needsManualSourceVerification: dhikrList
        .filter((d) => d.source.needsVerification)
        .map((d) => `${d.id} (${d.source.collection} ${d.source.reference})`)
    },
    null,
    2
  )
);
