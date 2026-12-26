import { type ReactNode, useState } from "react";
import styled from "styled-components";
import {
  type DashboardViewProps,
  type Freshness,
  type HealthStatus,
} from "components/apps/Dashboard/model";
import {
  ActionButton,
  type BadgeTone,
  EmptyState,
  formatDate,
  formatDateTime,
  formatDuration,
  formatMoney,
  formatTime,
  freshnessLabel,
  healthLabel,
  localize,
  Muted,
  Section,
  SectionHeading,
  StatusBadge,
  summarizeMemberships,
  summarizeServices,
  Toolbar,
} from "components/apps/Dashboard/shared";
import Pulse from "components/apps/Dashboard/views/Overview/Pulse";
import {
  getOverviewQueue,
  type QueueItem,
} from "components/apps/Dashboard/views/Overview/queue";
import Icon from "components/system/LifeOS/Icon";

const OverviewLayout = styled.section`
  display: grid;
  gap: 20px;
  grid-template-columns: minmax(0, 1fr);

  > header h2 {
    font-size: 18px;
    font-weight: 500;
  }

  .hyc-segments {
    gap: 4px;
  }

  .hyc-segments button {
    font-size: 12px;
    min-height: 28px;
    padding: 3px 7px;
  }
`;
const SummaryStrip = styled.div`
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(4, minmax(0, 1fr));

  @container dashboard (width < 840px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @container dashboard (width < 325px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;
const SummaryButton = styled(ActionButton)`
  && {
    align-content: start;
    background: var(--hyc-panel);
    border: 1px solid var(--hyc-line);
    display: grid;
    gap: 3px;
    grid-template-columns: minmax(0, 1fr);
    min-width: 0;
    overflow-wrap: anywhere;
    padding: 12px clamp(10px, 1.4cqi, 18px);
    text-align: left;
    width: 100%;
  }

  &&:hover {
    background: var(--hyc-hover);
    border-color: var(--hyc-selected-border);
  }

  > span:first-child {
    align-items: center;
    display: flex;
    font-size: 13px;
    font-weight: 500;
    gap: 5px;
    justify-content: space-between;
  }

  svg {
    color: var(--hyc-muted);
  }
`;
const Count = styled.strong`
  align-items: baseline;
  color: var(--hyc-accent);
  display: flex;
  flex-wrap: wrap;
  font-size: 22px;
  font-variant-numeric: tabular-nums;
  font-weight: 500;
  gap: 5px;

  small {
    color: var(--hyc-muted);
    font-size: 12px;
  }
`;
const SmallText = styled(Muted)`
  font-size: 12px;
  line-height: 1.5;
`;
const Columns = styled.div`
  align-items: start;
  display: grid;
  gap: 20px;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
`;
const Panel = styled(Section)`
  align-content: start;
  gap: 10px;
`;
const PanelHeading = styled(SectionHeading)`
  h3 {
    font-size: 15px;
    font-weight: 550;
  }

  button {
    color: var(--hyc-accent);
    font-size: 12px;
  }
`;
const TextButton = styled(ActionButton)`
  && {
    background: transparent;
    border-color: transparent;
    justify-content: flex-start;
    min-height: 24px;
    overflow-wrap: anywhere;
    padding: 0;
    text-align: left;
  }

  &&:hover {
    color: var(--hyc-accent);
    text-decoration: underline;
  }
`;
const Detail = styled.div`
  display: grid;
  gap: 4px;
  line-height: 1.5;
  min-width: 0;
  overflow-wrap: anywhere;
`;
const ItemHeading = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  justify-content: space-between;
`;
const Items = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;

  > li {
    border-bottom: 1px solid var(--hyc-line);
    display: grid;
    gap: 5px;
    min-width: 0;
    padding: 10px 0;
  }

  > li:first-child {
    padding-top: 0;
  }

  > li:last-child {
    border-bottom: 0;
    padding-bottom: 0;
  }
`;
const ActivityItems = styled(Items)`
  margin-top: 3px;

  > li {
    align-items: start;
    border: 0;
    column-gap: 16px;
    grid-template-columns: 55px minmax(0, 1fr);
    padding: 16px 0 0;
    position: relative;
  }

  > li:first-child::after {
    background: var(--hyc-line);
    content: "";
    height: calc(100% + 12px);
    left: 51px;
    position: absolute;
    top: 11px;
  }

  button {
    font-size: 14px;
    font-weight: 500;
    justify-self: start;
  }
