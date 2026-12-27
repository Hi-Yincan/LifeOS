import { type ReactNode, useId } from "react";
import styled from "styled-components";
import {
  type ChartPoint,
  type DashboardLocale,
} from "components/apps/Dashboard/model";
import {
  type ChartGeometry,
  getChartGeometry,
} from "components/apps/Dashboard/shared/chart";
import {
  formatDateTime,
  formatNumber,
} from "components/apps/Dashboard/shared/format";
import {
  Card,
  DataTable,
  Muted,
} from "components/apps/Dashboard/shared/styles";

export type BadgeTone = "danger" | "neutral" | "success" | "warning";
const StyledBadge = styled.span<{ $tone: BadgeTone }>`
  background: ${({ $tone }) => ({ danger: "rgb(251 140 140 / 10%)", neutral: "rgb(155 182 213 / 10%)", success: "rgb(103 214 172 / 10%)", warning: "rgb(240 189 98 / 10%)" })[$tone]};
  border-radius: 5px;
  color: ${({ $tone }) => ({ danger: "#ffa9a9", neutral: "var(--hyc-muted)", success: "#8ce1ba", warning: "#f5cd87" })[$tone]};
  display: inline-block;
  font-size: 11px;
  font-weight: 500;
  justify-self: start;
  max-width: 100%;
  padding: 2px 6px;
  width: fit-content;
`;
export const StatusBadge = ({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: BadgeTone;
}): ReactNode => <StyledBadge $tone={tone}>{label}</StyledBadge>;
const StyledEmpty = styled.div`
  background: var(--hyc-panel);
  border-radius: 8px;
  display: grid;
  gap: 6px;
  padding: 24px 12px;
  text-align: center;
`;
export const EmptyState = ({
  description,
  title,
}: {
  description?: string;
  title: string;
}): ReactNode => (
  <StyledEmpty role="status">
    <p>{title}</p>
    {description && <Muted>{description}</Muted>}
  </StyledEmpty>
);
const MetricValue = styled.div`
  align-items: baseline;
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin: 6px 0;

  strong {
    font-size: 22px;
    font-variant-numeric: tabular-nums;
    font-weight: 400;
  }
`;
export const Metric = ({
  detail,
  label,
  unit,
  value,
}: {
  detail?: ReactNode;
  label: string;
  unit?: string;
  value: ReactNode;
}): ReactNode => (
  <Card>
    <Muted>{label}</Muted>
    <MetricValue>
      <strong>{value}</strong>
      {unit && <Muted>{unit}</Muted>}
    </MetricValue>
    {detail && <Muted>{detail}</Muted>}
  </Card>
);
export const TrendPlot = ({
  label,
  segments,
}: {
  label: string;
  segments: ChartGeometry["segments"];
}): ReactNode => {
  const gradient = useId();

  return (
    <svg
      aria-label={label}
      color="var(--hyc-accent)"
      preserveAspectRatio="none"
      role="img"
      viewBox="0 0 300 80"
    >
      <title>{label}</title>
      <defs>
        <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity=".3" />
          <stop offset="1" stopColor="currentColor" stopOpacity=".02" />
        </linearGradient>
      </defs>
      <path
        d="M8 10H292M8 40H292M8 70H292"
        fill="none"
        stroke="var(--hyc-line)"
        strokeDasharray="3 4"
        vectorEffect="non-scaling-stroke"
      />
      {segments.map((points) => {
        const first = points[0];
        const last = points[points.length - 1];
        const curve = points.map(({ x, y }) => `${x},${y}`).join(" ");

        return (
          <g key={first.at}>
            {points.length > 1 && (
              <>
                <polygon
                  fill={`url(#${gradient})`}
                  points={`${first.x},80 ${curve} ${last.x},80`}
                />
                <polyline
                  fill="none"
                  points={curve}
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  vectorEffect="non-scaling-stroke"
                />
              </>
            )}
            <line
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="5"
              vectorEffect="non-scaling-stroke"
              x1={last.x}
              x2={last.x}
              y1={last.y}
              y2={last.y}
            />
          </g>
        );
      })}
    </svg>
  );
};

const Chart = styled.figure`
  display: grid;
  gap: 6px;
  margin: 0;
  min-width: 0;

  svg {
    height: 90px;
    overflow: visible;
    width: 100%;
  }

  figcaption {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    justify-content: space-between;
  }

  details {
    color: var(--hyc-muted);
  }

  summary {
    cursor: pointer;
    width: fit-content;
  }
`;
export const MiniChart = ({
  label,
  locale,
  points,
  timeZone = "UTC",
  unit = "",
}: {
  label: string;
  locale: DashboardLocale;
  points: ChartPoint[];
  timeZone?: string;
  unit?: string;
}): ReactNode => {
  const geometry = getChartGeometry(points);
  const missing = locale === "zh" ? "缺少样本" : "Missing sample";
  const range = `${formatNumber(geometry.min, locale)} – ${formatNumber(geometry.max, locale)} ${unit}`;

  return (
    <Chart>
      <figcaption>
        <span>{label}</span>
        <Muted>{range}</Muted>
      </figcaption>
      {geometry.segments.length > 0 ? (
        <TrendPlot label={`${label}: ${range}`} segments={geometry.segments} />
      ) : (
        <Muted>
          {locale === "zh" ? "暂无可绘制样本" : "No samples to plot"}
        </Muted>
      )}
      <details>
        <summary>
          {locale === "zh"
            ? "查看样本 · 缺失处不连线"
            : "View samples · gaps stay disconnected"}
        </summary>
        <DataTable>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">
                {locale === "zh" ? "时间" : "Time"} ({timeZone})
              </th>
              <th scope="col">{locale === "zh" ? "数值" : "Value"}</th>
            </tr>
          </thead>
          <tbody>
            {points.map(({ at, value }) => (
              <tr key={at}>
                <td>{formatDateTime(at, locale, timeZone)}</td>
                <td>
                  {value === null || !Number.isFinite(value)
                    ? missing
                    : `${formatNumber(value, locale)} ${unit}`}
                </td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      </details>
    </Chart>
  );
};
