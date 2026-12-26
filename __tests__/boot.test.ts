import { bootScript } from "components/system/Boot/bootstrap";

const completeAll = (): void => {
  window.LifeOSBoot?.complete("session");
  window.LifeOSBoot?.complete("desktop");
  window.LifeOSBoot?.complete("styles");
  window.LifeOSBoot?.complete("taskbar");
  window.LifeOSBoot?.complete("wallpaper");
};

describe("hTML startup controller", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    localStorage.clear();
    document.body.innerHTML = `<section id="lifeos-boot"><p id="lifeos-boot-status"></p><a id="lifeos-boot-retry" hidden href="">Reload</a></section><div id="lifeos-root" inert aria-hidden="true"></div>`;
  });

  afterEach(() => {
    completeAll();
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
    document.body.innerHTML = "";
  });

  it("all real readiness signals release the desktop on the next frame", () => {
    window.eval(bootScript);
    window.LifeOSBoot?.complete("session");
    window.LifeOSBoot?.complete("desktop");
    window.LifeOSBoot?.complete("taskbar");
    expect(document.querySelector<HTMLElement>("#lifeos-boot")?.hidden).toBe(
      false
    );
    jest.advanceTimersByTime(5000);
    expect(document.querySelector<HTMLElement>("#lifeos-boot")?.hidden).toBe(
      false
    );
    window.LifeOSBoot?.complete("wallpaper");
    jest.advanceTimersByTime(16);
    expect(document.querySelector<HTMLElement>("#lifeos-boot")?.hidden).toBe(
      true
    );
    expect(document.querySelector("#lifeos-root")?.hasAttribute("inert")).toBe(
      false
    );
  });

  it("cached readiness without a renderer has no minimum playback duration", () => {
    window.eval(bootScript);
    completeAll();
    jest.advanceTimersByTime(16);
    expect(document.querySelector<HTMLElement>("#lifeos-boot")?.hidden).toBe(
      true
    );
  });

  it("only starts the camera after all stages and always releases a stalled transition", () => {
    window.eval(bootScript);
    const rise = jest.fn();
    const stopStorm = jest.fn();
    Object.assign(window.LifeOSBoot ?? {}, { rise, stopStorm });
    jest.advanceTimersByTime(1900);
    expect(rise).not.toHaveBeenCalled();
    completeAll();
    jest.advanceTimersByTime(16);
    expect(rise).toHaveBeenCalledTimes(1);
    expect(window.LifeOSBoot?.ready).toBe(false);
    jest.advanceTimersByTime(1800);
    expect([window.LifeOSBoot?.ready, window.LifeOSBoot?.rise]).toStrictEqual([
      true,
      undefined,
    ]);
    expect(stopStorm).toHaveBeenCalledTimes(1);
  });

  it("a resource error during the camera move cannot be bypassed by the final frame", () => {
    window.eval(bootScript);
    let end: (() => void) | undefined;
    if (window.LifeOSBoot) {
      window.LifeOSBoot.rise = (finish): void => {
        end = finish;
      };
    }
    completeAll();
    jest.advanceTimersByTime(16);
    expect(end).toBeDefined();
    window.LifeOSBoot?.fail();
    end?.();
    jest.advanceTimersByTime(3000);
    expect(window.LifeOSBoot?.ready).toBe(false);
    expect(document.querySelector("#lifeos-root")?.hasAttribute("inert")).toBe(
      true
    );
    expect(
      document.querySelector<HTMLElement>("#lifeos-boot-retry")?.hidden
    ).toBe(false);
  });

  it("a failed recovery still accepts all real stages from the original response", () => {
    window.eval(bootScript);
    window.LifeOSBoot?.fail("recovery");
    jest.advanceTimersByTime(5100);
    expect(
      document.querySelector("#lifeos-boot-status")?.textContent
    ).toContain("could not load");
    expect(window.LifeOSBoot?.ready).toBe(false);
    completeAll();
    jest.advanceTimersByTime(16);
    expect(window.LifeOSBoot?.ready).toBe(true);
  });

  it("a failed recovery cannot downgrade a required resource failure", () => {
    window.eval(bootScript);
    window.LifeOSBoot?.fail();
    window.LifeOSBoot?.fail("recovery");
    completeAll();
    jest.advanceTimersByTime(5100);
    expect(window.LifeOSBoot?.ready).toBe(false);
    expect(document.querySelector("#lifeos-root")?.hasAttribute("inert")).toBe(
      true
    );
  });

  it("the slow connection timer offers retry while preserving the gate", () => {
    window.eval(bootScript);
    jest.advanceTimersByTime(4999);
    expect(
      document.querySelector<HTMLElement>("#lifeos-boot-retry")?.hidden
    ).toBe(true);
    jest.advanceTimersByTime(1);
    expect(
      document.querySelector("#lifeos-boot-status")?.textContent
    ).toContain("Still loading resources");
    expect(
      document.querySelector<HTMLElement>("#lifeos-boot-retry")?.hidden
    ).toBe(false);
    expect(document.querySelector("#lifeos-root")?.hasAttribute("inert")).toBe(
      true
    );
    completeAll();
    jest.advanceTimersByTime(16);
    expect(document.querySelector<HTMLElement>("#lifeos-boot")?.hidden).toBe(
      true
    );
  });

  it("script download errors work before React starts and remain closed", () => {
    window.eval(bootScript);
    const script = document.createElement("script");
    script.src = "/_next/static/chunks/pages/index-test.js";
    document.body.append(script);
    script.dispatchEvent(new Event("error"));
    jest.advanceTimersByTime(30000);
    expect(
      document.querySelector("#lifeos-boot-status")?.textContent
    ).toContain("could not load");
    expect(document.querySelector<HTMLElement>("#lifeos-boot")?.hidden).toBe(
      false
    );
  });

  it("saved Chinese preference is applied without the application bundle", () => {
    localStorage.setItem(
      "hyc.preferences.v1",
      JSON.stringify({ language: "zh" })
    );
    window.eval(bootScript);
    expect(document.querySelector("#lifeos-boot-status")?.textContent).toBe(
      "正在启动系统…"
    );
    expect(document.querySelector("#lifeos-boot-retry")?.textContent).toBe(
      "重新加载"
    );
  });
});
