window.Editor3D = window.Editor3D || {};

(() => {
  "use strict";

  const CATALOG = {
    exhibidor_cel: {
      label: "Panel fundas y cables",
      base: [1.10, 1.80, 0.25],
      color: "#1e293b",
      elev: 0.20,
      parts(w, h, d, col) {
        const list = [
          { p: [0, h * 0.5, -d * 0.25], s: [w, h, d * 0.35], c: col },
          { p: [0, h * 0.94, 0], s: [w * 1.02, 0.12, d * 0.65], c: "#1d4ed8" }
        ];
        const rows = [0.22, 0.52, 0.82, 1.12, 1.42];
        const palette = ["#2563eb", "#0ea5e9", "#f59e0b", "#ef4444", "#10b981", "#6366f1"];
        rows.forEach((ry, rIdx) => {
          if (ry > h * 0.85) return;
          list.push({ p: [0, ry, 0.04], s: [w * 0.92, 0.025, d * 0.45], c: "#94a3b8" });
          for (let c = 0; c < 4; c++) {
            const px = -w * 0.33 + c * (w * 0.22);
            list.push({
              p: [px, ry + 0.09, 0.08],
              s: [w * 0.14, 0.15, 0.04],
              c: palette[(rIdx + c) % palette.length]
            });
          }
        });
        return list;
      }
    },
    vitrina_cel: {
      label: "Vitrina mostrador cel.",
      base: [1.00, 1.05, 0.55],
      color: "#2563eb",
      elev: 0,
      parts(w, h, d, col) {
        const baseH = h * 0.34;
        const glassH = h * 0.58;
        return [
          { p: [0, baseH * 0.5, 0], s: [w, baseH, d], c: col },
          { p: [0, 0.03, 0], s: [w * 0.96, 0.06, d * 0.92], c: "#0f172a" },
          { p: [0, baseH + glassH * 0.5, d * 0.38], s: [w * 0.92, glassH, 0.03], c: "#7dd3fc" },
          { p: [-w * 0.46, baseH + glassH * 0.5, 0], s: [0.03, glassH, d * 0.86], c: "#7dd3fc" },
          { p: [ w * 0.46, baseH + glassH * 0.5, 0], s: [0.03, glassH, d * 0.86], c: "#7dd3fc" },
          { p: [0, baseH + glassH * 0.45, 0], s: [w * 0.88, 0.03, d * 0.72], c: "#e2e8f0" },
          { p: [-w * 0.2, baseH + glassH * 0.62, 0.05], s: [w * 0.22, 0.11, d * 0.35], c: "#f8fafc" },
          { p: [ w * 0.2, baseH + glassH * 0.62, 0.05], s: [w * 0.22, 0.11, d * 0.35], c: "#38bdf8" },
          { p: [0, h - 0.03, 0], s: [w * 1.02, 0.06, d * 1.02], c: "#1e40af" }
        ];
      }
    },
    mostrador_pc: {
      label: "Módulo central PC",
      base: [0.90, 0.95, 1.50],
      color: "#a855f7",
      elev: 0,
      parts(w, h, d, col) {
        const topH = Math.min(0.78, h * 0.82);
        return [
          { p: [0, topH * 0.5, 0], s: [w, topH, d], c: col },
          { p: [0, topH + 0.02, 0], s: [w * 1.03, 0.04, d * 1.03], c: "#6b21a8" },
          { p: [-w * 0.05, topH + 0.06, -d * 0.08], s: [0.16, 0.04, 0.16], c: "#1e293b" },
          { p: [-w * 0.05, topH + 0.22, -d * 0.08], s: [0.05, 0.26, 0.34], c: "#38bdf8" },
          { p: [-w * 0.05, topH + 0.05, d * 0.12], s: [0.14, 0.02, 0.28], c: "#0f172a" }
        ];
      }
    },
    gondola: {
      label: "Góndola",
      base: [1.20, 1.60, 0.50],
      color: "#6366f1",
      elev: 0,
      parts(w, h, d, col) {
        const list = [
          { p: [0, 0.04, 0], s: [w, 0.08, d], c: col },
          { p: [-w*0.47, h*0.5, 0], s: [0.06, h, d*0.92], c: col },
          { p: [ w*0.47, h*0.5, 0], s: [0.06, h, d*0.92], c: col },
          { p: [0, h*0.5, -d*0.42], s: [w*0.92, h*0.94, 0.05], c: "#cbd5e1" },
          { p: [0, h*0.97, 0], s: [w, 0.06, d*0.95], c: col }
        ];
        const shelfYs = [0.35, 0.68, 1.01, 1.34];
        const prodPalette = ["#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#8b5cf6"];
        shelfYs.forEach((sy, rIdx) => {
          list.push({ p: [0, sy, 0.02], s: [w*0.88, 0.03, d*0.76], c: "#e2e8f0" });
          for (let cIdx = 0; cIdx < 5; cIdx++) {
            const px = -w*0.34 + cIdx * (w*0.17);
            const pCol = prodPalette[(rIdx + cIdx) % prodPalette.length];
            list.push({ p: [px, sy + 0.09, 0.04], s: [w*0.13, 0.14, d*0.42], c: pCol });
          }
        });
        return list;
      }
    },
    caja: {
      label: "Caja registradora",
      base: [1.20, 1.40, 0.60],
      color: "#10b981",
      elev: 0,
      parts(w, h, d, col) {
        const counterH = Math.min(0.88, h * 0.65);
        return [
          { p: [0, counterH*0.5, 0], s: [w, counterH, d], c: col },
          { p: [0, counterH + 0.02, 0], s: [w*1.03, 0.04, d*1.04], c: "#065f46" },
          { p: [-w*0.12, counterH + 0.11, 0.03], s: [w*0.34, 0.14, d*0.55], c: "#1e293b" },
          { p: [-w*0.12, counterH + 0.28, -0.04], s: [w*0.26, 0.22, 0.05], c: "#2dd4bf" },
          { p: [w*0.26, counterH + 0.07, 0.05], s: [w*0.22, 0.08, d*0.42], c: "#cbd5e1" }
        ];
      }
    },
    escritorio: {
      label: "Escritorio",
      base: [1.40, 1.15, 0.70],
      color: "#8c6239",
      elev: 0,
      parts(w, h, d, col) {
        const deskH = Math.min(0.75, h * 0.68);
        return [
          { p: [0, deskH - 0.03, 0], s: [w, 0.06, d], c: col },
          { p: [-w*0.45, (deskH-0.06)*0.5, 0], s: [0.06, deskH-0.06, d*0.9], c: col },
          { p: [ w*0.45, (deskH-0.06)*0.5, 0], s: [0.06, deskH-0.06, d*0.9], c: col },
          { p: [-w*0.05, deskH + 0.18, -d*0.15], s: [w*0.36, 0.24, 0.04], c: "#1e293b" },
          { p: [-w*0.05, deskH + 0.04, -d*0.15], s: [0.12, 0.08, 0.12], c: "#475569" },
          { p: [-w*0.05, deskH + 0.015, d*0.14], s: [w*0.32, 0.02, d*0.22], c: "#334155" }
        ];
      }
    },
    mesa: {
      label: "Mesa de atención",
      base: [1.70, 1.20, 0.75],
      color: "#4f7d68",
      elev: 0,
      parts(w, h, d, col) {
        const topH = Math.min(0.95, h * 0.8);
        return [
          { p: [0, topH*0.5, 0], s: [w*0.94, topH, d*0.88], c: col },
          { p: [0, topH + 0.025, 0], s: [w, 0.05, d], c: "#f8fafc" },
          { p: [-w*0.22, topH + 0.06, 0.05], s: [0.22, 0.02, 0.16], c: "#0f172a" },
          { p: [ w*0.25, topH + 0.08, 0.06], s: [0.11, 0.10, 0.11], c: "#dc2626" }
        ];
      }
    },
    silla: {
      label: "Silla",
      base: [0.45, 0.90, 0.45],
      color: "#ea7a44",
      elev: 0,
      parts(w, h, d, col) {
        const seatY = Math.min(0.45, h * 0.5);
        const legH = seatY;
        const backH = Math.max(0.2, h - seatY);
        return [
          { p: [0, seatY, 0], s: [w, 0.05, d], c: col },
          { p: [0, seatY + backH*0.5, -d*0.42], s: [w*0.92, backH, 0.05], c: col },
          { p: [-w*0.4, legH*0.5, -d*0.4], s: [0.04, legH, 0.04], c: "#1e293b" },
          { p: [ w*0.4, legH*0.5, -d*0.4], s: [0.04, legH, 0.04], c: "#1e293b" },
          { p: [-w*0.4, legH*0.5,  d*0.4], s: [0.04, legH, 0.04], c: "#1e293b" },
          { p: [ w*0.4, legH*0.5,  d*0.4], s: [0.04, legH, 0.04], c: "#1e293b" }
        ];
      }
    },
    vitrina: {
      label: "Vitrina refrigerada",
      base: [0.90, 1.90, 0.70],
      color: "#dce6ef",
      elev: 0,
      parts(w, h, d, col) {
        return [
          { p: [0, 0.06, 0], s: [w, 0.12, d], c: "#475569" },
          { p: [0, h*0.52, -d*0.1], s: [w, h*0.84, d*0.8], c: col },
          { p: [0, h*0.52, d*0.42], s: [w*0.86, h*0.76, 0.04], c: "#38bdf8" },
          { p: [0, h*0.95, 0], s: [w, 0.12, d], c: "#0284c7" }
        ];
      }
    },
    puerta: {
      label: "Puerta",
      base: [1.00, 2.10, 0.20],
      color: "#6b3e26",
      elev: 0,
      parts(w, h, d, col) {
        return [
          { p: [-w*0.44, h*0.5, 0], s: [0.08, h, d*1.15], c: "#4a2a18" },
          { p: [ w*0.44, h*0.5, 0], s: [0.08, h, d*1.15], c: "#4a2a18" },
          { p: [0, h*0.97, 0], s: [w, 0.08, d*1.15], c: "#4a2a18" },
          { p: [0, h*0.48, 0], s: [w*0.82, h*0.95, d*0.65], c: col },
          { p: [w*0.30, h*0.46, d*0.42], s: [0.05, 0.05, 0.07], c: "#eab308" }
        ];
      }
    },
    ventana: {
      label: "Ventana",
      base: [1.20, 1.20, 0.20],
      color: "#0284c7",
      elev: 0.90,
      parts(w, h, d, col) {
        const thick = Math.max(d, 0.34);
        return [
          { p: [-w*0.46, h*0.5, 0], s: [0.07, h, thick], c: "#e2e8f0" },
          { p: [ w*0.46, h*0.5, 0], s: [0.07, h, thick], c: "#e2e8f0" },
          { p: [0, h*0.96, 0], s: [w, 0.07, thick], c: "#e2e8f0" },
          { p: [0, h*0.04, 0], s: [w, 0.07, thick], c: "#e2e8f0" },
          { p: [0, h*0.5, 0], s: [w*0.86, h*0.86, 0.04], c: col },
          { p: [0, h*0.5, 0], s: [0.04, h*0.86, thick*0.85], c: "#e2e8f0" },
          { p: [0, h*0.5, 0], s: [w*0.86, 0.04, thick*0.85], c: "#e2e8f0" }
        ];
      }
    }
  };

  window.Editor3D.CATALOG = CATALOG;
})();