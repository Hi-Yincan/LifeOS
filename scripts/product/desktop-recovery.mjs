import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { minify } from "terser";

// 在浏览器中执行。正常传输只运行 HTML 内的脚本，补下载和原响应共享执行次序。
function watchDesktop(boot, path, hash, size, length) {
  let next = 0;
  let watch;
  let recovery;
  let failed = false;
  const stop = () => {
    clearInterval(watch);
    recovery?.abort();
  };
  boot.run = (index, execute) => {
    if (failed || index < next) return;
    try {
      if (index !== next) throw new Error("Unexpected desktop script order");
      execute();
      next += 1;
    } catch (error) {
      failed = true;
      stop();
      boot.fail();
      throw error;
    }
    if (boot.entryLoaded) stop();
  };
  if (!window.crypto?.subtle || !window.AbortController) return;

  const received = () =>
    Array.from(
      document.querySelectorAll("script[data-boot-part]"),
      (script) => script.textContent
    ).join("");
  const verify = async (source) => {
    const digest = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(source)
    );
    if (btoa(String.fromCharCode(...new Uint8Array(digest))) !== hash) {
      throw new Error("Desktop integrity check failed");
    }
  };

  // 只有本页指定的完整构建可执行。同一版本的缓存、补下载和原响应可能同时到达。
  let recovered;
  const useSource = async (source) => {
    await verify(source);
    if (failed || boot.entryLoaded) return;
    const script = document.createElement("script");
    script.textContent = source;
    document.head.append(script);
    script.remove();
    if (!boot.entryLoaded) throw new Error("Desktop entry did not run");
  };

  // 不同深链接未必能命中浏览器的首页 HTTP 缓存。只保存一份已校验的公开代码，
  // 不保存页面、查询参数或会话，读写存储也不阻塞原响应。
  const reuse = async () => {
    if (!window.caches) return;
    const cacheKey = "/_next/static/desktop";
    const digestHeader = "X-LifeOS-SHA256";
    const cache = await caches.open("lifeos-desktop");
    const item = await cache.match(cacheKey);
    if (item?.headers.get(digestHeader) === hash) {
      try {
        if (!boot.entryLoaded) await useSource(await item.text());
        return;
      } catch (error) {
        console.warn("Ignoring invalid desktop cache", error);
      }
    }
    const save = async () => {
      const source = recovered ?? received();
      if (source.length !== length) return;
      if (!recovered) await verify(source);
      recovered = undefined;
      await cache.put(
        cacheKey,
        new Response(source, { headers: { [digestHeader]: hash } })
      );
    };
    const onReady = () =>
      save().catch((error) => console.warn("Cannot cache desktop", error));
    if (boot.ready) onReady();
    else window.addEventListener("lifeos-boot-ready", onReady, { once: true });
  };
  reuse().catch((error) => console.warn("Desktop cache unavailable", error));

  const getPart = async (index, signal) => {
    const response = await fetch(path + "/part-" + index + ".json", {
      credentials: "omit",
      mode: "same-origin",
      redirect: "error",
      referrerPolicy: "no-referrer",
      signal,
    });
    if (!response.ok) throw new Error("Desktop recovery " + response.status);
    const text = await response.json();
    if (
      typeof text !== "string" ||
      text.length !== Math.min(size, length - index * size)
    ) {
      throw new Error("Invalid desktop part");
    }
    return text;
  };

  // 每段只为网络中断或首次传输超时再试一次。格式或校验错误不重试。
  const download = async (index, signal) => {
    const attempt =
      AbortSignal.any && AbortSignal.timeout
        ? AbortSignal.any([signal, AbortSignal.timeout(8000)])
        : signal;
    try {
      return await getPart(index, attempt);
    } catch (error) {
      if (
        signal.aborted ||
        (!attempt.aborted && !(error instanceof TypeError))
      ) {
        throw error;
      }
      console.warn("Retrying desktop part", index, error);
      return getPart(index, signal);
    }
  };

  const resume = async (signal) => {
    const parts = [];
    let cursor = Math.ceil(length / size);
    // 从末尾开始，避免与仍在前进的首页响应同时请求相同的前缀。
    const read = async () => {
      while (!signal.aborted && cursor > Math.floor(received().length / size)) {
        const i = --cursor;
        parts[i] = await download(i, signal);
      }
    };
    await Promise.all([read(), read()]);
    if (!signal.aborted) {
      const source = received().slice(0, cursor * size) + parts.join("");
      await useSource(source);
      recovered = source;
    }
  };

  let previous = "0/0";
  let changed = performance.now();
  watch = setInterval(() => {
    const current = document.querySelector(
      'script[data-boot-part="' + next + '"]'
    );
    const progress = next + "/" + (current?.textContent.length || 0);
    if (previous !== progress) {
      previous = progress;
      changed = performance.now();
    } else if (performance.now() - changed >= 2000) {
      clearInterval(watch);
      recovery = new AbortController();
      resume(recovery.signal).catch((error) => {
        if (recovery.signal.aborted) return;
        recovery.abort();
        console.error("Desktop recovery failed", error);
        boot.fail();
      });
    }
  }, 500);
}

export const desktopRecovery = async (scripts) => {
  const source = scripts.join("");
  // 按 JS 字符串索引切分，浏览器可保留已经收到的整段，拼接后校验完整脚本。
  const count = Math.ceil(source.length / (160 * 1024));
  const size = Math.ceil(source.length / count);
  const digest = createHash("sha256").update(source).digest();
  const path = `/_next/static/desktop-${digest.toString("hex").slice(0, 20)}-${size}`;
  const directory = join("out", path);
  mkdirSync(directory);
  for (let i = 0; i < count; i += 1) {
    const part = source.slice(i * size, (i + 1) * size);
    writeFileSync(join(directory, `part-${i}.json`), JSON.stringify(part));
  }
  const args = JSON.stringify([
    path,
    digest.toString("base64"),
    size,
    source.length,
  ]);
  const { code } = await minify(
    `(${watchDesktop})(window.LifeOSBoot,...${args});`,
    { ecma: 2020 }
  );
  if (!code) throw new Error("Missing desktop recovery code");
  return code;
};
