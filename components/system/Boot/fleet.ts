// 船体和航标共用以水线为基准的局部坐标，单位为米。
export const makeFleet = (): [number[], number[]] => {
  type Point = [number, number, number];
  let vertices: number[] = [];
  const face = (
    a: Point,
    b: Point,
    c: Point,
    d: Point,
    color: number,
    brightness = 1
  ): void => {
    const r = (Math.floor(color / 65536) * brightness) / 255;
    const g = ((Math.floor(color / 256) % 256) * brightness) / 255;
    const bLight = ((color % 256) * brightness) / 255;
    for (const p of [a, b, c, a, c, d]) vertices.push(...p, r, g, bLight);
  };
  const section = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    depth: number,
    color: number,
    top = w,
    shift = 0
  ): void => {
    const corner = (side: number, up: number, far: number): Point => [
      x + (side * (up ? top : w)) / 2 + up * shift,
      y + up * h,
      z + (far * depth) / 2,
    ];
    const a = corner(-1, 0, -1);
    const b = corner(1, 0, -1);
    const c = corner(1, 1, -1);
    const d = corner(-1, 1, -1);
    const e = corner(-1, 0, 1);
    const f = corner(1, 0, 1);
    const g = corner(1, 1, 1);
    const k = corner(-1, 1, 1);
    face(a, b, c, d, color);
    face(d, c, g, k, color, 1.7);
    face(a, d, k, e, color, 0.66);
    face(b, c, g, f, color, 1.29);
    face(e, f, g, k, color, 0.81);
    face(a, b, f, e, color, 0.52);
  };
  const drum = (
    x: number,
    z: number,
    y: number,
    h: number,
    radius: number,
    end: number,
    color: number
  ): void => {
    const angle = Math.PI / 10;
    const rim = (a: number, level: number, size: number): Point => [
      x + Math.cos(a) * size,
      level,
      z + Math.sin(a) * size,
    ];
    for (let i = 0; i < 20; i++) {
      const a = i * angle;
      const b = (i + 1) * angle;
      const c = rim(a, y + h, end);
      const d = rim(b, y + h, end);
      face(
        rim(a, y, radius),
        rim(b, y, radius),
        d,
        c,
        color,
        0.8 + 0.46 * Math.cos(a - 1.3)
      );
      face(c, d, [x, y + h, z], [x, y + h, z], color, 1.24);
    }
  };
  const steel = 0x152637;
  const rail = 0x293c49;
  const black = 0x071321;
  const paint = 0x591e19;
  const amber = 0xffb859;
  // 拖船的艏楼、驾驶室、烟囱、缆索、桅顶灯和舷侧防碰轮。
  section(-0.25, -1.05, 0, 9.7, 1.68, 2.52, black, 12.7, 0.48);
  section(0.23, 0.63, 0, 12.7, 0.24, 2.56, 0x763725, 13.02, 0.07);
  section(0.2, 0.87, 0, 13.1, 0.12, 2.67, steel);
  section(4.55, 0.97, 0, 3.87, 0.57, 2.55, steel, 2.8, 0.86);
  section(5.46, 1.54, 0, 2.85, 0.1, 2.66, black);
  section(0.18, 0.97, 0, 5.22, 1.19, 2.25, rail);
  section(0.76, 2.12, 0, 4.26, 0.16, 2.61, black);
  section(1.07, 2.28, 0, 3.23, 1.04, 2.18, steel, 3.55, 0.14);
  section(1.17, 3.31, 0, 3.94, 0.15, 2.61, black);
  for (let i = 0; i < 6; i++) {
    section(
      -0.44 + i * 0.556,
      2.71,
      -1.11,
      0.413,
      0.43,
      0.041,
      i === 2 ? 0x895d2d : 0xffd58b
    );
    section(
      -2.12 + i * 0.74,
      1.51,
      -1.135,
      0.38,
      0.32,
      0.05,
      i === 3 ? black : amber
    );
  }
  section(-1.6, 2.18, 0, 0.95, 1.99, 0.84, steel, 0.72, -0.22);
  section(-1.82, 4.13, 0, 0.85, 0.22, 0.91, black);
  section(-1.75, 3.57, 0, 0.83, 0.28, 0.92, paint);
  section(0.57, 3.46, 0, 0.18, 3.31, 0.18, steel, 0.085);
  section(0.57, 5.62, 0, 1.48, 0.074, 0.07, steel);
  section(0.57, 4.45, 0, 1.98, 0.12, 0.1, black);
  section(0.57, 4.7, 0, 0.67, 0.15, 0.28, 0x95aaba);
  section(0.57, 6.65, 0, 0.144, 0.165, 0.15, 0xfff8d7);
  section(2.42, 3.46, -0.68, 0.12, 0.18, 0.12, 0xff4326);
  section(5.54, 1.66, 0, 0.06, 1.51, 0.06, rail);
  section(5.54, 3.17, 0, 0.105, 0.105, 0.1, 0xffd99b);
  section(-4.65, 1, 0, 0.23, 2.86, 0.24, steel, 0.19, 0.56);
  section(-4.26, 3.79, 0, 0.115, 0.26, 0.11, steel, 0.086, -1.71);
  section(-5.97, 1.65, 0, 0.025, 2.45, 0.025, rail);
  for (const sign of [-1, 1]) {
    section(
      0.57 + sign * 1.55,
      1.35,
      0,
      0.042,
      4.91,
      0.04,
      steel,
      0.026,
      -sign * 1.55
    );
    section(
      0.57 + sign * 0.67,
      3.4,
      0,
      0.061,
      2.2,
      0.05,
      steel,
      0.05,
      -sign * 0.67
    );
  }
  section(-0.61, 1.59, -1.31, 10.74, 0.042, 0.05, rail);
  for (let i = 0; i < 16; i++) {
    section(-5.87 + i * 0.68, 0.98, -1.31, 0.041, 0.62, 0.04, rail);
    if (i % 3 === 0) {
      section(-5.77 + i * 0.68, 0.11, -1.38, 0.34, 0.72, 0.19, 0x080f1a);
    }
  }
  for (let i = 0; i < vertices.length; i += 6) {
    const x = vertices[i];
    const z = vertices[i + 2];
    vertices[i] = x * 0.966 - z * 0.259;
    vertices[i + 2] = z * 0.966 + x * 0.259;
  }
  const ship = vertices;
  vertices = [];
  // 吃水线、焊接浮筒、桁架斜撑、控电箱和航标灯。
  drum(0, 0, -0.65, 0.51, 0.19, 0.59, black);
  drum(0, 0, -0.14, 0.43, 0.59, 0.59, paint);
  drum(0, 0, 0.21, 0.045, 0.62, 0.62, black);
  drum(0, 0, 0.29, 0.074, 0.58, 0.49, 0x74281a);
  drum(0, 0, 0.364, 0.124, 0.19, 0.16, paint);
  drum(0, 0, 0.48, 1.5, 0.035, 0.035, steel);
  for (const sign of [-1, 1]) {
    for (const z of [-0.215, 0.215]) {
      section(
        sign * 0.32,
        0.32,
        z,
        0.046,
        2.11,
        0.048,
        0x732415,
        0.042,
        -sign * 0.087
      );
      for (let i = 0; i < 3; i++) {
        const x = sign * (0.314 - i * 0.023);
        section(
          x,
          0.38 + i * 0.52,
          z,
          0.025,
          0.52,
          0.018,
          paint,
          0.024,
          -2 * x + 0.023 * sign
        );
      }
    }
    section(sign * 0.23, 1.35, 0, 0.055, 0.54, 0.39, 0x381f1c);
  }
  for (const y of [0.39, 0.9, 1.42, 1.94, 2.39]) {
    section(0, y, 0, 0.73 - y * 0.07, 0.045, 0.525, paint);
  }
  drum(0, 0, 2, 0.35, 0.145, 0.145, 0xffdb88);
  drum(0, 0, 2.35, 0.085, 0.198, 0.176, black);
  section(0, 2.43, 0, 0.025, 0.39, 0.028, steel, 0.014);
  section(0, 2.71, 0, 0.134, 0.039, 0.022, steel);
  return [ship, vertices];
};
