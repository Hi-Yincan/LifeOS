import { useEffect } from "react";
import { Back } from "components/apps/FileExplorer/NavigationIcons";
import StyledAddressBar from "components/apps/FileExplorer/StyledAddressBar";
import StyledNavigation from "components/apps/FileExplorer/StyledNavigation";
import Shell from "components/apps/Status/styles";
import { type ComponentProcessProps } from "components/system/Apps/RenderComponent";
import StyledStatusBar from "components/system/Files/FileManager/StyledStatusBar";
import { type Locale, useLifeOS } from "components/system/LifeOS/context";
import Icon from "components/system/LifeOS/Icon";
import { useProcessesActions } from "contexts/process";
import Button from "styles/common/Button";

const activities = [
  {
    app: { en: "Dashboard", zh: "看板" },
    icon: "grid",
    text: { en: "Checked service availability", zh: "查看服务可用性" },
    time: "14:20",
  },
  {
    app: { en: "Journal", zh: "技术随手记" },
    icon: "book",
    text: { en: "Saved a note on deployment", zh: "整理部署笔记" },
    time: "11:15",
  },
  {
    app: { en: "Portfolio", zh: "作品集" },
    icon: "code",
    text: { en: "Tested WebGPU support", zh: "测试 WebGPU 支持情况" },
    time: "09:40",
  },
];

// 仅描述这张示例快照，不使用系统时钟推算当前活动。
const start = 14 * 60 + 30;
const duration = 50;
const captured = 15 * 60 + 8;
const elapsed = captured - start;
const clock = (minutes: number): string =>
  `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;

const FocusDial = ({ locale }: { locale: Locale }): React.ReactNode => {
  const zh = locale === "zh";

  return (
    <div
      aria-label={zh ? "专注进度" : "Focus session"}
      aria-valuemax={duration}
      aria-valuemin={0}
      aria-valuenow={elapsed}
      aria-valuetext={
        zh
          ? `已完成 ${elapsed} 分钟，共 ${duration} 分钟`
          : `${elapsed} of ${duration} minutes`
      }
      className="status-dial"
      role="meter"
    >
      <svg aria-hidden="true" fill="none" viewBox="0 0 128 128">
        <circle
          cx="64"
          cy="64"
          r="58"
          stroke="var(--hyc-line)"
          strokeWidth="6"
        />
        <circle
          cx="64"
          cy="64"
          pathLength={duration}
          r="58"
          stroke="var(--hyc-accent)"
          strokeDasharray={`${elapsed} ${duration}`}
          strokeLinecap="round"
          strokeWidth="6"
          transform="rotate(-90 64 64)"
        />
        <circle
          cx="64"
          cy="64"
          pathLength={duration}
          r="48"
          stroke="var(--hyc-muted)"
          strokeDasharray=".18 .82"
          strokeOpacity=".7"
          strokeWidth="3"
          transform="rotate(-90 64 64)"
        />
      </svg>
      <div>
        <strong>{elapsed}</strong>
        <span>{zh ? `共 ${duration} 分钟` : `of ${duration} min`}</span>
      </div>
    </div>
  );
};

const Status = ({ id }: ComponentProcessProps): React.ReactNode => {
  const { locale } = useLifeOS();
  const { title } = useProcessesActions();
  const zh = locale === "zh";
  const name = zh ? "状态" : "Status";
  const timeline = zh ? "活动时间线" : "Activity timeline";

  useEffect(() => {
    title(id, name);
  }, [id, name, title]);

  return (
    <Shell aria-label={name} className="hyc-app">
      <StyledNavigation className="hyc-toolbar">
        <Button aria-label={zh ? "返回" : "Back"} disabled>
          <Back />
        </Button>
        <StyledAddressBar className="hyc-address">
          <Icon name="clock" size={16} />
          <span>
            {name}
            <span className="hyc-path-separator">›</span>
            {zh ? "示例快照" : "Sample snapshot"}
          </span>
        </StyledAddressBar>
      </StyledNavigation>
      <main className="hyc-main status-main">
        <div className="status-inner">
          <section className="status-focus">
            <div>
              <p className="status-presence">
                {zh ? "在线 · 专注中" : "Online · In focus"}
              </p>
              <h1>{zh ? "打磨桌面应用界面" : "Refining the desktop UI"}</h1>
              <p className="status-time">
                <Icon name="clock" size={14} />
                {zh ? "专注时段" : "Focus session"}
                <span>
                  {clock(start)} – {clock(start + duration)}
                </span>
              </p>
            </div>
            <FocusDial locale={locale} />
          </section>
          <div className="status-grid">
            <section>
              <h2>{timeline}</h2>
              <ol aria-label={timeline} className="status-timeline">
                {activities.map(({ app, icon, text, time }) => (
                  <li key={time} className="status-event">
                    <time dateTime={time}>{time}</time>
                    <span className="status-icon">
                      <Icon name={icon} size={15} />
                    </span>
                    <div>
                      <p>{text[locale]}</p>
                      <small>{app[locale]}</small>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
            <section className="status-context">
              <h2>{zh ? "工作环境" : "Workspace"}</h2>
              <dl>
                <div>
                  <dt>
                    <svg
                      aria-hidden="true"
                      fill="none"
                      height="16"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeWidth="2"
                      viewBox="0 0 24 24"
                      width="16"
                    >
                      <path d="M2 10v4m4-8v12m4-16v20m4-14v8m4-12v16m4-10v4" />
                    </svg>
                    {zh ? "正在听" : "Listening to"}
                  </dt>
                  <dd>{zh ? "海浪环境音" : "Ocean ambience"}</dd>
                </div>
                <div>
                  <dt>
                    <Icon name="home" size={16} />
                    {zh ? "空间" : "Space"}
                  </dt>
                  <dd>{zh ? "虚拟工作室" : "Virtual studio"}</dd>
                </div>
              </dl>
              <p>
                <Icon name="lock" size={14} />
                {zh ? "未共享位置" : "Location hidden"}
              </p>
            </section>
          </div>
        </div>
      </main>
      <StyledStatusBar className="hyc-statusbar">
        <span>
          <span>{zh ? "示例数据" : "Sample data"}</span>
          {zh ? " · 只读" : " · Read only"}
        </span>
        <span>
          {zh ? "快照时间" : "Captured at"} {clock(captured)}
        </span>
      </StyledStatusBar>
    </Shell>
  );
};

export default Status;
