import { basename } from "path";
import { useEffect, useState } from "react";
import styled from "styled-components";
import {
  cleanUpBufferUrl,
  createFallbackSrcSet,
  getExtension,
  getMimeType,
  imageSrc,
  imageSrcs,
  isDynamicIcon,
  supportsWebp,
} from "utils/functions";
import { getSupportedPixelRatios } from "utils/iconSizes";

export type IconProps = {
  $desktop?: boolean;
  $eager?: boolean;
  $moving?: boolean;
  displaySize?: number;
  imgSize: number;
  singleSrc?: boolean;
  src?: string;
};

type StyledIconProps = Pick<IconProps, "$eager" | "$moving"> & {
  $height: number;
  $loaded: boolean;
  $offset: number | string;
  $width: number;
};

const StyledIcon = styled.img.attrs<StyledIconProps>(
  ({ $eager = false, $height, $width }) => ({
    decoding: "async",
    draggable: false,
    fetchPriority: $eager ? "high" : undefined,
    height: $height,
    loading: $eager ? "eager" : "lazy",
    width: $width,
  })
)<StyledIconProps>`
  aspect-ratio: 1;
  left: ${({ $offset }) => $offset || undefined};
  max-height: ${({ $height }) => $height}px;
  max-width: ${({ $width }) => $width}px;
  min-height: ${({ $height }) => $height}px;
  min-width: ${({ $width }) => $width}px;
  object-fit: contain;
  opacity: ${({ $moving }) => ($moving ? "50%" : "100%")};
  pointer-events: none;
  top: ${({ $offset }) => $offset || undefined};
  visibility: ${({ $loaded }) => ($loaded ? "visible" : "hidden")};
`;

const Icon: FCWithRef<
  HTMLImageElement,
  IconProps & Omit<React.ImgHTMLAttributes<HTMLImageElement>, "src">
> = ({
  $desktop = false,
  alt = "",
  displaySize = 0,
  imgSize = 0,
  onLoad,
  ref,
  singleSrc = false,
  src = "",
  ...componentProps
}) => {
  const [loaded, setLoaded] = useState(false);
  const size = displaySize > imgSize ? imgSize : displaySize || imgSize;
  const dimensionProps = {
    $height: size,
    $offset: displaySize > imgSize ? `${displaySize - imgSize}px` : 0,
    $width: size,
  };
  const [failedUrls, setFailedUrls] = useState<string[]>([]);
  const onError: React.ReactEventHandler<HTMLImageElement> = ({ target }) => {
    const { currentSrc = "" } = (target as HTMLImageElement) || {};
    let pathname = "";

    try {
      pathname = new URL(currentSrc).pathname;
    } catch {
      // Ignore failure to log failed url
    }

    if (pathname && !failedUrls.includes(pathname)) {
      setFailedUrls((currentFailedUrls) => [...currentFailedUrls, pathname]);
    }
  };
  const onLoadHandler: React.ReactEventHandler<HTMLImageElement> = (event) => {
    setLoaded(true);
    onLoad?.(event);
  };

  useEffect(
    () => () => {
      if (loaded && src.startsWith("blob:")) cleanUpBufferUrl(src);
    },
    [loaded, src]
  );

  const isDynamic = isDynamicIcon(src);
  const imgSrc =
    isDynamic && !supportsWebp() ? src.replace(getExtension(src), ".png") : src;
  const srcExt = getExtension(imgSrc);
  const embedded =
    $desktop &&
    imgSize === 48 &&
    failedUrls.length === 0 &&
    typeof window !== "undefined"
      ? window.LifeOSBoot?.icons?.[src]
      : undefined;
  const embeddedSrc = imgSrc === src ? embedded?.[1] : undefined;

  return (
    <picture>
      {!singleSrc &&
        isDynamic &&
        getSupportedPixelRatios(basename(imgSrc, srcExt)).map((ratio) => {
          const inline = embedded?.[ratio];
          const srcSet = inline
            ? inline + (ratio > 1 ? ` ${ratio}x` : "")
            : imageSrc(imgSrc, imgSize, ratio, srcExt);
          const mediaRatio = ratio - 0.99;

          if (
            failedUrls.length > 0 &&
            failedUrls.includes(srcSet.split(" ")[0])
          ) {
            // eslint-disable-next-line unicorn/no-null
            return null;
          }

          return (
            <source
              key={ratio}
              media={
                ratio > 1
                  ? `(min-resolution: ${mediaRatio}x), (-webkit-min-device-pixel-ratio: ${mediaRatio})`
                  : undefined
              }
              srcSet={srcSet}
              type={getMimeType(inline ? getExtension(src) : srcExt)}
            />
          );
        })}
      <StyledIcon
        ref={ref}
        $loaded={loaded}
        alt={alt}
        onError={onError}
        onLoad={onLoadHandler}
        src={
          embeddedSrc ||
          (isDynamic ? imageSrc(imgSrc, imgSize, 1, srcExt) : src) ||
          undefined
        }
        srcSet={
          !embeddedSrc && !singleSrc && isDynamic
            ? imageSrcs(imgSrc, imgSize, srcExt, failedUrls) ||
              (failedUrls.length === 0
                ? ""
                : createFallbackSrcSet(imgSrc, failedUrls))
            : undefined
        }
        {...componentProps}
        {...dimensionProps}
      />
    </picture>
  );
};

export default Icon;
