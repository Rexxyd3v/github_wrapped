const stars = {
  classic: {
    outline: 'M31 3 40 22 61 24 45 39 49 61 30 50 11 59 16 38 2 24 23 22Z',
    center: 'M31 21 35 29 43 30 37 36 38 44 31 40 23 44 25 36 19 30 27 29Z',
  },
  flare: {
    outline: 'M45 2 39 25 62 31 38 39 24 62 25 40 2 37 24 29Z',
    center: 'M37 19 34 30 46 32 34 36 28 47 29 35 17 34 29 31Z',
  },
  offset: {
    outline: 'M39 3 44 23 62 31 42 38 32 60 26 41 4 34 24 25Z',
    center: 'M35 20 37 29 46 32 36 36 32 46 29 36 19 33 29 29Z',
  },
} as const;

export function StarSticker({ shape }: { shape: keyof typeof stars }) {
  const { outline, center } = stars[shape];

  return (
    <svg
      className="star-sticker"
      data-shape={shape}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d={outline}
        fill="#101110"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
      <g className="star-sticker-shine">
        <path
          d={outline}
          transform="translate(8 8) scale(.75)"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path d={center} fill="currentColor" />
      </g>
    </svg>
  );
}

export function StarAccents() {
  return (
    <div className="star-accents" aria-hidden="true">
      <StarSticker shape="offset" />
      <StarSticker shape="classic" />
      <StarSticker shape="flare" />
    </div>
  );
}
