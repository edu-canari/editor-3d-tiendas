window.Editor3D = window.Editor3D || {};

(() => {
  "use strict";

  const { D2R, R2D, M4 } = window.Editor3D.math;
  const CATALOG = window.Editor3D.CATALOG;

  let nextId = 100;
  function allocId() {
    return ++nextId;
  }

  function mkObj(type, x, z, rot = 0, opts = {}) {
    const cat = CATALOG[type];
    return {
      id: ++nextId,
      type,
      x,
      z,
      rot,
      w: opts.w ?? cat.base[0],
      h: opts.h ?? cat.base[1],
      d: opts.d ?? cat.base[2],
      e: opts.e ?? cat.elev,
      color: opts.color || cat.color
    };
  }

  function mkWall(x1, z1, x2, z2, h = 2.6, t = 0.16, color = "#cbd5e1") {
    return {
      id: ++nextId,
      type: "wall",
      x1, z1, x2, z2, h, t,
      color
    };
  }

  function createEmptySheet(name = "Hoja", floorW = 6, floorD = 6) {
    return {
      id: "sheet_" + allocId(),
      name,
      floor: { w: floorW, d: floorD },
      cam: {
        yaw: 0.45,
        pitch: 0.68,
        dist: 10.5,
        target: [0, 0.5, 0],
        anim: null
      },
      selectedId: null,
      wallDraft: [],
      objs: [],
      walls: []
    };
  }

  function createCelularesSheet() {
    return {
      id: "sheet_cel",
      name: "Celulares",
      floor: { w: 5.5, d: 5.5 },
      cam: {
        yaw: 0.42,
        pitch: 0.70,
        dist: 9.5,
        target: [0, 0.5, 0],
        anim: null
      },
      selectedId: null,
      wallDraft: [],
      objs: [
        mkObj("exhibidor_cel", -1.35, -1.78, 0, { w: 1.15, h: 1.85, d: 0.24 }),
        mkObj("exhibidor_cel", -0.15, -1.78, 0, { w: 1.15, h: 1.85, d: 0.24 }),
        mkObj("exhibidor_cel",  1.05, -1.78, 0, { w: 1.15, h: 1.85, d: 0.24 }),

        mkObj("exhibidor_cel", -1.78, -1.15, 90, { w: 0.90, h: 1.75, d: 0.22 }),
        mkObj("exhibidor_cel", -1.78, -0.20, 90, { w: 0.90, h: 1.75, d: 0.22 }),
        mkObj("exhibidor_cel",  1.78, -0.95, -90, { w: 1.10, h: 1.75, d: 0.22 }),

        mkObj("vitrina_cel", -0.55, -0.35, 0, { w: 0.75, h: 1.05, d: 0.55 }),
        mkObj("vitrina_cel",  0.20, -0.35, 0, { w: 0.75, h: 1.05, d: 0.55 }),
        mkObj("vitrina_cel",  0.95, -0.35, 0, { w: 0.75, h: 1.05, d: 0.55 }),
        mkObj("vitrina_cel",  1.50, -0.35, 0, { w: 0.45, h: 1.05, d: 0.55 }),

        mkObj("vitrina_cel", -1.55,  0.25, 90, { w: 0.65, h: 1.05, d: 0.55 }),
        mkObj("vitrina_cel", -1.55,  0.90, 90, { w: 0.65, h: 1.05, d: 0.55 }),
        mkObj("vitrina_cel", -1.55,  1.55, 90, { w: 0.65, h: 1.05, d: 0.55 }),

        mkObj("vitrina_cel",  1.55,  0.25, -90, { w: 0.65, h: 1.05, d: 0.55 }),
        mkObj("vitrina_cel",  1.55,  0.90, -90, { w: 0.65, h: 1.05, d: 0.55 }),
        mkObj("vitrina_cel",  1.55,  1.55, -90, { w: 0.65, h: 1.05, d: 0.55 }),

        mkObj("puerta", 0.95, 2.00, 0, { w: 1.90, h: 2.20, d: 0.16, color: "#d97706" })
      ],
      walls: [
        mkWall(-2.0, -2.0,  2.0, -2.0),
        mkWall( 2.0, -2.0,  2.0,  2.0),
        mkWall( 2.0,  2.0, -2.0,  2.0),
        mkWall(-2.0,  2.0, -2.0, -2.0)
      ]
    };
  }

  function createJoyeriasSheet() {
    return {
      id: "sheet_joy",
      name: "Joyería / Local",
      floor: { w: 6.0, d: 7.0 },
      cam: {
        yaw: 0.42,
        pitch: 0.70,
        dist: 10.5,
        target: [0, 0.5, 0],
        anim: null
      },
      selectedId: null,
      wallDraft: [],
      objs: [
        mkObj("ventana",  0.50, -3.00, 0, { w: 3.00, h: 1.30, d: 0.24, e: 0.85, color: "#0284c7" }),
        mkObj("caja",     0.95, -1.65, 0, { w: 1.55, h: 1.05, d: 0.62, color: "#10b981" }),
        mkObj("puerta",  -0.55, -1.75, 0, { w: 1.05, h: 2.10, d: 0.16, color: "#ea580c" }),

        mkObj("gondola", -1.45, -0.80, 90, { w: 1.15, h: 1.85, d: 0.50, color: "#eab308" }),
        mkObj("gondola", -1.45,  0.35, 90, { w: 1.15, h: 1.85, d: 0.50, color: "#eab308" }),
        mkObj("gondola", -1.45,  1.50, 90, { w: 1.15, h: 1.85, d: 0.50, color: "#eab308" }),
        mkObj("gondola", -1.45,  2.55, 90, { w: 0.95, h: 1.85, d: 0.50, color: "#eab308" }),

        mkObj("gondola",  1.45, -0.80, -90, { w: 1.15, h: 1.85, d: 0.50, color: "#eab308" }),
        mkObj("gondola",  1.45,  0.35, -90, { w: 1.15, h: 1.85, d: 0.50, color: "#eab308" }),
        mkObj("gondola",  1.45,  1.50, -90, { w: 1.15, h: 1.85, d: 0.50, color: "#eab308" }),
        mkObj("gondola",  1.45,  2.55, -90, { w: 0.95, h: 1.85, d: 0.50, color: "#eab308" }),

        mkObj("mostrador_pc", 0.00, 0.75, 0, { w: 0.95, h: 0.95, d: 1.55, color: "#a855f7" })
      ],
      walls: [
        mkWall(-1.0, -3.0,  2.0, -3.0),
        mkWall( 2.0, -3.0,  2.0,  3.0),
        mkWall( 2.0,  3.0, -2.0,  3.0),
        mkWall(-2.0,  3.0, -2.0, -2.0),
        mkWall(-2.0, -2.0, -1.0, -2.0),
        mkWall(-1.0, -2.0, -1.0, -3.0)
      ]
    };
  }

  function buildWorkbook(sheets, activeSheetId, opt = null, tool = "select") {
    const active = sheets.find(s => s.id === activeSheetId) || sheets[0];
    return {
      sheets,
      activeSheetId: active.id,
      opt: opt || {
        snap: true,
        snapStep: 0.5,
        grid: true,
        shadows: true
      },
      tool,
      get floor() { return this.getActiveSheet().floor; },
      set floor(v) { this.getActiveSheet().floor = v; },
      get cam() { return this.getActiveSheet().cam; },
      set cam(v) { this.getActiveSheet().cam = v; },
      get selectedId() { return this.getActiveSheet().selectedId; },
      set selectedId(v) { this.getActiveSheet().selectedId = v; },
      get wallDraft() { return this.getActiveSheet().wallDraft; },
      set wallDraft(v) { this.getActiveSheet().wallDraft = v; },
      get objs() { return this.getActiveSheet().objs; },
      set objs(v) { this.getActiveSheet().objs = v; },
      get walls() { return this.getActiveSheet().walls; },
      set walls(v) { this.getActiveSheet().walls = v; },
      getActiveSheet() {
        return this.sheets.find(s => s.id === this.activeSheetId) || this.sheets[0];
      }
    };
  }

  function createDefaultState() {
    nextId = 100;
    const s1 = createCelularesSheet();
    const s2 = createJoyeriasSheet();
    return buildWorkbook([s1, s2], s1.id);
  }

  function createEmptyState(floorW = 6, floorD = 6) {
    const s1 = createEmptySheet("Hoja 1", floorW, floorD);
    return buildWorkbook([s1], s1.id);
  }

  const engine = {
    state: createDefaultState(),
    history: [],
    maxHistory: 80,
    lastSnapshot: "",
    allocId,
    createEmptyState,
    createEmptySheet,
    createDefaultState,
    buildWorkbook,

    getActiveSheet() {
      return this.state.sheets.find(s => s.id === this.state.activeSheetId) || this.state.sheets[0];
    },

    addSheet(name) {
      const idx = this.state.sheets.length + 1;
      const sheet = createEmptySheet(name || `Hoja ${idx}`, 6, 6);
      this.state.sheets.push(sheet);
      this.state.activeSheetId = sheet.id;
      this.resetSnapshot();
      return sheet;
    },

    switchSheet(sheetId) {
      const found = this.state.sheets.find(s => s.id === sheetId);
      if (!found) return null;
      found.wallDraft = [];
      this.state.activeSheetId = found.id;
      this.resetSnapshot();
      return found;
    },

    removeSheet(sheetId) {
      if (this.state.sheets.length <= 1) return false;
      const idx = this.state.sheets.findIndex(s => s.id === sheetId);
      if (idx === -1) return false;
      this.state.sheets.splice(idx, 1);
      if (this.state.activeSheetId === sheetId) {
        this.state.activeSheetId = this.state.sheets[Math.max(0, idx - 1)].id;
      }
      this.resetSnapshot();
      return true;
    },

    serializeState() {
      const sh = this.getActiveSheet();
      return JSON.stringify({
        activeSheetId: sh.id,
        floor: sh.floor,
        objs: sh.objs,
        walls: sh.walls,
        selectedId: sh.selectedId
      });
    },

    resetSnapshot() {
      this.lastSnapshot = this.serializeState();
    },

    commitHistory() {
      const snap = this.serializeState();
      if (snap !== this.lastSnapshot) {
        this.history.push(this.lastSnapshot);
        if (this.history.length > this.maxHistory) this.history.shift();
        this.lastSnapshot = snap;
      }
    },

    snapVal(v) {
      if (!this.state.opt.snap) return v;
      const step = this.state.opt.snapStep || 0.5;
      return Math.round(v / step) * step;
    },

    snapAngle(deg) {
      if (!this.state.opt.snap) return deg;
      return Math.round(deg / 5) * 5;
    },

    getObjModelMatrix(o) {
      const cat = CATALOG[o.type];
      const kx = o.w / cat.base[0];
      const ky = o.h / cat.base[1];
      const kz = o.d / cat.base[2];
      return M4.mul(M4.mul(M4.T(o.x, o.e, o.z), M4.RY(o.rot)), M4.S(kx, ky, kz));
    },

    objToWorld(o, lx, lz) {
      const a = o.rot * D2R;
      const c = Math.cos(a), s = Math.sin(a);
      return [o.x + lx * c + lz * s, o.z - lx * s + lz * c];
    },

    objToLocal(o, wx, wz) {
      const a = o.rot * D2R;
      const c = Math.cos(a), s = Math.sin(a);
      const dx = wx - o.x, dz = wz - o.z;
      return [dx * c - dz * s, dx * s + dz * c];
    },

    getObjectHandles3D(o) {
      const hw = o.w * 0.5, hd = o.d * 0.5;
      const yTop = o.e + Math.min(0.35, o.h * 0.25);
      const cornersLocal = [
        [-hw, -hd], [ hw, -hd], [ hw,  hd], [-hw,  hd]
      ];
      const handles = cornersLocal.map(([lx, lz], idx) => {
        const [wx, wz] = this.objToWorld(o, lx, lz);
        return { kind: "scale", index: idx, lx, lz, pos: [wx, yTop, wz] };
      });
      const [rx, rz] = this.objToWorld(o, 0, hd + 0.55);
      handles.push({ kind: "rotate", index: 0, pos: [rx, yTop, rz] });
      return handles;
    },

    getWallHandles3D(w) {
      const hy = w.h * 0.5;
      return [
        { kind: "wall-p1", index: 1, pos: [w.x1, hy, w.z1] },
        { kind: "wall-p2", index: 2, pos: [w.x2, hy, w.z2] }
      ];
    },

    getWallMatrix(w) {
      const dx = w.x2 - w.x1;
      const dz = w.z2 - w.z1;
      const len = Math.hypot(dx, dz);
      if (len < 1e-4) return null;
      const ext = w.t * 0.5;
      const ux = dx / len, uz = dz / len;
      const sx1 = w.x1 - ux * ext, sz1 = w.z1 - uz * ext;
      const sx2 = w.x2 + ux * ext, sz2 = w.z2 + uz * ext;
      const totalLen = len + w.t;
      const mx = (sx1 + sx2) * 0.5;
      const mz = (sz1 + sz2) * 0.5;
      const yawDeg = Math.atan2(dx, dz) * R2D;
      return M4.mul(M4.mul(M4.T(mx, w.h * 0.5, mz), M4.RY(yawDeg)), M4.S(w.t, w.h, totalLen));
    },

    getCameraBasis() {
      const { yaw, pitch, dist, target } = this.state.cam;
      const cp = Math.cos(pitch);
      const eye = [
        target[0] + dist * cp * Math.sin(yaw),
        target[1] + dist * Math.sin(pitch),
        target[2] + dist * cp * Math.cos(yaw)
      ];
      let fx = target[0] - eye[0], fy = target[1] - eye[1], fz = target[2] - eye[2];
      const fLen = Math.hypot(fx, fy, fz) || 1;
      fx /= fLen; fy /= fLen; fz /= fLen;

      let rx = -fz;
      let ry = 0;
      let rz = fx;
      const rLen = Math.hypot(rx, ry, rz) || 1;
      rx /= rLen; rz /= rLen;

      const ux = ry * fz - rz * fy;
      const uy = rz * fx - rx * fz;
      const uz = rx * fy - ry * fx;

      return {
        eye,
        forward: [fx, fy, fz],
        right: [rx, ry, rz],
        up: [ux, uy, uz]
      };
    },

    rayAt(canvas, px, py) {
      const rect = canvas.getBoundingClientRect();
      const nx = ((px - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      const ny = 1 - ((py - rect.top) / Math.max(1, rect.height)) * 2;
      const aspect = rect.width / Math.max(1, rect.height);
      const fovRad = 42 * D2R;
      const tanHalf = Math.tan(fovRad * 0.5);
      const { eye, forward, right, up } = this.getCameraBasis();

      let dx = forward[0] + right[0] * nx * tanHalf * aspect + up[0] * ny * tanHalf;
      let dy = forward[1] + right[1] * nx * tanHalf * aspect + up[1] * ny * tanHalf;
      let dz = forward[2] + right[2] * nx * tanHalf * aspect + up[2] * ny * tanHalf;
      const len = Math.hypot(dx, dy, dz) || 1;
      return { o: eye, d: [dx / len, dy / len, dz / len], nx, ny };
    },

    groundHit(canvas, px, py) {
      const ry = this.rayAt(canvas, px, py);
      if (Math.abs(ry.d[1]) < 1e-5) return null;
      const t = -ry.o[1] / ry.d[1];
      if (t < 0 || t > 500) return null;
      return [ry.o[0] + ry.d[0] * t, ry.o[2] + ry.d[2] * t, t];
    },

    intersectRayOBB(ray, cx, cy, cz, rotDeg, hw, hh, hd) {
      const a = rotDeg * D2R;
      const c = Math.cos(a), s = Math.sin(a);
      const ox0 = ray.o[0] - cx, oy0 = ray.o[1] - cy, oz0 = ray.o[2] - cz;
      const ox = ox0 * c - oz0 * s;
      const oy = oy0;
      const oz = ox0 * s + oz0 * c;

      const dx0 = ray.d[0], dy0 = ray.d[1], dz0 = ray.d[2];
      const dx = dx0 * c - dz0 * s;
      const dy = dy0;
      const dz = dx0 * s + dz0 * c;

      const minB = [-hw, -hh, -hd];
      const maxB = [ hw,  hh,  hd];
      const orig = [ox, oy, oz];
      const dir  = [dx, dy, dz];

      let tmin = 0.001, tmax = Infinity;
      for (let i = 0; i < 3; i++) {
        if (Math.abs(dir[i]) < 1e-7) {
          if (orig[i] < minB[i] || orig[i] > maxB[i]) return null;
        } else {
          let t1 = (minB[i] - orig[i]) / dir[i];
          let t2 = (maxB[i] - orig[i]) / dir[i];
          if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
          tmin = Math.max(tmin, t1);
          tmax = Math.min(tmax, t2);
          if (tmin > tmax) return null;
        }
      }
      return tmin;
    },

    pickScene(canvas, px, py, vpMatrix) {
      const rect = canvas.getBoundingClientRect();
      const sx = px - rect.left;
      const sy = py - rect.top;

      const selObj = this.state.objs.find(o => o.id === this.state.selectedId);
      const selWall = this.state.walls.find(w => w.id === this.state.selectedId);
      const handles = selObj ? this.getObjectHandles3D(selObj) : (selWall ? this.getWallHandles3D(selWall) : []);

      for (const h of handles) {
        const ndc = M4.transformPoint(vpMatrix, h.pos[0], h.pos[1], h.pos[2]);
        if (ndc[2] < -1 || ndc[2] > 1) continue;
        const hx = (ndc[0] * 0.5 + 0.5) * rect.width;
        const hy = (-ndc[1] * 0.5 + 0.5) * rect.height;
        if (Math.hypot(sx - hx, sy - hy) <= 16) {
          return { kind: "handle", handle: h };
        }
      }

      const ray = this.rayAt(canvas, px, py);
      let best = null;

      for (const o of this.state.objs) {
        const t = this.intersectRayOBB(
          ray, o.x, o.e + o.h * 0.5, o.z,
          o.rot, o.w * 0.5, o.h * 0.5, o.d * 0.5
        );
        if (t !== null && (!best || t < best.t)) {
          best = { kind: "object", id: o.id, t, ray };
        }
      }

      for (const w of this.state.walls) {
        const len = Math.hypot(w.x2 - w.x1, w.z2 - w.z1);
        if (len < 1e-4) continue;
        const mx = (w.x1 + w.x2) * 0.5;
        const mz = (w.z1 + w.z2) * 0.5;
        const yawDeg = Math.atan2(w.x2 - w.x1, w.z2 - w.z1) * R2D;
        const t = this.intersectRayOBB(
          ray, mx, w.h * 0.5, mz,
          yawDeg, w.t * 0.5, w.h * 0.5, (len + w.t) * 0.5
        );
        if (t !== null && (!best || t < best.t)) {
          best = { kind: "wall", id: w.id, t, ray };
        }
      }

      if (best) return best;

      const gh = this.groundHit(canvas, px, py);
      if (gh) return { kind: "ground", xz: [gh[0], gh[1]], t: gh[2], ray };
      return { kind: "empty", ray };
    }
  };

  engine.resetSnapshot();
  window.Editor3D.engine = engine;
})();