import { useEffect } from "react";
import { useLifeOS } from "components/system/LifeOS/context";
import useLaunch from "components/system/LifeOS/useLaunch";
import { useSessionLoaded } from "contexts/session";
import { useLinkHandler } from "hooks/useLinkHandler";

// Only explicit portfolio links need this route bridge. Plain visits show the desktop.
const LifeOSShell = (): React.ReactNode => {
  const { route } = useLifeOS();
  const open = useLaunch();
  const loaded = useSessionLoaded();
  const openLink = useLinkHandler();

  // 文档中的普通链接只处理了 click。中键冒泡到桌面时，跳过已由应用处理的链接和下载。
  useEffect(() => {
    const onAuxClick = (event: MouseEvent): void => {
      if (event.button !== 1 || event.defaultPrevented) return;
      const link =
        event.target instanceof Element &&
        event.target.closest("a[href]:not([download])");
      if (
        link instanceof HTMLAnchorElement &&
        /^https?:$/.test(link.protocol)
      ) {
        openLink(event, link.href, link.pathname, link.textContent || "");
      }
    };
    document.addEventListener("auxclick", onAuxClick);
    return () => document.removeEventListener("auxclick", onAuxClick);
  }, [openLink]);

  useEffect(() => {
    if (
      loaded &&
      route &&
      new URLSearchParams(location.search).get("app") === "Portfolio"
    ) {
      open("Portfolio");
    }
  }, [route, loaded, open]);
  // eslint-disable-next-line react/jsx-no-useless-fragment -- This route bridge renders no UI.
  return <></>;
};

export default LifeOSShell;
