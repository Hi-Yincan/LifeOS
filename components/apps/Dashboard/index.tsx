import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { makeDemoData } from "components/apps/Dashboard/fixtures";
import messages from "components/apps/Dashboard/messages";
import {
  type DashboardDemoData,
  type DashboardModule,
  type DashboardViewProps,
} from "components/apps/Dashboard/model";
import {
  ActionButton,
  EmptyState,
  formatDateTime,
  Notice,
  StatusBadge,
} from "components/apps/Dashboard/shared";
import { Shell, StatusBar } from "components/apps/Dashboard/styles";
import Memberships from "components/apps/Dashboard/views/Memberships";
import Overview from "components/apps/Dashboard/views/Overview";
import Personal from "components/apps/Dashboard/views/Personal";
import {
  getPersonalTab,
  tabs,
} from "components/apps/Dashboard/views/Personal/common";
import Servers from "components/apps/Dashboard/views/Servers";
import Services from "components/apps/Dashboard/views/Services";
import { Back } from "components/apps/FileExplorer/NavigationIcons";
import StyledAddressBar from "components/apps/FileExplorer/StyledAddressBar";
import StyledNavigation from "components/apps/FileExplorer/StyledNavigation";
import { type ComponentProcessProps } from "components/system/Apps/RenderComponent";
import { useLifeOS } from "components/system/LifeOS/context";
import Icon from "components/system/LifeOS/Icon";
import useLaunch from "components/system/LifeOS/useLaunch";
import { useProcessesActions } from "contexts/process";
import Button from "styles/common/Button";

const views = {
  memberships: Memberships,
  overview: Overview,
  personal: Personal,
  servers: Servers,
  services: Services,
};
const serviceViews = ["services", "servers", "memberships"] as const;
const shortcuts = [
  { app: "Wallet", icon: "wallet", zh: "钱包" },
  { app: "Journal", icon: "book", zh: "随手记" },
  { app: "Status", icon: "clock", zh: "状态" },
] as const;
type Route = {
  invalid?: boolean;
  module: DashboardModule;
  selectedId?: string;
};

const readRoute = (): Route | undefined => {
  if (typeof window === "undefined") return undefined;
  const params = new URLSearchParams(location.search);
  if (params.get("app")?.toLowerCase() !== "dashboard") return undefined;
  const requested = params.get("dashboard") || "overview";
  const page = (Object.keys(views) as DashboardModule[]).find(
    (key) => key === requested
  );

  return page
    ? { module: page, selectedId: params.get("dashboardItem") || undefined }
    : { invalid: true, module: "overview" };
};

const hasRecord = (
  data: DashboardDemoData,
  { module, selectedId }: Route
): boolean => {
  if (!selectedId) return true;
  if (module === "personal") {
    const { activities, checkups, health, route, schedule } = data.personal;
    return [tabs, activities, checkups, health, route, schedule].some((items) =>
      items.some(({ id }) => id === selectedId)
    );
  }
  return (
    module !== "overview" && data[module].some(({ id }) => id === selectedId)
  );
};

