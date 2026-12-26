import React from 'react';

// Drizzle, a small cloud. Each part that moves or appears has its own class; companion.css sets
// the poses, the weather and the colours (--dz-*). Themes add clothes as their own group.

const CONFETTI = [
  [8, '#ffc64d'],
  [20, '#ff8e8e'],
  [31, '#7c8cff'],
  [43, '#5fcf9f'],
  [54, '#ffc64d'],
  [65, '#ff8e8e'],
  [77, '#7c8cff'],
  [88, '#5fcf9f'],
];
const RAINBOW = ['#f0616d', '#ffa94d', '#ffdf5d', '#56c596', '#5b8def'];
const SUN_RAYS = Array.from({ length: 10 }, (_, i) => i * 36);

function Wing({ side }) {
  return (
    <g transform={side === 'right' ? 'matrix(-1 0 0 1 96 0)' : undefined}>
      <path
        className={`dz-wing is-${side}`}
        d="M20 60C8 50 0 54 1 62 4 61 5 63 5 66 8 64 10 66 10 70 14 67 18 69 22 70Z"
        fill="#fff"
        stroke="var(--dz-line)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </g>
  );
}

const swirl = (x, y) =>
  `M${x} ${y}c.8-1.4 2.6-.6 2.5 1-.2 2.3-3.4 2.900-4.900 1.100-2-2.500-.2-6.100 2.900-6.500 4.200-.5 6.900 3.800 5.400 7.500`;

// Worn standing up and asleep, so both drawings share them.
const Hats = () => (
  <>
    <g className="dz-nightcap">
      <path d="M30 30C32 11 50 4 64 11 77 15 84 25 86 37 78 31 73 29 69 31Z" fill="#4f5bd5" />
      <g fill="#ffdf5d">
        <circle cx="46" cy="18" r="1.800" />
        <circle cx="58" cy="15" r="1.500" />
        <circle cx="66" cy="22" r="1.800" />
      </g>
      <path
        d="M28 31Q49 20 72 30"
        fill="none"
        stroke="#e7eaff"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <circle className="dz-bobble" cx="86" cy="38" r="5" fill="#ffdf5d" />
    </g>
    <g className="dz-santa">
      <path d="M31 28C32 10 48 2 62 9 76 13 84 23 86 35 78 29 73 27 69 29Z" fill="#c7344f" />
      <path d="M60 17C68 18 74 23 76 28 73 27 71 28 69 29Z" fill="#8e1f3a" />
      <path
        d="M28 30Q49 19 72 29"
        fill="none"
        stroke="#c4d2da"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <path
        d="M28 29.500Q49 18.500 72 28.500"
        fill="none"
        stroke="#fff"
        strokeWidth="7.500"
        strokeLinecap="round"
      />
      <circle
        className="dz-bobble"
        cx="86"
        cy="37"
        r="5.500"
        fill="#fff"
        stroke="#c4d2da"
        strokeWidth="1"
      />
    </g>
  </>
);

