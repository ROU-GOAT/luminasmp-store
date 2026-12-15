const Player3D = (() => {
  const PARTS = [
    { name: "head", uv: [0, 0], over: [32, 0], size: [8, 8, 8], c: [0, 12, 0], pivot: [0, 8, 0], grow: 0.5 },
    { name: "body", uv: [16, 16], over: [16, 32], size: [8, 12, 4], c: [0, 2, 0], pivot: [0, 2, 0], grow: 0.25 },
    { name: "armR", uv: [40, 16], over: [40, 32], size: [4, 12, 4], c: [-6, 2, 0], pivot: [-6, 8, 0], grow: 0.25 },
    { name: "armL", uv: [32, 48], over: [48, 48], size: [4, 12, 4], c: [6, 2, 0], pivot: [6, 8, 0], grow: 0.25 },
    { name: "legR", uv: [0, 16], over: [0, 32], size: [4, 12, 4], c: [-2, -10, 0], pivot: [-2, -4, 0], grow: 0.25 },
    { name: "legL", uv: [16, 48], over: [0, 48], size: [4, 12, 4], c: [2, -10, 0], pivot: [2, -4, 0], grow: 0.25 }
  ];

  const VS = "attribute vec3 p;attribute vec2 t;attribute vec3 n;uniform mat4 uProj,uView,uPart;varying vec2 vt;varying float vl;void main(){vec4 w=uPart*vec4(p,1.0);gl_Position=uProj*uView*w;vt=t;vec3 nn=normalize(mat3(uView)*mat3(uPart)*n);vl=0.62+0.38*max(dot(nn,normalize(vec3(0.35,0.75,0.55))),0.0)+0.08*nn.y;}";
  const FS = "precision mediump float;uniform sampler2D uTex;varying vec2 vt;varying float vl;void main(){vec4 c=texture2D(uTex,vt);if(c.a<0.5)discard;gl_FragColor=vec4(c.rgb*min(vl,1.0),1.0);}";

  const I = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const mul = (a, b) => {
    const o = new Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
    return o;
  };
  const tr = (x, y, z) => { const m = I(); m[12] = x; m[13] = y; m[14] = z; return m; };
  const rx = a => { const m = I(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; };
  const ry = a => { const m = I(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; };
  const rz = a => { const m = I(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; };
  const persp = (fov, asp, n, f) => {
    const t = 1 / Math.tan(fov / 2), m = new Array(16).fill(0);
    m[0] = t / asp; m[5] = t; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = 2 * f * n / (n - f);
    return m;
  };
  const rad = d => d * Math.PI / 180;

  function boxData(uv, size, grow, c) {
    const w = size[0] + grow * 2, h = size[1] + grow * 2, d = size[2] + grow * 2;
    const [u, v] = uv;
    const [W, H, D] = size;
    const hw = w / 2, hh = h / 2, hd = d / 2;
    const defs = [
      [[-hw, hh, hd], [w, 0, 0], [0, -h, 0], [u + D, v + D, W, H], [0, 0, 1]],
      [[hw, hh, -hd], [-w, 0, 0], [0, -h, 0], [u + 2 * D + W, v + D, W, H], [0, 0, -1]],
      [[-hw, hh, -hd], [0, 0, d], [0, -h, 0], [u, v + D, D, H], [-1, 0, 0]],
      [[hw, hh, hd], [0, 0, -d], [0, -h, 0], [u + D + W, v + D, D, H], [1, 0, 0]],
      [[-hw, hh, -hd], [w, 0, 0], [0, 0, d], [u + D, v, W, D], [0, 1, 0]],
      [[-hw, -hh, hd], [w, 0, 0], [0, 0, -d], [u + D + W, v, W, D], [0, -1, 0]]
    ];
    const out = [];
    defs.forEach(([p0, ua, va, r, n]) => {
      const corners = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => ({
        p: [p0[0] + ua[0] * a + va[0] * b + c[0], p0[1] + ua[1] * a + va[1] * b + c[1], p0[2] + ua[2] * a + va[2] * b + c[2]],
        t: [(r[0] + r[2] * a) / 64, (r[1] + r[3] * b) / 64]
      }));
      [0, 1, 2, 0, 2, 3].forEach(i => out.push(...corners[i].p, ...corners[i].t, ...n));
    });
    return out;
  }

  function mount(stage, opts = {}) {
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;z-index:2;display:block";
    stage.appendChild(canvas);
    const gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true }) || canvas.getContext("experimental-webgl");
    if (!gl) return { setSkin() {} };

    const compile = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    const loc = n => gl.getAttribLocation(prog, n);
    const uni = n => gl.getUniformLocation(prog, n);

    const parts = PARTS.map(p => {
      const data = new Float32Array([...boxData(p.uv, p.size, 0, p.c), ...boxData(p.over, p.size, p.grow, p.c)]);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      return { name: p.name, buf, count: data.length / 8, pivot: p.pivot };
    });

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);

    const uProj = uni("uProj"), uView = uni("uView"), uPart = uni("uPart"), uTex = uni("uTex");
    const aP = loc("p"), aT = loc("t"), aN = loc("n");
    gl.enableVertexAttribArray(aP);
    gl.enableVertexAttribArray(aT);
    gl.enableVertexAttribArray(aN);
    gl.uniform1i(uTex, 0);

    let yaw = opts.yaw ?? -28, pitch = -8, dragging = false, lastX = 0, vel = 0, idle = true, t0 = performance.now();
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cw = 0, ch = 0;

    function resize() {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
      if (w !== cw || h !== ch) { cw = w; ch = h; canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    }

    function draw(t) {
      resize();
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const fov = rad(30), asp = cw / ch;
      const dist = Math.max(19, 11 / asp) / Math.tan(fov / 2) * 1.22;
      const view = mul(tr(0, -1.5, -dist), mul(rx(rad(-pitch)), ry(rad(yaw))));
      gl.uniformMatrix4fv(uProj, false, persp(fov, asp, 10, 400));
      gl.uniformMatrix4fv(uView, false, view);
      const sw = still ? 0 : Math.sin((t - t0) / 700) * 26;
      const rot = {
        armR: [sw, 3], armL: [-sw, -3], legR: [-sw * 0.8, 0], legL: [sw * 0.8, 0],
        head: [still ? 0 : Math.sin((t - t0) / 1900) * 4, 0], body: [0, 0]
      };
      parts.forEach(p => {
        const [a, z] = rot[p.name];
        const m = mul(tr(p.pivot[0], p.pivot[1], p.pivot[2]), mul(rx(rad(a)), mul(rz(rad(z)), tr(-p.pivot[0], -p.pivot[1], -p.pivot[2]))));
        gl.uniformMatrix4fv(uPart, false, m);
        gl.bindBuffer(gl.ARRAY_BUFFER, p.buf);
        gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 32, 0);
        gl.vertexAttribPointer(aT, 2, gl.FLOAT, false, 32, 12);
        gl.vertexAttribPointer(aN, 3, gl.FLOAT, false, 32, 20);
        gl.drawArrays(gl.TRIANGLES, 0, p.count);
      });
    }

    function loop(t) {
      if (!dragging) {
        if (Math.abs(vel) > 0.05) { yaw += vel; vel *= 0.94; }
        else if (idle && !still) yaw += 0.12;
      }
      draw(t);
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);

    stage.addEventListener("pointerdown", e => { dragging = true; idle = false; lastX = e.clientX; vel = 0; stage.setPointerCapture(e.pointerId); });
    stage.addEventListener("pointermove", e => { if (!dragging) return; const dx = e.clientX - lastX; lastX = e.clientX; yaw += dx * 0.6; vel = dx * 0.6; });
    const end = () => { dragging = false; };
    stage.addEventListener("pointerup", end);
    stage.addEventListener("pointercancel", end);
    stage.addEventListener("keydown", e => {
      if (e.key === "ArrowLeft") { yaw -= 15; idle = false; e.preventDefault(); }
      if (e.key === "ArrowRight") { yaw += 15; idle = false; e.preventDefault(); }
    });

    function mirrorLimb(ctx, src, sx, sy, dx, dy) {
      const flip = (fx, fy, w, h, tx, ty) => {
        ctx.save();
        ctx.translate(tx + w, ty);
        ctx.scale(-1, 1);
        ctx.drawImage(src, fx, fy, w, h, 0, 0, w, h);
        ctx.restore();
      };
      flip(sx + 4, sy, 4, 4, dx + 4, dy);
      flip(sx + 8, sy, 4, 4, dx + 8, dy);
      flip(sx, sy + 4, 4, 12, dx + 8, dy + 4);
      flip(sx + 4, sy + 4, 4, 12, dx + 4, dy + 4);
      flip(sx + 8, sy + 4, 4, 12, dx, dy + 4);
      flip(sx + 12, sy + 4, 4, 12, dx + 12, dy + 4);
    }

    function widenArm(ctx, src, u, v) {
      const put = (fx, fy, fw, fh, tx, ty, tw) => ctx.drawImage(src, fx, fy, fw, fh, tx, ty, tw, fh);
      ctx.clearRect(u, v, 16, 16);
      put(u + 4, v, 3, 4, u + 4, v, 4);
      put(u + 7, v, 3, 4, u + 8, v, 4);
      put(u, v + 4, 4, 12, u, v + 4, 4);
      put(u + 4, v + 4, 3, 12, u + 4, v + 4, 4);
      put(u + 7, v + 4, 4, 12, u + 8, v + 4, 4);
      put(u + 11, v + 4, 3, 12, u + 12, v + 4, 4);
    }

    function normalize(img) {
      const w = img.naturalWidth, h = img.naturalHeight;
      if (w < 64 || h < 32 || w !== 64 * Math.round(w / 64) || (h !== w && h !== w / 2)) return null;
      const k = w / 64;
      const raw = document.createElement("canvas");
      raw.width = w;
      raw.height = h;
      const rc = raw.getContext("2d");
      rc.imageSmoothingEnabled = false;
      rc.drawImage(img, 0, 0);
      const base = document.createElement("canvas");
      base.width = 64;
      base.height = 64;
      const bc = base.getContext("2d");
      bc.imageSmoothingEnabled = false;
      bc.drawImage(raw, 0, 0, w, h, 0, 0, 64, h / k);
      const legacy = h === w / 2;
      if (legacy) {
        const snap = document.createElement("canvas");
        snap.width = 64;
        snap.height = 64;
        snap.getContext("2d").drawImage(base, 0, 0);
        mirrorLimb(bc, snap, 0, 16, 16, 48);
        mirrorLimb(bc, snap, 40, 16, 32, 48);
      } else {
        const probe = bc.getImageData(47, 20, 1, 12).data;
        let slim = true;
        for (let i = 3; i < probe.length; i += 4) if (probe[i] !== 0) { slim = false; break; }
        if (slim) {
          const snap = document.createElement("canvas");
          snap.width = 64;
          snap.height = 64;
          snap.getContext("2d").drawImage(base, 0, 0);
          widenArm(bc, snap, 40, 16);
          widenArm(bc, snap, 40, 32);
          widenArm(bc, snap, 32, 48);
          widenArm(bc, snap, 48, 48);
        }
      }
      return base;
    }

    function paint(src) {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    }

    function load(src, ok, bad) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        let out = null;
        try { out = normalize(img); } catch (e) { out = null; }
        if (out) ok(out); else bad();
      };
      img.onerror = bad;
      img.src = src;
    }

    let token = 0;
    function steve() { load("/steve.png", paint, () => {}); }
    function setSkin(name) {
      const clean = (name || "").replace(/^\./, "");
      const mine = ++token;
      if (!/^[A-Za-z0-9_]{2,16}$/.test(clean)) { steve(); return; }
      load(`/api/skin?name=${encodeURIComponent(clean)}`, c => { if (mine === token) paint(c); }, () => { if (mine === token) steve(); });
    }
    setSkin(opts.name);
    return { setSkin };
  }

  return { mount };
})();
