// 静态导出和本地 API 共用这份白名单。旧数据可能仍含站长账号和联系方式。
const hasIdentity = (text) =>
  /yincan|[^\s@]@[\w.-]+\.[a-z]{2,}|npub1[a-z0-9]{58}/i.test(
    text.normalize("NFKC")
  );

const publicText = (text) => {
  if (typeof text !== "string") throw new Error("INVALID_PUBLIC_CONTENT");
  if (hasIdentity(text)) throw new Error("PRIVATE_PROJECT_TEXT");
  return text;
};

const publicLink = (link) => {
  if (link === "") return link;
  const url = typeof link === "string" && URL.parse(link);
  if (!url || !link.startsWith("https://") || url.username || url.password)
    throw new Error("INVALID_PUBLIC_URL");
  return hasIdentity(decodeURIComponent(link)) || hasIdentity(url.href)
    ? ""
    : link;
};

const projectText = (value) =>
  Object.fromEntries(
    ["title", "summary", "background", "contribution", "detail"].map(
      (field) => [field, publicText(value?.[field])]
    )
  );

export const publicProject = (value) => {
  const id = publicText(value?.id);
  if (
    !/^[\w-]+$/.test(id) ||
    !["project", "tool", "contribution", "other"].includes(value.kind) ||
    !Number.isInteger(value.order) ||
    !Array.isArray(value.technology) ||
    (value.featured !== undefined && typeof value.featured !== "boolean")
  )
    throw new Error("INVALID_PUBLIC_CONTENT");
  return {
    id,
    kind: value.kind,
    order: value.order,
    accent: publicText(value.accent),
    technology: value.technology.map(publicText),
    repository: publicLink(value.repository),
    website: publicLink(value.website),
    video: publicLink(value.video),
    translations: {
      zh: projectText(value.translations?.zh),
      en: projectText(value.translations?.en),
    },
    imageUrl: null,
    featured: value.featured === true,
  };
};
