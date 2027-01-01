// The sky behind every page of Work: a nebula in Work's gold that slowly
// churns, stars in three depths that twinkle and shift a little with the
// pointer, and now and then a shooting star. Orthobro's live sky, as Homie
// carried it into Ohana (dd0d870) and the library (baa215a), in Work's gold
// (his note, 27 Dec 2026: each app's nebula matches its accent). Drawn into WorkShell's .sky, which keeps the still
// picture where WebGL is missing. Our own code, nothing fetched. With reduced
// motion it stands still: one frame of each, drawn again only on a resize.
//
// A phone's address bar sliding away is not a resize (command#110): the
// canvases are as tall as the screen without the bar (100lvh) and are measured
// themselves, never innerHeight, so nothing moves and the foot is already
// drawn when the bar goes. A real resize keeps the same stars.

// Work's gold, built round its accent (#f5b83d): deep bronze, amber, old
// gold, gold, pale gold. No red, so it never reads as the library's crimson.
const COLS =
  'const vec3 C0 = vec3(0.12, 0.06, 0.01); const vec3 C1 = vec3(0.5, 0.3, 0.05); const vec3 C2 = vec3(0.66, 0.46, 0.1); const vec3 C3 = vec3(0.96, 0.74, 0.26); const vec3 C4 = vec3(1.0, 0.93, 0.72);';
/** Kept dark, so gold buttons and small words stay readable over it. */
const STRENGTH = '0.3';
/** Which part of the endless nebula is overhead: chosen to sit well on a phone and a PC. */
const PLACE = '141.0, 75.0';
const TINTS = ['255,255,255', '255,244,222', '255,234,196', '255,224,170'];
const TRAIL = '255,206,130';
const HEAD = '255,248,228';

const FRAGMENT = `
  precision highp float;
  ${COLS}
  uniform vec2 uRes; uniform float uT; uniform vec2 uPtr;
  // Whole numbers only, never past 710,000, so exact in highp however a phone's
  // compiler rearranges the sums. A hash of fractions tore along cell edges.
  float wrap(float x) { return x - floor(x / 289.0 + 0.5) * 289.0; }
  float perm(float x) { return wrap((34.0 * x + 1.0) * x); }
  float hash(vec2 p) { return perm(wrap(perm(wrap(p.x)) + wrap(p.y))) / 289.0 + 0.5; }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
    for (int i = 0; i < 6; i++) { v += a * noise(p); p = m * p; a *= 0.5; }
    return v;
  }
  float blob(vec2 uv, vec2 c, float s) { vec2 d = (uv - c) * vec2(uRes.x / uRes.y, 1.0); return exp(-dot(d, d) / (s * s)); }
  void main() {
    vec2 uv = gl_FragCoord.xy / uRes;
    vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y + uPtr * 0.025 + vec2(${PLACE});
    float t = uT * 0.018;
    vec2 q = vec2(fbm(p * 1.5 + t), fbm(p * 1.5 + vec2(5.2, 1.3) - t));
    vec2 r = vec2(fbm(p * 1.5 + 3.0 * q + vec2(1.7, 9.2) + t * 1.4), fbm(p * 1.5 + 3.0 * q + vec2(8.3, 2.8) - t * 1.1));
    float f = fbm(p * 1.5 + 3.2 * r);
    float where = max(blob(uv, vec2(0.92, 0.9), 0.95), blob(uv, vec2(0.04, 0.06), 0.8)) + 0.05;
    vec3 col = mix(C0, C1, clamp(f * f * 2.2, 0.0, 1.0));
    col = mix(col, C2, smoothstep(0.62, 0.86, length(q)));
    col = mix(col, C3, smoothstep(0.58, 0.74, r.x));
    float dust = smoothstep(0.25, 0.75, fbm(p * 4.0 + r * 2.0 - t));
    float glow = pow(smoothstep(0.3, 0.82, f), 2.0) * 5.5 * where * (0.8 + 0.2 * sin(uT * 0.35)) * mix(0.25, 1.0, dust);
    vec3 sky = col * glow;
    sky += mix(col, C4, 0.4) * pow(smoothstep(0.55, 0.9, f), 3.0) * 3.2 * where;
    sky += col * pow(smoothstep(0.45, 0.85, r.y), 2.0) * 2.2 * where * dust;
    sky = vec3(1.0) - exp(-sky * 1.35 * ${STRENGTH});
    gl_FragColor = vec4(sky, 1.0);
  }`;

