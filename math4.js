window.Editor3D = window.Editor3D || {};

(() => {
  "use strict";

  const D2R = Math.PI / 180;
  const R2D = 180 / Math.PI;

  const M4 = {
    id() {
      return [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
    },
    mul(a, b) {
      const out = new Array(16);
      for (let col = 0; col < 4; col++) {
        const b0 = b[col*4+0], b1 = b[col*4+1], b2 = b[col*4+2], b3 = b[col*4+3];
        out[col*4+0] = a[0]*b0 + a[4]*b1 + a[8]*b2  + a[12]*b3;
        out[col*4+1] = a[1]*b0 + a[5]*b1 + a[9]*b2  + a[13]*b3;
        out[col*4+2] = a[2]*b0 + a[6]*b1 + a[10]*b2 + a[14]*b3;
        out[col*4+3] = a[3]*b0 + a[7]*b1 + a[11]*b2 + a[15]*b3;
      }
      return out;
    },
    T(tx, ty, tz) {
      return [1,0,0,0, 0,1,0,0, 0,0,1,0, tx,ty,tz,1];
    },
    S(sx, sy, sz) {
      return [sx,0,0,0, 0,sy,0,0, 0,0,sz,0, 0,0,0,1];
    },
    RY(deg) {
      const a = deg * D2R;
      const c = Math.cos(a), s = Math.sin(a);
      return [
         c, 0, s, 0,
         0, 1, 0, 0,
        -s, 0, c, 0,
         0, 0, 0, 1
      ];
    },
    persp(fovDeg, aspect, near, far) {
      const f = 1 / Math.tan((fovDeg * D2R) * 0.5);
      const nf = 1 / (near - far);
      return [
        f / aspect, 0, 0, 0,
        0, f, 0, 0,
        0, 0, (far + near) * nf, -1,
        0, 0, 2 * far * near * nf, 0
      ];
    },
    look(eye, target, up) {
      const zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
      const zLen = Math.hypot(zx, zy, zz) || 1;
      const fz = zx / zLen, fy = zy / zLen, fz2 = zz / zLen;

      let rx = up[1]*fz2 - up[2]*fy;
      let ry = up[2]*fz  - up[0]*fz2;
      let rz = up[0]*fy  - up[1]*fz;
      const rLen = Math.hypot(rx, ry, rz) || 1;
      rx /= rLen; ry /= rLen; rz /= rLen;

      const ux = fy*rz - fz2*ry;
      const uy = fz2*rx - fz*rz;
      const uz = fz*ry - fy*rx;

      return [
        rx, ux, fz, 0,
        ry, uy, fy, 0,
        rz, uz, fz2, 0,
        -(rx*eye[0] + ry*eye[1] + rz*eye[2]),
        -(ux*eye[0] + uy*eye[1] + uz*eye[2]),
        -(fz*eye[0] + fy*eye[1] + fz2*eye[2]),
        1
      ];
    },
    transformPoint(m, x, y, z) {
      const w = m[3]*x + m[7]*y + m[11]*z + m[15] || 1;
      return [
        (m[0]*x + m[4]*y + m[8]*z  + m[12]) / w,
        (m[1]*x + m[5]*y + m[9]*z  + m[13]) / w,
        (m[2]*x + m[6]*y + m[10]*z + m[14]) / w
      ];
    }
  };

  function boxMatrix(cx, cy, cz, sx, sy, sz) {
    return M4.mul(M4.T(cx, cy, cz), M4.S(sx, sy, sz));
  }

  window.Editor3D.math = { D2R, R2D, M4, boxMatrix };
})();