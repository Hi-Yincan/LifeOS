import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { makeDemoData } from "components/apps/Dashboard/fixtures";
import Pulse from "components/apps/Dashboard/views/Overview/Pulse";

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

test("the highest current latency excludes stale samples and links to the measured service", () => {
  const data = makeDemoData();
  const drive = data.services.find((service) => service.id === "demo-drive");
  const gallery = data.services.find(
    (service) => service.id === "demo-gallery"
  );
  if (!drive || !gallery) throw new Error("Missing latency samples");
  gallery.latencyMs = 3000;
  const gap = drive.history[5];
  // eslint-disable-next-line unicorn/no-null -- 缺失时间点必须断开图形。
  gap.value = null;
  const navigate = jest.fn();
  act(() => {
    root.render(<Pulse data={data} locale="en" onNavigate={navigate} />);
  });
  expect(container.querySelector("strong")?.textContent).toBe("860 ms");
  expect(container.querySelectorAll("polyline")).toHaveLength(2);
  expect(container.querySelectorAll("polygon")).toHaveLength(2);
  const action = container.querySelector("button");
  if (!action) throw new Error("Missing service action");
  act(() => action.click());
  expect(navigate).toHaveBeenCalledWith("services", "demo-drive");
});

test("unknown response time and empty history never appear as zero samples", () => {
  const data = makeDemoData();
  data.services = data.services.filter((item) => item.latencyMs === null);
  act(() => {
    root.render(<Pulse data={data} locale="zh" onNavigate={jest.fn()} />);
  });
  expect(container.textContent).toBe("暂无有效响应时间");
  expect(container.querySelector('[role="img"]')).toBeNull();
  const service = makeDemoData().services[1];
  data.services = [{ ...service, history: [], latencyMs: 0 }];
  act(() => {
    root.render(<Pulse data={data} locale="zh" onNavigate={jest.fn()} />);
  });
  expect(container.textContent).toContain("暂无历史样本");
  expect(container.querySelector("strong")?.textContent).toBe("0 ms");
  expect(container.querySelector('[role="img"]')).toBeNull();
});
