import site from "lifeos.json";
import { useEffect, useState } from "react";
import { Back } from "components/apps/FileExplorer/NavigationIcons";
import StyledAddressBar from "components/apps/FileExplorer/StyledAddressBar";
import StyledNavigation from "components/apps/FileExplorer/StyledNavigation";
import ModelLab from "components/apps/Portfolio/ModelLab";
import {
  categories,
  kinds,
  ProjectCard,
  ProjectDetail,
  projectText,
} from "components/apps/Portfolio/Projects";
import Shell from "components/apps/Portfolio/StyledPortfolio";
import { type ComponentProcessProps } from "components/system/Apps/RenderComponent";
import StyledStatusBar from "components/system/Files/FileManager/StyledStatusBar";
import { type Project, useLifeOS } from "components/system/LifeOS/context";
import Icon from "components/system/LifeOS/Icon";
import { useProcessesActions } from "contexts/process";
import Button from "styles/common/Button";
import NativeIcon from "styles/common/Icon";

type Content =
  { items: Project[]; status: "ready" } | { status: "error" | "loading" };

const loadProjects = async (signal: AbortSignal): Promise<Project[]> => {
  const response = await fetch("/content/projects.json", {
    credentials: "omit",
    signal,
  });
  if (!response.ok) throw new Error("Failed to load projects");
  const items = (await response.json()) as Project[];
  if (!Array.isArray(items)) throw new TypeError("Invalid project list");
  return items;
};

const useProjects = (): [Content, () => void] => {
  const [content, setContent] = useState<Content>({ status: "loading" });
  useEffect(() => {
    const controller = new AbortController();
    if (content.status === "loading") {
      const { signal } = controller;
      loadProjects(signal)
        .then((items) => {
          if (!signal.aborted) setContent({ items, status: "ready" });
        })
        .catch(() => {
          if (!signal.aborted) setContent({ status: "error" });
        });
    }
    return () => controller.abort();
  }, [content.status]);
  return [content, () => setContent({ status: "loading" })];
};