const Dashboard = ({ id }: ComponentProcessProps): React.ReactNode => {
  const { locale } = useLifeOS();
  const t = messages[locale];
  const launch = useLaunch();
  const { title } = useProcessesActions();
  const data = useMemo(() => makeDemoData(), []);
  const [route, setRoute] = useState<Route>(
    () => readRoute() ?? { module: "overview" }
  );
  const content = useRef<HTMLDivElement>(null);
  const { invalid, module, selectedId } = route;
  const View = views[module];
  const inServices = serviceViews.some((view) => view === module);
  const personalTab = getPersonalTab(data.personal, selectedId);
  const tabLabel = tabs.find((tab) => tab.id === personalTab)?.label[locale];
  const inDetail =
    !!selectedId && (module !== "personal" || selectedId !== personalTab);
  const path = [
    t.title,
    inServices && t.serviceGroup,
    t.modules[module],
    module === "personal" && tabLabel,
    inDetail && t.details,
  ]
    .filter(Boolean)
    .join(" › ");

  useEffect(() => {
    title(id, t.title);
  }, [id, t.title, title]);

  // 首次挂载由窗口管理器聚焦，切换看板页面才将焦点移到正文。
  const show = useCallback((next: Route): void => {
    setRoute(next);
    content.current?.focus({ preventScroll: true });
    content.current?.scrollTo({ left: 0, top: 0 });
  }, []);
  useEffect(() => {
    const sync = (): void => {
      const next = readRoute();
      if (next) show(next);
    };
    addEventListener("popstate", sync);
    return () => removeEventListener("popstate", sync);
  }, [show]);

  const navigate: DashboardViewProps["onNavigate"] = (view, record) => {
    if (!invalid && module === view && selectedId === record) return;
    const url = new URL(location.href);
    url.searchParams.set("app", "Dashboard");
    url.searchParams.set("dashboard", view);
    if (record) url.searchParams.set("dashboardItem", record);
    else url.searchParams.delete("dashboardItem");
    history.pushState(history.state, "", url);
    show({ module: view, selectedId: record });
  };
  const back = (): void => {
    if (inDetail) {
      navigate(module, module === "personal" ? personalTab : undefined);
    } else navigate("overview");
  };

  return (
    <Shell
      aria-label={t.title}
      className="hyc-app hyc-dashboard"
      data-process={id}
    >
      <StyledNavigation as="header" className="hyc-toolbar">
        <Button
          aria-label={t.back}
          disabled={module === "overview" && !selectedId && !invalid}
          onClick={back}
        >
          <Back />
        </Button>
        <StyledAddressBar className="dashboard-address hyc-address">
          <Icon name="grid" size={16} />
          <span title={path}>{path}</span>
        </StyledAddressBar>
      </StyledNavigation>
      <div className="dashboard-workspace">
        <aside className="dashboard-sidebar">
          <nav aria-label={t.navigation} className="dashboard-modules">
            <ActionButton
              aria-current={module === "overview" ? "page" : undefined}
              aria-label={t.modules.overview}
              onClick={() => navigate("overview")}
            >
              <Icon name="grid" size={16} />
              <span>{t.modules.overview}</span>
            </ActionButton>
            <ActionButton
              aria-current={module === "personal" ? "page" : undefined}
              aria-expanded={module === "personal"}
              aria-label={t.modules.personal}
              onClick={() => navigate("personal")}
            >
              <Icon name="user" size={16} />
              <span>{t.modules.personal}</span>
            </ActionButton>
            {module === "personal" && (
              <nav aria-label={t.personalNavigation}>
                {tabs.map(({ id: tab, label, shortLabel }) => (
                  <ActionButton
                    key={tab}
                    aria-current={personalTab === tab ? "page" : undefined}
                    aria-label={label[locale]}
                    onClick={() => navigate("personal", tab)}
                    title={label[locale]}
                  >
                    <span className="dashboard-long">{label[locale]}</span>
                    <span className="dashboard-short">
                      {shortLabel[locale]}
                    </span>
                  </ActionButton>
                ))}
              </nav>
            )}
            <ActionButton
              aria-current={inServices ? "page" : undefined}
              aria-expanded={inServices}
              aria-label={t.serviceGroup}
              onClick={() => navigate(inServices ? module : "memberships")}
            >
              <Icon name="globe" size={16} />
              <span>{t.serviceGroup}</span>
            </ActionButton>
            {inServices && (
              <nav aria-label={t.serviceNavigation}>
                {serviceViews.map((view) => (
                  <ActionButton
                    key={view}
                    aria-current={module === view ? "page" : undefined}
                    aria-label={t.modules[view]}
                    onClick={() => navigate(view)}
                    title={t.modules[view]}
                  >
                    <span className="dashboard-long">{t.modules[view]}</span>
                    <span className="dashboard-short">
                      {t.navigationShort[view]}
                    </span>
                  </ActionButton>
                ))}
              </nav>
            )}
          </nav>
          <nav aria-label={t.shortcuts} className="dashboard-shortcuts">
            <span>{t.shortcuts}</span>
            {shortcuts.map(({ app, icon, zh }) => (
              <ActionButton key={app} onClick={() => launch(app)}>
                <Icon name={icon} size={16} />
                <span>{locale === "zh" ? zh : app}</span>
                <Icon name="link" size={12} />
              </ActionButton>
            ))}
          </nav>
        </aside>
        <div ref={content} className="dashboard-content" tabIndex={-1}>
          {invalid && (
            <Notice role="status">
              {t.unknownModule}{" "}
              <ActionButton onClick={() => navigate("overview")}>
                {t.modules.overview}
              </ActionButton>
            </Notice>
          )}
          {hasRecord(data, route) ? (
            <View
              data={data}
              locale={locale}
              onNavigate={navigate}
              selectedId={selectedId}
            />
          ) : (
            <div className="dashboard-empty">
              <EmptyState title={t.missing} />
              <ActionButton onClick={() => navigate(module)}>
                {t.backToList}
              </ActionButton>
            </div>
          )}
        </div>
      </div>
      <StatusBar className="dashboard-status-row">
        <StatusBadge label={t.demo} />
        <span>{t.readOnly}</span>
        <time dateTime={data.now} title={data.now}>
          {t.sampleTime} · {formatDateTime(data.now, locale, data.timeZone)}{" "}
          {data.timeZone}
        </time>
        <details>
          <summary>{t.demoDetails}</summary>
          <p>{t.demoHint}</p>
        </details>
      </StatusBar>
    </Shell>
  );
};

export default Dashboard;