// Asleep he is a different drawing: a soft mound that has run out into a shiny pool.
function Puddle() {
  return (
    <g className="dz-puddle">
      <defs>
        <linearGradient id="dz-mound" x1="0" x2="0" y1="0" y2="1">
          <stop offset=".35" style={{ stopColor: 'var(--dz-fill)' }} />
          <stop offset="1" style={{ stopColor: 'var(--dz-shade)' }} />
        </linearGradient>
        <linearGradient id="dz-pool" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--dz-fill)' }} />
          <stop offset="1" style={{ stopColor: 'var(--dz-line)' }} />
        </linearGradient>
      </defs>
      <g className="dz-pool">
        <path
          d="M-13 102C-15 96-3 94 8 95 22 91 76 90 88 94 101 92 113 96 111 102 109 107 99 105 92 108 81 113 67 109 52 111.500 37 114 25 109 12 111 0 112-11 108-13 102Z"
          fill="url(#dz-pool)"
        />
        <path
          d="M-9 102C-9 98 0 97 9 97.500M106 100C105 97 99 96 92 96.500"
          fill="none"
          stroke="var(--dz-light)"
          strokeWidth="1.800"
          strokeLinecap="round"
        />
        <ellipse
          className="dz-ripple"
          cx="49"
          cy="102"
          rx="52"
          ry="7"
          fill="none"
          stroke="var(--dz-light)"
          strokeWidth="1.300"
        />
        <g fill="var(--dz-shade)">
          <ellipse cx="-20" cy="107" rx="4" ry="2" />
          <ellipse cx="117" cy="108" rx="3" ry="1.600" />
        </g>
        <g fill="var(--dz-light)">
          <ellipse cx="-21" cy="106.300" rx="1.500" ry=".6" />
          <ellipse cx="116" cy="107.400" rx="1.100" ry=".5" />
        </g>
      </g>
      <g className="dz-mound">
        <g fill="#fff" stroke="var(--dz-line)" strokeWidth="1.600" strokeLinejoin="round">
          <path d="M20 86C10 80 0 86-2 94 2 92 4 94 5 97 8 94 11 95 13 98 16 95 20 96 24 96Z" />
          <path d="M78 86C88 80 98 86 100 94 96 92 94 94 93 97 90 94 87 95 85 98 82 95 78 96 74 96Z" />
        </g>
        <path
          d="M3 102C13 99 13 91 18 86 20 77 28 73 35 75 38 66 50 64 56 70 64 65 74 70 74 78 83 80 82 90 87 95 90 99 95 100 100 102 92 107 72 108 51 108S11 107 3 102Z"
          fill="url(#dz-mound)"
        />
        <path
          d="M23 84C24 79 29 77 33 78M42 72C46 69 51 69 54 72"
          fill="none"
          stroke="var(--dz-light)"
          strokeWidth="3.200"
          strokeLinecap="round"
        />
        <path
          className="dz-curl"
          d="M44 70C38 65 41 59 46 61 44 54 53 52 56 58"
          fill="none"
          stroke="var(--dz-dark)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <g fill="none" stroke="#123d33" strokeWidth="2.600" strokeLinecap="round">
          <path d="M31 86Q37 91 43 86M56 86Q62 91 68 86" />
          <path d="M46 94Q49.500 97 53 94" strokeWidth="2.200" />
        </g>
        <g transform="translate(2 47)">
          <Hats />
        </g>
        <circle
          className="dz-bubble"
          cx="59"
          cy="91"
          r="5"
          fill="#fff"
          fillOpacity=".65"
          stroke="var(--dz-line)"
          strokeWidth="1"
        />
      </g>
      <g>
        <path d="M12 106C9 98 17 94 22 98 27 101 28 105 27 107Z" fill="#ffc64d" />
        <path d="M86 106C89 98 81 94 76 98 71 101 70 105 71 107Z" fill="#ffc64d" />
        <path
          d="M15 99.500L17 102M20 98.500L21 101M83 99.500L81 102M78 98.500L77 101"
          stroke="#d6942a"
          strokeWidth="1.600"
          strokeLinecap="round"
        />
        <path
          d="M6 106C12 103 25 103 32 106 26 109 12 109 6 106ZM92 106C86 103 73 103 66 106 72 109 86 109 92 106Z"
          fill="var(--dz-shade)"
        />
        <path
          d="M8 105.500C13 103.600 25 103.600 30 105.500M90 105.500C85 103.600 73 103.600 68 105.500"
          fill="none"
          stroke="var(--dz-light)"
          strokeWidth="1.200"
          strokeLinecap="round"
        />
      </g>
    </g>
  );
}

