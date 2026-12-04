import { textOn, escapeHtml } from '../utils.js';

// A closed track with one home, start and inward lane per player.
const HALF_TURN = Math.PI;
const TRACK_STEPS = 8;
const TRACK_RADIUS = 115;
const HOME_RADIUS = 168;
export const BOARD_SIZE = 440;
const CENTER = BOARD_SIZE / 2;

function point(radius, angle) {
  return [CENTER + radius * Math.cos(angle), CENTER + radius * Math.sin(angle)];
}

export function radialHome(index, count) {
  return point(HOME_RADIUS, -HALF_TURN / 2 + index * 2 * HALF_TURN / count);
}

function coordinates([x, y]) {
  return `${x.toFixed(2)},${y.toFixed(2)}`;
}

function cell(x, y, { fill, line, round, angle, className }) {
  const box = round
    ? '<circle r="4.65"/>'
    : '<rect x="-4.25" y="-4.25" width="8.5" height="8.5" rx=".7"/>';
  return `<g class="${className}" fill="${fill}" stroke="${line}" stroke-width="1.15"
    transform="translate(${coordinates([x, y])}) rotate(${angle})">${box}</g>`;
}

export function radialBoard({ colors, names, base, line, round }) {
  const count = colors.length;
  const sector = 2 * HALF_TURN / count;
  const angles = colors.map((_, i) => -HALF_TURN / 2 + i * sector);
  const outline = angles.map((angle) => coordinates(point(210, angle))).join(' ');
  const goal = (angle) => coordinates(point(36 / Math.cos(sector / 2), angle));

  const sectors = angles.map((angle, i) => {
    const color = colors[i];
    const [x, y] = radialHome(i, count);
    const name = names[i] ?? '';
    const characters = Array.from(name);
    const caption = characters.length > 13 ? characters.slice(0, 12).join('') + '…' : name;
    const fit = characters.length > 9 ? ' textLength="40" lengthAdjust="spacingAndGlyphs"' : '';
    const track = Array.from({ length: TRACK_STEPS }, (_, step) => {
      const field = angle + sector * step / TRACK_STEPS;
      const [cx, cy] = point(TRACK_RADIUS, field);
      const entry = step === 1;
      const safe = entry || step === 5;
      const star = safe ? `<path transform="translate(${coordinates([cx, cy])})"
        fill="${entry ? textOn(color) : line}" d="M0 -3 1 -1 3 -1 1.5 .5 2 3 0 1.75 -2 3 -1.5 .5 -3 -1 -1 -1Z"/>` : '';
      return cell(cx, cy, {
        fill: entry ? color : base, line, round, angle: field * 180 / HALF_TURN,
        className: entry ? 'radial-board__track radial-board__start' : 'radial-board__track'
      }) + star;
    }).join('');

    const lane = [102, 89, 76, 63, 50].map((radius) => {
      const [cx, cy] = point(radius, angle);
      return cell(cx, cy, { fill: color, line, round, angle: angle * 180 / HALF_TURN, className: 'radial-board__lane' });
    }).join('');

    const spots = [[-7, -9], [7, -9], [-7, 4], [7, 4]].map(([dx, dy]) =>
      `<circle class="radial-board__spot" cx="${dx}" cy="${dy}" r="5" fill="${base}" stroke="${line}" stroke-width="1.15"/>`
    ).join('');

    return `<g class="radial-board__sector">
      <polygon points="${CENTER},${CENTER} ${goal(angle - sector / 2)} ${goal(angle + sector / 2)}"
        fill="${color}" stroke="${line}" stroke-width="1.35" stroke-linejoin="round"/>
      ${track}${lane}
      <g class="radial-board__home" transform="translate(${coordinates([x, y])})">
        <title>${escapeHtml(name)}</title>
        <circle r="27" fill="${color}" stroke="${line}" stroke-width="1.6"/>
        ${spots}
        <text y="17" text-anchor="middle" fill="${textOn(color)}" font-size="8" font-weight="800"${fit}>${escapeHtml(caption)}</text>
      </g>
    </g>`;
  }).join('');

  return `<svg class="radial-board" viewBox="0 0 ${BOARD_SIZE} ${BOARD_SIZE}" aria-hidden="true">
    <polygon points="${outline}" fill="${base}" stroke="#16161D" stroke-width="4" stroke-linejoin="round"/>
    <circle cx="${CENTER}" cy="${CENTER}" r="${TRACK_RADIUS}" fill="none" stroke="${line}" stroke-width="1" opacity=".32"/>
    ${sectors}
  </svg>`;
}
