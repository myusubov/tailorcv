type GlassLensFilterProps = {
  id: string;
  width: number;
  height: number;
  mapUrl: string;
};

/** Defines the SVG filter that an element uses with `backdrop-filter: url(#id)`. */
export function GlassLensFilter({
  id,
  width,
  height,
  mapUrl,
}: GlassLensFilterProps) {
  return (
    // Not display: none, which can stop the browser from applying the filter.
    <svg aria-hidden="true" width="0" height="0" className="absolute">
      <filter
        id={id}
        x="0"
        y="0"
        width={width}
        height={height}
        filterUnits="userSpaceOnUse"
        primitiveUnits="userSpaceOnUse"
        // The default color space would change the map's values and shift the whole picture.
        colorInterpolationFilters="sRGB"
      >
        <feImage
          href={mapUrl}
          x="0"
          y="0"
          width={width}
          height={height}
          preserveAspectRatio="none"
          result="map"
        />
        <feGaussianBlur
          in="SourceGraphic"
          stdDeviation="2.5"
          result="blurred"
        />
        <feDisplacementMap
          in="blurred"
          in2="map"
          scale="64"
          xChannelSelector="R"
          yChannelSelector="G"
        />
      </filter>
    </svg>
  );
}
