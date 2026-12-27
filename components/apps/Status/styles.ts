import styled from "styled-components";
import Surface from "components/system/LifeOS/Surface";

const Shell = styled(Surface)`
  container: status / inline-size;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: 35px minmax(0, 1fr) 23px;
  height: 100%;
  overflow: hidden;
  width: 100%;

  .status-main {
    padding: 16px 12px;
  }

  .status-inner {
    margin: auto;
    max-width: 860px;
    overflow-wrap: anywhere;
  }

  .status-focus {
    align-items: center;
    border-bottom: 1px solid var(--hyc-line);
    display: grid;
    gap: 12px;
    grid-template-columns: minmax(0, 1fr);
    padding: 20px 16px;
  }

  .status-presence,
  .status-time,
  .status-context dt,
  .status-context p {
    align-items: center;
    color: var(--hyc-muted);
    display: flex;
    font-size: 12px;
    gap: 8px;
  }

  .status-presence {
    color: #9fd5a1;
    font-weight: 500;
  }

  .status-presence::before {
    background: currentColor;
    border-radius: 50%;
    content: "";
    height: 7px;
    margin: 0 3px;
    width: 7px;
  }

  .status-focus h1 {
    font-size: 19px;
    margin: 9px 0;
  }

  .status-time {
    flex-wrap: wrap;
    row-gap: 2px;
  }

  .status-dial {
    display: grid;
    justify-self: center;
    place-items: center;
    text-align: center;
    width: min(100%, 126px);
  }

  .status-dial > * {
    grid-area: 1 / 1;
    min-width: 0;
  }

  .status-dial svg {
    width: 100%;
  }

  .status-dial strong {
    display: block;
    font-size: 23px;
    font-weight: 600;
    line-height: 1.15;
  }

  .status-dial span {
    color: var(--hyc-muted);
    font-size: 11px;
  }

  .status-grid {
    display: grid;
    gap: 22px;
    grid-template-columns: minmax(0, 1fr);
    margin: 22px 4px 0;
  }

  .status-grid h2 {
    margin-bottom: 16px;
  }

  .status-event {
    display: grid;
    gap: 10px;
    grid-template-columns: 40px 28px minmax(0, 1fr);
    position: relative;
  }

  .status-event:not(:last-child) {
    padding-bottom: 18px;
  }

  .status-event:not(:last-child)::before {
    background: var(--hyc-line);
    content: "";
    height: 100%;
    left: 64px;
    position: absolute;
    top: 0;
    width: 1px;
  }

  .status-event time {
    color: var(--hyc-muted);
    font-size: 12px;
    line-height: 28px;
  }

  .status-icon {
    background: var(--hyc-panel);
    border-radius: 50%;
    color: var(--hyc-muted);
    display: grid;
    height: 28px;
    place-items: center;
    position: relative;
  }

  .status-event:first-child .status-icon {
    background: var(--hyc-selected);
    color: var(--hyc-accent);
  }

  .status-event p {
    font-weight: 500;
  }

  .status-event small {
    color: var(--hyc-muted);
    display: block;
    font-size: 12px;
    margin-top: 2px;
  }

  .status-context {
    border-top: 1px solid var(--hyc-line);
    padding-top: 18px;
  }

  .status-context dl {
    display: grid;
    gap: 16px;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 130px), 1fr));
  }

  .status-context dt svg {
    color: var(--hyc-accent);
  }

  .status-context dd {
    font-size: 14px;
    font-weight: 500;
    margin-top: 4px;
  }

  .status-context p {
    margin-top: 18px;
  }

  @container status (width >= 340px) {
    .status-focus {
      grid-template-columns: minmax(0, 1fr) 104px;
    }
  }

  @container status (width >= 520px) {
    .status-main {
      padding: 22px 24px;
    }

    .status-focus {
      grid-template-columns: minmax(0, 1fr) 126px;
      padding: 18px 28px;
    }

    .status-focus h1 {
      font-size: 22px;
      margin: 12px 0;
    }

    .status-dial strong {
      font-size: 28px;
    }
  }

  @container status (width >= 640px) {
    .status-grid {
      gap: 30px;
      grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
      margin: 26px 10px 0;
    }

    .status-context {
      border-left: 1px solid var(--hyc-line);
      border-top: 0;
      padding: 0 0 0 30px;
    }

    .status-context dl {
      gap: 20px;
      grid-template-columns: minmax(0, 1fr);
    }
  }
`;

export default Shell;
