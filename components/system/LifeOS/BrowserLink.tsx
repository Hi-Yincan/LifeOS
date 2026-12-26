import { type ComponentPropsWithoutRef, type MouseEvent } from "react";
import { useLifeOS } from "components/system/LifeOS/context";
import { useMenuActions } from "contexts/menu";
import { useProcessesActions } from "contexts/process";
import { writeTextToClipboard } from "utils/functions";

type BrowserLinkProps = Pick<
  ComponentPropsWithoutRef<"a">,
  "aria-label" | "children" | "className"
> & {
  href: string;
  initialTitle?: string;
};

// 保留链接的键盘操作和复制地址能力，普通点击、组合键和中键均在桌面内打开。
const BrowserLink = ({
  children,
  href,
  initialTitle,
  ...props
}: BrowserLinkProps): React.JSX.Element => {
  const { t } = useLifeOS();
  const { contextMenu } = useMenuActions();
  const { open } = useProcessesActions();
  const openPage = (): void => open("ExternalURL", { initialTitle, url: href });
  const activate = (event: MouseEvent<HTMLAnchorElement>): void => {
    if (event.button !== 0 && event.button !== 1) return;
    event.preventDefault();
    openPage();
  };

  return (
    <a
      {...props}
      href={href}
      onAuxClick={activate}
      onClick={activate}
      rel="noopener noreferrer"
      title={t("openInBrowser")}
      {...contextMenu(() => [
        { action: openPage, label: t("openInBrowser") },
        { action: () => writeTextToClipboard(href), label: t("copyLink") },
      ])}
    >
      {children}
    </a>
  );
};

export default BrowserLink;
