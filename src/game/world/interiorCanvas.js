// Graphics Module 9 — procedural canvas textures for the venue interiors.
// Every generator is cached and returns null when no 2D canvas exists (Node /
// headless tests), so callers must tolerate the texture being absent.
import { CanvasTexture, LinearFilter, SRGBColorSpace } from 'three';

const cache = new Map();
const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "'Trebuchet MS', 'Segoe UI', Arial, sans-serif";
const BLOCK = "Impact, 'Arial Black', 'Segoe UI', sans-serif";
const MONO = "'Courier New', Consolas, monospace";

function rr(ctx, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function tex(key, width, height, draw) {
  if (cache.has(key)) return cache.get(key);
  if (typeof document === 'undefined') {
    cache.set(key, null);
    return null;
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    cache.set(key, null);
    return null;
  }
  draw(ctx, width, height);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  cache.set(key, texture);
  return texture;
}

function spacedText(ctx, text, x, y, spacing) {
  const chars = [...text];
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const total = widths.reduce((sum, w) => sum + w, 0) + spacing * Math.max(0, chars.length - 1);
  let cursor = x - total / 2;
  ctx.textAlign = 'left';
  chars.forEach((ch, index) => {
    ctx.fillText(ch, cursor, y);
    cursor += widths[index] + spacing;
  });
}

function drawSunburst(ctx, cx, cy, radius, spokes, color, lineWidth) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  for (let i = 0; i < spokes; i += 1) {
    const angle = Math.PI + (Math.PI * i) / (spokes - 1);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.58, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawSkyline(ctx, w, h, baseY, mode, seed, palette) {
  let state = (seed * 9301 + 49297) % 233280;
  const rand = () => {
    state = (state * 9301 + 49297) % 233280;
    return state / 233280;
  };
  let x = -10;
  while (x < w + 10) {
    const bw = 26 + rand() * 46;
    const bh = 26 + rand() * h * 0.36;
    ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
    ctx.fillRect(x, baseY - bh, bw, bh + 4);
    // Art Deco stepped crown on some towers.
    if (rand() > 0.55) {
      ctx.fillRect(x + bw * 0.28, baseY - bh - 9, bw * 0.44, 9);
      ctx.fillRect(x + bw * 0.42, baseY - bh - 17, bw * 0.16, 9);
    }
    // Windows.
    const cols = Math.max(2, Math.floor(bw / 9));
    const rows = Math.max(2, Math.floor(bh / 11));
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const lit = mode === 'night' ? rand() > 0.36 : rand() > 0.82;
        ctx.fillStyle = lit
          ? 'rgba(255, 222, 150, 0.92)'
          : mode === 'night'
            ? 'rgba(18, 24, 52, 0.55)'
            : 'rgba(120, 170, 200, 0.35)';
        ctx.fillRect(x + 4 + c * (bw - 8) / cols, baseY - bh + 5 + r * 11, Math.max(2, (bw - 8) / cols - 2), 5);
      }
    }
    x += bw + 2 + rand() * 8;
  }
}

