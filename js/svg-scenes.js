function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function getLayerFactor(mode, layerId, p) {
  const rule = mode?.layerProgressions?.find((r) => r.layerId === layerId);
  if (!rule) return p;
  const start = (rule.unlockAtPercent ?? 0) / 100;
  const end = Math.max(start + 0.01, (rule.fullAtPercent ?? 100) / 100);
  return clamp((p - start) / (end - start), 0, 1);
}

function renderGardenScene(mode, count, target) {
  const p = clamp(count / Math.max(1, target), 0, 1);
  const { palette } = mode;
  const sproutProgress = getLayerFactor(mode, "garden-sprout-layer", p);
  const flowerProgress = getLayerFactor(mode, "garden-flower-layer", p);
  const warmthProgress = getLayerFactor(mode, "garden-seasonal-warmth", p);

  const sproutScale = clamp(0.16 + sproutProgress * 0.84, 0.16, 1);
  const bloomCount = Math.round(flowerProgress * 7);

  const flowers = [
    { x: 185, y: 245, r: 22, c: "#E6A8B8" },
    { x: 295, y: 215, r: 26, c: "#F1C48F" },
    { x: 400, y: 188, r: 30, c: "#E6A8B8" },
    { x: 505, y: 215, r: 25, c: "#D89BB0" },
    { x: 615, y: 248, r: 22, c: "#F1C48F" },
    { x: 245, y: 278, r: 19, c: "#B8D4A8" },
    { x: 555, y: 276, r: 19, c: "#B8D4A8" }
  ];

  const stemsMarkup = flowers
    .slice(0, Math.max(1, Math.ceil((0.15 + sproutProgress * 0.85) * flowers.length)))
    .map((f, idx) => {
      const h = (385 - f.y) * sproutScale;
      const topY = 385 - h;
      const sway = idx % 2 === 0 ? -12 : 12;
      return `
        <g class="anim-sway" style="animation-delay:${(idx * 0.4).toFixed(1)}s">
          <path d="M ${f.x} 388 Q ${f.x + sway} ${(388 + topY) / 2} ${f.x} ${topY.toFixed(1)}" fill="none" stroke="${palette.primary}" stroke-width="5" stroke-linecap="round" />
          <ellipse cx="${f.x - 14}" cy="${(topY + 46).toFixed(1)}" rx="15" ry="7" transform="rotate(-24 ${f.x - 14} ${(topY + 46).toFixed(1)})" fill="#7DA46E" opacity="${(0.3 + sproutProgress * 0.65).toFixed(2)}" />
          <ellipse cx="${f.x + 14}" cy="${(topY + 62).toFixed(1)}" rx="15" ry="7" transform="rotate(24 ${f.x + 14} ${(topY + 62).toFixed(1)})" fill="#6B8F5E" opacity="${(0.25 + sproutProgress * 0.7).toFixed(2)}" />
        </g>`;
    })
    .join("");

  const bloomsMarkup = flowers
    .map((f, idx) => {
      const unlocked = idx < bloomCount && flowerProgress > 0;
      const petals = Array.from({ length: 6 }, (_, pi) => {
        const ang = (pi * 60 * Math.PI) / 180;
        const px = f.x + Math.cos(ang) * (f.r * 0.56);
        const py = f.y + Math.sin(ang) * (f.r * 0.56);
        return `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${(f.r * 0.45).toFixed(1)}" fill="${f.c}" />`;
      }).join("");

      return unlocked
        ? `<g class="anim-pulse" style="animation-delay:${(idx * 0.3).toFixed(1)}s">
            ${petals}
            <circle cx="${f.x}" cy="${f.y}" r="${(f.r * 0.34).toFixed(1)}" fill="#F4D37D" />
          </g>`
        : `<circle cx="${f.x}" cy="${(385 - (385 - f.y) * sproutScale).toFixed(1)}" r="7" fill="#8FB07C" opacity="${(0.25 + sproutProgress * 0.55).toFixed(2)}" />`;
    })
    .join("");

  return `
    <svg viewBox="0 0 800 500" role="img" aria-label="Garden Bloom visualization at ${count} of ${target}">
      <defs>
        <linearGradient id="gardenSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${warmthProgress > 0.4 ? "#2A3628" : "#15211D"}" />
          <stop offset="100%" stop-color="#101B17" />
        </linearGradient>
        <radialGradient id="sunGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#F6D587" stop-opacity="${(0.18 + warmthProgress * 0.58).toFixed(2)}" />
          <stop offset="100%" stop-color="#F6D587" stop-opacity="0" />
        </radialGradient>
      </defs>
      <rect width="800" height="500" fill="url(#gardenSky)" />
      <g id="garden-seasonal-warmth">
        <circle cx="620" cy="110" r="${(90 + warmthProgress * 130).toFixed(0)}" fill="url(#sunGlow)" />
        <circle cx="620" cy="110" r="34" fill="#F4CF74" opacity="${(0.28 + warmthProgress * 0.7).toFixed(2)}" />
      </g>
      <g id="garden-soil-base">
        <path d="M 0 390 Q 220 356 440 382 T 800 374 L 800 500 L 0 500 Z" fill="#8C6D4F" opacity="0.34" />
        <path d="M 0 405 Q 260 372 520 396 T 800 392 L 800 500 L 0 500 Z" fill="#5D4430" />
      </g>
      <g id="garden-sprout-layer">${stemsMarkup}</g>
      <g id="garden-flower-layer">${bloomsMarkup}</g>
    </svg>
  `;
}