// Held above him with both wings while he floats down. `--open` unfolds it.
function Parasol() {
  return (
    <g className="dz-parasol">
      <path d="M48 66V-62" stroke="#7a5a3a" strokeWidth="3" strokeLinecap="round" />
      <g className="dz-canopy">
        <path
          d="M-18-20C-16-46 10-64 48-64 86-64 112-46 114-20 104-27 94-27 85-20 73-27 60-27 48-20 36-27 23-27 11-20 2-27-8-27-18-20Z"
          fill="#f2705e"
        />
        <path
          d="M11-20C12-42 26-60 48-64 70-60 84-42 85-20 73-27 60-27 48-20 36-27 23-27 11-20Z"
          fill="#ff9784"
        />
        <path
          d="M-18-20C-16-46 10-64 48-64 22-58 4-42 3-24-5-26-12-24-18-20Z"
          fill="#fff"
          opacity=".22"
        />
        <path
          d="M114-20C112-46 86-64 48-64 78-58 94-42 95-25 102-26 108-24 114-20Z"
          fill="#7d2418"
          opacity=".2"
        />
        <path
          d="M48-64V-20M48-64C27-58 13-42 11-20M48-64C69-58 83-42 85-20"
          fill="none"
          stroke="#b5402f"
          strokeWidth="1.2"
          opacity=".55"
        />
        <path d="M48-64V-70" stroke="#7a5a3a" strokeWidth="3" strokeLinecap="round" />
      </g>
    </g>
  );
}

