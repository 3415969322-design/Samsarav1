export function SamsaraCircle() {
  return (
    <div aria-hidden="true" className="samsara-public-hero-circle">
      <svg
        className="samsara-public-hero-circle-svg"
        viewBox="0 0 640 640"
        xmlns="http://www.w3.org/2000/svg"
      >
        <g className="samsara-public-hero-orbit samsara-public-hero-orbit-outer">
          <circle
            className="samsara-public-hero-ring samsara-public-hero-ring-outer"
            cx="320"
            cy="320"
            pathLength="1"
            r="268"
          />
          <circle
            className="samsara-public-hero-ring samsara-public-hero-ring-arc"
            cx="320"
            cy="320"
            pathLength="1"
            r="252"
          />
          <circle className="samsara-public-hero-node" cx="320" cy="52" r="3" />
          <circle className="samsara-public-hero-node" cx="588" cy="320" r="3" />
          <circle className="samsara-public-hero-node" cx="320" cy="588" r="3" />
          <circle className="samsara-public-hero-node" cx="52" cy="320" r="3" />
        </g>

        <g className="samsara-public-hero-orbit samsara-public-hero-orbit-middle">
          <circle
            className="samsara-public-hero-ring samsara-public-hero-ring-middle"
            cx="320"
            cy="320"
            pathLength="1"
            r="205"
          />
          <path
            className="samsara-public-hero-ring samsara-public-hero-ring-path"
            d="M 176 320 C 176 240 240 176 320 176 C 400 176 464 240 464 320 C 464 400 400 464 320 464"
            pathLength="1"
          />
        </g>

        <g className="samsara-public-hero-orbit samsara-public-hero-orbit-inner">
          <circle
            className="samsara-public-hero-ring samsara-public-hero-ring-inner"
            cx="320"
            cy="320"
            pathLength="1"
            r="145"
          />
          <circle
            className="samsara-public-hero-ring samsara-public-hero-ring-core"
            cx="320"
            cy="320"
            pathLength="1"
            r="78"
          />
        </g>

        <circle className="samsara-public-hero-core" cx="320" cy="320" r="5" />
      </svg>
    </div>
  );
}
