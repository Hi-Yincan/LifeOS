import { parseWebLink } from "utils/webLink";

describe("desktop browser links", () => {
  it("keeps escaped paths, parameters and fragments intact", () => {
    const url = "https://example.org/docs%2Fpart?key=a%26b%3Dc#chapter";
    expect(parseWebLink(url)?.href).toBe(url);
  });

  it("resolves local documents and protocol-relative web links against the desktop", () => {
    const desktop = "https://desktop.example/?app=Portfolio";
    expect(parseWebLink("/Users/Public/report.pdf", desktop)?.pathname).toBe(
      "/Users/Public/report.pdf"
    );
    expect(parseWebLink("//other.example/article", desktop)?.href).toBe(
      "https://other.example/article"
    );
    expect(parseWebLink("http://example.org/")?.href).toBe(
      "http://example.org/"
    );
  });

  it.each([
    "",
    "  ",
    "not a URL",
    "https://",
    "https://user:secret@example.org/",
    "file:///private/example",
    // eslint-disable-next-line no-script-url -- 仅用作拒绝脚本协议的测试输入。
    "javascript:void(0)",
    "data:text/html,example",
  ])("rejects non-web or credential-bearing destinations (%s)", (input) => {
    expect(parseWebLink(input)).toBeUndefined();
  });
});
