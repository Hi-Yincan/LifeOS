import { type Locale } from "components/system/LifeOS/context";

type EntryText = {
  body: string[];
  excerpt: string;
  source: string;
  title: string;
};

type Entry = {
  date: string;
  id: string;
  tags: string[];
  text: Record<Locale, EntryText>;
};

export const entries: Entry[] = [
  {
    date: "2026-12-18",
    id: "webgpu-bundle",
    tags: ["WebGPU", "frontend"],
    text: {
      en: {
        body: [
          "A result can look convincing even when the browser has never run the model. Put a small label beside the output so readers know where it came from.",
          "Check for WebGPU first. When it’s unavailable, show a saved example and explain why live inference is unavailable. The input and output still make a useful pair.",
          "If the check passes, let a worker load the model. Keep the example label in place until the first live result arrives.",
        ],
        excerpt: "Make saved examples easy to tell apart from live output.",
        source: "Portfolio / Model lab",
        title: "A fallback for WebGPU demos",
      },
      zh: {
        body: [
          "打开一个模型演示，屏幕上已经有了答案。浏览器刚刚算出了这个结果，还是页面里存着一份样例？在结果旁边标出来源，就能让读者一眼看明白。",
          "先检查浏览器能否使用 WebGPU。如果当前环境不支持推理，就展示一组预先保存的输入和输出，并解释原因。读者仍然可以了解模型能做什么。",
          "如果检查通过，再交给 Worker 加载模型。等第一次推理真正返回结果，再把「示例」换成「实时推理」。",
        ],
        excerpt: "把示例结果和实时推理标清楚。",
        source: "作品集 / 模型实验室",
        title: "WebGPU 不可用时，演示如何继续",
      },
    },
  },
  {
    date: "2026-12-12",
    id: "service-release",
    tags: ["VPS", "systemd", "ops"],
    text: {
      en: {
        body: [
          "The same command can find a file in a terminal and fail to find it when a service starts. A relative path depends on the directory where the process starts.",
          "Compare WorkingDirectory, EnvironmentFile and PATH. Check whether the service account can read the same files as the terminal user.",
          "Reduce the failure to one health check. Save the expected result and the observed result together so the next release has a repeatable check.",
        ],
        excerpt: "Compare the service environment with the shell.",
        source: "VPS / Deployment",
        title: "When systemd starts a service",
      },
      zh: {
        body: [
          "同一条命令在终端里能找到配置文件，交给 systemd 后却提示文件不存在。一个容易忽略的差异是进程从哪个目录启动，尤其是配置使用了相对路径时。",
          "逐项对照 WorkingDirectory、EnvironmentFile 和 PATH。再看一下服务账户有没有读取对应文件的权限。",
          "把问题缩小到一条能重复执行的健康检查，记下预期结果和实际输出。下次发布时，就能用同一条检查确认问题是否解决。",
        ],
        excerpt: "对照终端与服务的运行环境。",
        source: "VPS / 服务部署",
        title: "排查 systemd 服务启动失败",
      },
    },
  },
  {
    date: "2026-12-06",
    id: "codex-context",
    tags: ["AI", "workflow"],
    text: {
      en: {
        body: [
          "Long tasks leave a trail of tentative ideas. An early guess can read like a decision when it turns up again hours later.",
          "Start a short handoff note with the goal. List the checks that ran, what they showed and the decisions that followed. Leave open questions in a separate paragraph.",
          "End with one action and a way to tell if it worked. Update that line after each check so the next session has a clear starting point.",
        ],
        excerpt: "Keep evidence and the next step in one short note.",
        source: "Codex / Workflow",
        title: "Picking up a long Codex task",
      },
      zh: {
        body: [
          "一段很长的对话里常常混着几种猜想。隔了几个小时再读，早期的推测很容易被当成已经确定的结论。",
          "留一份短记录，开头写清目标。接下来列出做过哪些检查、看到了什么结果，以及据此作出的决定。还没确认的问题单独放一段。",
          "最后写下一步要做的动作和判断它是否奏效的方法。每次验证后都更新这行，下一次打开任务时就知道从哪里继续。",
        ],
        excerpt: "用一份短记录串起证据和下一步。",
        source: "Codex / 工作流程",
        title: "如何接续 Codex 的长任务",
      },
    },
  },
  {
    date: "2026-11-29",
    id: "css-window",
    tags: ["CSS", "daedalOS"],
    text: {
      en: {
        body: [
          "A wide desktop can still contain a very narrow window. A layout based on viewport width misses the moment when the reader drags the window edge inward.",
          "Let the window own its controls and let its content measure the space inside. A grid track sized with minmax(0, 1fr) can shrink as headings wrap onto another line.",
          "When two panes become difficult to read, show the list and the article one at a time. Keep the selection so the reader can return to the same note.",
        ],
        excerpt: "Let the available reading width guide the layout.",
        source: "LifeOS / Interface",
        title: "CSS for resizable windows",
      },
      zh: {
        body: [
          "大屏幕上也能打开很窄的窗口。读者把窗口边缘向里拖时，浏览器视口没有变化，正文的可用空间却缩小了一半。",
          "把标题栏和窗口操作交给系统，内容只根据窗口内部的空间排列。网格列使用 minmax(0, 1fr)，就能给长标题留出换行和收缩的余地。",
          "如果列表和正文已经挤到难以阅读，就分开显示。保留选中的条目，返回列表时读者还能找到刚才的位置。",
        ],
        excerpt: "让阅读区的宽度决定内容排布。",
        source: "LifeOS / 界面设计",
        title: "用 CSS 适配可缩放窗口",
      },
    },
  },
];

export const topics = [...new Set(entries.flatMap(({ tags }) => tags))];

export const filterEntries = (
  query: string,
  topic: string,
  locale: Locale
): Entry[] => {
  const term = query.trim().toLowerCase();

  return entries.filter(({ tags, text }) => {
    if (topic && !tags.includes(topic)) return false;
    const { body, excerpt, source, title } = text[locale];

    return [title, excerpt, source, ...tags, ...body].some((part) =>
      part.toLowerCase().includes(term)
    );
  });
};
