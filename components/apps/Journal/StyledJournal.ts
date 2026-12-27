import styled from "styled-components";
import Surface from "components/system/LifeOS/Surface";
import ScrollBars from "styles/common/ScrollBars";

const StyledJournal = styled(Surface)`
  container-type: inline-size;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto minmax(0, 1fr) auto;
  height: 100%;
  overflow: hidden;
  width: 100%;

  .journal-content {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
    min-height: 0;
    overflow-wrap: anywhere;
  }

  .journal-content[data-split="true"] {
    grid-template-columns: clamp(246px, 34%, 340px) minmax(0, 1fr);
  }

  .journal-library,
  .journal-list,
  .journal-detail,
  .journal-empty {
    ${ScrollBars(8)}
    min-width: 0;
    overscroll-behavior: contain;
    scrollbar-gutter: auto;
  }

  .journal-library:not([hidden]) {
    background: var(--hyc-side);
    display: flex;
    flex-direction: column;
  }

  [data-split="true"] .journal-library {
    border-right: 1px solid var(--hyc-line);
  }

  .journal-controls {
    border-bottom: 1px solid var(--hyc-line);
    display: flex;
    flex-wrap: wrap;
    gap: 7px 12px;
    padding: 10px;
  }

  .journal-search {
    align-items: center;
    display: flex;
    flex: 1 1 200px;
    min-width: 0;
    position: relative;

    svg {
      color: var(--hyc-muted);
      left: 10px;
      pointer-events: none;
      position: absolute;
    }

    input {
      background: var(--hyc-panel);
      min-height: 28px;
      padding-left: 33px;
    }
  }

  .journal-topics {
    align-items: center;
    color: var(--hyc-muted);
    display: flex;
    flex: 1 1 170px;
    flex-wrap: wrap;
    font-size: 12px;
    gap: 6px 12px;
    justify-content: space-between;
    min-width: 0;

    select {
      flex: 1 1 100px;
      max-width: 154px;
    }
  }

  .journal-list {
    flex: 1 0 104px;
    padding: 4px 0;

    &:empty {
      display: none;
    }
  }

  button.journal-entry {
    background: transparent;
    border: 1px solid transparent;
    border-bottom-color: var(--hyc-line);
    display: grid;
    gap: 4px;
    grid-template-columns: minmax(0, 1fr);
    margin-bottom: 2px;
    overflow-wrap: anywhere;
    padding: 10px 13px;
    text-align: left;
    width: 100%;

    * {
      cursor: inherit;
    }

    &:hover {
      background: var(--hyc-hover);
    }

    &[aria-current] {
      background: var(--hyc-selected);
      border-color: var(--hyc-selected-border);
    }

    strong {
      font-size: 13px;
      font-weight: 600;
      line-height: 1.4;
    }
  }

  .journal-meta {
    align-items: baseline;
    color: var(--hyc-muted);
    display: flex;
    flex-wrap: wrap;
    font-size: 11px;
    gap: 2px 8px;
    justify-content: space-between;

    time {
      color: var(--hyc-muted);
    }
  }

  .journal-summary {
    color: var(--hyc-muted);
    font-size: 12px;
    line-height: 1.5;
  }

  .journal-detail {
    container-type: inline-size;

    &:focus-visible {
      outline: 1px solid var(--hyc-accent);
      outline-offset: -2px;
    }
  }

  .journal-page {
    margin: 0 auto;
    max-width: 680px;
    padding: 21px 5%;

    p {
      font-size: 14px;
      line-height: 1.85;
      margin-top: 14px;
    }

    .journal-intro {
      border-left: 2px solid var(--hyc-selected-border);
      color: var(--hyc-muted);
      font-size: 14px;
      line-height: 1.6;
      margin: 16px 0;
      padding-left: 12px;
    }
  }

  .journal-heading {
    border-bottom: 1px solid var(--hyc-line);
    padding-bottom: 12px;

    h1 {
      font-size: 19px;
      font-weight: 500;
      line-height: 1.35;
      margin: 7px 0;
      text-wrap: balance;
    }

    time {
      color: var(--hyc-muted);
      font-size: 12px;
    }
  }

  .journal-source {
    color: var(--hyc-muted);
    font-size: 12px;
    font-weight: 500;
  }

  .journal-tags {
    border-top: 1px solid var(--hyc-line);
    color: var(--hyc-muted);
    display: flex;
    flex-wrap: wrap;
    font-size: 12px;
    gap: 6px 14px;
    margin-top: 26px;
    padding-top: 14px;
  }

  .journal-empty {
    align-items: center;
    color: var(--hyc-muted);
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-height: 160px;
    padding: 32px 12px;
    text-align: center;

    h2 {
      color: var(--hyc-text);
      font-size: 16px;
    }

    button {
      margin-top: 6px;
    }
  }

  .hyc-statusbar span {
    align-items: center;
    display: flex;
    gap: 5px;
  }

  @container (max-width: 390px) {
    .journal-page {
      padding: 20px 16px;
    }
  }
`;

export default StyledJournal;
