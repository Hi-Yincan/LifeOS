import styled from "styled-components";
import Surface from "components/system/LifeOS/Surface";

const StoreShell = styled(Surface)`
  container: app-store / inline-size;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: 35px auto minmax(0, 1fr) 23px;
  height: 100%;
  overflow: hidden;
  width: 100%;

  .hyc-store-controls {
    align-items: center;
    background: var(--hyc-bg);
    border-bottom: 1px solid var(--hyc-line);
    display: flex;
    flex-wrap: wrap;
    gap: 8px 16px;
    justify-content: space-between;
    padding: 10px 18px;
  }

  .hyc-store-tools {
    align-items: center;
    display: flex;
    flex: 1 1 274px;
    gap: 10px;
    justify-content: flex-end;
    min-width: 0;
  }

  .hyc-search {
    flex: 1 1 130px;
    max-width: 280px;

    button {
      background: transparent;
      border-color: transparent;
      color: var(--hyc-muted);
      flex: 0 0 28px;
      min-height: 28px;
      padding: 0;

      &:hover {
        color: var(--hyc-text);
      }
    }
  }

  .hyc-store-create {
    background: var(--hyc-selected);
    border-color: transparent;
    color: var(--hyc-accent);
    flex: 0 0 auto;
  }

  .hyc-main {
    padding: 18px 20px 24px;
    scrollbar-gutter: auto;
  }

  .hyc-error {
    position: sticky;
    top: 0;
    z-index: 3;
  }

  .hyc-store-group {
    margin: 0 auto;
    max-width: 1080px;

    & + .hyc-store-group {
      margin-top: 24px;
    }

    > header {
      align-items: baseline;
      color: var(--hyc-muted);
      display: flex;
      gap: 9px;
      margin-bottom: 12px;
    }

    h2 {
      color: var(--hyc-text);
      font-size: 17px;
    }

    small {
      font-size: 12px;
      margin-left: auto;
    }
  }

  .hyc-store-grid {
    display: grid;
    gap: 0 24px;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
  }

  .hyc-store-card {
    align-content: start;
    align-items: center;
    border-bottom: 1px solid var(--hyc-line);
    display: grid;
    gap: 3px 12px;
    grid-template-columns: auto minmax(0, 1fr) auto;
    min-width: 0;
    padding: 12px 5px;
    position: relative;
  }

  .hyc-store-name {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    gap: 6px;

    span {
      font-size: 12px;
    }

    svg {
      color: #f0c779;
      fill: currentColor;
    }
  }

  .hyc-store-description {
    color: var(--hyc-muted);
    font-size: 12px;
    grid-column: 2 / -1;
    line-height: 1.6;
  }

  [data-source="adapted"] {
    .hyc-store-grid {
      gap: 12px;
      grid-template-columns: repeat(
        auto-fill,
        minmax(min(100%, max(220px, 30%)), 1fr)
      );
    }

    .hyc-store-card {
      background: var(--hyc-panel);
      border: 1px solid transparent;
      border-radius: 0;
      gap: 10px;
      padding: 14px;
    }

    .hyc-store-description {
      grid-column: 1 / -1;
    }

    h3 {
      font-size: 15px;
    }
  }

  /* 点击卡片启动，详情按钮独立置于启动层上方。 */
  .hyc-store-card .hyc-store-launch {
    background: transparent;
    border: 0;
    border-radius: inherit;
    height: 100%;
    inset: 0;
    padding: 0;
    position: absolute;
    width: 100%;
    z-index: 1;
  }

  .hyc-store-card .hyc-store-launch:where(:enabled, a):hover {
    box-shadow: inset 0 0 0 1px var(--hyc-selected-border);
  }

  .hyc-store-card .hyc-store-details {
    background: transparent;
    border-color: transparent;
    color: var(--hyc-muted);
    padding: 0;
    position: relative;
    width: 30px;
    z-index: 2;

    &:hover {
      background: var(--hyc-selected);
      color: var(--hyc-accent);
    }
  }

  .hyc-store-heading {
    align-items: center;
    display: flex;
    gap: 16px;
  }

  .hyc-store-detail,
  .hyc-store-add {
    display: grid;
    gap: 16px;
    grid-template-columns: minmax(0, 1fr);
    margin: 6px auto;
    max-width: 620px;
  }

  .hyc-store-detail {
    dl {
      background: var(--hyc-panel);
      border-radius: 0;
      display: grid;
      gap: 12px;
      grid-template-columns: min(104px, 36%) minmax(0, 1fr);
      padding: 16px;
    }

    dt {
      color: var(--hyc-muted);
    }

    dd {
      overflow-wrap: anywhere;
      user-select: text;
    }

    .hyc-store-remove {
      color: #ffb5b5;
    }

    [aria-pressed="true"] svg {
      color: #f0c779;
      fill: currentColor;
    }
  }

  .hyc-store-add {
    form {
      display: grid;
      gap: 14px;
      grid-template-columns: minmax(0, 1fr);
    }

    details {
      border-top: 1px solid var(--hyc-line);
      padding-top: 14px;
    }

    summary {
      color: var(--hyc-accent);
      margin-bottom: 8px;
    }

    details textarea {
      margin: 8px 0;
    }
  }

  .hyc-empty p {
    max-width: 42ch;
  }

  @container app-store (width <= 690px) {
    .hyc-store-controls {
      padding: 8px 12px 10px;
    }

    .hyc-segments {
      width: 100%;
    }

    .hyc-segments button {
      flex: 1 1 auto;
      font-size: 12px;
      padding: 4px;
    }

    .hyc-search {
      max-width: none;
    }

    .hyc-main {
      padding: 14px 12px;
    }
  }

  @container app-store (width <= 380px) {
    .hyc-segments button {
      flex: 1 1 25%;
      min-width: 0;
      overflow-wrap: anywhere;
    }
  }
`;

export default StoreShell;
