import { useEffect, useRef, useState } from "react";
import { Back } from "components/apps/FileExplorer/NavigationIcons";
import StyledAddressBar from "components/apps/FileExplorer/StyledAddressBar";
import StyledNavigation from "components/apps/FileExplorer/StyledNavigation";
import {
  entries,
  filterEntries,
  topics,
} from "components/apps/Journal/entries";
import StyledJournal from "components/apps/Journal/StyledJournal";
import { type ComponentProcessProps } from "components/system/Apps/RenderComponent";
import StyledStatusBar from "components/system/Files/FileManager/StyledStatusBar";
import { useLifeOS } from "components/system/LifeOS/context";
import Icon from "components/system/LifeOS/Icon";
import { useProcessesActions } from "contexts/process";
import useResizeObserver from "hooks/useResizeObserver";
import Button from "styles/common/Button";

const Journal = ({ id }: ComponentProcessProps): React.ReactNode => {
  const { locale } = useLifeOS();
  const { title } = useProcessesActions();
  const [topic, setTopic] = useState("");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(entries[0].id);
  const [view, setView] = useState<"auto" | "list" | "reader">("auto");
  const [compact, setCompact] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const entryRef = useRef<HTMLButtonElement>(null);
  const readerRef = useRef<HTMLElement>(null);
  const zh = locale === "zh";
  const name = zh ? "技术随手记" : "Journal";
  const search = zh ? "搜索笔记" : "Search notes";
  const all = zh ? "全部笔记" : "All notes";

  useEffect(() => {
    title(id, name);
  }, [id, name, title]);

  useResizeObserver(contentRef, ([{ contentRect }]) => {
    setCompact(contentRect.width < 650);
  });

  const visible = filterEntries(query, topic, locale);
  const current =
    visible.find((entry) => entry.id === selectedId) ?? visible[0];
  const split = !compact && view !== "list";
  const reading = !!current && (split || view === "reader");
  const text = current?.text[locale];
  const shortDate = new Intl.DateTimeFormat(zh ? "zh-CN" : "en", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
  const fullDate = new Intl.DateTimeFormat(zh ? "zh-CN" : "en", {
    dateStyle: "long",
    timeZone: "UTC",
  });

  const read = (entryId: string): void => {
    setSelectedId(entryId);
    setView("reader");
    requestAnimationFrame(() => {
      readerRef.current?.scrollTo(0, 0);
      readerRef.current?.focus();
    });
  };
  const back = (): void => {
    setView("list");
    requestAnimationFrame(() => entryRef.current?.focus());
  };
  const reset = (): void => {
    setQuery("");
    setTopic("");
    searchRef.current?.focus();
  };
  const empty = (
    <div className="journal-empty">
      <Icon name="search" size={24} />
      <h2>{zh ? "没有找到笔记" : "No notes found"}</h2>
      <p>{zh ? "换一个主题或搜索词。" : "Try another topic or search term."}</p>
      <button onClick={reset} type="button">
        {zh ? "清除筛选" : "Clear filters"}
      </button>
    </div>
  );

  return (
    <StyledJournal
      aria-label={name}
      className="hyc-app"
      onKeyDown={(event) => {
        if (event.target === readerRef.current && event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          back();
        }
      }}
    >
      <StyledNavigation className="hyc-toolbar">
        <Button
          aria-label={zh ? "返回笔记列表" : "Back to notes"}
          disabled={!reading}
          onClick={back}
        >
          <Back />
        </Button>
        <StyledAddressBar className="hyc-address">
          <Icon name="book" size={16} />
          <span>
            {name}
            <span className="hyc-path-separator">›</span>
            {reading ? text.title : topic || all}
          </span>
        </StyledAddressBar>
      </StyledNavigation>
      <div ref={contentRef} className="journal-content" data-split={split}>
        <aside
          aria-label={all}
          className="journal-library"
          hidden={compact && reading}
        >
          <div className="journal-controls">
            <div className="journal-search">
              <Icon name="search" size={16} />
              <input
                ref={searchRef}
                aria-label={search}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={search}
                type="search"
                value={query}
              />
            </div>
            <div className="journal-topics">
              <select
                aria-label={zh ? "主题" : "Topics"}
                onChange={(event) => setTopic(event.target.value)}
                value={topic}
              >
                <option value="">{zh ? "全部主题" : "All topics"}</option>
                {topics.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag} (
                    {entries.filter(({ tags }) => tags.includes(tag)).length})
                  </option>
                ))}
              </select>
              <span aria-live="polite">
                {zh
                  ? `${visible.length} 条笔记`
                  : `${visible.length} ${visible.length === 1 ? "note" : "notes"}`}
              </span>
            </div>
          </div>
          <ul className="journal-list">
            {visible.map((entry) => {
              const note = entry.text[locale];

              return (
                <li key={entry.id}>
                  <button
                    ref={entry === current ? entryRef : undefined}
                    aria-current={
                      reading && entry === current ? "true" : undefined
                    }
                    aria-label={note.title}
                    className="journal-entry"
                    onClick={() => read(entry.id)}
                    type="button"
                  >
                    <span className="journal-meta">
                      <span>{entry.tags.join(" · ")}</span>
                      <time dateTime={entry.date}>
                        {shortDate.format(new Date(entry.date))}
                      </time>
                    </span>
                    <strong>{note.title}</strong>
                    <span className="journal-summary">{note.excerpt}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          {!current && !split && empty}
        </aside>
        {reading && (
          <article
            key={current.id}
            ref={readerRef}
            aria-label={text.title}
            className="journal-detail"
            tabIndex={-1}
          >
            <div className="journal-page">
              <div className="journal-heading">
                <div>
                  <span className="journal-source">{text.source}</span>
                  <h1>{text.title}</h1>
                  <time dateTime={current.date}>
                    {fullDate.format(new Date(current.date))}
                  </time>
                </div>
              </div>
              <p className="journal-intro">{text.excerpt}</p>
              {text.body.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              <div className="journal-tags">
                {current.tags.map((tag) => (
                  <span key={tag}>#{tag}</span>
                ))}
              </div>
            </div>
          </article>
        )}
        {!current && split && empty}
      </div>
      <StyledStatusBar className="hyc-statusbar">
        <span>
          <Icon name="lock" size={12} />
          {zh ? "只读" : "Read only"}
        </span>
        <span>{zh ? "AI 发布未接入" : "AI publishing not connected"}</span>
      </StyledStatusBar>
    </StyledJournal>
  );
};

export default Journal;
