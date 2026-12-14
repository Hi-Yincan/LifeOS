// 桌面渲染和静态构建按同一组倍率选择图标。
export const MAX_RES_ICON_OVERRIDE: Record<string, [number, number]> = {
  desktop: [16, 32],
  document: [16, 32],
  folder: [16, 16],
  mounted: [16, 16],
  music: [16, 32],
  pc: [16, 16],
  pictures: [16, 32],
  user: [16, 16],
  videos: [16, 32],
};

const ratios = [3, 2, 1];
const overrides = new Map(
  Object.entries(MAX_RES_ICON_OVERRIDE).map(([name, [size, max]]) => [
    name,
    ratios.filter((ratio) => ratio * size <= max),
  ])
);

export const getSupportedPixelRatios = (name: string): number[] =>
  overrides.get(name) ?? ratios;
