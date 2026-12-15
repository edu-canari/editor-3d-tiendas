window.Editor3D = window.Editor3D || {};

(() => {
  "use strict";

  const { R2D, M4, boxMatrix } = window.Editor3D.math;
  const CATALOG = window.Editor3D.CATALOG;
  const engine = window.Editor3D.engine;

  const canvas = document.getElementById("glCanvas");
  const gl =
    canvas.getContext("webgl", { preserveDrawingBuffer: true, antialias: true }) ||
    canvas.getContext("experimental-webgl", { preserveDrawingBuffer: true, antialias: true });

  if (!gl) {
    alert("WebGL 1.0 no está disponible en este navegador.");
  }

  const VS_SRC = `
    attribute vec3 aPos;
    attribute vec3 aNorm;
    uniform mat4 uMVP;
    uniform mat4 uModel;
    varying vec3 vNormWorld;
    void main() {
      vNormWorld = mat3(uModel) * aNorm;
      gl_Position = uMVP * vec4(aPos, 1.0);
    }
  `;

  const FS_SRC = `
    precision mediump float;
    varying vec3 vNormWorld;
    uniform vec3 uColor;
    uniform float uAlpha;
    uniform vec3 uLightDir;
    uniform float uAmbient;
    uniform float uDiffuse;
    void main() {
      vec3 n = normalize(vNormWorld);
      float ndl = max(dot(n, normalize(uLightDir)), 0.0);
      float hemi = 0.5 + 0.5 * n.y;
      float intensity = uAmbient * (0.7 + 0.3 * hemi) + uDiffuse * ndl;
      gl_FragColor = vec4(uColor * intensity, uAlpha);
    }
  `;

  function compileShader(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(sh));
    }
    return sh;
  }

  const prog = gl.createProgram();
  gl.attachShader(prog, compileShader(gl.VERTEX_SHADER, VS_SRC));
  gl.attachShader(prog, compileShader(gl.FRAGMENT_SHADER, FS_SRC));
  gl.linkProgram(prog);
  gl.useProgram(prog);

  const loc = {
    aPos: gl.getAttribLocation(prog, "aPos"),
    aNorm: gl.getAttribLocation(prog, "aNorm"),
    uMVP: gl.getUniformLocation(prog, "uMVP"),
    uModel: gl.getUniformLocation(prog, "uModel"),
    uColor: gl.getUniformLocation(prog, "uColor"),
    uAlpha: gl.getUniformLocation(prog, "uAlpha"),
    uLightDir: gl.getUniformLocation(prog, "uLightDir"),
    uAmbient: gl.getUniformLocation(prog, "uAmbient"),
    uDiffuse: gl.getUniformLocation(prog, "uDiffuse")
  };

  function createUnitCube() {
    const faces = [
      { n: [0, 0, 1], v: [[-0.5,-0.5,0.5],[0.5,-0.5,0.5],[0.5,0.5,0.5],[-0.5,0.5,0.5]] },
      { n: [0, 0,-1], v: [[0.5,-0.5,-0.5],[-0.5,-0.5,-0.5],[-0.5,0.5,-0.5],[0.5,0.5,-0.5]] },
      { n: [1, 0, 0], v: [[0.5,-0.5,0.5],[0.5,-0.5,-0.5],[0.5,0.5,-0.5],[0.5,0.5,0.5]] },
      { n: [-1,0, 0], v: [[-0.5,-0.5,-0.5],[-0.5,-0.5,0.5],[-0.5,0.5,0.5],[-0.5,0.5,-0.5]] },
      { n: [0, 1, 0], v: [[-0.5,0.5,0.5],[0.5,0.5,0.5],[0.5,0.5,-0.5],[-0.5,0.5,-0.5]] },
      { n: [0,-1, 0], v: [[-0.5,-0.5,-0.5],[0.5,-0.5,-0.5],[0.5,-0.5,0.5],[-0.5,-0.5,0.5]] }
    ];
    const pos = [], norm = [], idx = [];
    faces.forEach((f, fi) => {
      const baseV = fi * 4;
      for (let i = 0; i < 4; i++) {
        pos.push(...f.v[i]);
        norm.push(...f.n);
      }
      idx.push(baseV, baseV+1, baseV+2, baseV, baseV+2, baseV+3);
    });
    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);

    const normBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(norm), gl.STATIC_DRAW);

    const idxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);

    return { posBuf, normBuf, idxBuf, count: idx.length };
  }

  const cube = createUnitCube();

  function hexToRgb(hex) {
    const clean = (hex || "#888888").replace("#", "");
    const n = parseInt(clean.length === 3
      ? clean.split("").map(c => c + c).join("")
      : clean, 16);
    if (Number.isNaN(n)) return [0.55, 0.55, 0.55];
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }

  const renderer = {
    canvas,
    gl,
    currentVP: M4.id(),
    hoveredHandle: null,
    hoverGround: null,

    isWallBetweenCamAndCenter(w, eye, target) {
      const len = Math.hypot(w.x2 - w.x1, w.z2 - w.z1);
      if (len < 1e-4) return false;

      // Muestreamos varios puntos a lo largo del segmento del muro (y a media altura)
      // para comprobar si quedan cerca del rayo entre la cámara (eye) y el objetivo (target).
      const rx = target[0] - eye[0];
      const ry = target[1] - eye[1];
      const rz = target[2] - eye[2];
      const rayLenSq = rx * rx + ry * ry + rz * rz;
      if (rayLenSq < 1e-6) return false;

      const threshold = Math.max(0.45, w.t * 2.2);
      const steps = Math.max(2, Math.ceil(len / 0.5));
      const midY = w.h * 0.45;

      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const px = w.x1 + (w.x2 - w.x1) * u;
        const pz = w.z1 + (w.z2 - w.z1) * u;

        const vx = px - eye[0];
        const vy = midY - eye[1];
        const vz = pz - eye[2];

        const t = (vx * rx + vy * ry + vz * rz) / rayLenSq;
        // Solo muros entre la cámara y el objetivo (excluimos muros muy cerca del objetivo)
        if (t > 0.05 && t < 0.88) {
          const cx = eye[0] + rx * t;
          const cy = eye[1] + ry * t;
          const cz = eye[2] + rz * t;
          const dist = Math.hypot(px - cx, midY - cy, pz - cz);
          if (dist < threshold) return true;
        }
      }
      return false;
    },

    drawCube(modelMat, hexColor, alpha = 1.0, ambient = 0.56, diffuse = 0.52) {
      const mvp = M4.mul(this.currentVP, modelMat);
      const rgb = hexToRgb(hexColor);

      gl.uniformMatrix4fv(loc.uMVP, false, mvp);
      gl.uniformMatrix4fv(loc.uModel, false, modelMat);
      gl.uniform3f(loc.uColor, rgb[0], rgb[1], rgb[2]);
      gl.uniform1f(loc.uAlpha, alpha);
      gl.uniform3f(loc.uLightDir, 0.48, 0.78, 0.40);
      gl.uniform1f(loc.uAmbient, ambient);
      gl.uniform1f(loc.uDiffuse, diffuse);

      gl.bindBuffer(gl.ARRAY_BUFFER, cube.posBuf);
      gl.enableVertexAttribArray(loc.aPos);
      gl.vertexAttribPointer(loc.aPos, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, cube.normBuf);
      gl.enableVertexAttribArray(loc.aNorm);
      gl.vertexAttribPointer(loc.aNorm, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, cube.idxBuf);
      gl.drawElements(gl.TRIANGLES, cube.count, gl.UNSIGNED_SHORT, 0);
    },

    drawGridLines(halfSpanX, halfSpanZ, step, yOffset, colorHex, alpha) {
      const lines = [];
      const countX = Math.floor(halfSpanX / step);
      const countZ = Math.floor(halfSpanZ / step);
      for (let i = -countX; i <= countX; i++) {
        const px = i * step;
        lines.push(px, yOffset, -halfSpanZ, px, yOffset, halfSpanZ);
      }
      for (let j = -countZ; j <= countZ; j++) {
        const pz = j * step;
        lines.push(-halfSpanX, yOffset, pz, halfSpanX, yOffset, pz);
      }
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(lines), gl.STATIC_DRAW);

      const rgb = hexToRgb(colorHex);
      gl.uniformMatrix4fv(loc.uMVP, false, this.currentVP);
      gl.uniformMatrix4fv(loc.uModel, false, M4.id());
      gl.uniform3f(loc.uColor, rgb[0], rgb[1], rgb[2]);
      gl.uniform1f(loc.uAlpha, alpha);
      gl.uniform3f(loc.uLightDir, 0, 1, 0);
      gl.uniform1f(loc.uAmbient, 1.0);
      gl.uniform1f(loc.uDiffuse, 0.0);

      gl.disableVertexAttribArray(loc.aNorm);
      gl.vertexAttrib3f(loc.aNorm, 0, 1, 0);
      gl.enableVertexAttribArray(loc.aPos);
      gl.vertexAttribPointer(loc.aPos, 3, gl.FLOAT, false, 0, 0);

      gl.drawArrays(gl.LINES, 0, lines.length / 3);
      gl.deleteBuffer(buf);
    },

    updateCameraAnim(now) {
      const cam = engine.state.cam;
      if (!cam.anim) return;
      const t = Math.min(1, (now - cam.anim.start) / cam.anim.dur);
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      cam.yaw = cam.anim.from.yaw + (cam.anim.to.yaw - cam.anim.from.yaw) * ease;
      cam.pitch = cam.anim.from.pitch + (cam.anim.to.pitch - cam.anim.from.pitch) * ease;
      cam.dist = cam.anim.from.dist + (cam.anim.to.dist - cam.anim.from.dist) * ease;
      cam.target = cam.anim.from.target.map((v, i) => v + (cam.anim.to.target[i] - v) * ease);
      if (t >= 1) cam.anim = null;
    },

    renderFrame(now = performance.now()) {
      this.updateCameraAnim(now);
      const st = engine.state;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(1, Math.round(rect.width * dpr));
      const targetH = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0.84, 0.89, 0.86, 1.0);
      gl.clearDepth(1.0);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      const aspect = canvas.width / Math.max(1, canvas.height);
      const proj = M4.persp(42, aspect, 0.1, 500);
      const basis = engine.getCameraBasis();
      const view = M4.look(basis.eye, st.cam.target, [0, 1, 0]);
      this.currentVP = M4.mul(proj, view);

      const sh = engine.getActiveSheet();
      let floorCx = 0, floorCz = 0;
      if (sh && sh.id === "sheet_cel") {
        floorCx = -2.5;
        floorCz = 0.0;
      } else if (sh && sh.id === "sheet_joy") {
        floorCx = 2.5;
        floorCz = 0.0;
      }

      this.drawCube(boxMatrix(0, -0.06, 0, 300, 0.04, 300), "#d3dfd8", 1.0, 0.94, 0.06);
     

      if (st.opt.grid) {
        this.drawGridLines(140, 140, 1.0, -0.035, "#9fb0a6", 0.55);
        this.drawGridLines(st.floor.w * 0.5, st.floor.d * 0.5, 0.5, 0.004, "#cbd5e1", 0.85);
      }

      this.drawCube(boxMatrix(st.cam.target[0], 0.012, st.cam.target[2], 0.24, 0.012, 0.24), "#0f766e", 0.45, 1.0, 0.0);

      if (st.opt.shadows) {
        gl.depthMask(false);
        for (const o of st.objs) {
          const shMat = M4.mul(
            M4.mul(M4.T(o.x, 0.008, o.z), M4.RY(o.rot)),
            M4.S(o.w * 1.06, 0.005, o.d * 1.06)
          );
          this.drawCube(shMat, "#1e293b", 0.20, 1.0, 0.0);
        }
        for (const w of st.walls) {
          const len = Math.hypot(w.x2 - w.x1, w.z2 - w.z1);
          if (len < 1e-4) continue;
          const mx = (w.x1 + w.x2) * 0.5, mz = (w.z1 + w.z2) * 0.5;
          const yawDeg = Math.atan2(w.x2 - w.x1, w.z2 - w.z1) * R2D;
          const shMat = M4.mul(
            M4.mul(M4.T(mx, 0.008, mz), M4.RY(yawDeg)),
            M4.S(w.t * 1.3, 0.005, len + w.t)
          );
          this.drawCube(shMat, "#1e293b", 0.22, 1.0, 0.0);
        }
        gl.depthMask(true);
      }

      const opaqueWalls = [];
      const transWalls = [];
      for (const w of st.walls) {
        if (this.isWallBetweenCamAndCenter(w, basis.eye, st.cam.target)) {
          transWalls.push(w);
        } else {
          opaqueWalls.push(w);
        }
      }

      for (const w of opaqueWalls) {
        const wm = engine.getWallMatrix(w);
        if (wm) this.drawCube(wm, w.color, 1.0);
      }

      for (const o of st.objs) {
        const cat = CATALOG[o.type];
        const mo = engine.getObjModelMatrix(o);
        const parts = cat.parts(o.w, o.h, o.d, o.color);
        for (const p of parts) {
          const mp = M4.mul(mo, boxMatrix(p.p[0], p.p[1], p.p[2], p.s[0], p.s[1], p.s[2]));
          this.drawCube(mp, p.c, 1.0);
        }
      }

      if (transWalls.length > 0) {
        gl.depthMask(false);
        for (const w of transWalls) {
          const wm = engine.getWallMatrix(w);
          if (wm) this.drawCube(wm, w.color, 0.28);
        }
        gl.depthMask(true);
      }

      if (st.tool === "wall" && st.wallDraft.length > 0 && this.hoverGround) {
        const p1 = st.wallDraft[st.wallDraft.length - 1];
        const p2 = { x: engine.snapVal(this.hoverGround[0]), z: engine.snapVal(this.hoverGround[1]) };
        const dx = p2.x - p1.x, dz = p2.z - p1.z;
        const len = Math.hypot(dx, dz);
        if (len > 0.05) {
          const mx = (p1.x + p2.x) * 0.5, mz = (p1.z + p2.z) * 0.5;
          const yawDeg = Math.atan2(dx, dz) * R2D;
          gl.depthMask(false);
          this.drawCube(
            M4.mul(M4.mul(M4.T(mx, 1.4, mz), M4.RY(yawDeg)), M4.S(0.16, 2.8, len)),
            "#0f766e", 0.45
          );
          gl.depthMask(true);
        }
      }

      const selObj = st.objs.find(o => o.id === st.selectedId);
      const selWall = st.walls.find(w => w.id === st.selectedId);

      if (selObj || selWall) {
        gl.disable(gl.DEPTH_TEST);
        if (selObj) {
          const mo = engine.getObjModelMatrix(selObj);
          this.drawCube(
            M4.mul(mo, boxMatrix(0, selObj.h * 0.5, 0, selObj.w + 0.05, selObj.h + 0.05, selObj.d + 0.05)),
            "#f97316", 0.14, 1.0, 0.0
          );
          const handles = engine.getObjectHandles3D(selObj);
          handles.forEach(h => {
            const isHover = this.hoveredHandle && this.hoveredHandle.kind === h.kind && this.hoveredHandle.index === h.index;
            const sz = isHover ? 0.22 : 0.16;
            const col = h.kind === "rotate" ? "#16a34a" : "#f97316";
            this.drawCube(boxMatrix(h.pos[0], h.pos[1], h.pos[2], sz, sz, sz), col, 1.0, 1.0, 0.0);

            if (h.kind === "rotate") {
              const centerTop = [selObj.x, h.pos[1], selObj.z];
              const mid = [(centerTop[0] + h.pos[0]) * 0.5, h.pos[1], (centerTop[2] + h.pos[2]) * 0.5];
              const distLine = Math.hypot(h.pos[0] - centerTop[0], h.pos[2] - centerTop[2]);
              const angDeg = Math.atan2(h.pos[0] - centerTop[0], h.pos[2] - centerTop[2]) * R2D;
              this.drawCube(
                M4.mul(M4.mul(M4.T(mid[0], mid[1], mid[2]), M4.RY(angDeg)), M4.S(0.03, 0.03, distLine)),
                "#16a34a", 0.9, 1.0, 0.0
              );
            }
          });
        } else if (selWall) {
          const wHandles = engine.getWallHandles3D(selWall);
          wHandles.forEach(h => {
            const isHover = this.hoveredHandle && this.hoveredHandle.kind === h.kind;
            const sz = isHover ? 0.25 : 0.19;
            this.drawCube(boxMatrix(h.pos[0], h.pos[1], h.pos[2], sz, sz, sz), "#06b6d4", 1.0, 1.0, 0.0);
          });
        }
        gl.enable(gl.DEPTH_TEST);
      }

      gl.flush();
    }
  };

  let frameCount = 0;
  let lastFpsTime = performance.now();

  function loop(now) {
    renderer.renderFrame(now);
    frameCount++;
    if (now - lastFpsTime >= 500) {
      const fps = Math.round((frameCount * 1000) / (now - lastFpsTime));
      document.getElementById("stFps").textContent = String(fps);
      document.getElementById("stDist").textContent = `${engine.state.cam.dist.toFixed(1)} m`;
      frameCount = 0;
      lastFpsTime = now;
    }
    requestAnimationFrame(loop);
  }

  window.Editor3D.gl = gl;
  window.Editor3D.renderer = renderer;
  window.Editor3D.renderFrame = () => renderer.renderFrame(performance.now());
  requestAnimationFrame(loop);
})();