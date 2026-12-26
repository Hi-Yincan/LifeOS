import { useEffect, useRef, useState } from "react";
import { catalog, type CatalogApp } from "components/apps/AppStore/catalog";
import {
  emptyLibrary,
  externalURL,
  type Library,
  parseManifest,
  readLibrary,
  STORAGE_KEY,
  type WebApp,
} from "components/apps/AppStore/model";
import StoreShell from "components/apps/AppStore/StoreShell";
import { Back } from "components/apps/FileExplorer/NavigationIcons";
import StyledAddressBar from "components/apps/FileExplorer/StyledAddressBar";
import StyledNavigation from "components/apps/FileExplorer/StyledNavigation";
import { type ComponentProcessProps } from "components/system/Apps/RenderComponent";
import StyledStatusBar from "components/system/Files/FileManager/StyledStatusBar";
import BrowserLink from "components/system/LifeOS/BrowserLink";
import { useLifeOS } from "components/system/LifeOS/context";
import Icon from "components/system/LifeOS/Icon";
import useLaunch from "components/system/LifeOS/useLaunch";
import { useProcessesActions } from "contexts/process";
import Button from "styles/common/Button";
import NativeIcon from "styles/common/Icon";

type StoreError =
  "" | "capacity" | "conflict" | "duplicate" | "invalid" | "storage";
type Filter = "adapted" | "native" | "thirdParty";
const messages = {
  en: {
    adapted: "Application software",
    add: "Add web app",
    added: "Added",
    all: "All apps",
    back: "Back to apps",
    builtIn: "Built in",
    builtinCount: "built in",
    cancel: "Cancel",
    capacity: "You can add up to 100 web apps.",
    clear: "Clear filters",
    clearSearch: "Clear search",
    confirm:
      "Remove only this local app record? The external website and its data will remain.",
    conflict:
      "The library changed in another window. Reopen the store before editing.",
    description: "Description (optional)",
    detail: "Details",
    disable: "Disable",
    disabled: "Disabled",
    duplicate: "This URL is already in your library.",
    empty: "No matching apps",
    enable: "Enable",
    external: "LifeOS Browser",
    favorite: "Favorite app",
    fileHint:
      "Open the app, then load or drop a compatible file into its window.",
    hint: "Try a different search or clear your filters.",
    import: "Import and add",
    invalid:
      "Invalid manifest. Check the name and external HTTPS URL. Scripts, this site and local addresses are not supported.",
    local: "Saved in this browser only",
    manifest: "Import JSON manifest",
    manifestHint:
      "Include name and url. You can also specify nameEn and description.",
    mode: "Launch mode",
    name: "Name (original language)",
    nameEn: "English name (optional)",
    native: "System software",
    nativeHint: "Favorites are saved in this browser only.",
    noWeb: "No web apps yet",
    open: "Open",
    origin: "Destination",
    process: "Native daedalOS window",
    remove: "Remove",
    results: "Matching apps",
    save: "Add to this browser",
    saved: "Saved in this browser",
    search: "Search apps",
    source: "Source",
    storage:
      "Cannot read or save this library. Existing data was not overwritten. Check browser storage.",
    thirdParty: "Third-party",
    title: "App Store",
    unfavorite: "Unfavorite app",
    url: "App URL (HTTPS)",
    webCount: "custom",
    webHint: "Web shortcuts open in LifeOS Browser. Changes are saved locally.",
  },
  zh: {
    adapted: "应用软件",
    add: "添加网页应用",
    added: "已添加",
    all: "全部应用",
    back: "返回应用列表",
    builtIn: "已内置",
    builtinCount: "项内置",
    cancel: "取消",
    capacity: "本机最多添加 100 个网页应用。",
    clear: "清除筛选",
    clearSearch: "清空搜索",
    confirm: "仅移除此网页应用的本机记录？外部网站及其数据不会被删除。",
    conflict: "应用库已在其他窗口更新，请重新打开商店后操作。",
    description: "简介（选填）",
    detail: "详情",
    disable: "停用",
    disabled: "已停用",
    duplicate: "此网址已经在应用库中。",
    empty: "没有符合条件的应用",
    enable: "启用",
    external: "LifeOS 浏览器",
    favorite: "收藏应用",
    fileHint: "打开应用后，在应用窗口中载入或拖入兼容文件。",
    hint: "可以换个关键词，或清除当前筛选。",
    import: "导入并添加",
    invalid:
      "应用清单无效。请检查名称与 HTTPS 外部网址；不支持脚本、本站或本地地址。",
    local: "应用库仅保存在当前浏览器",
    manifest: "导入 JSON 应用清单",
    manifestHint: "请填写 name 和 url，还可以添加 nameEn 和 description。",
    mode: "运行方式",
    name: "名称（中文或原文）",
    nameEn: "英文名称（选填）",
    native: "系统软件",
    nativeHint: "收藏记录仅保存在当前浏览器。",
    noWeb: "还没有添加网页应用",
    open: "打开",
    origin: "目标网站",
    process: "daedalOS 原生窗口",
    remove: "移除",
    results: "匹配应用",
    save: "添加到本机",
    saved: "已保存到此浏览器",
    search: "搜索应用",
    source: "应用来源",
    storage: "无法读取或保存本机应用库。原有数据未覆盖，请检查浏览器存储。",
    thirdParty: "第三方",
    title: "应用商店",
    unfavorite: "取消收藏",
    url: "应用网址（HTTPS）",
    webCount: "项自建",
    webHint: "网页快捷方式在 LifeOS 浏览器中打开。修改仅保存在本机。",
  },
};
const isWeb = (app: CatalogApp | WebApp): app is WebApp => "url" in app;