const Portfolio = ({ id }: ComponentProcessProps): React.ReactNode => {
  const { locale, navigate, route, t } = useLifeOS();
  const { title } = useProcessesActions();
  const [content, retry] = useProjects();
  const [filter, setFilter] = useState<Project["kind"]>();
  const [search, setSearch] = useState("");
  const items = content.status === "ready" ? content.items : [];
  const query = search.trim().toLowerCase();
  const projectId = route.startsWith("project/") ? route.slice(8) : "";
  const selected = items.find((item) => item.id === projectId);
  const studio = route === "overview" && !query && !filter;
  const lab = route === "lab";
  const zh = locale === "zh";
  const labTitle = zh ? "模型实验室" : "Model lab";
  const visible = items.filter((item) => {
    if (studio) return item.featured;
    if (filter && filter !== item.kind) return false;
    const text = projectText(item, locale);
    return (
      !query ||
      [text.title, text.summary, ...item.technology]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  });
  const clear = (): void => {
    setFilter(undefined);
    setSearch("");
  };
  const openStudio = (): void => {
    clear();
    navigate("overview");
  };
  const tabs = [
    { active: studio, icon: "home", label: t("overview"), open: openStudio },
    {
      active: !studio && !lab,
      icon: "grid",
      label: t("projects"),
      open: () => navigate("projects"),
    },
    {
      active: lab,
      icon: "spark",
      label: labTitle,
      open: () => navigate("lab"),
    },
  ];
  const path = selected
    ? projectText(selected, locale).title
    : lab
      ? labTitle
      : studio
        ? t("overview")
        : t("projects");
  const status = (): string => {
    if (lab) return zh ? "仅预览" : "Preview only";
    if (content.status !== "ready") return t(content.status);
    const total = zh
      ? `${items.length} 项作品`
      : `${items.length} ${items.length === 1 ? "project" : "projects"}`;
    if (projectId || (!query && !filter)) return total;
    return zh
      ? `匹配 ${visible.length} 项，共 ${total}`
      : `${visible.length} of ${total}`;
  };

  useEffect(() => {
    title(id, t("portfolio"));
  }, [id, title, t]);

  return (
    <Shell
      aria-label={t("portfolio")}
      className="hyc-app hyc-portfolio"
      data-process={id}
    >
      <StyledNavigation className="hyc-toolbar">
        <Button
          aria-label={
            projectId ? t("back") : zh ? "返回工作台" : "Back to studio"
          }
          disabled={studio}
          onClick={projectId ? () => navigate("projects") : openStudio}
        >
          <Back />
        </Button>
        <StyledAddressBar className="hyc-address">
          <NativeIcon alt="" imgSize={16} src={site.appIcon} $eager />
          <span>
            {t("portfolio")}
            <span className="hyc-path-separator">›</span>
            {path}
          </span>
        </StyledAddressBar>
      </StyledNavigation>
      <div className="portfolio-controls">
        <nav aria-label={t("portfolio")} className="portfolio-tabs">
          {tabs.map(({ active, icon, label, open }) => (
            <button
              key={icon}
              aria-current={active ? "page" : undefined}
              onClick={open}
              type="button"
            >
              <Icon name={icon} size={16} />
              {label}
            </button>
          ))}
        </nav>
        {!lab && !projectId && (
          <div className="portfolio-search">
            <Icon name="search" size={16} />
            <input
              aria-label={t("search")}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape" && search) {
                  event.stopPropagation();
                  setSearch("");
                }
              }}
              placeholder={t("search")}
              value={search}
            />
            {search && (
              <button
                aria-label={zh ? "清除搜索" : "Clear search"}
                onClick={() => setSearch("")}
                type="button"
              >
                <Icon name="close" size={14} />
              </button>
            )}
          </div>
        )}
      </div>
      <main
        key={route}
        aria-busy={!lab && content.status === "loading"}
        className="hyc-main portfolio-main"
      >
        {lab ? (
          <ModelLab />
        ) : content.status === "loading" ? (
          <div className="hyc-empty">{t("loading")}</div>
        ) : content.status === "error" ? (
          <div className="hyc-empty" role="alert">
            <Icon name="globe" size={28} />
            <h2>{t("error")}</h2>
            <button onClick={retry} type="button">
              {t("retry")}
            </button>
          </div>
        ) : selected ? (
          <ProjectDetail item={selected} />
        ) : projectId ? (
          <div className="hyc-empty">
            <Icon name="search" size={28} />
            <h2>{t("missing")}</h2>
            <p>{t("missingHint")}</p>
            <button onClick={() => navigate("projects")} type="button">
              {t("browse")}
            </button>
          </div>
        ) : (
          <section className="portfolio-collection">
            <div className="hyc-collection">
              <h2>
                {studio ? t("collection") : t("projects")}
                <span aria-hidden="true" className="hyc-count">
                  {String(visible.length).padStart(2, "0")}
                </span>
              </h2>
              {studio ? (
                <button
                  className="portfolio-browse"
                  onClick={() => navigate("projects")}
                  type="button"
                >
                  {t("browse")} <Icon name="arrow" size={16} />
                </button>
              ) : (
                <div className="hyc-segments">
                  {kinds.map((kind) => (
                    <button
                      key={kind}
                      aria-pressed={filter === kind}
                      onClick={() =>
                        setFilter(filter === kind ? undefined : kind)
                      }
                      type="button"
                    >
                      {t(categories[kind].label)}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {visible.length > 0 ? (
              <div className="portfolio-list">
                {visible.map((item) => (
                  <ProjectCard key={item.id} item={item} />
                ))}
              </div>
            ) : (
              <div className="hyc-empty" role="status">
                <Icon name="search" size={28} />
                <h2>{t("empty")}</h2>
                <p>{t("emptyHint")}</p>
                <button
                  onClick={() => {
                    clear();
                    navigate("projects");
                  }}
                  type="button"
                >
                  {t("all")}
                </button>
              </div>
            )}
            {studio && (
              <div className="portfolio-categories">
                <h3>{zh ? "按类别浏览" : "Browse by category"}</h3>
                <div>
                  {kinds.map((kind) => (
                    <button
                      key={kind}
                      onClick={() => {
                        setFilter(kind);
                        navigate("projects");
                      }}
                      type="button"
                    >
                      <Icon name={categories[kind].icon} size={16} />
                      {t(categories[kind].label)}
                      <span>
                        {items.filter((item) => item.kind === kind).length}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}
      </main>
      <StyledStatusBar className="hyc-statusbar">
        <span role="status">{status()}</span>
      </StyledStatusBar>
    </Shell>
  );
};

export default Portfolio;
