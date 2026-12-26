import site from "lifeos.json";
import Head from "next/head";
import { useCursor } from "components/pages/hooks/useCursor";
import { useFaviconAndTitle } from "components/pages/hooks/useFaviconAndTitle";
import { PACKAGE_DATA } from "utils/constants";

const { alias, author, description } = PACKAGE_DATA;

const Metadata: FC = () => {
  const { Favicon, title } = useFaviconAndTitle();

  return (
    <Head>
      <title>{title}</title>
      {Favicon}
      <meta
        content="width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=1, interactive-widget=resizes-content"
        name="viewport"
      />
      <meta content={description} name="description" />
      <meta content={alias} property="og:title" />
      <meta content={alias} property="og:site_name" />
      <link href={author.url} rel="canonical" />
      <meta content="website" property="og:type" />
      <meta content={author.url} property="og:url" />
      <meta content={`${author.url}${site.shareImage}`} property="og:image" />
      <meta content={description} property="og:description" />
      {useCursor()}
    </Head>
  );
};

export default Metadata;