/** x and y are shares of the sky's width and height, r is in CSS pixels. */
interface Star {
  x: number;
  y: number;
  r: number;
  depth: number;
  tint: string;
  base: number;
  speed: number;
  phase: number;
}

interface Meteor {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  span: number;
  len: number;
}

/** Starts the sky in host; returns what stops it and takes its canvases away. */
export function startSky(host: HTMLElement): () => void {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stops: Array<() => void> = [];
  const listen = <K extends keyof WindowEventMap>(type: K, fn: (e: WindowEventMap[K]) => void) => {
    addEventListener(type, fn);
    stops.push(() => removeEventListener(type, fn));
  };
  const onVisible = (fn: () => void) => {
    const handler = () => {
      if (!document.hidden) fn();
    };
    document.addEventListener('visibilitychange', handler);
    stops.push(() => document.removeEventListener('visibilitychange', handler));
  };
  const make = (z: number) => {
    const c = document.createElement('canvas');
    c.setAttribute('aria-hidden', 'true');
    c.style.cssText = `position:absolute;top:0;left:0;width:100%;height:100vh;height:100lvh;pointer-events:none;z-index:${z}`;
    host.append(c);
    stops.push(() => c.remove());
    return c;
  };
  let live = true;
  stops.push(() => {
    live = false;
  });

  // The nebulae: one WebGL shader over the whole screen, drawn at reduced
  // size (it is soft anyway) and at most thirty times a second, to spare phones.
  const space = make(0);
  const gl = space.getContext('webgl', { antialias: false, alpha: false });
  if (!gl) {
    space.remove();
  } else {
    const shader = (type: number, src: string) => {
      const o = gl.createShader(type)!;
      gl.shaderSource(o, src);
      gl.compileShader(o);
      return o;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }'));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aLoc = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(aLoc);
    gl.vertexAttribPointer(aLoc, 2, gl.FLOAT, false, 0, 0);
    const uRes = gl.getUniformLocation(prog, 'uRes');
    const uT = gl.getUniformLocation(prog, 'uT');
    const uPtr = gl.getUniformLocation(prog, 'uPtr');
    let ptrX = 0,
      ptrY = 0,
      easeX = 0,
      easeY = 0,
      lastDraw = -Infinity;
    listen('pointermove', (e) => {
      ptrX = e.clientX / innerWidth - 0.5;
      ptrY = 0.5 - e.clientY / innerHeight;
    });
    const paint = (now: number) => {
      if (!live) return;
      if (now - lastDraw >= 33) {
        lastDraw = now;
        const scale = space.clientWidth < 700 ? 0.5 : 0.65;
        const w = Math.round(space.clientWidth * scale),
          h = Math.round(space.clientHeight * scale);
        if (space.width !== w || space.height !== h) {
          space.width = w;
          space.height = h;
        }
        if (!still) {
          easeX += (ptrX - easeX) * 0.08;
          easeY += (ptrY - easeY) * 0.08;
        }
        gl.viewport(0, 0, w, h);
        gl.uniform2f(uRes, w, h);
        gl.uniform1f(uT, still ? 40 : 40 + now / 1000);
        gl.uniform2f(uPtr, easeX, easeY);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      if (!still && !document.hidden) requestAnimationFrame(paint);
    };
    onVisible(() => !still && requestAnimationFrame(paint));
    listen('resize', () => {
      if (still) {
        lastDraw = -Infinity;
        requestAnimationFrame(paint);
      }
    });
    requestAnimationFrame(paint);
  }

  // The stars and the shooting stars, on a 2D canvas over the nebula.
  const canvas = make(1);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    let w = 0,
      h = 0,
      dpr = 1,
      stars: Star[] = [],
      meteors: Meteor[] = [],
      nextMeteor = 1500,
      last = performance.now();
    let px = 0,
      py = 0,
      tx = 0,
      ty = 0;

    const star = (): Star => {
      const depth = Math.random() < 0.7 ? 0 : Math.random() < 0.7 ? 1 : 2;
      return {
        x: Math.random(),
        y: Math.random(),
        r: 0.35 + Math.random() * (0.5 + depth * 0.7),
        depth,
        tint: TINTS[Math.floor(Math.random() * TINTS.length)],
        base: 0.35 + Math.random() * 0.55,
        speed: 0.6 + Math.random() * 2.2,
        phase: Math.random() * Math.PI * 2,
      };
    };

    /** Fits the canvas to the sky, keeping the stars there are. False when nothing changed. */
    const fit = () => {
      const ratio = Math.min(devicePixelRatio || 1, 2);
      const width = Math.round(canvas.clientWidth * ratio),
        height = Math.round(canvas.clientHeight * ratio);
      if (width === w && height === h && ratio === dpr) return false;
      dpr = ratio;
      w = canvas.width = width;
      h = canvas.height = height;
      const count = Math.round((canvas.clientWidth * canvas.clientHeight) / 2600);
      stars = Array.from({ length: count }, (_, i) => stars[i] ?? star());
      return true;
    };

    const meteor = () => {
      const fromLeft = Math.random() < 0.5;
      const angle = (fromLeft ? 1 : -1) * (0.35 + Math.random() * 0.35);
      const speed = (0.9 + Math.random() * 0.9) * dpr;
      meteors.push({
        x: fromLeft ? Math.random() * w * 0.6 : w * 0.4 + Math.random() * w * 0.6,
        y: Math.random() * h * 0.45,
        vx: Math.cos(angle) * speed * (fromLeft ? 1 : -1),
        vy: Math.abs(Math.sin(angle)) * speed + 0.25 * dpr,
        life: 0,
        span: 900 + Math.random() * 700,
        len: (120 + Math.random() * 160) * dpr,
      });
    };

    const frame = (now: number) => {
      if (!live) return;
      const dt = Math.min(now - last, 50);
      last = now;
      tx += (px - tx) * 0.04;
      ty += (py - ty) * 0.04;
      ctx.clearRect(0, 0, w, h);
      const t = now / 1000;
      for (const s of stars) {
        const tw = still ? s.base : s.base * (0.55 + 0.45 * Math.sin(t * s.speed + s.phase));
        const shift = (s.depth + 1) * 6 * dpr;
        const x = (s.x * w + tx * shift + w) % w,
          y = (s.y * h + ty * shift + h) % h,
          r = s.r * dpr;
        ctx.fillStyle = `rgba(${s.tint},${tw})`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        if (s.depth === 2 && tw > 0.75) {
          // The nearest bright stars flare into a soft cross of light.
          ctx.strokeStyle = `rgba(${s.tint},${(tw - 0.75) * 1.6})`;
          ctx.lineWidth = 0.6 * dpr;
          const k = r * 6;
          ctx.beginPath();
          ctx.moveTo(x - k, y);
          ctx.lineTo(x + k, y);
          ctx.moveTo(x, y - k);
          ctx.lineTo(x, y + k);
          ctx.stroke();
        }
      }
      if (!still) {
        nextMeteor -= dt;
        if (nextMeteor <= 0) {
          meteor();
          nextMeteor = 2500 + Math.random() * 4500;
        }
        meteors = meteors.filter((m) => (m.life += dt) < m.span);
        for (const m of meteors) {
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          const fade = Math.sin((m.life / m.span) * Math.PI);
          const n = Math.hypot(m.vx, m.vy);
          const ex = m.x - (m.vx / n) * m.len,
            ey = m.y - (m.vy / n) * m.len;
          const g = ctx.createLinearGradient(m.x, m.y, ex, ey);
          g.addColorStop(0, `rgba(${HEAD},${0.95 * fade})`);
          g.addColorStop(0.25, `rgba(${TRAIL},${0.45 * fade})`);
          g.addColorStop(1, `rgba(${TRAIL},0)`);
          ctx.strokeStyle = g;
          ctx.lineWidth = 1.6 * dpr;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(m.x, m.y);
          ctx.lineTo(ex, ey);
          ctx.stroke();
          ctx.fillStyle = `rgba(255,255,255,${fade})`;
          ctx.beginPath();
          ctx.arc(m.x, m.y, 1.8 * dpr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (!still && !document.hidden) requestAnimationFrame(frame);
    };

    listen('resize', () => {
      if (fit() && still) requestAnimationFrame(frame);
    });
    listen('pointermove', (e) => {
      px = e.clientX / innerWidth - 0.5;
      py = e.clientY / innerHeight - 0.5;
    });
    onVisible(() => {
      if (still) return;
      last = performance.now();
      requestAnimationFrame(frame);
    });
    fit();
    requestAnimationFrame(frame);
  }

  return () => {
    for (const stop of stops.splice(0)) stop();
  };
}
