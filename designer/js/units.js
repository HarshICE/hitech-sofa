// All measurements are stored in inches. These helpers format and parse feet + inches.

/** Round to the nearest half inch. */
export const half = (v) => Math.round(v * 2) / 2;

/** Format inches the way the shop writes it: 6'6", 6'0", 22", 21½". Below 3 ft we show plain inches. */
export function fmt(inches, { inchesOnlyBelow = 36 } = {}) {
  if (!Number.isFinite(inches)) return '–';
  const neg = inches < 0;
  const v = half(Math.abs(inches));
  const inchStr = (n) => {
    const whole = Math.floor(n);
    const hasHalf = n - whole > 0;
    if (!hasHalf) return String(whole);
    return whole === 0 ? '½' : `${whole}½`;
  };
  let out;
  if (v < inchesOnlyBelow) {
    out = `${inchStr(v)}"`;
  } else {
    const ft = Math.floor(v / 12);
    const inch = v - ft * 12;
    out = `${ft}'${inchStr(inch)}"`;
  }
  return neg ? `-${out}` : out;
}

/** Always feet + inches (for overall sizes). */
export const fmtFt = (inches) => fmt(inches, { inchesOnlyBelow: 0 });

export const toFtIn = (inches) => {
  const v = half(inches);
  const ft = Math.floor(v / 12);
  return { ft, inch: half(v - ft * 12) };
};

export const fromFtIn = (ft, inch) => (Number(ft) || 0) * 12 + (Number(inch) || 0);