const appSource = (app: CatalogApp | WebApp): Filter =>
  isWeb(app) ? "thirdParty" : app.source;
const groups: Filter[] = ["adapted", "native", "thirdParty"];
const localizedNames: Record<string, string> = {
  AppStore: "应用商店",
  Dashboard: "综合看板",
  Journal: "技术随手记",
  Portfolio: "作品集",
  Status: "状态",
  Wallet: "钱包",
};

const AppStore = ({ id }: ComponentProcessProps): React.ReactNode => {
  const { locale } = useLifeOS();
  const t = messages[locale];
  const { title } = useProcessesActions();
  const launch = useLaunch();
  const [library, setLibrary] = useState<Library>(emptyLibrary);
  const [baseline, setBaseline] = useState("");
  const [error, setError] = useState<StoreError>("");
  const [notice, setNotice] = useState(false);
  const [ready, setReady] = useState(false);
  const [filter, setFilter] = useState<Filter | undefined>(undefined);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [removing, setRemoving] = useState("");
  const [adding, setAdding] = useState(false);
  const [manifest, setManifest] = useState("");
  const main = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const returnTo = useRef<{ id: string; top: number } | undefined>(undefined);
  useEffect(() => {
    title(id, t.title);
  }, [id, t.title, title]);
  useEffect(() => {
    const read = (): void => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        setLibrary(readLibrary(raw, location.origin));
        setBaseline(raw || "");
        setReady(true);
        setError("");
      } catch {
        setReady(false);
        setError("storage");
      }
    };
    const sync = (event: StorageEvent): void => {
      if (event.key === STORAGE_KEY || event.key === null) read();
    };
    read();
    addEventListener("storage", sync);
    return () => removeEventListener("storage", sync);
  }, []);
  const save = (next: Library): boolean => {
    if (!ready) return false;
    setNotice(false);
    try {
      if ((localStorage.getItem(STORAGE_KEY) || "") !== baseline) {
        setError("conflict");
        return false;
      }
      const raw = JSON.stringify(next);
      localStorage.setItem(STORAGE_KEY, raw);
      setBaseline(raw || "");
      setLibrary(next);
      setError("");
      setNotice(true);
      return true;
    } catch {
      setError("storage");
      return false;
    }
  };
  const add = (data: unknown): void => {
    try {
      const value = parseManifest(data, location.origin);
      if (library.apps.some((app) => app.url === value.url)) {
        setError("duplicate");
        return;
      }
      if (library.apps.length >= 100) {
        setError("capacity");
        return;
      }
      const app = { ...value, enabled: true, id: `web-${crypto.randomUUID()}` };
      if (save({ ...library, apps: [...library.apps, app] })) {
        setAdding(false);
        setManifest("");
        setSelectedId(app.id);
      }
    } catch {
      setError("invalid");
    }
  };
  const appName = (app: CatalogApp | WebApp): string => {
    if (isWeb(app)) return locale === "en" ? app.nameEn : app.name;
    return locale === "zh" ? (localizedNames[app.id] ?? app.name) : app.name;
  };
  const description = (app: CatalogApp | WebApp): string =>
    isWeb(app) ? app.description : app.description[locale === "zh" ? 0 : 1];
  const apps: (CatalogApp | WebApp)[] = [...catalog, ...library.apps];
  const selected = apps.find((app) => app.id === selectedId);
  const query = search.trim().toLowerCase();
  const visible = apps.filter(
    (app) =>
      (!filter || filter === appSource(app)) &&
      `${appName(app)} ${description(app)} ${app.id}`
        .toLowerCase()
        .includes(query)
  );
  const emptyWeb =
    filter === "thirdParty" && !query && library.apps.length === 0;
  useEffect(() => {
    const list = main.current;
    if (!list) return;
    if (adding || selectedId) {
      list.scrollTop = 0;
      heading.current?.focus({ preventScroll: true });
    } else {
      // 返回应用列表时保留滚动位置与键盘焦点。
      const previous = returnTo.current;
      returnTo.current = undefined;
      list.scrollTop = previous?.top ?? 0;
      if (previous) {
        list
          .querySelector<HTMLButtonElement>(
            `[data-app="${CSS.escape(previous.id)}"] .hyc-store-details`
          )
          ?.focus({ preventScroll: true });
      }
    }
  }, [adding, selectedId]);
  const reset = (): void => {
    setSelectedId("");
    setRemoving("");
    setAdding(false);
    if (ready) setError("");
    setNotice(false);
  };
  const showAdd = (): void => {
    returnTo.current = undefined;
    reset();
    setAdding(true);
  };
  const startSearch = (): void => {
    returnTo.current = undefined;
    if (main.current) main.current.scrollTop = 0;
    reset();
  };
  const clearSearch = (): void => {
    startSearch();
    setSearch("");
    searchInput.current?.focus();
  };
  const actions = (app: CatalogApp | WebApp): React.ReactNode => (
    <div className="hyc-actions">
      {isWeb(app) ? (
        app.enabled && (
          <BrowserLink
            className="hyc-primary"
            href={externalURL(app.url, location.origin)}
            initialTitle={appName(app)}
          >
            {t.open}
            <Icon name="link" size={14} />
          </BrowserLink>
        )
      ) : (
        <button
          className="hyc-primary"
          onClick={() => launch(app.id)}
          type="button"
        >
          {t.open}
        </button>
      )}
      {isWeb(app) ? (
        <>
          <button
            disabled={!ready}
            onClick={() =>
              save({
                ...library,
                apps: library.apps.map((item) =>
                  item.id === app.id
                    ? { ...item, enabled: !item.enabled }
                    : item
                ),
              })
            }
            type="button"
          >
            {app.enabled ? t.disable : t.enable}
          </button>
          <button
            className="hyc-store-remove"
            disabled={!ready}
            onClick={() => {
              if (removing !== app.id) {
                setRemoving(app.id);
                return;
              }
              if (
                removing === app.id &&
                save({
                  ...library,
                  apps: library.apps.filter((item) => item.id !== app.id),
                })
              ) {
                setSelectedId("");
              }
            }}
            type="button"
          >
            {removing === app.id ? t.confirm : t.remove}
          </button>
          {removing === app.id && (
            <button onClick={() => setRemoving("")} type="button">
              {t.cancel}
            </button>
          )}
        </>
      ) : (
        <button
          aria-pressed={library.favorites.includes(app.id)}
          disabled={!ready}
          onClick={() =>
            save({
              ...library,
              favorites: library.favorites.includes(app.id)
                ? library.favorites.filter((item) => item !== app.id)
                : [...library.favorites, app.id],
            })
          }
          type="button"
        >
          <Icon name="star" size={15} />
          {library.favorites.includes(app.id) ? t.unfavorite : t.favorite}
        </button>
      )}
    </div>
  );
  const renderCard = (app: CatalogApp | WebApp): React.ReactNode => {
    const adapted = appSource(app) === "adapted";
    const name = appName(app);
    const summary = description(app);
    const favorite = !isWeb(app) && library.favorites.includes(app.id);
    return (
      <article key={app.id} className="hyc-store-card" data-app={app.id}>
        {isWeb(app) && app.enabled ? (
          <BrowserLink
            aria-label={`${t.open}: ${name}`}
            className="hyc-store-launch"
            href={externalURL(app.url, location.origin)}
            initialTitle={name}
          />
        ) : (
          <button
            aria-label={`${t.open}: ${name}`}
            className="hyc-store-launch"
            disabled={isWeb(app)}
            onClick={() => {
              if (!isWeb(app)) launch(app.id);
            }}
            type="button"
          />
        )}
        <NativeIcon
          alt=""
          displaySize={adapted ? 40 : 32}
          imgSize={adapted ? 48 : 32}
          src={isWeb(app) ? "/System/Icons/chromium.webp" : app.icon}
          $eager
        />
        <div className="hyc-store-name">
          <h3>{name}</h3>
          {favorite && (
            <span aria-label={t.favorite} role="img" title={t.favorite}>
              <Icon name="star" size={14} />
            </span>
          )}
          {isWeb(app) && (
            <span className="hyc-muted">
              {app.enabled ? t.added : t.disabled}
            </span>
          )}
        </div>
        <button
          aria-label={`${t.detail}: ${name}`}
          className="hyc-store-details"
          onClick={() => {
            returnTo.current = {
              id: app.id,
              top: main.current?.scrollTop ?? 0,
            };
            setSelectedId(app.id);
            setNotice(false);
          }}
          title={t.detail}
          type="button"
        >
          <Icon name="info" size={18} />
        </button>
        {summary && <p className="hyc-store-description">{summary}</p>}
      </article>
    );
  };
  return (
    <StoreShell aria-label={t.title} className="hyc-app hyc-store">
      <StyledNavigation className="hyc-toolbar">
        <Button
          aria-label={t.back}
          disabled={!selected && !adding}
          onClick={reset}
        >
          <Back />
        </Button>
        <StyledAddressBar className="hyc-address">
          <NativeIcon
            alt=""
            imgSize={16}
            src="/System/LifeOS/store.svg"
            $eager
          />
          <span>
            {t.title}
            <span className="hyc-path-separator">›</span>
            {adding ? (
              t.add
            ) : selected ? (
              appName(selected)
            ) : (
              <span aria-level={1} role="heading">
                {t[filter ?? "all"]}
              </span>
            )}
          </span>
        </StyledAddressBar>
      </StyledNavigation>
      <div className="hyc-store-controls">
        <nav aria-label={t.title} className="hyc-segments">
          {(["native", "adapted", "thirdParty"] as Filter[]).map((value) => (
            <button
              key={value}
              aria-pressed={filter === value}
              onClick={() => {
                startSearch();
                setFilter((current) => (current === value ? undefined : value));
              }}
              type="button"
            >
              {t[value]}
            </button>
          ))}
        </nav>
        <div className="hyc-store-tools">
          <div className="hyc-search">
            <Icon name="search" size={16} />
            <input
              ref={searchInput}
              aria-label={t.search}
              onChange={(event) => {
                startSearch();
                setSearch(event.target.value);
              }}
              placeholder={t.search}
              value={search}
            />
            {search && (
              <button
                aria-label={t.clearSearch}
                onClick={clearSearch}
                title={t.clearSearch}
                type="button"
              >
                <Icon name="close" size={14} />
              </button>
            )}
          </div>
          <button
            className="hyc-store-create"
            disabled={!ready || adding}
            onClick={showAdd}
            type="button"
          >
            <Icon name="plus" size={16} />
            {t.add}
          </button>
        </div>
      </div>
      <main ref={main} className="hyc-main">
        {error && (
          <p className="hyc-error" role="alert">
            {t[error]}
          </p>
        )}
        {notice && (
          <p className="hyc-notice" role="status">
            {t.saved}
          </p>
        )}
        {adding ? (
          <section className="hyc-store-add">
            <h1 ref={heading} tabIndex={-1}>
              {t.add}
            </h1>
            <p className="hyc-muted">{t.webHint}</p>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                add({
                  description: form.get("description"),
                  name: form.get("name"),
                  nameEn: form.get("nameEn") || form.get("name"),
                  url: form.get("url"),
                });
              }}
            >
              <label>
                {t.name}
                <input maxLength={80} name="name" required />
              </label>
              <label>
                {t.nameEn}
                <input maxLength={80} name="nameEn" />
              </label>
              <label>
                {t.url}
                <input
                  maxLength={2048}
                  name="url"
                  placeholder="https://example.com/app"
                  type="url"
                  required
                />
              </label>
              <label>
                {t.description}
                <textarea maxLength={500} name="description" rows={2} />
              </label>
              <div className="hyc-actions">
                <button className="hyc-primary" type="submit">
                  {t.save}
                </button>
                <button onClick={reset} type="button">
                  {t.cancel}
                </button>
              </div>
            </form>
            <details>
              <summary>{t.manifest}</summary>
              <p>{t.manifestHint}</p>
              <textarea
                aria-label={t.manifest}
                maxLength={10000}
                onChange={(event) => setManifest(event.target.value)}
                placeholder='{"name":"My app","url":"https://example.com/app"}'
                value={manifest}
              />
              <button
                onClick={() => {
                  try {
                    add(JSON.parse(manifest));
                  } catch {
                    setError("invalid");
                  }
                }}
                type="button"
              >
                {t.import}
              </button>
            </details>
          </section>
        ) : selected ? (
          <article className="hyc-store-detail">
            <div className="hyc-store-heading">
              <NativeIcon
                alt=""
                imgSize={48}
                src={
                  isWeb(selected)
                    ? "/System/Icons/chromium.webp"
                    : selected.icon
                }
                $eager
              />
              <div>
                <h1 ref={heading} tabIndex={-1}>
                  {appName(selected)}
                </h1>
                <p className="hyc-muted">
                  {isWeb(selected)
                    ? selected.enabled
                      ? t.added
                      : t.disabled
                    : t.builtIn}
                </p>
              </div>
            </div>
            {description(selected) && <p>{description(selected)}</p>}
            {actions(selected)}
            <dl>
              <dt>{t.source}</dt>
              <dd>{t[appSource(selected)]}</dd>
              <dt>{t.mode}</dt>
              <dd>{isWeb(selected) ? t.external : t.process}</dd>
              {isWeb(selected) && (
                <>
                  <dt>{t.origin}</dt>
                  <dd>{selected.url}</dd>
                </>
              )}
            </dl>
            {!isWeb(selected) && selected.fileBased && <p>{t.fileHint}</p>}
            <p className="hyc-muted">
              {isWeb(selected) ? t.webHint : t.nativeHint}
            </p>
          </article>
        ) : (
          <>
            {groups.map((group) => {
              const items = visible.filter((app) => appSource(app) === group);
              return (
                items.length > 0 && (
                  <section
                    key={group}
                    className="hyc-store-group"
                    data-source={group}
                  >
                    <header>
                      <h2>{t[group]}</h2>
                      <span>{items.length}</span>
                      {group !== "thirdParty" && <small>{t.builtIn}</small>}
                    </header>
                    <div className="hyc-store-grid">
                      {items.map(renderCard)}
                    </div>
                  </section>
                )
              );
            })}
            {visible.length === 0 && (
              <div className="hyc-empty">
                <Icon name={emptyWeb ? "globe" : "search"} size={32} />
                <h2>{emptyWeb ? t.noWeb : t.empty}</h2>
                <p>{emptyWeb ? t.webHint : t.hint}</p>
                <button
                  onClick={() => {
                    clearSearch();
                    setFilter(undefined);
                  }}
                  type="button"
                >
                  {t.clear}
                </button>
              </div>
            )}
          </>
        )}
      </main>
      <StyledStatusBar className="hyc-statusbar">
        <span aria-live="polite">
          {query || filter ? (
            <>
              {t.results} · {visible.length}
            </>
          ) : (
            <>
              {catalog.length} {t.builtinCount} · {library.apps.length}{" "}
              {t.webCount}
            </>
          )}
        </span>
        <span>{t.local}</span>
      </StyledStatusBar>
    </StoreShell>
  );
};

export default AppStore;