`;
const RowTime = styled.span`
  color: var(--hyc-accent);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  position: relative;

  &::after {
    background: currentColor;
    border-radius: 50%;
    content: "";
    height: 7px;
    position: absolute;
    right: 0;
    top: 6px;
    width: 7px;
  }

  li + li & {
    color: var(--hyc-muted);
  }
`;
const Agenda = styled(Panel)`
  align-self: stretch;
  background: var(--hyc-panel);
  border: 1px solid var(--hyc-line);
  padding: 16px;
`;
const StatusItems = styled(Items)`
  column-gap: 22px;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 270px), 1fr));

  > li:first-child {
    padding-top: 10px;
  }

  > li:last-child {
    padding-bottom: 10px;
  }
`;
const Disclosure = styled.details`
  color: var(--hyc-muted);
  font-size: 12px;
  line-height: 1.5;
  min-width: 0;
  overflow-wrap: anywhere;

  summary {
    cursor: pointer;
    width: fit-content;
  }

  summary:hover {
    color: var(--hyc-accent);
  }

  summary:focus-visible {
    outline: 1px solid var(--hyc-accent);
    outline-offset: 2px;
  }

  &[open] > summary {
    margin-bottom: 8px;
  }
`;
const SourceDetails = styled(Disclosure)`
  border-bottom: 1px solid var(--hyc-line);
  padding: 10px 0;
`;
const SourceFacts = styled.dl`
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 150px), 1fr));
  margin: 4px 0;

  dt {
    color: var(--hyc-muted);
  }

  dd {
    margin: 3px 0 0;
  }