export function marqueeTexture(venue) {
  const m = venue.marquee;
  return tex(`marquee:${venue.id}`, 1024, 256, (ctx, w, h) => {
    ctx.fillStyle = m.bg;
    ctx.fillRect(0, 0, w, h);
    const title = venue.shortName.toUpperCase();
    const sub = venue.category.toUpperCase();

    if (m.style === 'neon' || m.style === 'arcade') {
      ctx.strokeStyle = m.fg;
      ctx.lineWidth = 8;
      ctx.shadowColor = m.fg;
      ctx.shadowBlur = 22;
      rr(ctx, 16, 16, w - 32, h - 32, 18);
      ctx.stroke();
      // Horizon grid.
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = m.accent;
      ctx.lineWidth = 2;
      for (let i = 0; i <= 14; i += 1) {
        const y = h * 0.66 + Math.pow(i / 14, 1.8) * h * 0.34;
        ctx.beginPath();
        ctx.moveTo(20, y);
        ctx.lineTo(w - 20, y);
        ctx.stroke();
      }
      for (let i = -8; i <= 8; i += 1) {
        ctx.beginPath();
        ctx.moveTo(w / 2 + i * 30, h * 0.66);
        ctx.lineTo(w / 2 + i * 110, h - 16);
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = m.fg;
      ctx.shadowColor = m.fg;
      ctx.shadowBlur = 28;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = m.style === 'arcade' ? `900 92px ${BLOCK}` : `800 84px ${SANS}`;
      spacedText(ctx, title, w / 2, h * 0.44, m.style === 'arcade' ? 6 : 12);
      ctx.shadowColor = m.accent;
      ctx.fillStyle = m.accent;
      ctx.font = `700 30px ${SANS}`;
      spacedText(ctx, `— ${sub} —`, w / 2, h * 0.79, 9);
      ctx.shadowBlur = 0;
      return;
    }

    if (m.style === 'deco') {
      ctx.strokeStyle = m.accent;
      ctx.lineWidth = 6;
      ctx.strokeRect(14, 14, w - 28, h - 28);
      ctx.lineWidth = 2;
      ctx.strokeRect(28, 28, w - 56, h - 56);
      ctx.fillStyle = m.accent;
      ctx.fillRect(0, h / 2 - 2, w, 4);
      ctx.globalAlpha = 0.16;
      drawSunburst(ctx, w / 2, h * 0.5, 240, 15, m.accent, 5);
      ctx.globalAlpha = 1;
      ctx.fillStyle = m.bg;
      ctx.fillRect(120, h * 0.5 - 62, w - 240, 124);
      ctx.fillStyle = m.fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 72px ${SERIF}`;
      spacedText(ctx, title, w / 2, h * 0.5 - 6, 10);
      ctx.fillStyle = m.accent;
      ctx.font = `700 26px ${SERIF}`;
      spacedText(ctx, sub, w / 2, h * 0.5 + 46, 14);
      return;
    }

    if (m.style === 'boutique') {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, m.bg);
      g.addColorStop(0.5, '#fff6ee');
      g.addColorStop(1, m.bg);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = m.accent;
      ctx.lineWidth = 5;
      ctx.strokeRect(18, 18, w - 36, h - 36);
      ctx.fillStyle = m.fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `italic 700 88px ${SERIF}`;
      ctx.fillText(venue.shortName, w / 2, h * 0.44);
      ctx.fillStyle = m.accent;
      ctx.font = `700 28px ${SERIF}`;
      spacedText(ctx, `· ${sub} ·`, w / 2, h * 0.8, 16);
      return;
    }

    if (m.style === 'diner') {
      ctx.fillStyle = m.accent;
      ctx.fillRect(0, 0, w, 26);
      ctx.fillRect(0, h - 26, w, 26);
      ctx.fillStyle = m.fg;
      ctx.fillRect(0, 26, w, 8);
      ctx.fillRect(0, h - 34, w, 8);
      ctx.strokeStyle = m.fg;
      ctx.lineWidth = 6;
      ctx.shadowColor = m.accent;
      ctx.shadowBlur = 16;
      rr(ctx, 40, 52, w - 80, h - 104, 26);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = m.fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `italic 800 86px ${SERIF}`;
      ctx.fillText(venue.shortName.toUpperCase(), w / 2, h * 0.52);
      return;
    }

    // garage / industrial
    ctx.fillStyle = m.fg;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, 42);
    ctx.rect(0, h - 42, w, 42);
    ctx.clip();
    for (let i = -2; i < 32; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * 44, 42);
      ctx.lineTo(i * 44 + 22, 0);
      ctx.lineTo(i * 44 + 42, 0);
      ctx.lineTo(i * 44 + 20, 42);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(i * 44, h);
      ctx.lineTo(i * 44 + 22, h - 42);
      ctx.lineTo(i * 44 + 42, h - 42);
      ctx.lineTo(i * 44 + 20, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = m.fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 74px ${BLOCK}`;
    spacedText(ctx, title, w / 2, h * 0.5, 6);
    ctx.fillStyle = m.accent;
    ctx.fillRect(w / 2 - 250, h * 0.76, 500, 5);
  });
}

export function backdropTexture(venue, mode, variant = 0) {
  return tex(`backdrop:${venue.id}:${mode}:${variant}`, 512, 256, (ctx, w, h) => {
    const horizon = h * 0.64;
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    if (mode === 'night') {
      gradient.addColorStop(0, '#060b26');
      gradient.addColorStop(0.45, '#1a1d5c');
      gradient.addColorStop(0.64, '#4b2a72');
      gradient.addColorStop(0.66, '#14285a');
      gradient.addColorStop(1, '#081228');
    } else {
      gradient.addColorStop(0, '#3d8fd6');
      gradient.addColorStop(0.4, '#8fc8ea');
      gradient.addColorStop(0.6, '#ffd8b0');
      gradient.addColorStop(0.645, '#f7b98a');
      gradient.addColorStop(0.66, '#2f8fb3');
      gradient.addColorStop(1, '#1a628c');
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    if (mode === 'night') {
      // Moon.
      ctx.fillStyle = 'rgba(244, 240, 214, 0.95)';
      ctx.beginPath();
      ctx.arc(w * 0.78 - variant * 30, h * 0.2, 22, 0, Math.PI * 2);
      ctx.fill();
      // Stars.
      let seed = 7 + variant * 13 + venue.id.length;
      for (let i = 0; i < 46; i += 1) {
        seed = (seed * 9301 + 49297) % 233280;
        const sx = (seed / 233280) * w;
        seed = (seed * 9301 + 49297) % 233280;
        const sy = (seed / 233280) * horizon * 0.7;
        ctx.fillStyle = `rgba(255,255,255,${0.35 + (i % 5) * 0.1})`;
        ctx.fillRect(sx, sy, 2, 2);
      }
    } else {
      // Sun and clouds.
      const sunX = w * 0.22 + variant * 34;
      const sunY = h * 0.28;
      const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 78);
      glow.addColorStop(0, 'rgba(255, 248, 214, 1)');
      glow.addColorStop(0.35, 'rgba(255, 220, 150, 0.75)');
      glow.addColorStop(1, 'rgba(255, 200, 140, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(sunX - 90, sunY - 90, 180, 180);
      ctx.fillStyle = 'rgba(255, 252, 236, 0.95)';
      ctx.beginPath();
      ctx.arc(sunX, sunY, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      for (let i = 0; i < 5; i += 1) {
        const cx = 60 + i * 104 + variant * 22;
        const cy = 34 + (i % 3) * 20;
        rr(ctx, cx, cy, 70, 16, 8);
        ctx.fill();
        rr(ctx, cx + 16, cy - 9, 40, 16, 8);
        ctx.fill();
      }
    }

    const dayPalette = ['#f6d7c4', '#f3c3b4', '#d9efe9', '#f9e6c8', '#c9dfe8', '#f1b8b0'];
    const nightPalette = ['#141c44', '#1c2452', '#241c48', '#12203e', '#2a1a3c'];
    drawSkyline(ctx, w, h * 0.3, horizon, mode, 31 + variant * 17, mode === 'night' ? nightPalette : dayPalette);

    // Ocean with shimmering reflections.
    let seed2 = 3 + variant * 7;
    for (let i = 0; i < 30; i += 1) {
      seed2 = (seed2 * 9301 + 49297) % 233280;
      const x = (seed2 / 233280) * w;
      seed2 = (seed2 * 9301 + 49297) % 233280;
      const y = horizon + 8 + (seed2 / 233280) * (h - horizon - 12);
      ctx.fillStyle =
        mode === 'night'
          ? `rgba(255, 205, 130, ${0.08 + (i % 4) * 0.04})`
          : `rgba(255, 245, 225, ${0.2 + (i % 4) * 0.06})`;
      ctx.fillRect(x, y, 24 + (i % 5) * 10, 2);
    }
  });
}

export function signTexture(key, text, { bg = '#14131c', fg = '#ffe6b0', glow = null, border = null, font = SANS, sub = '' } = {}) {
  return tex(`sign:${key}`, 512, 128, (ctx, w, h) => {
    ctx.fillStyle = bg;
    rr(ctx, 2, 2, w - 4, h - 4, 16);
    ctx.fill();
    ctx.strokeStyle = border ?? glow ?? fg;
    ctx.lineWidth = 5;
    if (glow) {
      ctx.shadowColor = glow;
      ctx.shadowBlur = 16;
    }
    rr(ctx, 10, 10, w - 20, h - 20, 12);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Auto-fit long titles / subtitles inside the 512 px plaque.
    let size = sub ? 46 : 56;
    ctx.font = `700 ${size}px ${font}`;
    while (size > 20 && ctx.measureText(text).width > w - 54) {
      size -= 2;
      ctx.font = `700 ${size}px ${font}`;
    }
    ctx.fillText(text, w / 2, sub ? h * 0.42 : h * 0.52);
    if (sub) {
      ctx.fillStyle = glow ?? border ?? fg;
      let subSize = 22;
      ctx.font = `600 ${subSize}px ${SANS}`;
      while (subSize > 11 && ctx.measureText(sub).width > w - 58) {
        subSize -= 1;
        ctx.font = `600 ${subSize}px ${SANS}`;
      }
      ctx.fillText(sub, w / 2, h * 0.74);
    }
  });
}

export function nameplateTexture(name, role, accent = '#e8b56a') {
  return tex(`nameplate:${name}:${role}:${accent}`, 512, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(12, 14, 22, 0.82)';
    rr(ctx, 8, 12, w - 16, h - 24, 22);
    ctx.fill();
    ctx.fillStyle = accent;
    rr(ctx, 8, 12, 12, h - 24, 6);
    ctx.fill();
    ctx.fillStyle = '#fff6e6';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `700 40px ${SANS}`;
    ctx.fillText(name, 34, h * 0.42);
    ctx.fillStyle = accent;
    ctx.font = `600 24px ${SANS}`;
    ctx.fillText(role, 34, h * 0.72);
  });
}

export function posterTexture(season, kind) {
  return tex(`poster:${season}:${kind}`, 320, 448, (ctx, w, h) => {
    const moods = {
      hotel: ['#f1e2c8', '#7a263c', '#c9a15a', '#1d3b4a'],
      club: ['#100b22', '#ff43b6', '#2ee6ff', '#7b3dff'],
      boutique: ['#fbe9e2', '#c76d8a', '#d8b87c', '#6a2a44'],
      diner: ['#fff1e0', '#d1344a', '#25b8b0', '#f2b233'],
      garage: ['#222c2f', '#f2b233', '#e9eef0', '#3d6d7a'],
      arcade: ['#151038', '#34e7ff', '#ff4fb0', '#ffe066'],
    };
    const [bg, a, b, c] = moods[season] ?? moods.hotel;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = b;
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, w - 24, h - 24);

    if (season === 'hotel') {
      // Grand hotel / ocean-liner travel poster.
      ctx.fillStyle = a;
      ctx.fillRect(30, h * 0.52, w - 60, h * 0.34);
      ctx.fillStyle = b;
      ctx.beginPath();
      ctx.arc(w / 2, h * 0.5, 96, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = bg;
      for (let i = 0; i < 5; i += 1) ctx.fillRect(w / 2 - 78 + i * 34, h * 0.52 - 60, 12, 60);
      ctx.fillStyle = c;
      ctx.fillRect(30, h * 0.86, w - 60, 14);
      drawSunburst(ctx, w / 2, h * 0.52, 110, 9, b, 3);
    } else if (season === 'club') {
      ctx.strokeStyle = a;
      ctx.lineWidth = 6;
      for (let i = 0; i < 9; i += 1) {
        ctx.beginPath();
        ctx.arc(w / 2, h * 0.45, 24 + i * 17, 0.3, 2.5);
        ctx.stroke();
      }
      ctx.fillStyle = b;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.45, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = a;
      ctx.beginPath();
      ctx.moveTo(w / 2, h * 0.2);
      ctx.lineTo(w * 0.78, h * 0.68);
      ctx.lineTo(w * 0.22, h * 0.68);
      ctx.closePath();
      ctx.globalAlpha = 0.6;
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (season === 'boutique') {
      // Stylised dress form silhouettes.
      for (let i = 0; i < 3; i += 1) {
        const cx = 84 + i * 76;
        ctx.fillStyle = i === 1 ? a : b;
        ctx.beginPath();
        ctx.arc(cx, h * 0.24, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(cx - 18, h * 0.29);
        ctx.lineTo(cx + 18, h * 0.29);
        ctx.lineTo(cx + 34, h * 0.62);
        ctx.lineTo(cx - 34, h * 0.62);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(cx - 22, h * 0.62, 44, 12);
      }
    } else if (season === 'diner') {
      // Flamingo silhouette with neon glow.
      ctx.save();
      ctx.shadowColor = a;
      ctx.shadowBlur = 22;
      ctx.fillStyle = a;
      ctx.beginPath();
      ctx.ellipse(w / 2, h * 0.46, 76, 42, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(w / 2 + 48, h * 0.4);
      ctx.quadraticCurveTo(w / 2 + 78, h * 0.16, w / 2 + 44, h * 0.18);
      ctx.quadraticCurveTo(w / 2 + 70, h * 0.28, w / 2 + 32, h * 0.42);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(w / 2 + 42, h * 0.19, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = b;
      ctx.beginPath();
      ctx.moveTo(w / 2 + 54, h * 0.19);
      ctx.lineTo(w / 2 + 86, h * 0.24);
      ctx.lineTo(w / 2 + 56, h * 0.25);
      ctx.fill();
      ctx.restore();
    } else if (season === 'garage') {
      // Blueprint schematic of a V8 piston and wrench lines.
      ctx.strokeStyle = a;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(w / 2, h * 0.44, 62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(w / 2, h * 0.44, 26, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i += 1) {
        const angle = (Math.PI * 2 * i) / 8;
        ctx.beginPath();
        ctx.moveTo(w / 2 + Math.cos(angle) * 62, h * 0.44 + Math.sin(angle) * 62);
        ctx.lineTo(w / 2 + Math.cos(angle) * 82, h * 0.44 + Math.sin(angle) * 82);
        ctx.stroke();
      }
      ctx.strokeStyle = c;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(48, 60, w - 96, h - 120);
      ctx.setLineDash([]);
    } else {
      // Pixel invader / drift car blocks.
      for (let r = 0; r < 6; r += 1) {
        for (let col = 0; col < 7; col += 1) {
          if ((r * 7 + col * 3 + season.length) % 4 === 0) continue;
          ctx.fillStyle = (r + col) % 2 ? a : b;
          ctx.fillRect(72 + col * 26, 110 + r * 26, 22, 22);
        }
      }
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(60, 330);
      ctx.lineTo(w - 60, 330);
      ctx.lineTo(w - 100, 300);
      ctx.lineTo(100, 300);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = c;
    ctx.fillRect(36, h - 62, w - 72, 4);
    ctx.fillStyle = b;
    ctx.font = `700 26px ${SERIF}`;
    ctx.textAlign = 'center';
    ctx.fillText(
      ['OCEAN DRIVE', 'AFTER DARK', 'AVALON TIDE', 'OPEN LATE', 'MOTOR WORKS', 'HIGH SCORE'][['hotel', 'club', 'boutique', 'diner', 'garage', 'arcade'].indexOf(season)] ?? 'VICE COAST',
      w / 2,
      h - 30,
    );
    void kind;
  });
}

export function screenTexture(key, mode, colors = ['#0b1026', '#2ee6ff', '#ff43b6']) {
  return tex(`screen:${key}:${mode}`, 256, 192, (ctx, w, h) => {
    ctx.fillStyle = colors[0];
    ctx.fillRect(0, 0, w, h);
    if (mode === 'arcade') {
      // Neon road into the horizon.
      ctx.strokeStyle = colors[1];
      ctx.lineWidth = 3;
      for (let i = 0; i < 10; i += 1) {
        const y = 84 + Math.pow(i / 10, 1.6) * 108;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      for (let i = -6; i <= 6; i += 1) {
        ctx.beginPath();
        ctx.moveTo(w / 2 + i * 8, 84);
        ctx.lineTo(w / 2 + i * 54, h);
        ctx.stroke();
      }
      ctx.fillStyle = colors[2];
      ctx.beginPath();
      ctx.arc(w * 0.7, 46, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = colors[1];
      ctx.fillRect(112, 142, 32, 22);
      ctx.fillRect(100, 164, 56, 10);
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 16px ${MONO}`;
      ctx.fillText('SCORE 04820', 12, 22);
      ctx.font = `700 16px ${MONO}`;
      ctx.fillText('CREDIT 01', 156, 22);
    } else if (mode === 'pinball') {
      ctx.fillStyle = colors[2];
      for (let i = 0; i < 5; i += 1) {
        ctx.beginPath();
        ctx.arc(52 + i * 38, 50 + (i % 2) * 26, 10, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = colors[1];
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(70, 120, 26, -0.4, 2.2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(186, 120, 26, 0.9, 3.5);
      ctx.stroke();
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.arc(128, 150, 8, 0, Math.PI * 2);
      ctx.fill();
    } else if (mode === 'hazard') {
      ctx.fillStyle = '#f2b233';
      for (let i = -2; i < 12; i += 1) {
        ctx.beginPath();
        ctx.moveTo(i * 36, 0);
        ctx.lineTo(i * 36 + 18, 0);
        ctx.lineTo(i * 36 - 46, h);
        ctx.lineTo(i * 36 - 64, h);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#1c2326';
      ctx.fillRect(0, 76, w, 40);
      ctx.fillStyle = '#f2b233';
      ctx.font = `700 24px ${MONO}`;
      ctx.textAlign = 'center';
      ctx.fillText('BAY LIMIT 5 MPH', w / 2, 104);
    } else {
      // Generic diagnostic terminal / gauge screen.
      ctx.strokeStyle = colors[1];
      ctx.lineWidth = 3;
      ctx.strokeRect(12, 12, w - 24, h - 24);
      ctx.beginPath();
      for (let i = 0; i <= 40; i += 1) {
        const x = 24 + (i / 40) * (w - 48);
        const y = 120 - Math.sin(i * 0.55) * 32 * Math.exp(-i * 0.02) - (i > 12 ? 14 : 0);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.fillStyle = colors[2];
      ctx.font = `700 18px ${MONO}`;
      ctx.fillText('OK  12.6V  38 PSI', 24, 152);
      ctx.fillStyle = colors[1];
      ctx.fillRect(24, 28, 84, 10);
      ctx.fillRect(24, 44, 52, 8);
    }
  });
}

export function patternTexture(key, kind, palette) {
  const colors = palette ?? ['#1d2a44', '#e8c987', '#7a263c', '#f4ead8'];
  return tex(`pattern:${key}:${kind}`, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = colors[0];
    ctx.fillRect(0, 0, w, h);
    if (kind === 'deco-carpet') {
      ctx.strokeStyle = colors[1];
      ctx.lineWidth = 3;
      for (let i = 0; i < 4; i += 1) {
        const o = i * 32;
        ctx.strokeRect(o, o, w - o * 2, h - o * 2);
      }
      drawSunburst(ctx, w / 2, h / 2, 86, 11, colors[1], 3);
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate(Math.PI);
      drawSunburst(ctx, 0, 0, 86, 11, colors[2], 3);
      ctx.restore();
    } else if (kind === 'checker') {
      const n = 8;
      const s = w / n;
      for (let r = 0; r < n; r += 1) {
        for (let c = 0; c < n; c += 1) {
          ctx.fillStyle = (r + c) % 2 ? colors[1] : colors[2];
          ctx.fillRect(c * s, r * s, s, s);
        }
      }
      ctx.strokeStyle = colors[3];
      ctx.lineWidth = 2;
      for (let i = 0; i <= n; i += 1) {
        ctx.beginPath();
        ctx.moveTo(i * s, 0);
        ctx.lineTo(i * s, h);
        ctx.moveTo(0, i * s);
        ctx.lineTo(w, i * s);
        ctx.stroke();
      }
    } else if (kind === 'hazard') {
      ctx.fillStyle = colors[1];
      for (let i = -4; i < 14; i += 1) {
        ctx.beginPath();
        ctx.moveTo(i * 32, 0);
        ctx.lineTo(i * 32 + 16, 0);
        ctx.lineTo(i * 32 + 16 - 256, 256);
        ctx.lineTo(i * 32 - 256, 256);
        ctx.closePath();
        ctx.fill();
      }
    } else if (kind === 'neon-floor') {
      ctx.strokeStyle = colors[1];
      ctx.lineWidth = 4;
      ctx.shadowColor = colors[1];
      ctx.shadowBlur = 14;
      for (let i = 0; i <= 4; i += 1) {
        ctx.beginPath();
        ctx.moveTo((i * w) / 4, 0);
        ctx.lineTo((i * w) / 4, h);
        ctx.moveTo(0, (i * h) / 4);
        ctx.lineTo(w, (i * h) / 4);
        ctx.stroke();
      }
      ctx.shadowColor = colors[2];
      ctx.strokeStyle = colors[2];
      ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.shadowBlur = 0;
    } else if (kind === 'terrazzo') {
      let seed = 11;
      const rand = () => {
        seed = (seed * 9301 + 49297) % 233280;
        return seed / 233280;
      };
      for (let i = 0; i < 150; i += 1) {
        const x = rand() * w;
        const y = rand() * h;
        const size = 3 + rand() * 9;
        ctx.fillStyle = colors[1 + Math.floor(rand() * (colors.length - 1))];
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + size, y + rand() * size);
        ctx.lineTo(x + size * 0.4, y + size);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = colors[1];
      ctx.lineWidth = 4;
      ctx.strokeRect(0, 0, w, h);
    } else if (kind === 'stage-wood') {
      ctx.fillStyle = colors[1];
      for (let i = 0; i < 8; i += 1) {
        ctx.fillRect(0, i * 32, w, 2);
        ctx.fillRect((i % 2) * 128, i * 32, 2, 32);
      }
    } else if (kind === 'runner') {
      ctx.fillStyle = colors[2];
      ctx.fillRect(24, 0, w - 48, h);
      ctx.strokeStyle = colors[1];
      ctx.lineWidth = 6;
      ctx.strokeRect(24, 0, w - 48, h);
      ctx.lineWidth = 2;
      ctx.strokeRect(40, 0, w - 80, h);
    }
  });
}

export function clearInteriorTextureCache() {
  for (const texture of cache.values()) texture?.dispose?.();
  cache.clear();
}

export function interiorTextureCacheSize() {
  return cache.size;
}
