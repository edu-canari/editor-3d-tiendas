window.Editor3D = window.Editor3D || {};

(() => {
  "use strict";

  const { D2R, R2D, M4 } = window.Editor3D.math;
  const CATALOG = window.Editor3D.CATALOG;
  const engine = window.Editor3D.engine;
  const renderer = window.Editor3D.renderer;
  const canvas = renderer.canvas;

  const mathHudEl = document.getElementById("mathHud");
  const mathOpBadgeEl = document.getElementById("mathOpBadge");
  const mathTitleEl = document.getElementById("mathTitle");
  const mathEquationsEl = document.getElementById("mathEquations");
  const mathMatrixGridEl = document.getElementById("mathMatrixGrid");

  function formatMat4(m) {
    const cells = [];
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        const val = m[col * 4 + row];
        cells.push(Math.abs(val) < 1e-4 ? "0.00" : val.toFixed(2));
      }
    }
    return cells;
  }

  function setMathOperation(badge, title, equationsText, mat4) {
    mathOpBadgeEl.textContent = badge;
    mathTitleEl.textContent = title;
    mathEquationsEl.textContent = equationsText;
    mathMatrixGridEl.innerHTML = formatMat4(mat4)
      .map(v => `<div class="matrix-cell">${v}</div>`)
      .join("");
  }

  function updateMathForObject(opType, obj, extra = {}) {
    const st = engine.state;
    const a = obj.rot * D2R;
    const c = Math.cos(a), s = Math.sin(a);
    const cat = CATALOG[obj.type];
    const sx = obj.w / cat.base[0];
    const sy = obj.h / cat.base[1];
    const sz = obj.d / cat.base[2];

    const Tmat = M4.T(obj.x, obj.e, obj.z);
    const Rmat = M4.RY(obj.rot);
    const Smat = M4.S(sx, sy, sz);
    const Mobj = M4.mul(M4.mul(Tmat, Rmat), Smat);

    if (opType === "MOVE") {
      const dx = extra.dx ?? 0;
      const dz = extra.dz ?? 0;
      setMathOperation(
        "TRASLACIÓN (T)",
        `Moviendo ${cat.label} (id=${obj.id})`,
        [
          `x' = x + tx → ${obj.x.toFixed(2)} m (Δx=${dx >= 0 ? "+" : ""}${dx.toFixed(2)})`,
          `z' = z + tz → ${obj.z.toFixed(2)} m (Δz=${dz >= 0 ? "+" : ""}${dz.toFixed(2)})`,
          `Snap: ${st.opt.snap ? "ON (" + st.opt.snapStep + " m)" : "OFF"} · M = T · R · S`
        ].join("\n"),
        Tmat
      );
    } else if (opType === "ROTATE") {
      setMathOperation(
        "ROTACIÓN Y (Ry)",
        `Rotando ${cat.label} (id=${obj.id})`,
        [
          `θ = ${obj.rot.toFixed(1)}° (${a.toFixed(3)} rad)`,
          `x' = x·cos(θ) + z·sin(θ) [cos=${c.toFixed(3)}]`,
          `z' = -x·sin(θ) + z·cos(θ) [sin=${s.toFixed(3)}]`
        ].join("\n"),
        Rmat
      );
    } else if (opType === "SCALE") {
      setMathOperation(
        "ESCALADO (S)",
        `Escalando ${cat.label} (${obj.w.toFixed(2)}×${obj.h.toFixed(2)}×${obj.d.toFixed(2)} m)`,
        [
          `sx = ${obj.w.toFixed(2)} / ${cat.base[0].toFixed(2)} = ${sx.toFixed(2)}`,
          `sy = ${obj.h.toFixed(2)} / ${cat.base[1].toFixed(2)} = ${sy.toFixed(2)}`,
          `sz = ${obj.d.toFixed(2)} / ${cat.base[2].toFixed(2)} = ${sz.toFixed(2)}`
        ].join("\n"),
        Smat
      );
    } else {
      setMathOperation(
        "MODELO (M = T·R·S)",
        `${cat.label} (id=${obj.id}) · θ=${obj.rot.toFixed(0)}°`,
        [
          `v_recorte = P · V · M · v_modelo`,
          `Posición XZ: (${obj.x.toFixed(2)}, ${obj.z.toFixed(2)}) m · Y: ${obj.e.toFixed(2)} m`,
          `Escala (sx, sy, sz): (${sx.toFixed(2)}, ${sy.toFixed(2)}, ${sz.toFixed(2)})`
        ].join("\n"),
        Mobj
      );
    }
  }

  function updateMathForWall(w, label = "Muro") {
    const dx = w.x2 - w.x1;
    const dz = w.z2 - w.z1;
    const len = Math.hypot(dx, dz);
    const yawDeg = Math.atan2(dx, dz) * R2D;
    const mx = (w.x1 + w.x2) * 0.5;
    const mz = (w.z1 + w.z2) * 0.5;
    const mat = engine.getWallMatrix(w) || M4.id();
    setMathOperation(
      "SEGMENTO / MURO",
      `${label} (id=${w.id}) · L = ${len.toFixed(2)} m`,
      [
        `P1=(${w.x1.toFixed(2)}, ${w.z1.toFixed(2)}) · P2=(${w.x2.toFixed(2)}, ${w.z2.toFixed(2)})`,
        `L = √((x2-x1)²+(z2-z1)²) = ${len.toFixed(2)} m · t=${w.t.toFixed(2)} m`,
        `Medio=(${mx.toFixed(2)}, ${mz.toFixed(2)}) · θ=${yawDeg.toFixed(1)}°`
      ].join("\n"),
      mat
    );
  }

  function updateMathForRay(px, py) {
    const ray = engine.rayAt(canvas, px, py);
    const gh = engine.groundHit(canvas, px, py);
    const { yaw, pitch, dist } = engine.state.cam;
    const hitText = gh
      ? `Plano Y=0: t=${gh[2].toFixed(2)} → (${gh[0].toFixed(2)}, 0, ${gh[1].toFixed(2)})`
      : `Sin intersección con plano Y=0`;
    setMathOperation(
      "RAYO & CÁMARA",
      `Picking: r(t) = o + t·d`,
      [
        `NDC (nx, ny) = (${ray.nx.toFixed(2)}, ${ray.ny.toFixed(2)})`,
        `d = (${ray.d[0].toFixed(2)}, ${ray.d[1].toFixed(2)}, ${ray.d[2].toFixed(2)})`,
        `${hitText} · yaw=${yaw.toFixed(2)} pitch=${pitch.toFixed(2)} d=${dist.toFixed(1)}m`
      ].join("\n"),
      M4.look(engine.getCameraBasis().eye, engine.state.cam.target, [0, 1, 0])
    );
  }

  setMathOperation(
    "CÁMARA ORBITAL & V",
    "Hojas Independientes · UNAJMA",
    [
      `Cada hoja (Celulares, Joyería, etc.) tiene su propio espacio`,
      `Clic en pestañas abajo para cambiar · + para nueva hoja`,
      `Doble clic en una hoja para renombrarla`
    ].join("\n"),
    M4.look(engine.getCameraBasis().eye, engine.state.cam.target, [0, 1, 0])
  );

  let dragState = null;
  let toastTimer = null;

  function showToast(msg) {
    const el = document.getElementById("toastMsg");
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 2400);
  }

  function updateStatusBar() {
    document.getElementById("stCounts").textContent = `${engine.state.objs.length} + ${engine.state.walls.length} muros`;
  }

  function syncFloorInputs() {
    document.getElementById("inpFloorW").value = engine.state.floor.w;
    document.getElementById("inpFloorD").value = engine.state.floor.d;
  }

  function renderSheetsBar() {
    const container = document.getElementById("sheetsTabs");
    if (!container) return;
    container.innerHTML = "";
    const activeId = engine.state.activeSheetId;

    engine.state.sheets.forEach(sh => {
      const tab = document.createElement("button");
      tab.type = "button";
      tab.className = "sheet-tab" + (sh.id === activeId ? " active" : "");
      tab.title = "Clic para cambiar · Doble clic para renombrar";

      const label = document.createElement("span");
      label.textContent = sh.name;
      tab.appendChild(label);

      if (engine.state.sheets.length > 1) {
        const closeBtn = document.createElement("span");
        closeBtn.className = "sheet-close";
        closeBtn.textContent = "✕";
        closeBtn.title = "Cerrar hoja";
        closeBtn.addEventListener("click", ev => {
          ev.stopPropagation();
          if (engine.removeSheet(sh.id)) {
            syncFloorInputs();
            syncPropertiesPanel();
            updateStatusBar();
            renderSheetsBar();
            showToast("Hoja cerrada");
          }
        });
        tab.appendChild(closeBtn);
      }

      tab.addEventListener("click", () => {
        if (engine.state.activeSheetId !== sh.id) {
          engine.switchSheet(sh.id);
          syncFloorInputs();
          syncPropertiesPanel();
          updateStatusBar();
          renderSheetsBar();
          showToast(`Hoja activa: ${sh.name}`);
        }
      });

      tab.addEventListener("dblclick", ev => {
        ev.stopPropagation();
        const nuevoNombre = prompt("Nombre de la hoja:", sh.name);
        if (nuevoNombre && nuevoNombre.trim()) {
          sh.name = nuevoNombre.trim();
          renderSheetsBar();
          showToast(`Hoja renombrada a "${sh.name}"`);
        }
      });

      container.appendChild(tab);
    });
  }

  function setTool(toolName) {
    engine.state.tool = toolName;
    engine.state.wallDraft = [];
    document.getElementById("toolSelect").classList.toggle("active", toolName === "select");
    document.getElementById("toolWall").classList.toggle("active", toolName === "wall");
    if (toolName === "wall") {
      showToast("Clic para inicio del muro · 2.do clic para terminar");
    }
  }

  function animateCameraTo(toYaw, toPitch, toDist, toTarget) {
    const cam = engine.state.cam;
    const targetPos = toTarget || [...cam.target];
    cam.anim = {
      start: performance.now(),
      dur: 300,
      from: {
        yaw: cam.yaw,
        pitch: cam.pitch,
        dist: cam.dist,
        target: [...cam.target]
      },
      to: { yaw: toYaw, pitch: toPitch, dist: toDist, target: targetPos }
    };
  }

  function focusOnSelection() {
    const st = engine.state;
    st.cam.anim = null;
    const obj = st.objs.find(o => o.id === st.selectedId);
    if (obj) {
      animateCameraTo(st.cam.yaw, st.cam.pitch, Math.max(4.5, Math.min(12, st.cam.dist)), [obj.x, obj.e + obj.h * 0.4, obj.z]);
      showToast(`Enfocado en ${CATALOG[obj.type].label}`);
      return;
    }
    const wall = st.walls.find(w => w.id === st.selectedId);
    if (wall) {
      const mx = (wall.x1 + wall.x2) * 0.5;
      const mz = (wall.z1 + wall.z2) * 0.5;
      animateCameraTo(st.cam.yaw, st.cam.pitch, Math.max(5.0, Math.min(14, st.cam.dist)), [mx, wall.h * 0.4, mz]);
      showToast("Enfocado en muro");
      return;
    }
    showToast("Sin selección · muévete libremente con Shift+arrastre o flechas");
  }

  function addFurniture(type) {
    const cat = CATALOG[type];
    const st = engine.state;
    st.cam.anim = null;

    let x = engine.snapVal(st.cam.target[0]);
    let z = engine.snapVal(st.cam.target[2]);

    const step = st.opt.snap ? (st.opt.snapStep || 0.5) : 0.5;
    let guard = 0;
    while (st.objs.some(o => Math.hypot(o.x - x, o.z - z) < 0.25) && guard < 12) {
      x = engine.snapVal(x + step);
      guard++;
    }

    const obj = {
      id: engine.allocId(),
      type,
      x,
      z,
      rot: 0,
      w: cat.base[0],
      h: cat.base[1],
      d: cat.base[2],
      e: cat.elev,
      color: cat.color
    };
    st.objs.push(obj);
    st.selectedId = obj.id;
    engine.commitHistory();
    syncPropertiesPanel();
    updateStatusBar();
    updateMathForObject("MODEL", obj);
    showToast(`${cat.label} en (${x.toFixed(1)}, ${z.toFixed(1)})`);
  }

  function undo() {
    if (!engine.history.length) {
      showToast("Nada más que deshacer");
      return;
    }
    const prev = JSON.parse(engine.history.pop());
    engine.state.floor = prev.floor;
    engine.state.objs = prev.objs;
    engine.state.walls = prev.walls;
    engine.state.selectedId = prev.selectedId;
    syncFloorInputs();
    engine.resetSnapshot();
    syncPropertiesPanel();
    updateStatusBar();
    showToast("Acción deshecha");
  }

  function clearAllScene() {
    engine.commitHistory();
    const sh = engine.getActiveSheet();
    sh.objs = [];
    sh.walls = [];
    sh.wallDraft = [];
    sh.selectedId = null;
    engine.resetSnapshot();
    syncPropertiesPanel();
    updateStatusBar();
    showToast(`Hoja "${sh.name}" limpiada`);
  }

  function duplicateSelected() {
    const st = engine.state;
    const obj = st.objs.find(o => o.id === st.selectedId);
    if (obj) {
      const copy = { ...obj, id: engine.allocId(), x: obj.x + 0.5, z: obj.z + 0.5 };
      st.objs.push(copy);
      st.selectedId = copy.id;
      engine.commitHistory();
      syncPropertiesPanel();
      updateStatusBar();
      showToast("Elemento duplicado");
      return;
    }
    const wall = st.walls.find(w => w.id === st.selectedId);
    if (wall) {
      const copy = { ...wall, id: engine.allocId(), x1: wall.x1 + 0.5, z1: wall.z1 + 0.5, x2: wall.x2 + 0.5, z2: wall.z2 + 0.5 };
      st.walls.push(copy);
      st.selectedId = copy.id;
      engine.commitHistory();
      syncPropertiesPanel();
      updateStatusBar();
      showToast("Muro duplicado");
    }
  }

  function deleteSelected() {
    const st = engine.state;
    if (!st.selectedId) return;
    const beforeObjs = st.objs.length;
    const beforeWalls = st.walls.length;
    st.objs = st.objs.filter(o => o.id !== st.selectedId);
    st.walls = st.walls.filter(w => w.id !== st.selectedId);
    if (st.objs.length !== beforeObjs || st.walls.length !== beforeWalls) {
      st.selectedId = null;
      engine.commitHistory();
      syncPropertiesPanel();
      updateStatusBar();
      showToast("Elemento eliminado");
    }
  }

  function buildCatalogUI() {
    const container = document.getElementById("catalogList");
    container.innerHTML = "";
    Object.entries(CATALOG).forEach(([key, item]) => {
      const btn = document.createElement("button");
      btn.className = "catalog-item";
      btn.innerHTML = `
        <span class="swatch" style="background:${item.color}"></span>
        <span class="catalog-meta">
          <span class="catalog-name">${item.label}</span>
          <span class="catalog-dims">${item.base[0].toFixed(2)} × ${item.base[2].toFixed(2)} × ${item.base[1].toFixed(2)} m</span>
        </span>
      `;
      btn.addEventListener("click", () => addFurniture(key));
      container.appendChild(btn);
    });
  }

  function syncPropertiesPanel() {
    const propEmpty = document.getElementById("propEmpty");
    const propObj = document.getElementById("propObject");
    const propWall = document.getElementById("propWall");

    const obj = engine.state.objs.find(o => o.id === engine.state.selectedId);
    const wall = engine.state.walls.find(w => w.id === engine.state.selectedId);

    if (!obj && !wall) {
      propEmpty.hidden = false;
      propObj.hidden = true;
      propWall.hidden = true;
      return;
    }

    propEmpty.hidden = true;

    if (obj) {
      propObj.hidden = false;
      propWall.hidden = true;
      document.getElementById("propTypeLabel").textContent = CATALOG[obj.type].label;
      document.getElementById("inpX").value = obj.x.toFixed(2);
      document.getElementById("inpZ").value = obj.z.toFixed(2);
      document.getElementById("inpE").value = obj.e.toFixed(2);
      document.getElementById("inpRot").value = Math.round(obj.rot);
      document.getElementById("rngRot").value = Math.round(obj.rot);
      document.getElementById("rotValueLabel").textContent = `${Math.round(obj.rot)}°`;
      document.getElementById("inpW").value = obj.w.toFixed(2);
      document.getElementById("inpH").value = obj.h.toFixed(2);
      document.getElementById("inpD").value = obj.d.toFixed(2);
      document.getElementById("inpColor").value = obj.color;
    } else if (wall) {
      propObj.hidden = true;
      propWall.hidden = false;
      document.getElementById("inpX1").value = wall.x1.toFixed(2);
      document.getElementById("inpZ1").value = wall.z1.toFixed(2);
      document.getElementById("inpX2").value = wall.x2.toFixed(2);
      document.getElementById("inpZ2").value = wall.z2.toFixed(2);
      document.getElementById("inpWallH").value = wall.h.toFixed(2);
      document.getElementById("inpWallT").value = wall.t.toFixed(2);
      const len = Math.hypot(wall.x2 - wall.x1, wall.z2 - wall.z1);
      document.getElementById("wallLengthLabel").textContent = `${len.toFixed(2)} m`;
    }
  }

  function bindEvents() {
    const getSelObj = () => engine.state.objs.find(o => o.id === engine.state.selectedId);
    const getSelWall = () => engine.state.walls.find(w => w.id === engine.state.selectedId);

    document.getElementById("btnAddSheet").addEventListener("click", () => {
      const sh = engine.addSheet();
      syncFloorInputs();
      syncPropertiesPanel();
      updateStatusBar();
      renderSheetsBar();
      showToast(`Creada "${sh.name}"`);
    });

    canvas.addEventListener("contextmenu", e => e.preventDefault());

    canvas.addEventListener("pointerdown", e => {
      const currentState = engine.state;
      currentState.cam.anim = null;
      const px = e.clientX, py = e.clientY;
      const gh = engine.groundHit(canvas, px, py);

      if (e.button === 2) {
        if (currentState.tool === "wall" && currentState.wallDraft.length > 0) {
          currentState.wallDraft = [];
          showToast("Trazo de muro cancelado");
          return;
        }
        dragState = { mode: "orbit", startX: px, startY: py, yaw: currentState.cam.yaw, pitch: currentState.cam.pitch };
        return;
      }

      if (e.button === 1 || (e.button === 0 && e.shiftKey)) {
        dragState = { mode: "pan", startX: px, startY: py, target: [...currentState.cam.target] };
        return;
      }

      if (e.button !== 0) return;

      if (currentState.tool === "wall") {
        if (!gh) return;
        const sx = engine.snapVal(gh[0]);
        const sz = engine.snapVal(gh[1]);
        if (currentState.wallDraft.length === 0) {
          currentState.wallDraft.push({ x: sx, z: sz });
          showToast("Inicio fijado · Clic para el otro extremo");
        } else {
          const prev = currentState.wallDraft[0];
          const len = Math.hypot(sx - prev.x, sz - prev.z);
          if (len < 0.2) {
            showToast("El muro es muy corto (mínimo 0.2 m)");
            return;
          }
          const wall = {
            id: engine.allocId(),
            type: "wall",
            x1: prev.x, z1: prev.z,
            x2: sx, z2: sz,
            h: 2.6, t: 0.16,
            color: "#cbd5e1"
          };
          currentState.walls.push(wall);
          currentState.selectedId = wall.id;
          currentState.wallDraft = [];
          engine.commitHistory();
          syncPropertiesPanel();
          updateStatusBar();
          updateMathForWall(wall, "Muro creado");
        }
        return;
      }

      const picked = engine.pickScene(canvas, px, py, renderer.currentVP);

      if (picked.kind === "handle") {
        const h = picked.handle;
        const selObj = getSelObj();
        const selWall = getSelWall();
        if (selObj && h.kind === "scale") {
          dragState = { mode: "scale", objId: selObj.id };
        } else if (selObj && h.kind === "rotate") {
          dragState = { mode: "rotate", objId: selObj.id };
        } else if (selWall && (h.kind === "wall-p1" || h.kind === "wall-p2")) {
          dragState = { mode: h.kind, wallId: selWall.id };
        }
        return;
      }

      if (picked.kind === "object") {
        const obj = currentState.objs.find(o => o.id === picked.id);
        currentState.selectedId = obj.id;
        syncPropertiesPanel();
        updateMathForObject("MODEL", obj);
        if (gh) {
          dragState = {
            mode: "move-obj",
            objId: obj.id,
            startGround: [gh[0], gh[1]],
            origPos: [obj.x, obj.z]
          };
        }
        return;
      }

      if (picked.kind === "wall") {
        const wall = currentState.walls.find(w => w.id === picked.id);
        currentState.selectedId = wall.id;
        syncPropertiesPanel();
        updateMathForWall(wall, "Muro seleccionado");
        if (gh) {
          dragState = {
            mode: "move-wall",
            wallId: wall.id,
            startGround: [gh[0], gh[1]],
            origPts: [wall.x1, wall.z1, wall.x2, wall.z2]
          };
        }
        return;
      }

      currentState.selectedId = null;
      syncPropertiesPanel();
      dragState = { mode: "orbit", startX: px, startY: py, yaw: currentState.cam.yaw, pitch: currentState.cam.pitch };
    });

    window.addEventListener("pointermove", e => {
      const currentState = engine.state;
      const px = e.clientX, py = e.clientY;
      const gh = engine.groundHit(canvas, px, py);
      renderer.hoverGround = gh;

      if (gh) {
        document.getElementById("stCursor").textContent = `${gh[0].toFixed(2)}, ${gh[1].toFixed(2)} m`;
      } else {
        document.getElementById("stCursor").textContent = "—";
      }

      if (!dragState) {
        const picked = engine.pickScene(canvas, px, py, renderer.currentVP);
        renderer.hoveredHandle = picked.kind === "handle" ? picked.handle : null;
        if (currentState.tool !== "wall") {
          updateMathForRay(px, py);
        }
        return;
      }

      if (dragState.mode === "orbit") {
        const dx = px - dragState.startX;
        const dy = py - dragState.startY;
        currentState.cam.yaw = dragState.yaw - dx * 0.007;
        currentState.cam.pitch = Math.max(0.05, Math.min(1.55, dragState.pitch + dy * 0.006));
        updateMathForRay(px, py);
        return;
      }

      if (dragState.mode === "pan") {
        const dx = px - dragState.startX;
        const dy = py - dragState.startY;
        const basis = engine.getCameraBasis();
        const scale = currentState.cam.dist * 0.0024;
        currentState.cam.target = [
          dragState.target[0] - basis.right[0] * dx * scale - basis.up[0] * (-dy) * scale,
          dragState.target[1] - basis.up[1] * (-dy) * scale,
          dragState.target[2] - basis.right[2] * dx * scale - basis.up[2] * (-dy) * scale
        ];
        return;
      }

      if (dragState.mode === "move-obj" && gh) {
        const obj = currentState.objs.find(o => o.id === dragState.objId);
        if (!obj) return;
        obj.x = engine.snapVal(dragState.origPos[0] + (gh[0] - dragState.startGround[0]));
        obj.z = engine.snapVal(dragState.origPos[1] + (gh[1] - dragState.startGround[1]));
        syncPropertiesPanel();
        updateMathForObject("MOVE", obj, { dx: obj.x - dragState.origPos[0], dz: obj.z - dragState.origPos[1] });
        return;
      }

      if (dragState.mode === "move-wall" && gh) {
        const wall = currentState.walls.find(w => w.id === dragState.wallId);
        if (!wall) return;
        const dx = engine.snapVal(gh[0] - dragState.startGround[0]);
        const dz = engine.snapVal(gh[1] - dragState.startGround[1]);
        wall.x1 = dragState.origPts[0] + dx;
        wall.z1 = dragState.origPts[1] + dz;
        wall.x2 = dragState.origPts[2] + dx;
        wall.z2 = dragState.origPts[3] + dz;
        syncPropertiesPanel();
        updateMathForWall(wall, "Trasladando muro");
        return;
      }

      if (dragState.mode === "rotate" && gh) {
        const obj = currentState.objs.find(o => o.id === dragState.objId);
        if (!obj) return;
        const deg = Math.atan2(gh[0] - obj.x, gh[1] - obj.z) * R2D;
        obj.rot = engine.snapAngle(deg);
        syncPropertiesPanel();
        updateMathForObject("ROTATE", obj);
        return;
      }

      if (dragState.mode === "scale" && gh) {
        const obj = currentState.objs.find(o => o.id === dragState.objId);
        if (!obj) return;
        const [lx, lz] = engine.objToLocal(obj, gh[0], gh[1]);
        obj.w = Math.max(0.2, engine.snapVal(Math.abs(lx) * 2));
        obj.d = Math.max(0.2, engine.snapVal(Math.abs(lz) * 2));
        syncPropertiesPanel();
        updateMathForObject("SCALE", obj);
        return;
      }

      if ((dragState.mode === "wall-p1" || dragState.mode === "wall-p2") && gh) {
        const wall = currentState.walls.find(w => w.id === dragState.wallId);
        if (!wall) return;
        const sx = engine.snapVal(gh[0]), sz = engine.snapVal(gh[1]);
        if (dragState.mode === "wall-p1") { wall.x1 = sx; wall.z1 = sz; }
        else { wall.x2 = sx; wall.z2 = sz; }
        syncPropertiesPanel();
        updateMathForWall(wall, "Editando extremo");
      }
    });

    window.addEventListener("pointerup", () => {
      if (dragState) {
        dragState = null;
        engine.commitHistory();
      }
    });

    canvas.addEventListener("wheel", e => {
      e.preventDefault();
      engine.state.cam.anim = null;
      const factor = e.deltaY > 0 ? 1.1 : 0.9;
      engine.state.cam.dist = Math.max(2.0, Math.min(150, engine.state.cam.dist * factor));
      updateMathForRay(e.clientX, e.clientY);
    }, { passive: false });

    canvas.addEventListener("dblclick", () => {
      if (engine.state.tool === "wall" && engine.state.wallDraft.length > 0) {
        engine.state.wallDraft = [];
        showToast("Trazo de muro cancelado");
      }
    });

    window.addEventListener("keydown", e => {
      const currentState = engine.state;
      if (["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement.tagName)) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") {
        e.preventDefault();
        duplicateSelected();
        return;
      }
      if (e.key === "Delete" || e.key === "Backspace") {
        deleteSelected();
        return;
      }
      if (e.key === "Escape") {
        currentState.wallDraft = [];
        currentState.selectedId = null;
        syncPropertiesPanel();
        return;
      }
      if (e.key === "Enter" && currentState.tool === "wall") {
        currentState.wallDraft = [];
        showToast("Trazo de muro cerrado");
        return;
      }

      const k = e.key.toLowerCase();
      if (k === "v") setTool("select");
      if (k === "w") setTool("wall");
      if (k === "f") {
        e.preventDefault();
        focusOnSelection();
      }
      if (k === "r") {
        const obj = getSelObj();
        if (obj) {
          const delta = e.shiftKey ? -15 : 15;
          obj.rot = ((obj.rot + delta + 540) % 360) - 180;
          engine.commitHistory();
          syncPropertiesPanel();
          updateMathForObject("ROTATE", obj);
        }
      }

      const step = currentState.opt.snap ? (currentState.opt.snapStep || 0.5) : 0.5;
      const selObjNow = getSelObj();

      if (!selObjNow) {
        const panAmt = currentState.cam.dist * 0.08;
        let dxTarget = 0, dzTarget = 0;
        if (e.key === "ArrowLeft" || k === "a") dxTarget -= panAmt;
        if (e.key === "ArrowRight" || k === "d") dxTarget += panAmt;
        if (e.key === "ArrowUp" || (k === "w" && currentState.tool !== "wall")) dzTarget -= panAmt;
        if (e.key === "ArrowDown" || k === "s") dzTarget += panAmt;
        if (dxTarget !== 0 || dzTarget !== 0) {
          e.preventDefault();
          currentState.cam.anim = null;
          currentState.cam.target = [
            currentState.cam.target[0] + dxTarget,
            currentState.cam.target[1],
            currentState.cam.target[2] + dzTarget
          ];
          return;
        }
      }

      let mx = 0, mz = 0;
      if (e.key === "ArrowLeft") mx = -step;
      if (e.key === "ArrowRight") mx = step;
      if (e.key === "ArrowUp") mz = -step;
      if (e.key === "ArrowDown") mz = step;
      if (selObjNow && (mx !== 0 || mz !== 0)) {
        e.preventDefault();
        selObjNow.x = +(selObjNow.x + mx).toFixed(3);
        selObjNow.z = +(selObjNow.z + mz).toFixed(3);
        engine.commitHistory();
        syncPropertiesPanel();
        updateMathForObject("MOVE", selObjNow, { dx: mx, dz: mz });
      }
    });

    document.getElementById("inpX").addEventListener("change", e => {
      const o = getSelObj(); if (!o) return;
      const v = parseFloat(e.target.value);
      if (Number.isFinite(v)) { o.x = v; engine.commitHistory(); updateMathForObject("MOVE", o); }
    });
    document.getElementById("inpZ").addEventListener("change", e => {
      const o = getSelObj(); if (!o) return;
      const v = parseFloat(e.target.value);
      if (Number.isFinite(v)) { o.z = v; engine.commitHistory(); updateMathForObject("MOVE", o); }
    });
    document.getElementById("inpE").addEventListener("change", e => {
      const o = getSelObj(); if (!o) return;
      const v = parseFloat(e.target.value);
      if (Number.isFinite(v)) { o.e = Math.max(0, v); engine.commitHistory(); updateMathForObject("MODEL", o); }
    });

    const onRotChange = val => {
      const o = getSelObj(); if (!o) return;
      const v = parseFloat(val);
      if (!Number.isFinite(v)) return;
      o.rot = v;
      document.getElementById("inpRot").value = Math.round(v);
      document.getElementById("rngRot").value = Math.round(v);
      document.getElementById("rotValueLabel").textContent = `${Math.round(v)}°`;
      updateMathForObject("ROTATE", o);
    };
    document.getElementById("rngRot").addEventListener("input", e => onRotChange(e.target.value));
    document.getElementById("rngRot").addEventListener("change", () => engine.commitHistory());
    document.getElementById("inpRot").addEventListener("change", e => { onRotChange(e.target.value); engine.commitHistory(); });

    ["inpW", "inpH", "inpD"].forEach((id, idx) => {
      const prop = ["w", "h", "d"][idx];
      document.getElementById(id).addEventListener("change", e => {
        const o = getSelObj(); if (!o) return;
        const v = parseFloat(e.target.value);
        if (Number.isFinite(v) && v >= 0.2) {
          o[prop] = v;
          engine.commitHistory();
          updateMathForObject("SCALE", o);
        }
      });
    });

    document.getElementById("inpColor").addEventListener("input", e => {
      const o = getSelObj(); if (!o) return;
      o.color = e.target.value;
    });
    document.getElementById("inpColor").addEventListener("change", () => engine.commitHistory());

    ["inpX1", "inpZ1", "inpX2", "inpZ2", "inpWallH", "inpWallT"].forEach((id, i) => {
      const keys = ["x1", "z1", "x2", "z2", "h", "t"];
      document.getElementById(id).addEventListener("change", e => {
        const w = getSelWall(); if (!w) return;
        const v = parseFloat(e.target.value);
        if (!Number.isFinite(v)) return;
        if (keys[i] === "h") w.h = Math.max(0.5, v);
        else if (keys[i] === "t") w.t = Math.max(0.05, v);
        else w[keys[i]] = v;
        engine.commitHistory();
        syncPropertiesPanel();
        updateMathForWall(w, "Muro actualizado");
      });
    });

    syncFloorInputs();
    document.getElementById("inpFloorW").addEventListener("change", e => {
      const v = parseFloat(e.target.value);
      if (Number.isFinite(v) && v >= 2) { engine.state.floor.w = v; engine.commitHistory(); }
    });
    document.getElementById("inpFloorD").addEventListener("change", e => {
      const v = parseFloat(e.target.value);
      if (Number.isFinite(v) && v >= 2) { engine.state.floor.d = v; engine.commitHistory(); }
    });

    document.getElementById("chkSnap").addEventListener("change", e => { engine.state.opt.snap = e.target.checked; });
    document.getElementById("selSnapStep").addEventListener("change", e => { engine.state.opt.snapStep = parseFloat(e.target.value); });
    document.getElementById("chkGrid").addEventListener("change", e => { engine.state.opt.grid = e.target.checked; });
    document.getElementById("chkShadows").addEventListener("change", e => { engine.state.opt.shadows = e.target.checked; });

    document.getElementById("btnUndo").addEventListener("click", undo);
    document.getElementById("btnClear").addEventListener("click", clearAllScene);
    document.getElementById("btnNew").addEventListener("click", () => {
      engine.state = engine.createDefaultState();
      syncFloorInputs();
      engine.resetSnapshot();
      syncPropertiesPanel();
      updateStatusBar();
      renderSheetsBar();
      showToast("Hojas de ejemplo cargadas");
    });

    document.getElementById("btnSave").addEventListener("click", () => {
      const payload = JSON.stringify({
        app: "editor3d-tiendas-sheets",
        version: 2,
        activeSheetId: engine.state.activeSheetId,
        sheets: engine.state.sheets.map(sh => ({
          id: sh.id,
          name: sh.name,
          floor: sh.floor,
          cam: {
            yaw: sh.cam.yaw,
            pitch: sh.cam.pitch,
            dist: sh.cam.dist,
            target: sh.cam.target
          },
          objs: sh.objs,
          walls: sh.walls
        }))
      }, null, 2);
      const blob = new Blob([payload], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "modelos_tienda_3d.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast("Libro JSON guardado");
    });

    const fileInput = document.getElementById("fileInput");
    document.getElementById("btnLoad").addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = ev => {
        try {
          const data = JSON.parse(ev.target.result);
          const parseSheetData = (raw, fallbackName) => {
            const objs = Array.isArray(raw.objs) ? raw.objs.map((item, idx) => {
              if (!CATALOG[item.type]) throw new Error(`Tipo desconocido: ${item.type}`);
              if (!Number.isFinite(item.x) || !Number.isFinite(item.z)) {
                throw new Error(`Coordenadas inválidas en objeto #${idx + 1}`);
              }
              const base = CATALOG[item.type].base;
              return {
                id: Number.isFinite(item.id) ? item.id : engine.allocId(),
                type: item.type,
                x: item.x,
                z: item.z,
                rot: Number.isFinite(item.rot) ? item.rot : 0,
                w: Number.isFinite(item.w) && item.w >= 0.2 ? item.w : base[0],
                h: Number.isFinite(item.h) && item.h >= 0.2 ? item.h : base[1],
                d: Number.isFinite(item.d) && item.d >= 0.2 ? item.d : base[2],
                e: Number.isFinite(item.e) && item.e >= 0 ? item.e : CATALOG[item.type].elev,
                color: typeof item.color === "string" ? item.color : CATALOG[item.type].color
              };
            }) : [];

            const walls = Array.isArray(raw.walls) ? raw.walls.map(w => ({
              id: Number.isFinite(w.id) ? w.id : engine.allocId(),
              type: "wall",
              x1: Number.isFinite(w.x1) ? w.x1 : 0,
              z1: Number.isFinite(w.z1) ? w.z1 : 0,
              x2: Number.isFinite(w.x2) ? w.x2 : 2,
              z2: Number.isFinite(w.z2) ? w.z2 : 0,
              h: Number.isFinite(w.h) && w.h > 0 ? w.h : 2.6,
              t: Number.isFinite(w.t) && w.t > 0 ? w.t : 0.16,
              color: typeof w.color === "string" ? w.color : "#cbd5e1"
            })) : [];

            const baseSheet = engine.createEmptySheet(
              typeof raw.name === "string" && raw.name.trim() ? raw.name.trim() : fallbackName,
              raw.floor && Number.isFinite(raw.floor.w) ? raw.floor.w : 6,
              raw.floor && Number.isFinite(raw.floor.d) ? raw.floor.d : 6
            );
            if (raw.id) baseSheet.id = String(raw.id);
            if (raw.cam && Array.isArray(raw.cam.target)) {
              baseSheet.cam.yaw = Number.isFinite(raw.cam.yaw) ? raw.cam.yaw : 0.45;
              baseSheet.cam.pitch = Number.isFinite(raw.cam.pitch) ? raw.cam.pitch : 0.68;
              baseSheet.cam.dist = Number.isFinite(raw.cam.dist) ? raw.cam.dist : 10.5;
              baseSheet.cam.target = [...raw.cam.target];
            }
            baseSheet.objs = objs;
            baseSheet.walls = walls;
            return baseSheet;
          };

          if (Array.isArray(data.sheets) && data.sheets.length > 0) {
            const parsedSheets = data.sheets.map((s, i) => parseSheetData(s, `Hoja ${i + 1}`));
            engine.state = engine.buildWorkbook(parsedSheets, data.activeSheetId || parsedSheets[0].id, engine.state.opt, engine.state.tool);
          } else if (data && Array.isArray(data.objs)) {
            const single = parseSheetData(data, "Hoja 1");
            engine.state = engine.buildWorkbook([single], single.id, engine.state.opt, engine.state.tool);
          } else {
            throw new Error("Estructura JSON inválida");
          }

          syncFloorInputs();
          engine.resetSnapshot();
          syncPropertiesPanel();
          updateStatusBar();
          renderSheetsBar();
          showToast(`Cargadas ${engine.state.sheets.length} hoja(s)`);
        } catch (err) {
          showToast(`Archivo no válido: ${err.message}`);
        }
        fileInput.value = "";
      };
      reader.readAsText(file);
    });

    document.getElementById("btnExportPng").addEventListener("click", () => {
      try {
        if (!canvas || canvas.width === 0 || canvas.height === 0) {
          showToast("El lienzo 3D aún no tiene dimensiones válidas");
          return;
        }
        renderer.renderFrame(performance.now());
        if (renderer.gl) {
          renderer.gl.finish();
        }
        const dataUrl = canvas.toDataURL("image/png");
        if (!dataUrl || dataUrl === "data:,") {
          showToast("No se pudo capturar el lienzo WebGL");
          return;
        }
        const a = document.createElement("a");
        a.href = dataUrl;
        const safeName = (engine.getActiveSheet().name || "modelo_3d").toLowerCase().replace(/[^a-z0-9_-]+/g, "_");
        a.download = `${safeName}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        showToast("Imagen PNG guardada en Descargas");
      } catch (err) {
        console.error("Error al exportar PNG:", err);
        showToast("Error al exportar PNG");
      }
    });

    const btnToggleMath = document.getElementById("btnToggleMath");
    const toggleMath = forceHide => {
      const shouldHide = typeof forceHide === "boolean" ? forceHide : !mathHudEl.hidden;
      mathHudEl.hidden = shouldHide;
      btnToggleMath.classList.toggle("active", !shouldHide);
    };
    btnToggleMath.addEventListener("click", () => toggleMath());
    document.getElementById("btnCloseMath").addEventListener("click", () => toggleMath(true));

    document.getElementById("toolSelect").addEventListener("click", () => setTool("select"));
    document.getElementById("toolWall").addEventListener("click", () => setTool("wall"));

    const setActiveViewBtn = id => {
      ["viewPersp", "viewPlan", "viewFront"].forEach(b => {
        document.getElementById(b).classList.toggle("active", b === id);
      });
    };
    document.getElementById("viewPersp").addEventListener("click", () => {
      setActiveViewBtn("viewPersp");
      const st = engine.state;
      animateCameraTo(0.48, 0.65, st.cam.dist, [...st.cam.target]);
    });
    document.getElementById("viewPlan").addEventListener("click", () => {
      setActiveViewBtn("viewPlan");
      const st = engine.state;
      animateCameraTo(0.0, 1.54, st.cam.dist, [...st.cam.target]);
    });
    document.getElementById("viewFront").addEventListener("click", () => {
      setActiveViewBtn("viewFront");
      const st = engine.state;
      animateCameraTo(0.0, 0.14, st.cam.dist, [...st.cam.target]);
    });

    document.getElementById("btnDup").addEventListener("click", duplicateSelected);
    document.getElementById("btnDupWall").addEventListener("click", duplicateSelected);
    document.getElementById("btnDel").addEventListener("click", deleteSelected);
    document.getElementById("btnDelWall").addEventListener("click", deleteSelected);
  }

  buildCatalogUI();
  bindEvents();
  syncPropertiesPanel();
  updateStatusBar();
  renderSheetsBar();
})();