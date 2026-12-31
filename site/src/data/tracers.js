
export const TRACER_COLOR = { 0: '255,232,160', 1: '255,232,160', 2: '110,190,255', 3: '255,52,36', 4: '255,206,40' };
export const BOLT_HEAD = { 0: '170,172,178', 1: '170,172,178', 2: '110,190,255', 3: '255,52,36', 4: '255,206,40' };
export const TRACER_TAIL = { '9mm': 0.55, 45: 0.55, '12g': 0.45, 556: 0.9, 762: 1, 308: 1.5 };
export const GOLD_TAIL = 1.3;
export const QUIET_ALPHA = 0.45;
export const TRACER_CALS = ['9mm', '45', '12g', '556', '762', '308', 'bolt'];
export function tracerTail(cal, tier) {
  return (Object.hasOwn(TRACER_TAIL, cal) ? TRACER_TAIL[cal] : 0.9) * (tier >= 4 ? GOLD_TAIL : 1);
}