function renderGalaxyScene(mode, count, target) {
  const p = clamp(count / Math.max(1, target), 0, 1);
  const { palette } = mode;
  const starFactor = getLayerFactor(mode, "galaxy-starfield", p);
  const nebulaFactor = getLayerFactor(mode, "galaxy-nebula-swirl", p);
  const constFactor = getLayerFactor(mode, "galaxy-constellation-lines", p);
  const coreFactor = getLayerFactor(mode, "galaxy-core-glow", p);

  const stars = [
    [110, 95, 2.2], [175, 165, 3.0], [230, 82, 2.5], [295, 210, 3.4], [355, 118, 2.8],
    [415, 76, 3.6], [478, 152, 2.7], [545, 92, 3.1], [610, 185, 3.5], [685, 122, 2.6],
    [140, 290, 2.5], [218, 345, 3.0], [320, 325, 2.4], [468, 310, 3.2], [585, 355, 2.8],
    [690, 295, 2.5], [398, 232, 4.2], [250, 250, 2.2], [535, 240, 2.4], [85, 200, 2.1]
  ];
  const activeCount = count === 0 ? 1 : Math.max(1, Math.round(starFactor * stars.length));
  const starMarkup = stars
    .map(([x, y, r], i) => {
      const active = i < activeCount;
      return `<circle cx="${x}" cy="${y}" r="${active ? r : 1.4}" fill="${active ? palette.accent : "#7A8CD9"}" opacity="${active ? 0.95 : 0.22}" class="${active ? "anim-twinkle" : ""}" style="animation-delay:${(i * 0.25).toFixed(2)}s" />`;
    })
    .join("");

  const constellationPts = "175,165 295,210 398,232 478,152 610,185 585,355 468,310 320,325 295,210";

  return `
    <svg viewBox="0 0 800 500" role="img" aria-label="Cosmic Galaxy visualization at ${count} of ${target}">
      <defs>
        <radialGradient id="nebulaGrad" cx="50%" cy="48%" r="52%">
          <stop offset="0%" stop-color="#A1B1F7" stop-opacity="${(0.14 + nebulaFactor * 0.48).toFixed(2)}" />
          <stop offset="50%" stop-color="${palette.primary}" stop-opacity="${(0.08 + nebulaFactor * 0.3).toFixed(2)}" />
          <stop offset="100%" stop-color="${palette.background}" stop-opacity="0" />
        </radialGradient>
      </defs>
      <rect width="800" height="500" fill="${palette.background}" />
      <g id="galaxy-nebula-swirl" class="anim-pulse">
        <ellipse cx="400" cy="240" rx="${(160 + nebulaFactor * 170).toFixed(0)}" ry="${(85 + nebulaFactor * 75).toFixed(0)}" transform="rotate(-14 400 240)" fill="url(#nebulaGrad)" />
        <ellipse cx="400" cy="240" rx="${(110 + nebulaFactor * 120).toFixed(0)}" ry="${(55 + nebulaFactor * 55).toFixed(0)}" transform="rotate(18 400 240)" fill="url(#nebulaGrad)" />
      </g>
      <g id="galaxy-constellation-lines" opacity="${(0.1 + constFactor * 0.88).toFixed(2)}">
        <polyline points="${constellationPts}" fill="none" stroke="${palette.accent}" stroke-width="1.8" stroke-dasharray="6 5" />
      </g>
      <g id="galaxy-core-glow" opacity="${(0.18 + coreFactor * 0.82).toFixed(2)}">
        <circle cx="398" cy="232" r="${(24 + coreFactor * 36).toFixed(0)}" fill="${palette.accent}" opacity="0.2" />
        <circle cx="398" cy="232" r="56" fill="none" stroke="${palette.primary}" stroke-opacity="0.4" stroke-width="1.4" />
      </g>
      <g id="galaxy-starfield">${starMarkup}</g>
    </svg>
  `;
}