`;

const sampleTone = (freshness: Freshness): BadgeTone =>
  freshness === "fresh"
    ? "success"
    : freshness === "stale"
      ? "warning"
      : "neutral";
const statusTone = (health: HealthStatus): BadgeTone =>
  health === "down"
    ? "danger"
    : ["degraded", "pending"].includes(health)
      ? "warning"
      : "neutral";

const Overview = ({
  data,
  locale,
  onNavigate,
}: DashboardViewProps): ReactNode => {
  const [queueFilter, setQueueFilter] = useState<"all" | QueueItem["kind"]>(
    "all"
  );
  const [statusFilter, setStatusFilter] = useState<
    "all" | "servers" | "services"
  >("all");
  const text = (zh: string, en: string): string => (locale === "zh" ? zh : en);
  const membershipSummary = summarizeMemberships(data.memberships, data.now);
  const serviceSummary = summarizeServices(data.services);
  const currentActivity = data.personal.activities
    .filter(
      ({ endedAt, startedAt }) =>
        !endedAt && Date.parse(startedAt) <= Date.parse(data.now)
    )
    .sort((first, second) =>
      second.startedAt.localeCompare(first.startedAt)
    )[0];
  const activitySource = data.sources.find(
    ({ id }) => id === currentActivity?.sourceId
  );
  const nextEvent = data.personal.schedule
    .filter(
      ({ startsAt, status }) =>
        status === "planned" && Date.parse(startsAt) >= Date.parse(data.now)
    )
    .sort((first, second) => first.startsAt.localeCompare(second.startsAt))[0];
  const queue = getOverviewQueue(data, locale);
  const visibleQueue = queue.filter(
    ({ kind }) => queueFilter === "all" || queueFilter === kind
  );
  const healthyServers = data.servers.filter(
    ({ freshness, health }) => freshness === "fresh" && health === "up"
  ).length;
  const staleServers = data.servers.filter(
    ({ freshness }) => freshness === "stale"
  ).length;
  const unknownServers = data.servers.filter(
    ({ freshness, health }) =>
      freshness === "unavailable" ||
      freshness === "unknown" ||
      health === "unknown"
  ).length;
  const measuredHealth = data.personal.health.filter(
    ({ value }) => value !== null
  ).length;
  const serviceIssues = data.services.filter(
    ({ freshness, health }) => freshness !== "fresh" || health !== "up"
  );
  const serverIssues = data.servers.filter(
    ({ freshness, health }) => freshness !== "fresh" || health !== "up"
  );
  const issues = [
    ...serviceIssues.map((service) => ({
      freshness: service.freshness,
      health: service.health,
      id: service.id,
      module: "services" as const,
      name: service.name,
      observedAt: service.observedAt,
      sourceId: service.sourceId,
    })),
    ...serverIssues.map((server) => ({
      freshness: server.freshness,
      health: server.health,
      id: server.id,
      module: "servers" as const,
      name: server.name,
      observedAt: server.lastSeenAt,
      sourceId: server.sourceId,
    })),
  ].filter(({ module }) => statusFilter === "all" || statusFilter === module);
  const queueLabels = {
    all: text("全部事项", "All items"),
    memberships: text("会员", "Memberships"),
    personal: text("日程", "Schedule"),
    servers: text("主机到期", "Host expiration"),
  };
  const statusLabels = {
    all: text("全部状态", "All statuses"),
    servers: text("服务器", "Servers"),
    services: text("服务", "Services"),
  };
  const metrics = [
    {
      count: serviceSummary.healthy,
      detail: text("正常且样本有效", "Current and up"),
      module: "services",
      title: text("自建服务", "Services"),
      total: serviceSummary.total,
    },
    {
      count: healthyServers,
      detail: text("正常且样本有效", "Current and up"),
      module: "servers",
      title: text("服务器", "Servers"),
      total: data.servers.length,
    },
    {
      count: membershipSummary.activeCount,
      detail: text("生效或试用中", "Active or trial"),
      module: "memberships",
      title: text("会员权益", "Memberships"),
      total: data.memberships.length,
    },
    {
      count: measuredHealth,
      detail: text("已有记录的指标", "Metrics with data"),
      module: "personal",
      title: text("日常健康", "Daily health"),
      total: data.personal.health.length,
    },
  ] as const;
  const renderQueueItem = (item: QueueItem): ReactNode => (
    <li key={`${item.module}-${item.id}`}>
      <ItemHeading>
        <TextButton
          onClick={() => onNavigate(item.module, item.id)}
          type="button"
        >
          {localize(item.title, locale)}
        </TextButton>
        <SmallText>{queueLabels[item.kind]}</SmallText>
      </ItemHeading>
      <SmallText>{item.detail}</SmallText>
      <SmallText>
        {item.at
          ? item.timePrecision === "date"
            ? `${formatDate(item.at, locale, "UTC")} (UTC)`
            : `${formatDateTime(item.at, locale, data.timeZone)} (${data.timeZone})`
          : text("日期待确认", "Date to be confirmed")}
      </SmallText>
      {item.isOverdue && (
        <span>
          <StatusBadge
            label={text("日期已过，请核对", "Date passed; review required")}
            tone="warning"
          />
        </span>
      )}
    </li>
  );

  return (
    <OverviewLayout aria-label={text("看板总览", "Dashboard overview")}>
      <SectionHeading as="header">
        <h2>{text("总览", "Overview")}</h2>
        <SmallText>
          {text("示例快照", "Sample snapshot")} ·{" "}
          {formatDate(data.now, locale, data.timeZone)}
        </SmallText>
      </SectionHeading>
      <Section>
        <SummaryStrip>
          {metrics.map(({ count, detail, module, title, total }) => (
            <SummaryButton
              key={module}
              onClick={() =>
                onNavigate(module, module === "personal" ? "health" : undefined)
              }
              type="button"
            >
              <span>
                {title}
                <Icon name="arrow" size={14} />
              </span>
              <Count>
                {count}
                <small>/ {total}</small>
              </Count>
              <SmallText>{detail}</SmallText>
            </SummaryButton>
          ))}
        </SummaryStrip>
        <Disclosure>
          <summary>
            {text(
              "摘要口径与会员费用",
              "Summary definitions and membership costs"
            )}
          </summary>
          <Columns>
            <Detail>
              <span>
                {text(
                  "续费计划月均估算",
                  "Monthly equivalent of renewal plans"
                )}
              </span>
              {membershipSummary.estimatedMonthly.length > 0 ? (
                membershipSummary.estimatedMonthly.map((amount) => (
                  <span key={amount.currency}>
                    {formatMoney(amount, locale)}
                  </span>
                ))
              ) : (
                <span>
                  {text(
                    "没有已知费用的续费计划",
                    "No renewal plans with known prices"
                  )}
                </span>
              )}
              <span>
                {text("未知金额", "Unknown amounts")}:{" "}
                {membershipSummary.unknownAmountCount} ·{" "}
                {text("估算不代表实付", "Estimates are not payments")}
              </span>
            </Detail>
            <Detail>
              <span>
                {text(
                  "个人指标统计有数值的记录，各指标单位与测量时间见详情。",
                  "Personal counts include records with values; units and observation times are in their details."
                )}
              </span>
              <span>
                {text(
                  "服务和主机分子仅计入有效样本且正常的记录，分母为全部记录。",
                  "Services and hosts count only current, operational samples over all records."
                )}
              </span>
              <span>
                {text("服务待确认", "Services pending")}:{" "}
                {serviceSummary.pending} · {text("未知", "Unknown")}:{" "}
                {serviceSummary.unknown} · {text("未监测", "Unmonitored")}:{" "}
                {serviceSummary.unmonitored}
              </span>
              <span>
                {text("服务异常", "Degraded or down")}:{" "}
                {serviceSummary.attention} · {text("过期", "Stale")}:{" "}
                {serviceSummary.stale}
              </span>
              <span>
                {text("主机过期", "Stale hosts")}: {staleServers} ·{" "}
                {text("未知或无来源", "Status or source unknown")}:{" "}
                {unknownServers}
              </span>
            </Detail>
          </Columns>
        </Disclosure>
      </Section>
      <Columns>
        <Pulse data={data} locale={locale} onNavigate={onNavigate} />
        <Agenda aria-label={text("当前与接下来", "Now and next")}>
          <PanelHeading>
            <h3>{text("日程", "Now and next")}</h3>
            <TextButton onClick={() => onNavigate("personal")} type="button">
              {text("全部日程", "Schedule")} <Icon name="arrow" size={14} />
            </TextButton>
          </PanelHeading>
          <ActivityItems>
            <li>
              <RowTime>
                {currentActivity
                  ? formatTime(currentActivity.startedAt, locale, data.timeZone)
                  : "—"}
              </RowTime>
              <Detail>
                {currentActivity ? (
                  <>
                    <SmallText>
                      {text("当前活动", "Ongoing")} ·{" "}
                      {formatDuration(
                        (Date.parse(data.now) -
                          Date.parse(currentActivity.startedAt)) /
                          1000,
                        locale
                      )}
                    </SmallText>
                    <TextButton
                      onClick={() => onNavigate("personal", currentActivity.id)}
                      type="button"
                    >
                      {localize(currentActivity.title, locale)}
                    </TextButton>
                    <Disclosure>
                      <summary>
                        {text("活动时间与来源", "Activity time and source")}
                      </summary>
                      <Detail>
                        <span>
                          {text("开始", "Started")}:{" "}
                          {formatDateTime(
                            currentActivity.startedAt,
                            locale,
                            data.timeZone
                          )}{" "}
                          ({data.timeZone})
                        </span>
                        <span>
                          {text("来源", "Source")}:{" "}
                          {activitySource
                            ? localize(activitySource.name, locale)
                            : text("未知", "Unknown")}
                          {activitySource && (
                            <>
                              {" "}
                              ·{" "}
                              {freshnessLabel(activitySource.freshness, locale)}
                            </>
                          )}
                        </span>
                        <span>
                          {text(
                            "持续时间按固定示例时钟计算。",
                            "Elapsed time uses the fixed demo clock."
                          )}
                        </span>
                      </Detail>
                    </Disclosure>
                  </>
                ) : (
                  <SmallText>
                    {text("暂无进行中的活动", "No current activity")}
                  </SmallText>
                )}
              </Detail>
            </li>
            <li>
              <RowTime>
                {nextEvent
                  ? formatTime(nextEvent.startsAt, locale, data.timeZone)
                  : "—"}
              </RowTime>
              <Detail>
                {nextEvent ? (
                  <>
                    <SmallText>
                      {text("下一项", "Next")} ·{" "}
                      {formatDuration(
                        (Date.parse(nextEvent.endsAt) -
                          Date.parse(nextEvent.startsAt)) /
                          1000,
                        locale
                      )}
                    </SmallText>
                    <TextButton
                      onClick={() => onNavigate("personal", nextEvent.id)}
                      type="button"
                    >
                      {localize(nextEvent.title, locale)}
                    </TextButton>
                    <Disclosure>
                      <summary>{text("日程详情", "Schedule details")}</summary>
                      <Detail>
                        <span>
                          {formatDateTime(
                            nextEvent.startsAt,
                            locale,
                            data.timeZone
                          )}{" "}
                          –{" "}
                          {formatDateTime(
                            nextEvent.endsAt,
                            locale,
                            data.timeZone
                          )}{" "}
                          ({data.timeZone})
                        </span>
                        {nextEvent.location && (
                          <span>{localize(nextEvent.location, locale)}</span>
                        )}
                        <span>
                          {text(
                            "计划安排，未自动确认完成",
                            "A plan; completion is not confirmed automatically"
                          )}
                        </span>
                      </Detail>
                    </Disclosure>
                  </>
                ) : (
                  <SmallText>
                    {text("暂无后续日程", "No upcoming events")}
                  </SmallText>
                )}
              </Detail>
            </li>
          </ActivityItems>
        </Agenda>
      </Columns>
      <Columns>
        <Panel aria-label={text("待处理事项", "Upcoming actions")}>
          <PanelHeading>
            <h3>{text("待处理事项", "Upcoming actions")}</h3>
            <SmallText>
              {text("匹配", "Matching")} {visibleQueue.length} / {queue.length}
            </SmallText>
          </PanelHeading>
          <Toolbar
            aria-label={text("筛选事项", "Filter actions")}
            className="hyc-segments"
          >
            {(Object.keys(queueLabels) as (keyof typeof queueLabels)[]).map(
              (kind) => (
                <ActionButton
                  key={kind}
                  aria-pressed={queueFilter === kind}
                  onClick={() => setQueueFilter(kind)}
                  type="button"
                >
                  {queueLabels[kind]}
                </ActionButton>
              )
            )}
          </Toolbar>
          {visibleQueue.length > 0 ? (
            <>
              <Items>{visibleQueue.slice(0, 4).map(renderQueueItem)}</Items>
              {visibleQueue.length > 4 && (
                <Disclosure key={queueFilter}>
                  <summary>
                    {text(
                      `其余 ${visibleQueue.length - 4} 项`,
                      `${visibleQueue.length - 4} more actions`
                    )}
                  </summary>
                  <Items>{visibleQueue.slice(4).map(renderQueueItem)}</Items>
                </Disclosure>
              )}
            </>
          ) : (
            <EmptyState
              description={
                queueFilter === "all"
                  ? undefined
                  : text(
                      "请调整上方的事项筛选条件。",
                      "Adjust the action filters above."
                    )
              }
              title={text(
                "当前筛选下没有待处理事项",
                "No actions match this filter"
              )}
            />
          )}
          <Disclosure>
            <summary>
              {text("事项范围与日期口径", "Action range and date rules")}
            </summary>
            <p>
              {text(
                "日程按未来 7 天的时刻筛选；续费/到期按含今日的 30 个 UTC 日历日筛选，另保留已过日期与待核对记录。未执行扣款或通知。",
                "Events use the next 7 days from the demo time. Renewals/expirations use 30 UTC calendar days including today; past dates and records to review remain listed. No payment or notification is sent."
              )}
            </p>
          </Disclosure>
        </Panel>
        <Panel aria-label={text("服务与主机状态", "Service and host status")}>
          <PanelHeading>
            <h3>{text("需要留意的状态", "Statuses to review")}</h3>
            <SmallText>{issues.length}</SmallText>
          </PanelHeading>
          <Toolbar
            aria-label={text("筛选状态", "Filter statuses")}
            className="hyc-segments"
          >
            {(Object.keys(statusLabels) as (keyof typeof statusLabels)[]).map(
              (kind) => (
                <ActionButton
                  key={kind}
                  aria-pressed={statusFilter === kind}
                  onClick={() => setStatusFilter(kind)}
                  type="button"
                >
                  {statusLabels[kind]}
                </ActionButton>
              )
            )}
          </Toolbar>
          {issues.length > 0 ? (
            <StatusItems>
              {issues.map((item) => {
                const source = data.sources.find(
                  ({ id }) => id === item.sourceId
                );

                return (
                  <li key={`${item.module}-${item.id}`}>
                    <ItemHeading>
                      <TextButton
                        onClick={() => onNavigate(item.module, item.id)}
                        type="button"
                      >
                        {localize(item.name, locale)}
                      </TextButton>
                      <SmallText>{statusLabels[item.module]}</SmallText>
                    </ItemHeading>
                    <Toolbar>
                      <StatusBadge
                        label={`${text("上次状态", "Last status")}: ${healthLabel(item.health, locale)}`}
                        tone={statusTone(item.health)}
                      />
                      <StatusBadge
                        label={freshnessLabel(item.freshness, locale)}
                        tone={sampleTone(item.freshness)}
                      />
                    </Toolbar>
                    <Disclosure>
                      <summary>
                        {text("测量时间", "Observed")}:{" "}
                        {formatDateTime(item.observedAt, locale, data.timeZone)}{" "}
                        ({data.timeZone})
                      </summary>
                      <span>
                        {text("来源", "Source")}:{" "}
                        {source
                          ? localize(source.name, locale)
                          : text("未知", "Unknown")}
                      </span>
                    </Disclosure>
                  </li>
                );
              })}
            </StatusItems>
          ) : (
            <EmptyState
              description={
                statusFilter === "all"
                  ? undefined
                  : text(
                      "请调整上方的状态筛选条件。",
                      "Adjust the status filters above."
                    )
              }
              title={text(
                "当前筛选下没有需要留意的状态",
                "No statuses need review in this filter"
              )}
            />
          )}
          <Disclosure>
            <summary>
              {text("状态与数据时效", "Status and sample freshness")}
            </summary>
            <p>
              {text(
                "状态来自最后一次样本。过期或来源不可用只说明数据时效，不能据此认定服务宕机。",
                "Status describes the last sample. A stale or unavailable source does not establish that a service is down."
              )}
            </p>
          </Disclosure>
        </Panel>
      </Columns>
      <Panel aria-label={text("数据来源", "Data sources")}>
        <PanelHeading>
          <h3>{text("数据来源", "Data sources")}</h3>
          <SmallText>{data.sources.length}</SmallText>
        </PanelHeading>
        <Disclosure>
          <summary>
            {text("查看来源状态与时间", "View source statuses and timestamps")}
          </summary>
          <SmallText>
            {text(
              "测量、来源更新和抓取时间分别记录；较新的抓取时间不会刷新旧样本。",
              "Observation, source update and fetch times are separate; a recent fetch does not make an old sample current."
            )}
          </SmallText>
          {data.sources.length > 0 ? (
            data.sources.map((source) => (
              <SourceDetails key={source.id}>
                <summary>
                  {localize(source.name, locale)} ·{" "}
                  {freshnessLabel(source.freshness, locale)}
                </summary>
                <Detail>
                  <span>{localize(source.note, locale)}</span>
                  <SourceFacts>
                    <div>
                      <dt>
                        {text("测量时间", "Observed")} ({data.timeZone})
                      </dt>
                      <dd>
                        {formatDateTime(
                          source.observedAt,
                          locale,
                          data.timeZone
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt>
                        {text("来源更新时间", "Source updated")} (
                        {data.timeZone})
                      </dt>
                      <dd>
                        {formatDateTime(
                          source.sourceUpdatedAt,
                          locale,
                          data.timeZone
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt>
                        {text("抓取时间", "Fetched")} ({data.timeZone})
                      </dt>
                      <dd>
                        {formatDateTime(
                          source.fetchedAt,
                          locale,
                          data.timeZone
                        )}
                      </dd>
                    </div>
                  </SourceFacts>
                </Detail>
              </SourceDetails>
            ))
          ) : (
            <EmptyState title={text("暂无数据来源", "No data sources")} />
          )}
        </Disclosure>
      </Panel>
    </OverviewLayout>
  );
};

export default Overview;
