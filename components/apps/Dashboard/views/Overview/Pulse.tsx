import { type ReactNode } from "react";
import styled from "styled-components";
import { type DashboardViewProps } from "components/apps/Dashboard/model";
import {
  ActionButton,
  EmptyState,
  formatNumber,
  formatTime,
  getChartGeometry,
  healthLabel,
  StatusBadge,
  TrendPlot,
} from "components/apps/Dashboard/shared";
import Icon from "components/system/LifeOS/Icon";

const Chart = styled.figure`
  align-content: space-between;
  background: var(--hyc-panel);
  border: 1px solid var(--hyc-line);
  display: grid;
  gap: 8px;
  height: 100%;
  margin: 0;
  min-width: 0;
  padding: 16px;

  figcaption,
  .pulse-reading,
  .pulse-range {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    gap: 6px 12px;
    justify-content: space-between;
  }

  h3 {
    font-size: 15px;
    font-weight: 500;
  }

  figcaption button {
    background: transparent;
    border: none;
    color: var(--hyc-accent);
    font-size: 12px;
    min-height: 24px;
    padding: 0;
  }

  .pulse-reading {
    justify-content: flex-start;
  }

  .pulse-reading strong {
    font-size: 27px;
    font-weight: 500;
    line-height: 1.25;
  }

  .pulse-reading small {
    color: var(--hyc-muted);
    font-size: 13px;
  }

  > svg {
    height: 86px;
    width: 100%;
  }

  .pulse-range {
    color: var(--hyc-muted);
    font-size: 11px;
  }
`;

const Pulse = ({ data, locale, onNavigate }: DashboardViewProps): ReactNode => {
  const zh = locale === "zh";
  // 只比较时效正常的观测，未监测与过期记录在下方状态列表中说明。
  const [service] = data.services
    .filter(
      ({ freshness, latencyMs }) =>
        freshness === "fresh" &&
        latencyMs !== null &&
        Number.isFinite(latencyMs)
    )
    .sort((a, b) => (b.latencyMs ?? 0) - (a.latencyMs ?? 0));
  if (!service) {
    return (
      <EmptyState
        title={zh ? "暂无有效响应时间" : "No current latency samples"}
      />
    );
  }

  const { health, history, latencyMs, name } = service;
  const { max, min, segments } = getChartGeometry(history);
  const range = `${formatNumber(min, locale)} – ${formatNumber(max, locale)} ms`;
  const title = zh ? "最高响应延迟" : "Highest current latency";
  const start = segments[0]?.[0]?.at;
  const end = segments.at(-1)?.at(-1)?.at;

  return (
    <Chart>
      <figcaption>
        <h3>{title}</h3>
        <ActionButton
          aria-label={
            zh ? `查看${name.zh}的响应时间` : `View ${name.en} latency`
          }
          onClick={() => onNavigate("services", service.id)}
        >
          {name[locale]}
          <Icon name="arrow" size={14} />
        </ActionButton>
      </figcaption>
      <div className="pulse-reading">
        <strong>
          {formatNumber(latencyMs, locale)} <small>ms</small>
        </strong>
        <StatusBadge
          label={healthLabel(health, locale)}
          tone={
            health === "up"
              ? "success"
              : health === "down"
                ? "danger"
                : "warning"
          }
        />
      </div>
      {start && end ? (
        <>
          <TrendPlot
            label={`${name[locale]} · ${title} · ${range}`}
            segments={segments}
          />
          <div className="pulse-range">
            <span>{formatTime(start, locale, data.timeZone)}</span>
            <span>{range}</span>
            <span>
              {formatTime(end, locale, data.timeZone)} {data.timeZone}
            </span>
          </div>
        </>
      ) : (
        <span>{zh ? "暂无历史样本" : "No historical samples"}</span>
      )}
    </Chart>
  );
};

export default Pulse;
