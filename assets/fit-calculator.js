/**
 * Estimates a starting bra size from two body measurements.
 * The result is guidance, not a guaranteed fit. Sizing differs by brand and style.
 */

const CUPS = ['AA', 'A', 'B', 'C', 'D', 'DD/E', 'F', 'G', 'H'];
const MIN_UNDERBUST_IN = 24;
const MAX_UNDERBUST_IN = 48;
const MIN_BUST_IN = 20;
const MAX_BUST_IN = 65;

function toInches(value, unit) {
  return unit === 'cm' ? value / 2.54 : value;
}

function invalid(error) {
  return { ok: false, error };
}

export function calculateBraSize({ underbust, bust, unit = 'in' } = {}) {
  const rawUnderbust = Number(underbust);
  const rawBust = Number(bust);

  if (!Number.isFinite(rawUnderbust) || !Number.isFinite(rawBust) || rawUnderbust <= 0 || rawBust <= 0) {
    return invalid('Enter both measurements as numbers greater than zero.');
  }

  const underbustIn = toInches(rawUnderbust, unit);
  const bustIn = toInches(rawBust, unit);

  if (underbustIn < MIN_UNDERBUST_IN || underbustIn > MAX_UNDERBUST_IN) {
    return invalid(
      unit === 'cm'
        ? 'Enter an underbust between 61 and 122 cm.'
        : 'Enter an underbust between 24 and 48 inches.'
    );
  }

  if (bustIn < MIN_BUST_IN || bustIn > MAX_BUST_IN) {
    return invalid(
      unit === 'cm'
        ? 'Enter a bust between 51 and 165 cm.'
        : 'Enter a bust between 20 and 65 inches.'
    );
  }

  if (bustIn <= underbustIn) {
    return invalid('Your bust measurement must be larger than your underbust measurement.');
  }

  const band = Math.round(underbustIn / 2) * 2;
  const difference = bustIn - band;
  const cupIndex = difference < 1 ? 0 : Math.min(Math.floor(difference), CUPS.length - 1);
  const cup = CUPS[cupIndex];
  const sisters = [];

  for (const bandOffset of [-2, 2]) {
    const sisterBand = band + bandOffset;
    const sisterCupIndex = cupIndex - bandOffset / 2;
    if (sisterBand < MIN_UNDERBUST_IN || sisterBand > MAX_UNDERBUST_IN) continue;
    if (sisterCupIndex < 0 || sisterCupIndex >= CUPS.length) continue;
    sisters.push(`${sisterBand}${CUPS[sisterCupIndex]}`);
  }

  return { ok: true, band, cup, size: `${band}${cup}`, sisters };
}
