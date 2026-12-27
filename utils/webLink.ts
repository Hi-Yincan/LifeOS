// 保留编码过的路径、查询参数和片段。只让网页地址进入浏览器进程。
export const parseWebLink = (input: string, base?: string): undefined | URL => {
  if (!input.trim()) return undefined;

  let address: URL;
  try {
    address = new URL(input, base);
  } catch {
    return undefined;
  }
  return (address.protocol === "https:" || address.protocol === "http:") &&
    !address.username &&
    !address.password
    ? address
    : undefined;
};
