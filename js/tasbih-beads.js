function buildFacetPoints(cx, cy, rx, ry) {
  const pts = [];
  for (let i = 0; i < 8; i++) {
    const angle = (Math.PI / 4) * i + Math.PI / 8;
    pts.push(`${(cx + Math.cos(angle) * rx).toFixed(1)},${(cy + Math.sin(angle) * ry).toFixed(1)}`);
  }
  return pts.join(" ");
}

function renderSingleBead(cx, cy, r, shape, gradId, isImam, isActive, isMilestone) {
  const rx = shape === "olive" ? r * 1.24 : r;
  const ry = shape === "olive" ? r * 0.86 : r;
  const haloColor = isMilestone || isImam ? "#F0C66E" : "var(--primary, #66C2A3)";
  const halo = isActive
    ? `<circle class="bead-active-halo" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(r + 7).toFixed(1)}" fill="none" stroke="${haloColor}" stroke-opacity="${isMilestone ? "0.75" : "0.48"}" stroke-width="${isMilestone ? "2.6" : "2"}" />`
    : "";

  if (shape === "faceted") {
    return `${halo}
      <polygon points="${buildFacetPoints(cx, cy, rx, ry)}" fill="url(#${gradId})" stroke="rgba(255,255,255,0.32)" stroke-width="1" />
      <polygon points="${buildFacetPoints(cx - rx * 0.16, cy - ry * 0.16, rx * 0.42, ry * 0.42)}" fill="rgba(255,255,255,0.22)" />`;
  }

  return `${halo}
    <ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="url(#${gradId})" stroke="rgba(255,255,255,0.14)" stroke-width="0.7" />
    <ellipse cx="${(cx - rx * 0.28).toFixed(1)}" cy="${(cy - ry * 0.28).toFixed(1)}" rx="${(rx * 0.24).toFixed(1)}" ry="${(ry * 0.16).toFixed(1)}" fill="rgba(255,255,255,0.45)" />`;
}

export function renderBeadRailSVG(beadStyle, count, target) {
  const style = beadStyle || {
    id: "olive-wood",
    beadShape: "olive",
    dividerEvery: 33,
    colors: { base: "#8A6A3B", highlight: "#C9A46A", shadow: "#5A4424", imamBead: "#3E2E18" }
  };

  const c = style.colors;
  const dividerEvery = style.dividerEvery || 33;
  const slots = 13;
  const centerIndex = 6;
  const beadsMarkup = [];
  const isAtMilestone = count > 0 && (count % 33 === 0 || count === 100 || (target > 0 && count === target));
  const width = 460;
  const startY = 16;
  const ctrlY = 52;

  for (let i = 0; i < slots; i++) {
    const offset = i - centerIndex;
    const beadNum = count + offset;
    if (beadNum < 0) continue;

    const t = i / (slots - 1);
    const cx = 18 + t * 424;
    const u = cx / width;
    const cy = (1 - u) * (1 - u) * startY + 2 * (1 - u) * u * ctrlY + u * u * startY;
    const scale = 1 - Math.abs(offset) * 0.056;
    const isImam = beadNum > 0 && beadNum % dividerEvery === 0;
    const isTarget = target > 0 && beadNum === target;
    const radius = (isImam || isTarget ? 13.8 : 11.8) * scale;
    const opacity = beadNum > count ? 0.34 : Math.max(0.55, 1 - Math.abs(offset) * 0.068);
    const isActive = offset === 0;

    beadsMarkup.push(
      `<g opacity="${opacity.toFixed(2)}">
        ${renderSingleBead(cx, cy, radius, style.beadShape, isImam || isTarget ? "imamGrad" : "beadGrad", isImam || isTarget, isActive, isActive && isAtMilestone)}
      </g>`
    );
  }

  return `
    <svg class="bead-rail-svg" viewBox="0 0 460 56" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Tasbih bead strand at count ${count}">
      <defs>
        <radialGradient id="beadGrad" cx="35%" cy="30%" r="72%">
          <stop offset="0%" stop-color="${c.highlight}" />
          <stop offset="55%" stop-color="${c.base}" />
          <stop offset="100%" stop-color="${c.shadow}" />
        </radialGradient>
        <radialGradient id="imamGrad" cx="35%" cy="30%" r="72%">
          <stop offset="0%" stop-color="#F6DE9C" />
          <stop offset="50%" stop-color="${c.imamBead}" />
          <stop offset="100%" stop-color="${c.shadow}" />
        </radialGradient>
      </defs>
      <path d="M 4 16 Q 230 52 456 16" fill="none" stroke="${c.highlight}" stroke-opacity="0.32" stroke-width="2.6" stroke-linecap="round" />
      <g class="bead-track-slider" data-bead-slider="true">
        ${beadsMarkup.join("")}
      </g>
      <circle cx="230" cy="54" r="2.6" fill="${isAtMilestone ? "#F0C66E" : c.highlight}" opacity="${isAtMilestone ? "0.95" : "0.62"}" />
    </svg>
  `;
}

export function animateBeadStep(railEl, direction = 1, reduceMotion = false) {
  if (!railEl || reduceMotion) return;
  const slider = railEl.querySelector("[data-bead-slider]");
  if (!slider || typeof slider.animate !== "function") return;
  const shift = direction >= 0 ? 35 : -35;
  try {
    slider.animate(
      [
        { transform: `translateX(${shift}px)` },
        { transform: "translateX(0px)" }
      ],
      {
        duration: 240,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "none"
      }
    );
  } catch {
    // Ignore environments without Web Animations API
  }
}

export function renderBeadSwatchSVG(beadStyle) {
  const c = beadStyle.colors;
  return `
    <svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true">
      <defs>
        <radialGradient id="sw-${beadStyle.id}" cx="35%" cy="30%" r="72%">
          <stop offset="0%" stop-color="${c.highlight}" />
          <stop offset="58%" stop-color="${c.base}" />
          <stop offset="100%" stop-color="${c.shadow}" />
        </radialGradient>
      </defs>
      ${renderSingleBead(18, 18, 12, beadStyle.beadShape, `sw-${beadStyle.id}`, false, false, false)}
    </svg>
  `;
}
