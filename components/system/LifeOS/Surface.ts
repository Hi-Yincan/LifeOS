import styled from "styled-components";
import ScrollBars from "styles/common/ScrollBars";

// 主题变量只应用于 LifeOS 自有窗口，保留原生系统字体与滚动条。
const Surface = styled.section.attrs({ className: "hyc-surface" })`
  --hyc-bg: #111820;
  --hyc-panel: #19232e;
  --hyc-side: #0e151d;
  --hyc-text: ${({ theme }) => theme.colors.text};
  --hyc-muted: #9eafc1;
  --hyc-line: #2b3a49;
  --hyc-accent: #77d8ed;
  --hyc-hover: #223140;
  --hyc-selected: #173845;
  --hyc-selected-border: #427b8d;
  --focus-inner: var(--hyc-side);
  --focus-outer: var(--hyc-accent);

  background: var(--hyc-bg);
  color: var(--hyc-text);
  color-scheme: dark;
  font-family: ${({ theme }) => theme.formats.systemFont};
  font-size: 13px;
  line-height: 1.5;

  /* 仅六个自有应用主动启用文件管理器配色。 */
  &.hyc-app {
    --hyc-bg: #202020;
    --hyc-panel: #191919;
    --hyc-side: #202020;
    --hyc-muted: #b7b7b7;
    --hyc-line: #414141;
    --hyc-accent: ${({ theme }) => theme.colors.highlight};
    --hyc-hover: ${({ theme }) => theme.colors.fileEntry.background};
    --hyc-selected: ${({ theme }) => theme.colors.fileEntry.backgroundFocused};
    --hyc-selected-border: ${({ theme }) => theme.colors.fileEntry.borderFocused};

    font-size: 12px;
  }

  .hyc-main,
  &.hyc-settings {
    ${ScrollBars()}
  }
`;

export default Surface;
