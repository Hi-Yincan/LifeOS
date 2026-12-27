import { getProcessByFileExtension } from "components/system/Files/FileEntry/functions";
import { useProcessesActions } from "contexts/process";
import { useSessionActions } from "contexts/session";
import { getExtension, haltEvent } from "utils/functions";
import { parseWebLink } from "utils/webLink";

type LinkHandler = (
  event: Event,
  rawUrl: string,
  pathName: string,
  title?: string
) => void;

export const useLinkHandler = (): LinkHandler => {
  const { open } = useProcessesActions();
  const { updateRecentFiles } = useSessionActions();

  return (event, rawUrl, pathName, title) => {
    haltEvent(event);

    const target = parseWebLink(rawUrl, window.location.href);
    if (!target) return;

    // 网页统一进入桌面浏览器。本机文档仍按扩展名交给对应应用。
    const defaultProcess =
      target.origin === window.location.origin &&
      !target.search &&
      !target.hash &&
      pathName &&
      getProcessByFileExtension(getExtension(pathName));

    if (!defaultProcess) {
      open("ExternalURL", { initialTitle: title, url: target.href });
      return;
    }
    let pathUrl: string;
    try {
      pathUrl = decodeURI(pathName);
    } catch {
      // 本机文件名允许包含未转义的百分号，按原路径查找。
      pathUrl = pathName;
    }
    open(defaultProcess, { url: pathUrl });
    updateRecentFiles(pathUrl, defaultProcess);
  };
};
