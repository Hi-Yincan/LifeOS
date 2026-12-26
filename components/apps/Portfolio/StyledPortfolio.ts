import styled from "styled-components";
import Surface from "components/system/LifeOS/Surface";

const StyledPortfolio = styled(Surface)`
  container: portfolio / inline-size;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: 35px auto minmax(0, 1fr) 23px;
  height: 100%;
  overflow: hidden;
  width: 100%;

  .portfolio-controls {
    align-items: center;
    border-bottom: 1px solid var(--hyc-line);
    display: flex;
    flex-wrap: wrap;
    gap: 6px 16px;
    justify-content: space-between;
    padding: 6px 12px;
  }

  .portfolio-tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 2px;
  }

  .portfolio-tabs button,
  .portfolio-search button,
  .portfolio-categories button,
  .portfolio-browse {
    background: transparent;
    border-color: transparent;
    color: var(--hyc-text);
    min-height: 28px;
    padding: 3px 8px;
  }

  .portfolio-tabs button[aria-current] {
    background: var(--hyc-selected);
    border-color: var(--hyc-selected-border);
  }

  .portfolio-search {
    align-items: center;
    background: var(--hyc-panel);
    border: 1px solid var(--hyc-line);
    color: var(--hyc-muted);
    display: flex;
    flex: 0 1 252px;
    min-width: 0;
    padding: 0 4px 0 8px;

    &:focus-within {
      border-color: var(--hyc-accent);
    }

    input {
      background: transparent;
      border: none;
      min-height: 27px;
      padding: 3px 7px;
    }

    button {
      flex: none;
      min-height: 24px;
      padding: 0;
      width: 24px;
    }
  }

  .portfolio-main {
    min-height: 0;
    min-width: 0;
    padding: 14px 18px 20px;
    scrollbar-gutter: auto;
  }

  .portfolio-collection,
  .portfolio-lab,
  .portfolio-detail {
    margin: 0 auto;
    max-width: 1100px;
  }

  .hyc-collection {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    gap: 6px 12px;
    justify-content: space-between;
  }

  .hyc-collection h2,
  .portfolio-main h1 {
    font-size: 18px;
    font-weight: 500;
    letter-spacing: normal;
    line-height: 1.4;
  }

  .hyc-count {
    color: var(--hyc-muted);
    font-size: 12px;
    font-weight: 400;
    margin-left: 9px;
  }

  .portfolio-browse {
    color: var(--hyc-accent);
  }

  .portfolio-list,
  .portfolio-studies {
    border-top: 1px solid var(--hyc-line);
    margin-top: 10px;
  }

  .portfolio-card {
    align-items: center;
    border-bottom: 1px solid var(--hyc-line);
    color: var(--hyc-text);
    display: grid;
    gap: 8px 14px;
    grid-template-columns: 22px minmax(0, 1fr) minmax(0, 27%) 16px;
    min-height: max-content;
    min-width: 0;
    overflow-wrap: anywhere;
    padding: 13px 10px;
  }

  .portfolio-studies .portfolio-card {
    grid-template-columns: 22px minmax(0, 1fr) minmax(0, 27%);
  }

  .portfolio-card h3 {
    font-size: 14px;
    font-weight: 500;
  }

  .portfolio-card p,
  .portfolio-poetry p {
    color: var(--hyc-muted);
    line-height: 1.6;
    margin-top: 4px;
  }

  .portfolio-caption {
    min-width: 0;
  }

  .portfolio-title {
    align-items: baseline;
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
  }

  .portfolio-title span,
  .portfolio-kicker {
    color: var(--hyc-muted);
    font-size: 11px;
  }

  .portfolio-tags {
    align-items: center;
    color: var(--hyc-muted);
    display: flex;
    flex-wrap: wrap;
    font-size: 11px;
    gap: 3px 7px;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .portfolio-tags span:not(:last-child)::after {
    color: #777;
    content: "·";
    margin-left: 7px;
  }

  .portfolio-open {
    color: var(--hyc-muted);
    grid-column: -2 / -1;
    grid-row: 1;
  }

  .portfolio-symbol {
    color: var(--hyc-accent);
  }

  a.portfolio-card,
  a.portfolio-card * {
    cursor: pointer;
  }

  .portfolio-categories {
    margin-top: 22px;
  }

  .portfolio-categories h3 {
    font-weight: 500;
  }

  .portfolio-categories > div {
    display: grid;
    gap: 4px;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 148px), 1fr));
    margin-top: 8px;
  }

  .portfolio-categories button {
    border-color: var(--hyc-line);
    gap: 8px;
    justify-content: flex-start;
    min-height: 32px;
    overflow-wrap: anywhere;
    padding: 5px 9px;
  }

  .portfolio-categories button span {
    color: var(--hyc-muted);
    margin-left: auto;
  }

  .portfolio-list a.portfolio-card:is(:hover, :focus-visible),
  .portfolio-tabs button:hover,
  .portfolio-browse:hover,
  .portfolio-categories button:hover {
    background: var(--hyc-hover);
    color: var(--hyc-text);
  }

  .portfolio-detail {
    max-width: 840px;
  }

  .portfolio-detail header {
    padding: 4px 0 18px;
  }

  .portfolio-detail h1,
  .portfolio-poetry h2 {
    margin: 5px 0 7px;
  }

  .portfolio-detail p {
    color: var(--hyc-muted);
    font-size: 13px;
    line-height: 1.75;
    white-space: pre-wrap;
  }

  .portfolio-detail .hyc-actions {
    margin-top: 14px;
  }

  .portfolio-detail dl > div {
    border-top: 1px solid var(--hyc-line);
    display: grid;
    gap: 6px 18px;
    grid-template-columns: 120px minmax(0, 1fr);
    padding: 14px 0;
  }

  .portfolio-detail dt {
    font-weight: 500;
  }

  .portfolio-media {
    display: block;
    margin-bottom: 18px;
    max-height: 320px;
    object-fit: contain;
    width: 100%;
  }

  .portfolio-poetry {
    align-items: center;
    border-block: 1px solid var(--hyc-line);
    display: flex;
    flex-wrap: wrap;
    gap: 14px;
    margin: 12px 0 20px;
    padding: 16px 0;
  }

  .portfolio-poetry > div:first-child {
    flex: 1 1 250px;
  }

  .portfolio-poetry .hyc-primary {
    margin-top: 12px;
  }

  .portfolio-sample {
    background: var(--hyc-panel);
    color: var(--hyc-text);
    flex: 1 1 200px;
    line-height: 1.9;
    padding: 10px;
    text-align: center;
    user-select: text;
    white-space: pre-line;
  }

  @container portfolio (width < 650px) {
    .portfolio-controls {
      gap: 6px;
    }

    .portfolio-tabs,
    .portfolio-search {
      flex: 1 1 100%;
    }

    .portfolio-tabs button {
      flex: 1 0 auto;
      padding: 4px 5px;
    }

    .portfolio-main {
      padding: 12px;
    }

    .portfolio-detail dl > div {
      grid-template-columns: minmax(0, 1fr);
    }

    .portfolio-list .portfolio-card,
    .portfolio-studies .portfolio-card {
      align-items: start;
      gap: 6px 10px;
      grid-template-columns: 18px minmax(0, 1fr) 14px;
      padding: 12px 3px;
    }

    .portfolio-card .portfolio-tags {
      grid-column: 2 / -1;
    }

    .portfolio-studies .portfolio-caption {
      grid-column: 2 / -1;
    }
  }

  @container portfolio (width < 335px) {
    .portfolio-tabs button svg,
    .portfolio-categories button svg {
      display: none;
    }
  }
`;

export default StyledPortfolio;
