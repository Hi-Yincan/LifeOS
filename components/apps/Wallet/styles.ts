import styled from "styled-components";
import Surface from "components/system/LifeOS/Surface";

const Shell = styled(Surface)`
  container: wallet / inline-size;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: 35px minmax(0, 1fr) 23px;
  height: 100%;
  overflow: hidden;
  width: 100%;

  .wallet-content {
    padding: 16px 12px;
  }

  .wallet-inner {
    margin: auto;
    max-width: 1080px;
    overflow-wrap: anywhere;
  }

  .wallet-heading {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    justify-content: space-between;
    margin-bottom: 12px;
    min-height: 30px;
  }

  .wallet-count {
    color: var(--hyc-muted);
    font-size: 12px;
    font-weight: 400;
    margin-left: 8px;
  }

  .wallet-period {
    background: var(--hyc-side);
    border: 1px solid var(--hyc-line);
    display: flex;
    padding: 2px;
  }

  .wallet-period button,
  .wallet-clear {
    background: transparent;
    border-color: transparent;
    color: var(--hyc-muted);
    font-size: 12px;
    padding: 3px 12px;
  }

  .wallet-period button[aria-pressed="true"] {
    background: var(--hyc-selected);
    color: var(--hyc-accent);
    font-weight: 600;
  }

  .wallet-summary {
    align-items: center;
    border-bottom: 1px solid var(--hyc-line);
    border-top: 1px solid var(--hyc-line);
    display: grid;
    gap: 14px;
    grid-template-columns: minmax(0, 1fr);
    margin-bottom: 18px;
    padding: 14px;
  }

  .wallet-ring {
    display: grid;
    justify-self: center;
    place-items: center;
    text-align: center;
    width: min(100%, 166px);
  }

  .wallet-ring > * {
    grid-area: 1 / 1;
    min-width: 0;
  }

  .wallet-ring svg {
    width: 100%;
  }

  .wallet-ring span,
  .wallet-share,
  .wallet-trend dt,
  .wallet-trend p,
  .wallet-inner small {
    color: var(--hyc-muted);
    font-size: 12px;
  }

  .wallet-total {
    display: block;
    font-size: 24px;
    font-weight: 600;
    letter-spacing: -0.03em;
    line-height: 1.3;
    margin-top: 2px;
  }

  .wallet-grid {
    align-content: start;
    display: grid;
    grid-auto-rows: max-content;
    grid-template-columns: minmax(0, 1fr);
  }

  .wallet-card button {
    background: transparent;
    border: 1px solid transparent;
    display: grid;
    gap: 8px;
    grid-template-columns: 26px minmax(0, 1fr) auto 62px;
    line-height: 1.35;
    padding: 6px 8px;
    text-align: left;
    width: 100%;
  }

  .wallet-card button * {
    cursor: inherit;
  }

  .wallet-card button:hover {
    background: var(--hyc-hover);
  }

  .wallet-card button[aria-pressed="true"] {
    background: var(--hyc-selected);
    border-color: var(--hyc-selected-border);
  }

  .wallet-card strong {
    font-weight: 600;
    text-align: right;
  }

  .wallet-symbol {
    display: grid;
    height: 26px;
    place-items: center;
    width: 26px;
  }

  .wallet-inner small {
    display: block;
    font-size: 11px;
  }

  .wallet-trend {
    border-top: 1px solid var(--hyc-line);
    grid-column: 1 / -1;
    padding-top: 14px;
  }

  .wallet-trend h2 {
    font-size: 13px;
  }

  .wallet-trend p {
    margin-top: 2px;
  }

  .wallet-up,
  .wallet-table .wallet-scheduled {
    color: #d8b58d;
  }

  .wallet-down {
    color: #9fd5a1;
  }

  .wallet-trend svg {
    color: var(--hyc-accent);
    height: 52px;
    margin: 10px 0;
    width: 100%;
  }

  .wallet-trend dl {
    display: grid;
    gap: 8px;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .wallet-trend dt {
    font-size: 11px;
  }

  .wallet-trend dd {
    font-size: 15px;
    font-weight: 600;
  }

  .wallet-table {
    border-collapse: collapse;
    table-layout: fixed;
    text-align: left;
    width: 100%;
  }

  .wallet-table th,
  .wallet-table td {
    border-bottom: 1px solid var(--hyc-line);
    color: var(--hyc-muted);
    font-size: 12px;
    font-weight: normal;
    padding: 8px 4px;
    text-align: left;
  }

  .wallet-table th {
    background: var(--hyc-side);
    font-size: 11px;
  }

  .wallet-table :is(td, th):nth-child(2) {
    display: none;
  }

  .wallet-table :is(td, th):nth-child(3) {
    width: 27%;
  }

  .wallet-table :is(td, th):last-child {
    text-align: right;
    width: 24%;
  }

  .wallet-table td:is(:first-child, :last-child) {
    color: var(--hyc-text);
    font-size: 13px;
    font-weight: 500;
  }

  .wallet-table tr:last-child td {
    border: 0;
  }

  .wallet-item {
    align-items: center;
    display: flex;
    gap: 12px;
  }

  .wallet-item > span {
    display: none;
  }

  @container wallet (width >= 360px) {
    .wallet-item > span {
      display: block;
    }
  }

  @container wallet (width < 360px) {
    .wallet-heading h1 {
      font-size: 18px;
    }

    .wallet-summary {
      padding: 12px 8px;
    }

    .wallet-card button {
      gap: 4px;
      grid-template-columns: minmax(0, 1fr) auto 56px;
      padding: 6px;
    }

    .wallet-symbol,
    .hyc-statusbar span:last-child {
      display: none;
    }
  }

  @container wallet (width >= 540px) {
    .wallet-content {
      padding: 20px 24px;
    }

    .wallet-summary {
      grid-template-columns: 162px minmax(0, 1fr);
      padding: 16px;
    }

    .wallet-trend {
      align-items: center;
      display: grid;
      gap: 4px 16px;
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .wallet-trend svg {
      grid-area: 1 / 2 / 4;
    }

    .wallet-trend dl {
      margin-top: 6px;
    }

    .wallet-table :is(th, td) {
      padding: 8px 12px;
    }

    .wallet-table :is(th, td):nth-child(2) {
      display: table-cell;
      width: 25%;
    }

    .wallet-table :is(th, td):nth-child(3) {
      width: 20%;
    }

    .wallet-table :is(th, td):last-child {
      width: 18%;
    }

    .wallet-item time {
      display: none;
    }
  }

  @container wallet (width >= 800px) {
    .wallet-summary {
      gap: 18px;
      grid-template-columns: minmax(164px, 0.68fr) minmax(262px, 1.2fr) minmax(
          222px,
          1fr
        );
      padding: 18px 22px;
    }

    .wallet-trend {
      border-left: 1px solid var(--hyc-line);
      border-top: 0;
      display: block;
      grid-column: auto;
      padding: 0 0 0 24px;
    }

    .wallet-trend svg {
      height: 62px;
      margin: 14px 0;
    }
  }
`;

export default Shell;