export default function DrizzleArt() {
  return (
    <svg className="drizzle" viewBox="0 0 96 112" aria-hidden="true" focusable="false">
      <g className="dz-rainbow" fill="none" strokeWidth="5">
        {RAINBOW.map((color, i) => (
          <path
            key={color}
            d={`M${-10 + i * 5} 56A${58 - i * 5} ${58 - i * 5} 0 0 1 ${106 - i * 5} 56`}
            stroke={color}
            pathLength="1"
          />
        ))}
      </g>
      <g className="dz-sun">
        <g className="dz-rays" stroke="#ffb020" strokeWidth="3.4" strokeLinecap="round">
          {SUN_RAYS.map((angle) => (
            <path key={angle} d="M80-12V-18" transform={`rotate(${angle} 80 8)`} />
          ))}
        </g>
        <circle cx="80" cy="8" r="15" fill="#ffd34d" />
      </g>
      <g className="dz-snow" fill="#fff" stroke="#8fbad6" strokeWidth=".8">
        <circle cx="26" cy="92" r="2.2" />
        <circle cx="50" cy="92" r="1.8" />
        <circle cx="72" cy="92" r="2.2" />
      </g>

      <Parasol />
      <g className="dz-body">
        <g className="dz-act">
          <Wing side="left" />
          <Wing side="right" />
          <g fill="var(--dz-fill)">
            <g className="dz-fluff-1">
              <circle cx="22" cy="48" r="12" />
              <circle cx="80" cy="41" r="11" />
            </g>
            <g className="dz-fluff-2">
              <circle cx="33" cy="27" r="12" />
              <circle cx="69" cy="23" r="12" />
            </g>
            <g className="dz-fluff-3">
              <circle cx="12" cy="80" r="11" />
              <circle cx="87" cy="79" r="11" />
              <circle cx="50" cy="20" r="11" />
            </g>
            <path d="M26 92C12 92 8 78 17 71 9 60 15 47 26 47 24 32 36 24 46 29 54 17 73 23 71 39 84 40 88 55 79 63 90 72 85 92 70 92Z" />
          </g>
          <path
            d="M26 92C16 92 11 85 13 78 24 88 40 82 48 86 60 90 76 86 84 76 85 85 80 92 70 92Z"
            fill="var(--dz-shade)"
          />
          <path
            d="M29 47C28 39 33 34 39 34M56 29C61 27 66 30 66 35"
            fill="none"
            stroke="var(--dz-light)"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            className="dz-curl"
            d="M40 27C36 20 40 15 45 17 43 9 52 6 54 13"
            fill="none"
            stroke="var(--dz-dark)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          <g className="dz-face">
            <g className="dz-eyes">
              <ellipse cx="37" cy="55" rx="6" ry="8" fill="#123d33" />
              <ellipse cx="61" cy="53" rx="7.500" ry="9.500" fill="#123d33" />
              <g className="dz-look" fill="#fff">
                <circle cx="35" cy="52" r="2.300" />
                <circle cx="58.500" cy="49.500" r="3" />
              </g>
            </g>
            <g fill="none" stroke="#123d33" strokeWidth="2.600" strokeLinecap="round">
              <path className="dz-eyes-happy" d="M31 57Q37 49 43 57M54 56Q61 47 68 56" />
              <path className="dz-eyes-squeeze" d="M31 49L42 55 31 60M67 47L55 54 67 60" />
              <path className="dz-swirl is-left" d={swirl(37, 55)} />
              <path className="dz-swirl is-right" d={swirl(61, 53)} />
            </g>
            <g className="dz-mouth">
              <path d="M41 67Q50 64 58 67 57 77 49 77 42 77 41 67Z" fill="#123d33" />
              <path d="M45 74Q50 70 54 74 52 77 49 77 46.500 77 45 74Z" fill="#ff8e8e" />
              <path d="M46 65.700H52V69H46Z" fill="#fff" />
            </g>
            <ellipse className="dz-gasp" cx="49.500" cy="71" rx="4.500" ry="5.500" fill="#123d33" />
            <g fill="none" stroke="#123d33" strokeLinecap="round">
              <path className="dz-brows" d="M28 44L44 51M71 41L54 48.5" strokeWidth="3.4" />
              <path className="dz-frown" d="M43 73Q49.5 67 56 73" strokeWidth="2.6" />
            </g>
            <g className="dz-hold">
              <g fill="var(--dz-light)" stroke="var(--dz-line)" strokeWidth="1.2">
                <ellipse cx="33" cy="69" rx="8" ry="6.500" />
                <ellipse cx="66" cy="68" rx="8" ry="6.500" />
              </g>
              <path
                d="M46 71Q49.500 68.500 53 71"
                fill="none"
                stroke="#123d33"
                strokeWidth="2.600"
                strokeLinecap="round"
              />
            </g>
            <path
              className="dz-soft-smile"
              d="M44 69Q49.500 74 55 69"
              fill="none"
              stroke="#123d33"
              strokeWidth="2.400"
              strokeLinecap="round"
            />
          </g>

          <Hats />
        </g>
      </g>

      <g className="dz-foot is-left">
        <path
          className="dz-leg"
          d="M36 90V98"
          stroke="var(--dz-dark)"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path d="M42 97C42 109 34 110 24 110 12 110 12 98 24 98Z" fill="#ffc64d" />
        <path
          d="M18 105V109M23 105.500V109.500"
          stroke="#d6942a"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </g>
      <g className="dz-foot is-right">
        <path
          className="dz-leg"
          d="M61 90V96"
          stroke="var(--dz-dark)"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <g transform="rotate(-9 66 100)">
          <path d="M56 96C56 108 64 109 74 109 86 109 86 97 74 97Z" fill="#ffc64d" />
          <path
            d="M75 104V108M80 103V107"
            stroke="#d6942a"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </g>
      </g>

      <Puddle />

      <path
        className="dz-bolt"
        d="M50 88L38 102H47L42 114 59 98H50L55 88Z"
        fill="#ffd34d"
        stroke="#d6942a"
        strokeWidth="1.400"
        strokeLinejoin="round"
      />
      <path
        className="dz-drop"
        d="M49-8C54 0 56 3 56 7A7 7 0 0 1 42 7C42 3 44 0 49-8Z"
        fill="#5aa9e6"
      />
      <g className="dz-umbrella">
        <path
          d="M61-24L81 64Q83 70 88 67"
          fill="none"
          stroke="#7a5a3a"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path d="M60-29L59-35" stroke="#7a5a3a" strokeWidth="3" strokeLinecap="round" />
        <path
          d="M8 8C10-18 40-30 60-30 84-30 108-16 110 8 102 1 94 1 85 8 76 1 68 1 59 8 50 1 42 1 34 8 25 1 16 1 8 8Z"
          fill="#ff7d6b"
        />
        <path
          d="M34 8C34-12 46-26 60-30 72-26 85-12 85 8 76 1 68 1 59 8 50 1 42 1 34 8Z"
          fill="#ffb3a3"
        />
      </g>
      <g className="dz-confetti">
        {CONFETTI.map(([x, color], i) => (
          <rect
            key={x}
            x={x}
            y="-26"
            width="5"
            height="7"
            rx="1"
            fill={color}
            style={{ animationDelay: `${(i * 0.37) % 1.3}s` }}
          />
        ))}
      </g>
    </svg>
  );
}
