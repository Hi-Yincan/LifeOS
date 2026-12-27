import { type MouseEvent } from "react";
import BrowserLink from "components/system/LifeOS/BrowserLink";
import {
  type Locale,
  type Project,
  type ProjectText,
  useLifeOS,
} from "components/system/LifeOS/context";
import Icon from "components/system/LifeOS/Icon";

export const categories = {
  contribution: { icon: "link", label: "contributed" },
  other: { icon: "book", label: "other" },
  project: { icon: "grid", label: "products" },
  tool: { icon: "code", label: "tools" },
} as const;

export const kinds = ["project", "tool", "contribution", "other"] as const;

export const projectText = (
  { translations }: Project,
  locale: Locale
): ProjectText => translations[locale] || translations.en || translations.zh;

export const Tags = ({ values }: { values: string[] }): React.ReactNode =>
  values.length > 0 && (
    <div className="portfolio-tags">
      {values.map((value) => (
        <span key={value}>{value}</span>
      ))}
    </div>
  );

export const ProjectCard = ({ item }: { item: Project }): React.ReactNode => {
  const { locale, navigate, t } = useLifeOS();
  const { summary, title } = projectText(item, locale);
  const { icon, label } = categories[item.kind];
  const showDetail = (event: MouseEvent<HTMLAnchorElement>): void => {
    if (event.button !== 0 && event.button !== 1) return;
    event.preventDefault();
    navigate(`project/${item.id}`);
  };

  return (
    <a
      className="portfolio-card hyc-project-card"
      href={`/?app=Portfolio&project=${encodeURIComponent(item.id)}`}
      onAuxClick={showDetail}
      onClick={showDetail}
    >
      <span className="portfolio-symbol">
        <Icon name={icon} size={18} />
      </span>
      <div className="portfolio-caption">
        <div className="portfolio-title">
          <h3>{title}</h3>
          <span>{t(label)}</span>
        </div>
        <p>{summary}</p>
      </div>
      <Tags values={item.technology} />
      <span aria-hidden="true" className="portfolio-open">
        <Icon name="arrow" size={16} />
      </span>
    </a>
  );
};

export const ProjectDetail = ({ item }: { item: Project }): React.ReactNode => {
  const { locale, t } = useLifeOS();
  const { background, contribution, detail, summary, title } = projectText(
    item,
    locale
  );
  return (
    <article className="portfolio-detail">
      <header>
        <div className="portfolio-intro">
          <span className="portfolio-kicker">
            {t(categories[item.kind].label)}
          </span>
          <h1>{title}</h1>
          <p>{summary}</p>
          {(item.website || item.repository) && (
            <div className="hyc-actions">
              {item.website && (
                <BrowserLink
                  className="hyc-primary"
                  href={item.website}
                  initialTitle={title}
                >
                  {t("visit")}
                  <Icon name="link" size={14} />
                </BrowserLink>
              )}
              {item.repository && (
                <BrowserLink href={item.repository}>
                  <Icon name="code" size={14} />
                  {t("source")}
                </BrowserLink>
              )}
            </div>
          )}
        </div>
      </header>
      {item.imageUrl && (
        <img alt={title} className="portfolio-media" src={item.imageUrl} />
      )}
      {item.video && (
        <video
          aria-label={t("media")}
          className="portfolio-media"
          preload="metadata"
          src={item.video}
          controls
          muted
        />
      )}
      <dl>
        {(
          [
            ["background", background],
            ["detail", detail],
            ["contribution", contribution],
          ] as const
        ).map(
          ([label, body]) =>
            body && (
              <div key={label}>
                <dt>{t(label)}</dt>
                <dd>
                  <p>{body}</p>
                </dd>
              </div>
            )
        )}
        {item.technology.length > 0 && (
          <div>
            <dt>{t("stack")}</dt>
            <dd>
              <Tags values={item.technology} />
            </dd>
          </div>
        )}
      </dl>
    </article>
  );
};
