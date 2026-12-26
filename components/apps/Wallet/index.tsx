import { useEffect, useState } from "react";
import { Back } from "components/apps/FileExplorer/NavigationIcons";
import StyledAddressBar from "components/apps/FileExplorer/StyledAddressBar";
import StyledNavigation from "components/apps/FileExplorer/StyledNavigation";
import {
  type Category,
  money,
  type Period,
  spending,
  type Summary,
} from "components/apps/Wallet/ledger";
import Shell from "components/apps/Wallet/styles";
import { type ComponentProcessProps } from "components/system/Apps/RenderComponent";
import StyledStatusBar from "components/system/Files/FileManager/StyledStatusBar";
import { type Locale, useLifeOS } from "components/system/LifeOS/context";
import Icon from "components/system/LifeOS/Icon";
import { useProcessesActions } from "contexts/process";
import Button from "styles/common/Button";

const labels = {
  domains: { color: "#b0b7bd", en: "Domains", icon: "globe", zh: "域名" },
  memberships: {
    color: "#819cae",
    en: "Memberships",
    icon: "user",
    zh: "会员订阅",
  },
  servers: { color: "#5b88ae", en: "Servers", icon: "grid", zh: "服务器" },
  tokens: {
    color: "var(--hyc-accent)",
    en: "AI tokens",
    icon: "spark",
    zh: "模型 Token",
  },
};

const ledgers = { month: spending("month"), quarter: spending("quarter") };
const dateLabel = (locale: Locale, date: string): string =>
  new Date(date).toLocaleDateString(locale === "zh" ? "zh-CN" : "en-US", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
    year: "numeric",
  });

type ChartProps = { data: Summary; locale: Locale };

const Breakdown = ({
  data,
  locale,
  onSelect,
  selected,
}: ChartProps & {
  onSelect: (category?: Category) => void;
  selected?: Category;
}): React.ReactNode => {
  const { breakdown, total } = data;
  const zh = locale === "zh";

  return (
    <>
      <div className="wallet-ring">
        <svg aria-hidden="true" fill="none" viewBox="0 0 120 120">
          {breakdown.map(({ category, share }, index) => {
            const offset = breakdown
              .slice(0, index)
              .reduce((sum, item) => sum + item.share, 0);
            return (
              <circle
                key={category}
                cx="60"
                cy="60"
                opacity={selected && selected !== category ? 0.32 : 1}
                pathLength="100"
                r="54"
                stroke={labels[category].color}
                strokeDasharray={`${share * 100 - 0.7} 100`}
                strokeDashoffset={-offset * 100 - 0.35}
                strokeWidth="8"
                transform="rotate(-90 60 60)"
              />
            );
          })}
        </svg>
        <div aria-live="polite">
          <span>{zh ? "已支付" : "Total paid"}</span>
          <strong className="wallet-total">{money(total)}</strong>
        </div>
      </div>
      <div
        aria-label={zh ? "按类别筛选交易" : "Filter transactions by category"}
        className="wallet-grid"
        role="group"
      >
        {breakdown.map(({ category, cents, count, share }) => {
          const label = labels[category];
          const active = selected === category;
          return (
            <article key={category} className="wallet-card">
              <p>
                <button
                  aria-controls="wallet-transactions"
                  aria-pressed={active}
                  onClick={() => onSelect(active ? undefined : category)}
                  type="button"
                >
                  <span
                    className="wallet-symbol"
                    style={{ color: label.color }}
                  >
                    <Icon name={label.icon} size={16} />
                  </span>
                  <span>
                    {label[locale]}
                    <small>
                      {count} {zh ? "笔已付" : "paid"}
                    </small>
                  </span>
                  <span className="wallet-share">
                    {(share * 100).toFixed(1)}%
                  </span>
                  <strong>{money(cents)}</strong>
                </button>
              </p>
            </article>
          );
        })}
      </div>
    </>
  );
};

const Trend = ({
  data,
  locale,
  period,
}: ChartProps & { period: Period }): React.ReactNode => {
  const { change, recurring, reserve, runway, total, trend } = data;
  const zh = locale === "zh";
  const line = trend
    .map(
      ({ fraction, paid }) => `H${fraction * 220}V${50 - (paid / total) * 46}`
    )
    .join("");
  const comparison =
    period === "month"
      ? zh
        ? "较上月"
        : "vs last month"
      : zh
        ? "较上季"
        : "vs last quarter";

  return (
    <section className="wallet-trend">
      <h2>{zh ? "累计支出" : "Cumulative spending"}</h2>
      <p>
        <strong className={change > 0 ? "wallet-up" : "wallet-down"}>
          {change > 0 ? "+" : "−"}
          {Math.abs(change * 100).toFixed(1)}%
        </strong>{" "}
        {comparison}
      </p>
      <svg
        aria-label={
          zh
            ? `期间累计支出 ${money(total)}`
            : `Spending to date ${money(total)}`
        }
        preserveAspectRatio="none"
        role="img"
        viewBox="0 0 220 54"
      >
        <defs>
          <linearGradient id="wallet-fill" x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".24" />
            <stop offset="1" stopColor="currentColor" stopOpacity=".02" />
          </linearGradient>
        </defs>
        <path
          d="M0 27H220M0 50H220"
          stroke="var(--hyc-line)"
          strokeDasharray="3 4"
        />
        <path d={`M0 50${line}H220V50Z`} fill="url(#wallet-fill)" />
        <path
          d={`M0 50${line}H220`}
          fill="none"
          stroke="currentColor"
          strokeLinejoin="round"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <dl>
        <div>
          <dt>{zh ? "未来 30 天" : "Next 30 days"}</dt>
          <dd>{money(recurring)}</dd>
        </div>
        <div>
          <dt>
            {money(reserve)} {zh ? "储备" : "reserve"}
          </dt>
          <dd>
            {runway.toFixed(1)} {zh ? "个月" : "mo"}
          </dd>
        </div>
      </dl>
    </section>
  );
};

