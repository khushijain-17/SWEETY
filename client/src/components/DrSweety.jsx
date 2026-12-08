// Dr. Sweety, the app's mascot, drawn in SVG so her parts can be animated with CSS.
export default function DrSweety({ walking = false, holdingPad = false, className = '' }) {
  const classes = ['dr', walking && 'is-walking', holdingPad && 'is-holding', className]
    .filter(Boolean)
    .join(' ');

  return (
    <svg className={classes} viewBox="0 0 200 330" role="img" aria-label="Dr. Sweety">
      <ellipse cx="100" cy="316" rx="56" ry="8" fill="#f3d3de" />
      <g className="dr-body">
        <g className="leg leg-left">
          <rect x="76" y="226" width="20" height="76" rx="9" fill="#7c3a5a" />
          <path d="M72 298h24v12H74q-8-2-2-12z" fill="#fff" stroke="#7c3a5a" strokeWidth="3" />
        </g>
        <g className="leg leg-right">
          <rect x="104" y="226" width="20" height="76" rx="9" fill="#7c3a5a" />
          <path d="M104 298h24q6 10-2 12h-22z" fill="#fff" stroke="#7c3a5a" strokeWidth="3" />
        </g>

        <path
          className="hair-back"
          d="M100 32C56 32 40 66 42 104c1 28-10 48-4 72 4 16 20 20 34 10 12 8 44 8 56 0 14 10 30 6 34-10 6-24-5-44-4-72 2-38-14-72-58-72z"
          fill="#5a3426"
        />

        <path d="M70 142q30-14 60 0l14 100H56z" fill="#fff" stroke="#d9b8c5" strokeWidth="3" />
        <path d="M86 138l14 40 14-40z" fill="#ef7ca4" />
        <path d="M100 178v64" stroke="#d9b8c5" strokeWidth="3" />
        <path d="M119 176c-7-9-18 2 0 13 18-11 7-22 0-13z" fill="#d6336c" />
        <path d="M82 142q-4 38 14 40m22-40q6 20 0 28" fill="none" stroke="#56606e" strokeWidth="3" />

        <g className="arm arm-left">
          <path d="M72 148q-22 22-22 62" fill="none" stroke="#d9b8c5" strokeWidth="22" strokeLinecap="round" />
          <path d="M72 148q-22 22-22 62" fill="none" stroke="#fff" strokeWidth="17" strokeLinecap="round" />
          <circle cx="50" cy="218" r="9" fill="#f6c7a8" />
        </g>
        <g className="arm arm-right">
          <path d="M128 148q22 22 22 62" fill="none" stroke="#d9b8c5" strokeWidth="22" strokeLinecap="round" />
          <path d="M128 148q22 22 22 62" fill="none" stroke="#fff" strokeWidth="17" strokeLinecap="round" />
          <circle cx="150" cy="218" r="9" fill="#f6c7a8" />
        </g>

        <g className="head">
          <ellipse cx="100" cy="94" rx="46" ry="44" fill="#ffdcc4" />
          {/* Fringe and the two locks that fall over her shoulders */}
          <path d="M53 96C48 54 72 38 100 38s52 16 47 58c-12-6-22-18-26-32-12 18-38 30-68 32z" fill="#5a3426" />
          <path d="M58 76c-16 26-8 52-14 76-2 12 8 20 18 14-6-16 4-26 0-44-3-14-6-24-4-46z" fill="#5a3426" />
          <path d="M142 76c16 26 8 52 14 76 2 12-8 20-18 14 6-16-4-26 0-44 3-14 6-24 4-46z" fill="#5a3426" />
          <path d="M70 56q16-12 36-10" fill="none" stroke="#8a5a46" strokeWidth="4" strokeLinecap="round" />
          {/* Heart hair clip */}
          <path d="M134 62c-9-11-23 3 0 17 23-14 9-28 0-17z" fill="#ef5d8f" stroke="#fff" strokeWidth="2" />

          <g className="eyes">
            <ellipse cx="82" cy="99" rx="8.5" ry="10.5" fill="#3a2119" />
            <ellipse cx="118" cy="99" rx="8.5" ry="10.5" fill="#3a2119" />
            <g fill="#fff">
              <circle cx="85" cy="95" r="3.5" />
              <circle cx="121" cy="95" r="3.5" />
              <circle cx="79" cy="104" r="1.8" />
              <circle cx="115" cy="104" r="1.8" />
            </g>
            <path d="M74 93l-5-3m57 3l5-3" stroke="#3a2119" strokeWidth="2.5" strokeLinecap="round" />
          </g>
          <ellipse cx="68" cy="115" rx="9" ry="6" fill="#ff8fa8" opacity="0.6" />
          <ellipse cx="132" cy="115" rx="9" ry="6" fill="#ff8fa8" opacity="0.6" />
          <path d="M91 117q9 13 18 0z" fill="#c2415f" stroke="#c2415f" strokeWidth="2.5" strokeLinejoin="round" />
        </g>

        {holdingPad && (
          <g className="pad">
            <rect x="62" y="160" width="76" height="96" rx="8" fill="#d6336c" />
            <rect x="68" y="170" width="64" height="80" rx="4" fill="#fff" />
            <rect x="86" y="154" width="28" height="14" rx="4" fill="#7c3a5a" />
            <path d="M76 190h48M76 206h48M76 222h30" stroke="#f1b5c9" strokeWidth="5" strokeLinecap="round" />
          </g>
        )}
      </g>
    </svg>
  );
}
