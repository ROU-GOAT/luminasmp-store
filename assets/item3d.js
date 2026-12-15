const Item3D = (() => {
  const VS = "attribute vec3 p;attribute vec2 t;attribute float g;attribute vec3 n;uniform mat4 uProj,uView;varying vec2 vt;varying float vl;varying float vg;void main(){gl_Position=uProj*uView*vec4(p,1.0);vt=t;vg=g;vec3 nn=normalize(mat3(uView)*n);vl=0.55+0.45*max(dot(nn,normalize(vec3(0.35,0.75,0.6))),0.0)+0.06*nn.y;}";
  const FS = "precision mediump float;uniform sampler2D uTex;uniform float uFrames,uFrame,uMix;varying vec2 vt;varying float vl;varying float vg;void main(){float f0=floor(uFrame);float f1=mod(f0+1.0,uFrames);vec4 a=texture2D(uTex,vec2(vt.x,(vt.y+f0)/uFrames));vec4 b=texture2D(uTex,vec2(vt.x,(vt.y+f1)/uFrames));vec4 c=mix(a,b,uMix*fract(uFrame));if(c.a<0.3)discard;vec3 col=vg>0.5?c.rgb*1.12:c.rgb*min(vl,1.0);gl_FragColor=vec4(col,1.0);}";
  const rad = d => d * Math.PI / 180;
  const mul = (a, b) => {
    const o = new Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
    return o;
  };
  const tr = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
  const rx = a => [1, 0, 0, 0, 0, Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1];
  const ry = a => [Math.cos(a), 0, -Math.sin(a), 0, 0, 1, 0, 0, Math.sin(a), 0, Math.cos(a), 0, 0, 0, 0, 1];
  const rz = a => [Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const persp = (fov, asp, n, f) => {
    const t = 1 / Math.tan(fov / 2);
    return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0];
  };

  function rotate(pt, rot) {
    if (!rot) return pt;
    const a = rad(rot.angle), o = rot.origin;
    const x = pt[0] - o[0], y = pt[1] - o[1], z = pt[2] - o[2];
    const c = Math.cos(a), s = Math.sin(a);
    if (rot.axis === "x") return [x + o[0], y * c - z * s + o[1], y * s + z * c + o[2]];
    if (rot.axis === "y") return [x * c + z * s + o[0], y + o[1], -x * s + z * c + o[2]];
    return [x * c - y * s + o[0], x * s + y * c + o[1], z + o[2]];
  }

  function faces(f, t) {
    const [fx, fy, fz] = f, [tx, ty, tz] = t;
    return {
      north: { c: [[tx, ty, fz], [fx, ty, fz], [fx, fy, fz], [tx, fy, fz]], n: [0, 0, -1] },
      south: { c: [[fx, ty, tz], [tx, ty, tz], [tx, fy, tz], [fx, fy, tz]], n: [0, 0, 1] },
      east: { c: [[tx, ty, tz], [tx, ty, fz], [tx, fy, fz], [tx, fy, tz]], n: [1, 0, 0] },
      west: { c: [[fx, ty, fz], [fx, ty, tz], [fx, fy, tz], [fx, fy, fz]], n: [-1, 0, 0] },
      up: { c: [[fx, ty, fz], [tx, ty, fz], [tx, ty, tz], [fx, ty, tz]], n: [0, 1, 0] },
      down: { c: [[fx, fy, tz], [tx, fy, tz], [tx, fy, fz], [fx, fy, fz]], n: [0, -1, 0] }
    };
  }

  function build(model) {
    const groups = {};
    for (const e of model.elements || []) {
      const glow = e.shade === false ? 1 : 0;
      const box = faces(e.from, e.to);
      for (const [name, face] of Object.entries(e.faces || {})) {
        const key = (face.texture || "").replace("#", "");
        const geo = box[name];
        if (!geo) continue;
        const [u0, v0, u1, v1] = face.uv || [0, 0, 16, 16];
        const uv = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => [u / 16, v / 16]);
        const pts = geo.c.map(p => rotate(p, e.rotation));
        const nr = rotate([geo.n[0] + 8, geo.n[1] + 8, geo.n[2] + 8], e.rotation ? { ...e.rotation, origin: [8, 8, 8] } : null).map(v => v - 8);
        const out = groups[key] || (groups[key] = []);
        for (const i of [0, 1, 2, 0, 2, 3]) {
          const p = pts[i];
          out.push(p[0] - 8, p[1] - 8, p[2] - 8, uv[i][0], uv[i][1], glow, nr[0], nr[1], nr[2]);
        }
      }
    }
    return groups;
  }

  function mount(stage, opts = {}) {
    const canvas = document.createElement("canvas");
    canvas.dataset.item = "1";
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;z-index:2;display:block";
    stage.appendChild(canvas);
    const gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) return { show() {}, canvas };
    const compile = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    const aP = gl.getAttribLocation(prog, "p"), aT = gl.getAttribLocation(prog, "t"), aG = gl.getAttribLocation(prog, "g"), aN = gl.getAttribLocation(prog, "n");
    [aP, aT, aG, aN].forEach(a => gl.enableVertexAttribArray(a));
    const uProj = gl.getUniformLocation(prog, "uProj"), uView = gl.getUniformLocation(prog, "uView");
    const uFrames = gl.getUniformLocation(prog, "uFrames"), uFrame = gl.getUniformLocation(prog, "uFrame"), uMix = gl.getUniformLocation(prog, "uMix");
    gl.uniform1i(gl.getUniformLocation(prog, "uTex"), 0);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);

    const cache = {};
    let parts = [];
    let yaw = 20, pitch = 8, dragging = false, lastX = 0, vel = 0, idle = true;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cw = 0, ch = 0, active = false;

    function texture(url) {
      return new Promise(res => {
        const img = new Image();
        img.onload = () => {
          const tex = gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
          res({ tex, frames: Math.max(1, Math.round(img.naturalHeight / img.naturalWidth)) });
        };
        img.onerror = () => res(null);
        img.src = url;
      });
    }

    async function load(name) {
      if (cache[name]) return cache[name];
      const base = opts.base || "/models/";
      const model = await (await fetch(`${base}${name}.json`)).json();
      const groups = build(model);
      const out = [];
      for (const [key, data] of Object.entries(groups)) {
        const ref = (model.textures[key] || "").split("/").pop();
        const t = await texture(`${base}tex/${ref}.png`);
        if (!t) continue;
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
        out.push({ buf, count: data.length / 9, tex: t.tex, frames: t.frames });
      }
      return (cache[name] = out);
    }

    function resize() {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
      if (w !== cw || h !== ch) { cw = w; ch = h; canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    }

    function draw(t) {
      resize();
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (!parts.length) return;
      const fov = rad(30), asp = cw / ch;
      const dist = Math.max(24, 14 / asp) / Math.tan(fov / 2) * 0.62;
      const bob = still ? 0 : Math.sin(t / 900) * 0.8;
      const view = mul(tr(0, bob, -dist), mul(rx(rad(-pitch)), mul(ry(rad(yaw)), rz(rad(opts.tilt ?? -18)))));
      gl.uniformMatrix4fv(uProj, false, persp(fov, asp, 1, 400));
      gl.uniformMatrix4fv(uView, false, view);
      const frame = still ? 0 : t / 100;
      for (const p of parts) {
        gl.bindTexture(gl.TEXTURE_2D, p.tex);
        gl.uniform1f(uFrames, p.frames);
        gl.uniform1f(uFrame, p.frames > 1 ? frame % p.frames : 0);
        gl.uniform1f(uMix, p.frames > 1 ? 1 : 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, p.buf);
        gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 36, 0);
        gl.vertexAttribPointer(aT, 2, gl.FLOAT, false, 36, 12);
        gl.vertexAttribPointer(aG, 1, gl.FLOAT, false, 36, 20);
        gl.vertexAttribPointer(aN, 3, gl.FLOAT, false, 36, 24);
        gl.drawArrays(gl.TRIANGLES, 0, p.count);
      }
    }

    function loop(t) {
      if (active) {
        if (!dragging) {
          if (Math.abs(vel) > 0.05) { yaw += vel; vel *= 0.94; }
          else if (idle && !still) yaw += 0.35;
        }
        draw(t);
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);

    stage.addEventListener("pointerdown", e => { if (!active) return; dragging = true; idle = false; lastX = e.clientX; vel = 0; });
    stage.addEventListener("pointermove", e => { if (!dragging) return; const dx = e.clientX - lastX; lastX = e.clientX; yaw += dx * 0.6; vel = dx * 0.6; });
    const end = () => { dragging = false; };
    stage.addEventListener("pointerup", end);
    stage.addEventListener("pointercancel", end);
    stage.addEventListener("keydown", e => {
      if (!active) return;
      if (e.key === "ArrowLeft") { yaw -= 15; idle = false; }
      if (e.key === "ArrowRight") { yaw += 15; idle = false; }
    });

    return {
      canvas,
      async show(name) {
        active = !!name;
        canvas.style.display = active ? "block" : "none";
        if (!active) return;
        parts = await load(name);
        idle = true;
      }
    };
  }

  return { mount };
})();