function renderMandalaScene(mode, count, target) {
  const p = clamp(count / Math.max(1, target), 0, 1);
  const { palette } = mode;
  const centerFactor = getLayerFactor(mode, "mandala-center-point", p);
  const innerFactor = getLayerFactor(mode, "mandala-inner-ring", p);
  const petalFactor = getLayerFactor(mode, "mandala-petal-ring", p);
  const outerFactor = getLayerFactor(mode, "mandala-outer-ring", p);
  const cx = 300;
  const cy = 300;

  const petals = Array.from({ length: 12 }, (_, i) => {
    const deg = i * 30;
    const shown = petalFactor >= (i + 1) / 13;
    return `<ellipse cx="${cx}" cy="${cy - 108}" rx="24" ry="62" transform="rotate(${deg} ${cx} ${cy})" fill="${palette.primary}" fill-opacity="${shown ? 0.2 : 0.05}" stroke="${palette.primary}" stroke-opacity="${shown ? 0.85 : 0.22}" stroke-width="2" />`;
  }).join("");

  const outerPoints = Array.from({ length: 16 }, (_, i) => {
    const rad = (i * 22.5 * Math.PI) / 180;
    const x1 = cx + Math.cos(rad) * 184;
    const y1 = cy + Math.sin(rad) * 184;
    const x2 = cx + Math.cos(rad) * 232;
    const y2 = cy + Math.sin(rad) * 232;
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${palette.accent}" stroke-width="2" opacity="${(0.16 + outerFactor * 0.72).toFixed(2)}" />
            <circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="5" fill="${palette.primary}" opacity="${(0.18 + outerFactor * 0.75).toFixed(2)}" />`;
  }).join("");

  const ringCirc = 2 * Math.PI * 165;
  const ringOffset = ringCirc * (1 - innerFactor);

  return `
    <svg viewBox="0 0 600 600" role="img" aria-label="Luminous Mandala visualization at ${count} of ${target}">
      <rect width="600" height="600" fill="#181629" />
      <g id="mandala-outer-ring" class="anim-pulse">
        <circle cx="${cx}" cy="${cy}" r="245" fill="none" stroke="${palette.primary}" stroke-opacity="${(0.18 + outerFactor * 0.6).toFixed(2)}" stroke-width="2" stroke-dasharray="8 8" />
        ${outerPoints}
      </g>
      <g id="mandala-petal-ring">${petals}</g>
      <g id="mandala-inner-ring">
        <circle cx="${cx}" cy="${cy}" r="165" fill="none" stroke="${palette.accent}" stroke-opacity="0.24" stroke-width="6" />
        <circle cx="${cx}" cy="${cy}" r="165" fill="none" stroke="${palette.accent}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${ringCirc.toFixed(1)}" stroke-dashoffset="${ringOffset.toFixed(1)}" transform="rotate(-90 ${cx} ${cy})" />
      </g>
      <g id="mandala-center-point">
        <rect x="255" y="255" width="90" height="90" rx="8" fill="none" stroke="${palette.primary}" stroke-width="3" opacity="${(0.35 + centerFactor * 0.65).toFixed(2)}" />
        <rect x="255" y="255" width="90" height="90" rx="8" transform="rotate(45 ${cx} ${cy})" fill="none" stroke="${palette.accent}" stroke-width="3" opacity="${(0.35 + centerFactor * 0.65).toFixed(2)}" />
        <circle cx="${cx}" cy="${cy}" r="${(14 + centerFactor * 12).toFixed(1)}" fill="${palette.primary}" opacity="0.92" />
      </g>
    </svg>
  `;
}

function renderLanternScene(mode, count, target) {
  const p = clamp(count / Math.max(1, target), 0, 1);
  const { palette } = mode;
  const rowFactor = getLayerFactor(mode, "lantern-row", p);
  const canopyFactor = getLayerFactor(mode, "lantern-star-canopy", p);

  const lanternXs = [135, 224, 312, 400, 488, 576, 665];
  const litCount = count === 0 ? 0 : Math.max(1, Math.round(rowFactor * lanternXs.length));

  const lanternsMarkup = lanternXs
    .map((x, idx) => {
      const isLit = idx < litCount;
      const y = 175 + Math.abs(idx - 3) * 14;
      return `
        <g opacity="${isLit ? 1 : 0.32}">
          <line x1="${x}" y1="0" x2="${x}" y2="${y - 26}" stroke="#9BA4C2" stroke-width="1.5" />
          ${isLit ? `<circle cx="${x}" cy="${y + 8}" r="42" fill="${palette.primary}" opacity="0.24" class="anim-pulse" />` : ""}
          <path d="M ${x - 14} ${y - 14} L ${x + 14} ${y - 14} L ${x + 19} ${y + 12} L ${x} ${y + 30} L ${x - 19} ${y + 12} Z" fill="${isLit ? palette.primary : "#2C2944"}" stroke="#F5EBDD" stroke-width="1.5" />
          ${isLit ? `<circle cx="${x}" cy="${y + 6}" r="7" fill="#FFF4CF" />` : ""}
        </g>`;
    })
    .join("");

  const canopyStars = Array.from({ length: 18 }, (_, i) => {
    const sx = 48 + (i * 41) % 704;
    const sy = 28 + ((i * 53) % 120);
    return `<circle cx="${sx}" cy="${sy}" r="${i % 3 === 0 ? 2.4 : 1.5}" fill="${palette.accent}" opacity="${(0.22 + canopyFactor * 0.72).toFixed(2)}" class="anim-twinkle" style="animation-delay:${(i * 0.2).toFixed(2)}s" />`;
  }).join("");

  return `
    <svg viewBox="0 0 800 500" role="img" aria-label="Starlight and Lanterns visualization at ${count} of ${target}">
      <rect width="800" height="500" fill="${palette.background}" />
      <g id="lantern-night-sky">
        <path d="M 665 55 A 26 26 0 1 0 688 94 A 20 20 0 1 1 665 55 Z" fill="${palette.primary}" opacity="${(0.45 + p * 0.55).toFixed(2)}" />
      </g>
      <g id="lantern-star-canopy">${canopyStars}</g>
      <g id="lantern-courtyard-base">
        <path d="M 0 500 L 0 325 L 110 325 Q 110 250 180 250 Q 250 250 250 325 L 330 325 Q 330 235 400 235 Q 470 235 470 325 L 550 325 Q 550 250 620 250 Q 690 250 690 325 L 800 325 L 800 500 Z" fill="#121020" />
        <rect x="0" y="415" width="800" height="85" fill="#28233E" opacity="0.65" />
      </g>
      <g id="lantern-row">${lanternsMarkup}</g>
    </svg>
  `;
}

function renderRiverScene(mode, count, target) {
  const p = clamp(count / Math.max(1, target), 0, 1);
  const { palette } = mode;
  const stoneFactor = getLayerFactor(mode, "river-stepping-stones", p);
  const shoreFactor = getLayerFactor(mode, "river-shoreline", p);

  const stones = [
    [130, 315, 28, 12],
    [220, 292, 30, 13],
    [320, 268, 28, 12],
    [420, 248, 30, 13],
    [515, 224, 27, 11],
    [605, 196, 25, 10],
    [688, 168, 24, 10]
  ];
  const visibleStones = count === 0 ? 0 : Math.max(1, Math.round(stoneFactor * stones.length));
  const stonesMarkup = stones
    .map(([x, y, rx, ry], i) => {
      const shown = i < visibleStones;
      return `
        <g opacity="${shown ? 1 : 0.22}">
          <ellipse cx="${x}" cy="${y + 4}" rx="${rx + 8}" ry="${ry + 4}" fill="none" stroke="${palette.primary}" stroke-opacity="0.4" class="${shown ? "anim-ripple" : ""}" />
          <ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${shown ? "#72918F" : "#354F52"}" stroke="#E6F4F2" stroke-opacity="0.4" />
        </g>`;
    })
    .join("");

  return `
    <svg viewBox="0 0 800 400" role="img" aria-label="Calm River visualization at ${count} of ${target}">
      <rect width="800" height="400" fill="#102229" />
      <g id="river-shoreline">
        <path d="M 0 115 Q 240 82 520 112 T 800 95 L 800 0 L 0 0 Z" fill="${palette.accent}" opacity="${(0.22 + shoreFactor * 0.45).toFixed(2)}" />
        <path d="M 590 110 Q 690 70 800 105 L 800 140 L 560 140 Z" fill="${palette.primary}" opacity="${(0.32 + shoreFactor * 0.5).toFixed(2)}" />
      </g>
      <g id="river-water-base">
        <path d="M 0 130 Q 260 118 540 136 T 800 124 L 800 400 L 0 400 Z" fill="${palette.primary}" opacity="0.26" />
        <path d="M 0 190 Q 260 175 540 198 T 800 185 L 800 400 L 0 400 Z" fill="${palette.primary}" opacity="0.32" />
      </g>
      <g id="river-ripple-layer">
        <circle cx="400" cy="255" r="${(36 + (count % 5) * 14).toFixed(0)}" fill="none" stroke="${palette.primary}" stroke-opacity="0.42" stroke-width="2" class="anim-ripple" />
      </g>
      <g id="river-stepping-stones">${stonesMarkup}</g>
    </svg>
  `;
}

export function renderGameSceneSVG(mode, count, target) {
  if (!mode) return "";
  switch (mode.id) {
    case "galaxy":
      return renderGalaxyScene(mode, count, target);
    case "mandala":
      return renderMandalaScene(mode, count, target);
    case "lantern":
      return renderLanternScene(mode, count, target);
    case "river":
      return renderRiverScene(mode, count, target);
    case "garden":
    default:
      return renderGardenScene(mode, count, target);
  }
}

/* Refined, serene nature- & cosmos-inspired non-anthropomorphic SVGs for Asma al-Husna */
export function renderNameMotifSVG(nameItem, size = 64, idSuffix = "") {
  const motifId = nameItem?.visual?.motifId || "radiant-light";
  const archetype = nameItem?.visual?.sceneArchetype || motifId;
  const accent = nameItem?.visual?.accentColor || "#66C2A3";
  const variant = nameItem?.visual?.variant || {};
  const secondary = variant.secondaryColor || "#F0C66E";
  const rayCount = variant.rays || 8;
  const ringCount = variant.rings || 2;
  const rot = variant.rotation ?? ((nameItem?.id || 1) * 15) % 360;
  const uid = `nm-${nameItem?.id || "0"}-${archetype}${idSuffix}`;

  const geoFrame = `
    <rect x="5" y="5" width="90" height="90" rx="22" fill="url(#bg-${uid})" stroke="${accent}" stroke-opacity="0.32" stroke-width="1.2" />
    <g opacity="0.16" stroke="${secondary}" fill="none" stroke-width="0.8" transform="rotate(${rot} 50 50)">
      <rect x="22" y="22" width="56" height="56" rx="8" />
      <rect x="22" y="22" width="56" height="56" rx="8" transform="rotate(45 50 50)" />
    </g>
  `;

  let inner = "";
  switch (archetype) {
    case "mercy-rain":
    case "gentle-rain":
      inner = `
        <path d="M 24 28 Q 50 18 76 28" fill="none" stroke="${secondary}" stroke-opacity="0.55" stroke-width="1.6" stroke-linecap="round" />
        <path d="M 30 24 L 26 39 M 44 20 L 40 36 M 58 22 L 54 38 M 71 26 L 67 41" stroke="${accent}" stroke-width="2" stroke-linecap="round" opacity="0.86" />
        <circle cx="35" cy="46" r="2" fill="${secondary}" opacity="0.9" />
        <circle cx="51" cy="43" r="2.3" fill="${accent}" opacity="0.92" />
        <circle cx="65" cy="48" r="1.8" fill="${secondary}" opacity="0.82" />
        <ellipse cx="50" cy="67" rx="28" ry="8" fill="${accent}" fill-opacity="0.14" stroke="${accent}" stroke-opacity="0.72" stroke-width="1.5" />
        <ellipse cx="50" cy="67" rx="17" ry="4.8" fill="none" stroke="${secondary}" stroke-opacity="0.8" stroke-width="1.4" />
        <ellipse cx="50" cy="67" rx="7" ry="2.2" fill="none" stroke="${accent}" stroke-width="1.6" />
      `;
      break;
    case "sanctuary-dome":
    case "calm-waters":
      inner = `
        <path d="M 22 64 V 48 A 28 28 0 0 1 78 48 V 64" fill="${accent}" fill-opacity="0.14" stroke="${accent}" stroke-width="2" stroke-linejoin="round" />
        <path d="M 32 64 V 50 A 18 18 0 0 1 68 50 V 64" fill="none" stroke="${secondary}" stroke-opacity="0.75" stroke-width="1.4" />
        <circle cx="50" cy="36" r="5.5" fill="${secondary}" fill-opacity="0.85" />
        <path d="M 16 70 Q 33 65 50 70 T 84 70" fill="none" stroke="${accent}" stroke-width="1.9" stroke-linecap="round" />
        <path d="M 24 77 Q 50 73 76 77" fill="none" stroke="${secondary}" stroke-opacity="0.55" stroke-width="1.5" stroke-linecap="round" />
      `;
      break;
    case "sovereign-arch":
      inner = `
        <path d="M 20 76 V 44 Q 20 20 50 18 Q 80 20 80 44 V 76" fill="${accent}" fill-opacity="0.12" stroke="${accent}" stroke-width="2.1" stroke-linecap="round" />
        <path d="M 30 76 V 47 Q 30 28 50 26 Q 70 28 70 47 V 76" fill="none" stroke="${secondary}" stroke-opacity="0.75" stroke-width="1.5" />
        <circle cx="50" cy="46" r="10" fill="url(#orb-${uid})" />
        <polygon points="50,36 53,43 60,46 53,49 50,56 47,49 40,46 47,43" fill="${secondary}" opacity="0.92" />
        <line x1="16" y1="76" x2="84" y2="76" stroke="${accent}" stroke-opacity="0.65" stroke-width="2" stroke-linecap="round" />
      `;
      break;
    case "pure-prism":
      inner = `
        <circle cx="50" cy="50" r="26" fill="url(#orb-${uid})" />
        <polygon points="50,18 76,50 50,82 24,50" fill="${accent}" fill-opacity="0.18" stroke="${accent}" stroke-width="1.9" stroke-linejoin="round" />
        <polygon points="50,28 66,50 50,72 34,50" fill="${secondary}" fill-opacity="0.18" stroke="${secondary}" stroke-width="1.4" stroke-linejoin="round" />
        <circle cx="50" cy="50" r="5" fill="#FFF7DF" opacity="0.95" />
      `;
      break;
    case "creative-spiral":
      inner = `
        <circle cx="50" cy="50" r="24" fill="url(#orb-${uid})" />
        <path d="M 50 50 m 0 -4 a 4 4 0 1 1 -4 4 a 8 8 0 1 1 8 8 a 13 13 0 1 1 -13 -13 a 18 18 0 1 1 18 18" fill="none" stroke="${accent}" stroke-width="1.9" stroke-linecap="round" />
        <circle cx="50" cy="50" r="3.5" fill="${secondary}" />
        <circle cx="71" cy="30" r="2.2" fill="${secondary}" opacity="0.85" />
        <circle cx="29" cy="70" r="2" fill="${accent}" opacity="0.85" />
      `;
      break;
    case "abundant-river":
      inner = `
        <circle cx="68" cy="27" r="7" fill="${secondary}" fill-opacity="0.35" stroke="${secondary}" stroke-opacity="0.7" stroke-width="1.2" />
        <path d="M 14 48 C 32 36, 46 60, 64 46 C 74 39, 80 42, 86 46" fill="none" stroke="${accent}" stroke-width="2.4" stroke-linecap="round" />
        <path d="M 14 60 C 32 48, 46 72, 64 58 C 74 51, 80 54, 86 58" fill="none" stroke="${secondary}" stroke-opacity="0.8" stroke-width="2" stroke-linecap="round" />
        <path d="M 20 71 C 36 63, 52 77, 80 69" fill="none" stroke="${accent}" stroke-opacity="0.5" stroke-width="1.6" stroke-linecap="round" />
      `;
      break;
    case "opening-gate":
    case "open-horizon":
      inner = `
        <circle cx="50" cy="42" r="20" fill="url(#orb-${uid})" />
        <path d="M 26 74 V 46 A 24 24 0 0 1 74 46 V 74" fill="none" stroke="${accent}" stroke-width="2.1" stroke-linecap="round" />
        <path d="M 38 74 V 50 A 12 12 0 0 1 62 50 V 74" fill="${secondary}" fill-opacity="0.16" stroke="${secondary}" stroke-width="1.6" />
        <path d="M 16 74 H 84" stroke="${accent}" stroke-opacity="0.65" stroke-width="2" stroke-linecap="round" />
        <circle cx="50" cy="40" r="4" fill="#FFF7DF" opacity="0.92" />
      `;
      break;
    case "balanced-scale":
    case "balanced-scales":
      inner = `
        <circle cx="50" cy="50" r="24" fill="none" stroke="${secondary}" stroke-opacity="0.38" stroke-width="1.2" stroke-dasharray="3 3" />
        <line x1="50" y1="20" x2="50" y2="76" stroke="${accent}" stroke-width="2.2" stroke-linecap="round" />
        <path d="M 24 38 Q 50 32 76 38" fill="none" stroke="${accent}" stroke-width="2.2" stroke-linecap="round" />
        <circle cx="50" cy="34" r="3.6" fill="${secondary}" />
        <path d="M 24 38 L 16 58 A 10 10 0 0 0 32 58 Z" fill="${accent}" fill-opacity="0.22" stroke="${accent}" stroke-width="1.6" stroke-linejoin="round" />
        <path d="M 76 38 L 68 58 A 10 10 0 0 0 84 58 Z" fill="${secondary}" fill-opacity="0.22" stroke="${secondary}" stroke-width="1.6" stroke-linejoin="round" />
        <line x1="38" y1="76" x2="62" y2="76" stroke="${accent}" stroke-width="2.4" stroke-linecap="round" />
      `;
      break;
    case "watchful-constellation": {
      const pts = Array.from({ length: 6 }, (_, i) => {
        const ang = ((i * 60 + rot) * Math.PI) / 180;
        const r = i % 2 === 0 ? 25 : 15;
        return { x: (50 + Math.cos(ang) * r).toFixed(1), y: (50 + Math.sin(ang) * r).toFixed(1) };
      });
      const poly = pts.map((p) => `${p.x},${p.y}`).join(" ");
      const stars = pts.map((p, i) => `<circle cx="${p.x}" cy="${p.y}" r="${i % 2 === 0 ? "2.6" : "2"}" fill="${i % 2 === 0 ? secondary : accent}" />`).join("");
      inner = `
        <circle cx="50" cy="50" r="24" fill="url(#orb-${uid})" />
        <polygon points="${poly}" fill="none" stroke="${accent}" stroke-opacity="0.55" stroke-width="1.3" />
        ${stars}
        <circle cx="50" cy="50" r="4" fill="#FFF7DF" opacity="0.92" />
      `;
      break;
    }
    case "steadfast-peak":
    case "steadfast-mountain":
      inner = `
        <circle cx="70" cy="27" r="7" fill="${secondary}" fill-opacity="0.32" />
        <polygon points="14,74 42,27 70,74" fill="${accent}" fill-opacity="0.2" stroke="${accent}" stroke-width="2" stroke-linejoin="round" />
        <polygon points="42,27 56,51 42,74" fill="${secondary}" fill-opacity="0.18" />
        <polygon points="40,74 62,36 86,74" fill="${accent}" fill-opacity="0.34" stroke="${accent}" stroke-width="2" stroke-linejoin="round" />
        <line x1="12" y1="74" x2="88" y2="74" stroke="${accent}" stroke-opacity="0.6" stroke-width="2" stroke-linecap="round" />
      `;
      break;
    case "sprouting-seed":
      inner = `
        <circle cx="50" cy="54" r="22" fill="url(#orb-${uid})" />
        <path d="M 50 74 V 38" stroke="${accent}" stroke-width="2.2" stroke-linecap="round" />
        <path d="M 50 56 C 34 56, 28 44, 34 34 C 44 36, 50 44, 50 56 Z" fill="${accent}" fill-opacity="0.28" stroke="${accent}" stroke-width="1.7" />
        <path d="M 50 48 C 66 48, 72 36, 66 26 C 56 28, 50 36, 50 48 Z" fill="${secondary}" fill-opacity="0.28" stroke="${secondary}" stroke-width="1.7" />
        <circle cx="50" cy="30" r="3.2" fill="#FFF7DF" opacity="0.9" />
      `;
      break;
    case "everlasting-orbit":
    case "radiant-light":
    default: {
      const rays = Array.from({ length: rayCount }, (_, idx) => {
        const ang = (((idx * 360) / rayCount + rot) * Math.PI) / 180;
        const x1 = 50 + Math.cos(ang) * 15;
        const y1 = 50 + Math.sin(ang) * 15;
        const x2 = 50 + Math.cos(ang) * 32;
        const y2 = 50 + Math.sin(ang) * 32;
        return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${idx % 2 === 0 ? accent : secondary}" stroke-width="${idx % 2 === 0 ? "2" : "1.3"}" stroke-linecap="round" opacity="${idx % 2 === 0 ? "0.92" : "0.65"}" />`;
      }).join("");
      const rings = Array.from({ length: ringCount }, (_, rIdx) => {
        const rad = 11 + rIdx * 7;
        return `<circle cx="50" cy="50" r="${rad}" fill="none" stroke="${rIdx % 2 === 0 ? accent : secondary}" stroke-opacity="0.45" stroke-width="1.3" />`;
      }).join("");
      inner = `
        <circle cx="50" cy="50" r="24" fill="url(#orb-${uid})" />
        ${rings}
        ${rays}
        <circle cx="50" cy="50" r="4.5" fill="#FFF7DF" opacity="0.95" />
      `;
      break;
    }
  }

  return `
    <svg width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <radialGradient id="bg-${uid}" cx="50%" cy="35%" r="70%">
          <stop offset="0%" stop-color="${accent}" stop-opacity="0.24" />
          <stop offset="100%" stop-color="${accent}" stop-opacity="0.04" />
        </radialGradient>
        <radialGradient id="orb-${uid}" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="${secondary}" stop-opacity="0.4" />
          <stop offset="100%" stop-color="${accent}" stop-opacity="0" />
        </radialGradient>
      </defs>
      ${geoFrame}
      ${inner}
    </svg>
  `;
}

