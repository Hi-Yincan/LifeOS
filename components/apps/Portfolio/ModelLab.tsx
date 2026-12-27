import { useState } from "react";
import { Tags } from "components/apps/Portfolio/Projects";
import { useLifeOS } from "components/system/LifeOS/context";
import Icon from "components/system/LifeOS/Icon";

const studies = [
  {
    description: {
      en: "Explore a scene from different camera angles.",
      zh: "从不同的相机视角观察场景。",
    },
    icon: "grid",
    title: { en: "3D scene viewer", zh: "三维场景查看器" },
  },
  {
    description: {
      en: "Compare an original image with its restored details.",
      zh: "对照原图查看修复后的细节。",
    },
    icon: "spark",
    title: { en: "Image restoration", zh: "图像修复" },
  },
  {
    description: {
      en: "Study how a short prompt changes a continuation.",
      zh: "比较不同提示词下的短文本续写。",
    },
    icon: "book",
    title: { en: "Tiny language model", zh: "小型语言模型" },
  },
];

const ModelLab = (): React.ReactNode => {
  const { locale } = useLifeOS();
  const zh = locale === "zh";
  const [preview, setPreview] = useState(false);
  const prototype = zh ? "原型" : "Prototype";
  return (
    <section className="portfolio-lab">
      <h1>{zh ? "模型实验室" : "Model lab"}</h1>
      <div className="portfolio-poetry">
        <div>
          <span className="portfolio-kicker">WebGPU · {prototype}</span>
          <h2>{zh ? "唐诗 GPT" : "Tang Poetry GPT"}</h2>
          <p>
            {zh
              ? "预览展示一首示例短诗，尚未接入模型。"
              : "The preview shows a sample poem. No model is connected."}
          </p>
          <button
            aria-controls="portfolio-sample"
            aria-expanded={preview}
            className="hyc-primary"
            onClick={() => setPreview(!preview)}
            type="button"
          >
            <Icon name={preview ? "close" : "play"} size={14} />
            {preview
              ? zh
                ? "收起预览"
                : "Close preview"
              : zh
                ? "试用预览"
                : "Try preview"}
          </button>
        </div>
        <div
          className="portfolio-sample"
          hidden={!preview}
          id="portfolio-sample"
        >
          {zh
            ? "海上风初定，\n孤舟一盏灯。\n潮生千点月，\n星落满帆明。"
            : "Wind settles on the sea.\nOne boat carries a lamp.\nThe tide scatters a thousand moons.\nStarlight fills the sail."}
        </div>
      </div>
      <h2>{zh ? "近期实验" : "Recent experiments"}</h2>
      <div className="portfolio-studies">
        {studies.map(({ description, icon, title }) => (
          <article key={icon} className="portfolio-card">
            <span className="portfolio-symbol">
              <Icon name={icon} />
            </span>
            <div className="portfolio-caption">
              <h3>{title[locale]}</h3>
              <p>{description[locale]}</p>
            </div>
            <Tags values={["WebGPU", prototype]} />
          </article>
        ))}
      </div>
    </section>
  );
};

export default ModelLab;