const Wallet = ({ id }: ComponentProcessProps): React.ReactNode => {
  const { locale } = useLifeOS();
  const { title } = useProcessesActions();
  const [category, setCategory] = useState<Category>();
  const [period, setPeriod] = useState<Period>("month");
  const zh = locale === "zh";
  const name = zh ? "钱包" : "Wallet";
  const data = ledgers[period];
  const visible = data.entries.filter(
    (entry) => !category || entry.category === category
  );
  const current = category
    ? labels[category][locale]
    : zh
      ? "概览"
      : "Overview";
  const periodName =
    period === "month"
      ? zh
        ? "2026 年 12 月"
        : "December 2026"
      : zh
        ? "2026 年 10–12 月"
        : "Oct – Dec 2026";
  const showAll = (): void => setCategory(undefined);

  useEffect(() => {
    title(id, name);
  }, [id, name, title]);

  return (
    <Shell aria-label={name} className="hyc-app">
      <StyledNavigation className="hyc-toolbar">
        <Button
          aria-label={zh ? "返回" : "Back"}
          disabled={!category}
          onClick={showAll}
        >
          <Back />
        </Button>
        <StyledAddressBar className="hyc-address">
          <Icon name="wallet" size={16} />
          <span>
            {name}
            <span className="hyc-path-separator">›</span>
            {current}
          </span>
        </StyledAddressBar>
      </StyledNavigation>
      <main className="hyc-main wallet-content">
        <div className="wallet-inner">
          <header className="wallet-heading">
            <h1>{periodName}</h1>
            <div
              aria-label={zh ? "账单周期" : "Period"}
              className="wallet-period"
              role="group"
            >
              <button
                aria-pressed={period === "month"}
                onClick={() => setPeriod("month")}
                type="button"
              >
                {zh ? "月度" : "Month"}
              </button>
              <button
                aria-pressed={period === "quarter"}
                onClick={() => setPeriod("quarter")}
                type="button"
              >
                {zh ? "季度" : "Quarter"}
              </button>
            </div>
          </header>
          <div className="wallet-summary">
            <Breakdown
              data={data}
              locale={locale}
              onSelect={setCategory}
              selected={category}
            />
            <Trend data={data} locale={locale} period={period} />
          </div>
          <section id="wallet-transactions">
            <header className="wallet-heading">
              <h2 aria-live="polite">
                {category ? current : zh ? "交易记录" : "Transactions"}
                <span className="wallet-count">{visible.length}</span>
              </h2>
              {category && (
                <button
                  className="wallet-clear"
                  onClick={showAll}
                  type="button"
                >
                  {zh ? "查看全部" : "View all"}
                  <Icon name="close" size={13} />
                </button>
              )}
            </header>
            <table
              aria-label={zh ? "交易记录" : "Transactions"}
              className="wallet-table"
            >
              <thead>
                <tr>
                  <th scope="col">{zh ? "项目" : "Item"}</th>
                  <th scope="col">{zh ? "日期" : "Date"}</th>
                  <th scope="col">{zh ? "状态" : "Status"}</th>
                  <th scope="col">{zh ? "金额" : "Amount"}</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((entry) => {
                  const label = labels[entry.category];
                  const date = dateLabel(locale, entry.date);
                  return (
                    <tr key={entry.date}>
                      <td>
                        <div className="wallet-item">
                          <span style={{ color: label.color }}>
                            <Icon name={label.icon} size={16} />
                          </span>
                          <div>
                            {entry.label[locale]}
                            <small>
                              {label[locale]}
                              <time dateTime={entry.date}> · {date}</time>
                            </small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <time dateTime={entry.date}>{date}</time>
                      </td>
                      <td
                        className={
                          entry.scheduled ? "wallet-scheduled" : undefined
                        }
                      >
                        {entry.scheduled
                          ? zh
                            ? "待扣款"
                            : "Scheduled"
                          : zh
                            ? "已支付"
                            : "Paid"}
                      </td>
                      <td>
                        {entry.scheduled ? "" : "−"}
                        {money(entry.cents)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        </div>
      </main>
      <StyledStatusBar className="hyc-statusbar">
        <span>{zh ? "示例数据 · 只读" : "Sample data · Read only"}</span>
        <span>{zh ? "美元 · 未绑定账户" : "USD · No accounts linked"}</span>
      </StyledStatusBar>
    </Shell>
  );
};

export default Wallet;
