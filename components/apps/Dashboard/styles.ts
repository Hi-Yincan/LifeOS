import styled from "styled-components";
import StyledStatusBar from "components/system/Files/FileManager/StyledStatusBar";
import Surface from "components/system/LifeOS/Surface";
import ScrollBars from "styles/common/ScrollBars";

export const Shell = styled(Surface)`
  container: dashboard / inline-size;
  display: grid;
  grid-template-rows: 35px minmax(0, 1fr) auto;
  height: 100%;
  min-width: 0;
  overflow: hidden;
  width: 100%;

  .dashboard-address {
    flex: 1;
  }

  && button:focus-visible,
  && summary:focus-visible {
    box-shadow: none;
    outline: 1px solid var(--hyc-accent);
    outline-offset: -1px;
  }

  && select:focus-visible {
    border-color: var(--hyc-accent);
    box-shadow: none;
    outline: none;
  }

  .dashboard-long,
  .dashboard-shortcuts > span,
  .dashboard-shortcuts svg:last-child {
    display: none;
  }

  .dashboard-workspace {
    display: grid;
    grid-template-columns: clamp(76px, 17%, 168px) minmax(0, 1fr);
    height: auto;
    min-height: 0;
    min-width: 0;
  }

  .dashboard-sidebar {
    background: var(--hyc-side);
    border-right: 1px solid var(--hyc-line);
    min-height: 0;
    padding: 10px 4px;
    ${ScrollBars(6)}
    scrollbar-gutter: auto;
  }

  .dashboard-sidebar nav {
    display: grid;
    gap: 3px;
    grid-template-columns: minmax(0, 1fr);
  }

  .dashboard-sidebar button {
    background: transparent;
    border-color: transparent;
    color: var(--hyc-muted);
    flex-direction: column;
    font-size: 11px;
    gap: 4px;
    min-height: 42px;
    padding: 6px 2px;
    width: 100%;
  }

  .dashboard-sidebar button span {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .dashboard-sidebar button[aria-current="page"] {
    background: var(--hyc-selected);
    color: var(--hyc-accent);
    font-weight: 600;
  }

  .dashboard-sidebar nav nav button {
    min-height: 30px;
    padding: 4px 0;
  }

  .dashboard-sidebar nav nav button[aria-current="page"] {
    background: transparent;
    color: var(--hyc-accent);
  }

  .dashboard-sidebar button:hover {
    background: var(--hyc-hover);
    color: var(--hyc-text);
  }

  .dashboard-shortcuts {
    border-top: 1px solid var(--hyc-line);
    margin-top: 16px;
    padding-top: 12px;
  }

  .dashboard-content {
    min-height: 0;
    min-width: 0;
    overflow-wrap: anywhere;
    padding: 12px;
    ${ScrollBars(8)}
  }

  .dashboard-content > * {
    margin-inline: auto;
    max-width: 1180px;
  }

  .dashboard-content > [role="status"] {
    margin-bottom: 12px;
  }

  .dashboard-empty {
    display: grid;
    gap: 10px;
    justify-items: start;
  }

  .dashboard-content button[aria-pressed="true"] {
    background: var(--hyc-selected);
    border-color: var(--hyc-selected-border);
    color: var(--hyc-accent);
  }

  @container dashboard (width >= 640px) {
    .dashboard-workspace {
      grid-template-columns: clamp(144px, 18%, 180px) minmax(0, 1fr);
    }

    .dashboard-sidebar {
      padding: 14px 9px;
    }

    .dashboard-sidebar button {
      flex-direction: row;
      font-size: 13px;
      gap: 10px;
      justify-content: flex-start;
      min-height: 35px;
      padding: 7px 10px;
      text-align: left;
    }

    .dashboard-sidebar nav nav {
      border-left: 1px solid var(--hyc-line);
      gap: 0;
      margin: 3px 0 7px 18px;
      padding-left: 7px;
    }

    .dashboard-sidebar nav nav button {
      font-size: 12px;
      line-height: 1.35;
      padding: 6px 8px;
    }

    .dashboard-shortcuts > span {
      color: var(--hyc-muted);
      display: block;
      font-size: 11px;
      margin: 4px 10px 5px;
    }

    .dashboard-shortcuts svg:last-child {
      display: block;
      margin-left: auto;
      opacity: 70%;
    }

    .dashboard-short {
      display: none;
    }

    .dashboard-long {
      display: inline;
    }

    .dashboard-content {
      padding: clamp(16px, 2cqi, 26px);
    }
  }
`;

export const StatusBar = styled(StyledStatusBar)`
  background: #333;
  border-top: 0;
  color: var(--hyc-text);
  flex-wrap: wrap;
  font-size: 11px;
  font-weight: 400;
  gap: 4px 12px;
  height: auto;
  max-height: 108px;
  min-height: 30px;
  padding: 4px 12px;
  ${ScrollBars(6)}
  position: static;
  scrollbar-gutter: auto;
  white-space: normal;

  time {
    margin-left: auto;
  }

  details[open] {
    flex-basis: 100%;
  }

  summary {
    color: var(--hyc-accent);
    cursor: pointer;
    width: fit-content;
  }

  details p {
    padding-block: 4px;
  }

  @container dashboard (width < 550px) {
    time {
      flex-basis: 100%;
      order: 1;
    }

    details {
      margin-left: auto;
    }
  }
`;
