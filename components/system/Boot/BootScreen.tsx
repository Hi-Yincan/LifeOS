import { readFileSync } from "fs";
import site from "lifeos.json";
import formats from "styles/defaultTheme/formats";

// 此组件只在 _document 构建时渲染。内嵌海面静帧避免回退时另发请求。
const stillFrame = readFileSync("components/system/Boot/sea.webp", "base64");

export const bootStyles = `
  #lifeos-boot {
    background: radial-gradient(ellipse at 46% 40%,#b6cae1,transparent 55%),linear-gradient(#273c59,#95b3d1 47%,#10223c 47%,#040916 82%);
    box-sizing: border-box;
    color: #e9f7ff;
    font: 14px/1.55 ${formats.systemFont};
    inset: 0;
    isolation: isolate;
    overflow: hidden;
    position: fixed;
    text-align: center;
    z-index: 2147483647;
  }
  #lifeos-boot[hidden] { display: none; }
  #lifeos-root[aria-hidden="true"] { visibility: hidden; }
  #lifeos-root[aria-hidden="true"] main > :not(canvas[aria-hidden="true"]) { opacity: 0; }
  #lifeos-boot[data-state="rising"] + #lifeos-root main > canvas[aria-hidden="true"] {
    animation: lifeos-sky 1.44s ease-out both;
    visibility: visible;
  }
  #lifeos-boot[data-state="rising"] { background: transparent; }
  #lifeos-boot .boot-coast, #lifeos-sea, #lifeos-boot::before {
    height: 100%;
    inset: 0;
    pointer-events: none;
    position: absolute;
    width: 100%;
  }
  #lifeos-sea { opacity: 0; z-index: 1; }
  #lifeos-boot .boot-coast {
    background: url(data:image/webp;base64,${stillFrame}) 61% center / cover no-repeat;
  }
  #lifeos-boot::before {
    background: linear-gradient(#01081812,transparent 25%,transparent 64%,#0105149e);
    content: "";
    z-index: 2;
  }
  #lifeos-boot .boot-caption {
    align-items: center;
    bottom: max(7%,calc(env(safe-area-inset-bottom) + 18px));
    display: flex;
    flex-direction: column;
    gap: 11px;
    justify-content: center;
    left: 0;
    margin: 0;
    position: absolute;
    text-shadow: 0 1px 4px #000,0 0 16px #031025;
    width: 100%;
    z-index: 3;
  }
  #lifeos-boot .boot-name {
    color: #fff;
    font-size: clamp(16px,2.4vmin,20px);
    font-weight: 400;
    letter-spacing: .045em;
    line-height: 1.2;
    margin: 0;
  }
  #lifeos-boot .boot-status {
    color: #e0e6ec;
    font-size: 12px;
    letter-spacing: .04em;
    margin: 0;
    max-width: min(32em,90vw);
    min-height: 21px;
  }
  #lifeos-boot .boot-tide {
    background: #abc9e14d;
    height: 1px;
    overflow: hidden;
    width: min(160px,45vw);
  }
  #lifeos-boot .boot-tide i {
    animation: lifeos-wave 2s ease-in-out infinite;
    background: linear-gradient(90deg,transparent,#fff,transparent);
    display: block;
    height: 100%;
    width: 70%;
  }
  #lifeos-boot .boot-retry {
    background: #111923cc;
    border: 1px solid #a4b4c0;
    color: inherit;
    padding: 6px 20px;
    text-decoration: none;
  }
  #lifeos-boot .boot-retry:focus-visible { outline: 2px solid #8cdff3; outline-offset: 3px; }
  #lifeos-boot .boot-retry:hover { background: #213b50; }
  #lifeos-boot[data-state="error"] .boot-tide, #lifeos-boot[data-state="rising"] .boot-coast { display: none; }
  #lifeos-boot[data-state="rising"] .boot-caption,
  #lifeos-boot[data-state="rising"]::before { opacity: 0; transition: opacity .32s; }
  @keyframes lifeos-wave {
    0% { transform: translateX(-100%); }
    100% { transform: translateX(146%); }
  }
  @keyframes lifeos-sky {
    0%,40% { filter: brightness(2.15); transform: translateY(-14%) scale(1.32); }
    100% { filter: none; transform: none; }
  }
  @media (prefers-reduced-motion: reduce) {
    #lifeos-boot .boot-tide i { animation: none; width: 100%; }
    #lifeos-boot[data-state="rising"] + #lifeos-root main > canvas[aria-hidden="true"] { animation: none; }
  }
`;

const BootScreen = (): React.JSX.Element => (
  <section aria-label="LifeOS" id="lifeos-boot">
    {/* 在第一帧之前、WebGL 不可用或资源失败时保留静态海面。 */}
    <div aria-hidden="true" className="boot-coast" />
    <canvas aria-hidden="true" id="lifeos-sea" />
    <div className="boot-caption">
      <p className="boot-name">{site.name}</p>
      <div aria-hidden="true" className="boot-tide">
        <i />
      </div>
      <p
        aria-live="polite"
        className="boot-status"
        id="lifeos-boot-status"
        role="status"
      >
        Starting up…
      </p>
      {/* eslint-disable-next-line next/no-html-link-for-pages -- 应用包失败时仍需要完整重载入口。 */}
      <a className="boot-retry" href="/" id="lifeos-boot-retry" hidden>
        Reload
      </a>
      <noscript>
        JavaScript is required to start LifeOS. / 请启用 JavaScript 后重新加载。
      </noscript>
    </div>
  </section>
);

export default BootScreen;
