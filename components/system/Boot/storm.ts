import { makeFleet } from "components/system/Boot/fleet";
import {
  oceanFragment,
  oceanVertex,
} from "components/system/Boot/stormShaders";

// 这个函数随 HTML 执行，不能引用应用包或外部资源。
const mountOcean = (
  vertex: string,
  fragment: string,
  fleet: typeof makeFleet
): void => {
  const boot = window.LifeOSBoot;
  const canvas = document.querySelector<HTMLCanvasElement>("#lifeos-sea");
  const screen = document.querySelector<HTMLElement>("#lifeos-boot");
  if (!boot || !canvas || !screen) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    powerPreference: "low-power",
  });
  if (!gl) return;
  // 软件光栅化时降低网格密度和像素上限，不记录或发送显卡信息。
  const debug = gl.getExtension("WEBGL_debug_renderer_info");
  const software = Boolean(
    debug &&
    /swiftshader|llvmpipe|softpipe|software rasterizer/i.test(
      String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
    )
  );
  const program = gl.createProgram();
  if (!program) return;
  const compile = (type: number, source: string): void => {
    const shader = gl.createShader(type);
    if (!shader) throw new Error("Cannot create ocean shader");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  };
  compile(gl.VERTEX_SHADER, vertex);
  compile(gl.FRAGMENT_SHADER, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const shaders = gl.getAttachedShaders(program) || [];
    const problem = shaders
      .map((shader) => gl.getShaderInfoLog(shader))
      .join(" ");
    gl.deleteProgram(program);
    throw new Error(`Cannot draw ocean: ${problem}`);
  }
  gl.useProgram(program);
  const uniform = (name: string): null | WebGLUniformLocation =>
    gl.getUniformLocation(program, name);
  const view = uniform("lens");
  const pass = uniform("pass");
  const eye = uniform("eye");
  const body = uniform("body");
  const light = uniform("lamp");
  const ship = uniform("ship");
  const storm = uniform("storm");
  const size = uniform("pixels");
  const time = uniform("clockTime");
  const dive = uniform("dive");
  const spray = uniform("wet");
  const rise = uniform("rise");
  const surface = uniform("wave[0]");
  const point = gl.getAttribLocation(program, "point");
  const color = gl.getAttribLocation(program, "tint");
  const { random } = Math;
  const texture = gl.createTexture();
  const noise = new Uint8ClampedArray(256 * 256 * 4);
  // 在整周期频率上叠加短波，法线取自同一高度场，纹理接缝处也保持连续。
  const field = new Float32Array(256 * 256);
  const sine = Float32Array.from({ length: 256 }, (_, i) =>
    Math.sin((i * Math.PI) / 128)
  );
  for (let i = 0; i < 48; i++) {
    const frequency = 4 * 11 ** (i / 48);
    const direction = (random() - 0.5) * 2.16;
    const dx = Math.round(frequency * Math.sin(direction));
    const dz = Math.round(frequency * Math.cos(direction));
    const seed = Math.floor(random() * 256);
    for (let z = 0; z < 256; z++) {
      let p = seed + dz * z + field.length;
      for (let x = 0; x < 256; x++, p += dx) {
        field[256 * z + x] += sine[p % 256] / frequency;
      }
    }
  }
  for (let i = 0; i < field.length; i++) {
    const x = i % 256;
    const dx =
      field[i + (x === 255 ? -255 : 1)] - field[i + (x === 0 ? 255 : -1)];
    const dz =
      field[(i + 256) % field.length] -
      field[(i + field.length - 256) % field.length];
    noise[4 * i] = random() * 255;
    noise[4 * i + 1] = 128 - dx * 270;
    noise[4 * i + 2] = 128 - dz * 216;
    noise[4 * i + 3] = 128 + field[i] * 78;
  }
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    256,
    256,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    new Uint8Array(noise.buffer)
  );
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  // 保存当前视野，雨滴和出水时的水膜从这一帧取样折射。
  const capture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, capture);
  gl.uniform1i(uniform("scene"), 1);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  // 网格在相机近处分布更密。船体、浮标和波峰由同一个深度缓冲区遮挡。
  const [vessel, buoy] = fleet();
  const coords = [-1, -1, 0, 0, 0, 0, 3, -1, 0, 0, 0, 0, -1, 3, 0, 0, 0, 0];
  const indices: number[] = [];
  const columns = software ? 64 : 216;
  const rows = software ? 68 : 218;
  for (let y = 0; y <= rows; y++) {
    for (let x = 0; x <= columns; x++) {
      coords.push(((2 * x) / columns - 1) * 1.28, y / rows, 0, 0, 0, 0);
      if (y && x) {
        const i = 3 + y * (columns + 1) + x;
        indices.push(
          i - columns - 2,
          i - columns - 1,
          i,
          i - columns - 2,
          i,
          i - 1
        );
      }
    }
  }
  const mesh = gl.createBuffer();
  const faces = gl.createBuffer();
  const start = coords.length / 6;
  gl.bindBuffer(gl.ARRAY_BUFFER, mesh);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([...coords, ...vessel, ...buoy]),
    gl.STATIC_DRAW
  );
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, faces);
  gl.bufferData(
    gl.ELEMENT_ARRAY_BUFFER,
    new Uint16Array(indices),
    gl.STATIC_DRAW
  );
  gl.enableVertexAttribArray(point);
  gl.vertexAttribPointer(point, 3, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(color);
  gl.vertexAttribPointer(color, 3, gl.FLOAT, false, 24, 12);

  // 水面法线、船体纵倾和镜头的上下运动共享同一组有方向的涌浪。
  const waves = new Float32Array([
    0.15, 0.37, 0.72, 0, -0.39, 0.55, 0.36, 0, 0.46, 0.85, 0.148, 0, -1.22,
    1.07, 0.092, 0, 0.8, 2.7, 0.06, 0, -2.94, 3.55, 0.027, 0, 4.16, 4.65, 0.015,
    0, -2.1, 9.6, 0.011, 0,
  ]);
  const phase = [random() * 6, random() * 6, 1.24, 2, 4.6, 3.9, 0.1, 2.3];
  const drift = [1.58, 2.02, 2.44, 3.15, 4.16, 5.31, 6.2, 7.73];
  const height = (x: number, z: number): number => {
    let elevation = 0;
    for (let i = 0; i < waves.length; i += 4) {
      const s = Math.sin(x * waves[i] + z * waves[i + 1] + waves[i + 3]);
      elevation += waves[i + 2] * (s + 0.24 * s * s);
    }
    return elevation;
  };
  const slope = (x: number, z: number, reach: number): number =>
    Math.atan2(height(x + reach, z) - height(x - reach, z), 2 * reach);
  const shipSide = random() > 0.5 ? -1 : 1;
  const spacing = 0.208 + random() * 0.133;
  const anchor = 0.085 + random() * 0.123;
  const shipZ = 56 + random() * 31;
  const buoyZ = 11.4 + random() * 4.2;
  const firstDip = 3.4 + random() * 1.95;
  const interval = 7.5 + random() * 4.6;
  let nextStrike = 0.22 + random() * 1.93;
  let strikeX = 0;
  let offset = -10;
  const born = performance.now();
  let launch = -1;
  let request = 0;
  let last = -100;
  let lastDip = -10;
  let allocated = false;
  let resolution = software ? 0.17 : 0.44;
  let slow = 0;
  let samples = 0;
  let ending: (() => void) | undefined;
  let stopped = false;
  const draw = (now: number): void => {
    if (stopped) return;
    const still = reduced.matches;
    const intervalMs = now - last;
    if (!still && intervalMs < (software ? 78 : 15) && last >= 0) {
      request = requestAnimationFrame(draw);
      return;
    }
    if (
      last >= 0 &&
      !still &&
      !software &&
      !document.hidden &&
      intervalMs < 1800
    ) {
      samples += 1;
      if (intervalMs < 33 && slow === 0 && samples >= 3 && resolution < 1) {
        resolution = Math.min(1, resolution * 1.6);
        samples = 0;
      }
      if (intervalMs > 92) slow += 2;
      else if (intervalMs > 48 && resolution >= 0.5) slow += 1;
      if (slow >= 4 && samples >= 3) {
        resolution = Math.max(
          0.18,
          resolution * (intervalMs > 92 ? 0.48 : 0.78)
        );
        slow = 0;
        samples = 0;
      } else if (samples >= 18) {
        slow = 0;
        samples = 0;
      }
    }
    last = now;
    const t = still ? 0 : Math.max(0, now - born) / 1000;
    const step = launch < 0 ? 0 : Math.min(1, Math.max(0, now - launch) / 1440);
    const progress = step ** 1.43;
    const turn = progress * progress * (3 - 2 * progress);
    if (ending && (step >= 1 || still)) {
      ending();
      return;
    }
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const aspect = w / h;
    const scale =
      (still ? (software ? 0.4 : 1) : resolution) *
      Math.min(window.devicePixelRatio, 1.6, Math.sqrt(1650000 / (w * h)));
    const width = Math.max(1, Math.round(w * scale));
    const pixelHeight = Math.max(1, Math.round(h * scale));
    if (!allocated || canvas.width !== width || canvas.height !== pixelHeight) {
      allocated = true;
      canvas.width = width;
      canvas.height = pixelHeight;
      gl.viewport(0, 0, width, pixelHeight);
      gl.uniform2f(size, width, pixelHeight);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGB,
        width,
        pixelHeight,
        0,
        gl.RGB,
        gl.UNSIGNED_BYTE,
        // eslint-disable-next-line unicorn/no-null -- WebGL 会分配空纹理，稍后复制这一帧的画面。
        null
      );
    }
    for (let i = 0; i < phase.length; i++) {
      waves[4 * i + 3] = phase[i] + drift[i] * t;
    }
    const depth = Math.cos(((t - firstDip) * Math.PI * 2) / interval);
    const dip =
      Math.max(0, Math.min(1, (depth - 0.58) / 0.42)) *
      (1 - Math.min(1, turn * 4));
    const seaLevel = height(0, 0);
    const y =
      0.87 +
      seaLevel * 0.72 +
      0.073 * Math.sin(t * 1.5) -
      dip * 1.96 +
      turn * 1.31;
    const under = Math.max(0, Math.min(1, (seaLevel - y + 0.32) * 1.72));
    if (under > 0.45) lastDip = t;
    const pitch =
      -0.039 +
      0.032 * Math.sin(t * 0.94) +
      0.016 * Math.cos(1.43 * t) +
      0.144 * dip +
      turn * 1.48;
    const fov = Math.max(0.47, 0.36 / aspect);
    const span = 2 * fov * aspect;
    const sx = shipSide * spacing * span * shipZ + 2.6 * Math.sin(t * 0.36);
    const bx = -shipSide * anchor * span * buoyZ + 0.22 * Math.cos(0.75 * t);
    const sy =
      (height(sx - 3, shipZ) + height(sx, shipZ) * 2 + height(sx + 3, shipZ)) *
      0.25;
    const by = height(bx, buoyZ);
    const angle = slope(bx, buoyZ, 0.72) * 0.79 + 0.083 * Math.cos(t * 1.25);
    const lampX = bx - 2.19 * Math.sin(angle);
    const lampY = by + 2.19 * Math.cos(angle);
    // 检查相机到灯芯的视线，近浪高过灯时光晕也随之消失。
    let clearance = 1;
    for (let i = 1; i < 32; i++) {
      const k = i / 32;
      clearance = Math.min(
        clearance,
        y + (lampY - y) * k - height(lampX * k, buoyZ * k)
      );
    }
    if (!still && t >= nextStrike && turn < 0.14) {
      offset = t;
      strikeX = (random() - 0.5) * span * 0.78;
      nextStrike = t + 4.8 + random() * 7;
    }
    const flash = still ? 0 : Math.exp(-5.4 * (t - offset)) * (1 - turn);
    gl.uniform4fv(surface, waves);
    gl.uniform1f(eye, y);
    gl.uniform1f(time, t);
    gl.uniform1f(dive, under);
    gl.uniform1f(spray, still ? 0 : Math.exp(-1.64 * Math.max(0, t - lastDip)));
    gl.uniform1f(rise, turn);
    gl.uniform4f(
      view,
      aspect,
      fov,
      pitch,
      0.037 * Math.sin(t * 1.11) + 0.018 * Math.cos(t * 1.78)
    );
    gl.uniform4f(
      storm,
      flash,
      strikeX,
      offset * 8,
      Math.min(1, Math.max(0, clearance * 5 + 0.5))
    );
    gl.uniform4f(
      light,
      lampX,
      lampY,
      buoyZ,
      still ? 1 : 0.79 + 0.43 * Math.max(0, Math.cos(t * 1.98)) ** 4
    );
    gl.uniform3f(ship, sx + 0.91, sy + 2.94, shipZ - 1);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(pass, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST);
    gl.uniform1f(pass, 1);
    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
    gl.uniform1f(pass, 2);
    gl.uniform4f(body, sx, sy, shipZ, slope(sx, shipZ, 4.1) * 0.59);
    gl.drawArrays(gl.TRIANGLES, start, vessel.length / 6);
    gl.uniform4f(body, bx, by, buoyZ, angle);
    gl.drawArrays(gl.TRIANGLES, start + vessel.length / 6, buoy.length / 6);
    gl.disable(gl.DEPTH_TEST);
    gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, width, pixelHeight);
    gl.uniform1f(pass, 3);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    canvas.style.opacity = String(1 - Math.max(0, (turn - 0.39) / 0.61));
    const state = still
      ? "still"
      : ending
        ? "rising"
        : under > 0.5
          ? "underwater"
          : "surface";
    if (canvas.dataset.view !== state) canvas.dataset.view = state;
    if (!still) request = requestAnimationFrame(draw);
  };
  const redraw = (): void => {
    cancelAnimationFrame(request);
    last = -100;
    draw(performance.now());
  };
  const stop = (): void => {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(request);
    window.removeEventListener("resize", redraw);
    reduced.removeEventListener("change", redraw);
    gl.deleteTexture(texture);
    gl.deleteTexture(capture);
    gl.deleteProgram(program);
    gl.deleteBuffer(mesh);
    gl.deleteBuffer(faces);
    canvas.remove();
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };
  canvas.addEventListener(
    "webglcontextlost",
    () => {
      stop();
      ending?.();
    },
    { once: true }
  );
  window.addEventListener("resize", redraw);
  reduced.addEventListener("change", redraw);
  boot.stopStorm = stop;
  boot.rise = (finish): void => {
    if (stopped || reduced.matches || document.hidden) {
      finish();
      return;
    }
    screen.dataset.state = "rising";
    ending = finish;
    launch = performance.now();
    redraw();
  };
  redraw();
};

// 将所需代码直接放进首屏。即使渲染器不可用，资源检测和重试仍由独立的启动控制器负责。
export const stormScript = `try{(${mountOcean.toString()})(${JSON.stringify(oceanVertex)},${JSON.stringify(oceanFragment)},${makeFleet.toString()})}catch(error){window.LifeOSBoot.stopStorm?.();console.error("LifeOS ocean renderer",error)}`;