export function renderReflectionVisualSVG(track, count, target) {
  const p = clamp(count / Math.max(1, target || 33), 0, 1);
  const mood = track?.themeMood || "calm-twilight";
  const idSafe = String(track?.id || "x").replace(/[^a-zA-Z0-9_-]/g, "");
  const moodPalette = {
    "warm-dawn": {
      skyTop: "#141024",
      skyMid: "#2A1F3D",
      horizon: "#5A3B52",
      waterTop: "#1C1730",
      waterBot: "#0D0B18",
      primary: "#F0C66E",
      accent: "#F3B08A",
      hill1: "#1D162E",
      hill2: "#151024"
    },
    "soft-gold": {
      skyTop: "#121526",
      skyMid: "#1F2235",
      horizon: "#46382A",
      waterTop: "#171A29",
      waterBot: "#0C0E18",
      primary: "#F2D27A",
      accent: "#9ED6BE",
      hill1: "#1B1B27",
      hill2: "#13141E"
    },
    "gentle-green": {
      skyTop: "#0C1A1D",
      skyMid: "#132B29",
      horizon: "#234942",
      waterTop: "#0F2423",
      waterBot: "#081415",
      primary: "#78D1B2",
      accent: "#D4ECD0",
      hill1: "#112926",
      hill2: "#0B1D1B"
    },
    "calm-twilight": {
      skyTop: "#0B1128",
      skyMid: "#152046",
      horizon: "#2B3A6B",
      waterTop: "#0F1838",
      waterBot: "#080D20",
      primary: "#9CB4F5",
      accent: "#F2CF7E",
      hill1: "#111A3A",
      hill2: "#0B122A"
    }
  }[mood] || {
    skyTop: "#0B1128",
    skyMid: "#152046",
    horizon: "#2B3A6B",
    waterTop: "#0F1838",
    waterBot: "#080D20",
    primary: "#9CB4F5",
    accent: "#F2CF7E",
    hill1: "#111A3A",
    hill2: "#0B122A"
  };

  const haloScale = (1 + p * 0.28).toFixed(2);
  const glowOp = (0.16 + p * 0.28).toFixed(2);
  const shimmerOp = (0.18 + p * 0.42).toFixed(2);

  const stars = [
    [95, 34, 1.4], [162, 58, 1.1], [218, 26, 1.6], [284, 48, 1.0],
    [338, 22, 1.3], [468, 28, 1.5], [526, 52, 1.1], [592, 24, 1.4],
    [648, 46, 1.2], [712, 32, 1.6], [132, 92, 1.0], [676, 86, 1.1],
    [252, 78, 1.2], [556, 82, 1.0]
  ]
    .map(
      ([sx, sy, r], i) =>
        `<circle cx="${sx}" cy="${sy}" r="${r}" fill="${moodPalette.accent}" opacity="${(0.28 + p * 0.55).toFixed(2)}" class="anim-twinkle" style="animation-delay:${(i * 0.35).toFixed(2)}s" />`
    )
    .join("");

  const waterRipples = [0, 1, 2]
    .map((i) => {
      const y = 178 + i * 18;
      const w = 52 + i * 38 + p * 26;
      const op = (0.28 - i * 0.06 + p * 0.16).toFixed(2);
      return `<ellipse cx="400" cy="${y}" rx="${w.toFixed(0)}" ry="${(2.5 + i * 1.2).toFixed(1)}" fill="none" stroke="${moodPalette.accent}" stroke-width="1.2" stroke-opacity="${op}" class="anim-ripple" style="animation-delay:${(i * 0.8).toFixed(2)}s" />`;
    })
    .join("");

  return `
    <svg viewBox="0 0 800 240" role="img" aria-label="Serene reflection scene, ${(p * 100).toFixed(0)} percent complete">
      <defs>
        <linearGradient id="reflSky-${idSafe}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${moodPalette.skyTop}" />
          <stop offset="68%" stop-color="${moodPalette.skyMid}" />
          <stop offset="100%" stop-color="${moodPalette.horizon}" />
        </linearGradient>
        <linearGradient id="reflWater-${idSafe}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${moodPalette.waterTop}" />
          <stop offset="100%" stop-color="${moodPalette.waterBot}" />
        </linearGradient>
        <radialGradient id="reflHalo-${idSafe}" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="${moodPalette.accent}" stop-opacity="${(0.45 + p * 0.35).toFixed(2)}" />
          <stop offset="55%" stop-color="${moodPalette.primary}" stop-opacity="${glowOp}" />
          <stop offset="100%" stop-color="${moodPalette.primary}" stop-opacity="0" />
        </radialGradient>
        <mask id="crescent-${idSafe}">
          <rect width="800" height="240" fill="white" />
          <circle cx="410" cy="76" r="18" fill="black" />
        </mask>
      </defs>

      <!-- Night/Dawn Sky -->
      <rect width="800" height="158" fill="url(#reflSky-${idSafe})" />
      ${stars}

      <!-- Soft Horizon Mist -->
      <ellipse cx="400" cy="154" rx="340" ry="38" fill="${moodPalette.accent}" fill-opacity="${(0.08 + p * 0.14).toFixed(2)}" />

      <!-- Serene Breathing Halo & Crescent -->
      <g transform="translate(400 82) scale(${haloScale}) translate(-400 -82)">
        <circle cx="400" cy="82" r="64" fill="url(#reflHalo-${idSafe})" class="anim-pulse" />
        <circle cx="400" cy="82" r="34" fill="none" stroke="${moodPalette.accent}" stroke-opacity="${(0.18 + p * 0.24).toFixed(2)}" stroke-width="1" />
      </g>
      <circle cx="400" cy="82" r="20" fill="${moodPalette.accent}" opacity="0.92" mask="url(#crescent-${idSafe})" />

      <!-- Distant Hills -->
      <path d="M 0 158 Q 130 124 270 146 T 540 140 T 800 150 L 800 160 L 0 160 Z" fill="${moodPalette.hill1}" opacity="0.85" />
      <path d="M 0 158 Q 190 136 370 150 T 680 144 T 800 154 L 800 160 L 0 160 Z" fill="${moodPalette.hill2}" />

      <!-- Tranquil Water & Moon Reflection -->
      <rect y="156" width="800" height="84" fill="url(#reflWater-${idSafe})" />
      <line x1="0" y1="156" x2="800" y2="156" stroke="${moodPalette.primary}" stroke-opacity="0.22" stroke-width="1" />
      <ellipse cx="400" cy="196" rx="${(24 + p * 16).toFixed(0)}" ry="34" fill="${moodPalette.accent}" fill-opacity="${shimmerOp}" />
      ${waterRipples}
    </svg>
  `;
}
