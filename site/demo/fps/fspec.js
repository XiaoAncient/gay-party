
import { WEAPONS } from '../../src/data/items.js';
import { weaponSlots } from '../../src/data/attachments.js';
const BLACK = [0.3, 0.3, 0.32];
const DARK = [0.2, 0.2, 0.22];
const GREY = [0.42, 0.42, 0.43];
const WOOD = [0.95, 0.6, 0.4];
const RED = [0.8, 0.42, 0.28];
const TAN = [0.98, 0.84, 0.62];
const OLIVE = [0.5, 0.52, 0.36];
const L = (o) => ({ own: 'long', col: BLACK, wood: null, rail: 0.058, by: 0.034, br: 0.0085, muzzle: 'bare', grip: true, stock: 'fixed', rack: 0.055, parts: ['body', 'mag', 'bolt'], ...o });
const mag = (kind, z, len, w = 0.0115, d = 0.031, bend = 0.03) => ({ kind, z, len, w, d, bend });
export const SPECS = {
  pistol_service: { own: 'model', family: 'pistol' },
  pistol_old: { own: 'pistol', len: 0.158, h: 0.026, w: 0.0125, gl: 0.092, col: [0.36, 0.34, 0.33], gripCol: [0.5, 0.3, 0.2], round: true, worn: true },
  pistol_45: { own: 'pistol', len: 0.2, h: 0.032, w: 0.0155, gl: 0.108, col: [0.24, 0.24, 0.25], gripCol: [0.5, 0.46, 0.36] },
  pistol_auto: { own: 'pistol', len: 0.182, h: 0.03, w: 0.014, gl: 0.104, col: [0.22, 0.22, 0.23], gripCol: DARK, ext: 0.055, comp: true },
  pistol_silenced: { own: 'pistol', len: 0.178, h: 0.029, w: 0.0135, gl: 0.102, col: [0.26, 0.27, 0.28], gripCol: DARK, sup: true },
  pistol_revolver: { own: 'revolver', col: [0.62, 0.62, 0.63], gripCol: [0.75, 0.42, 0.26] },
  smg_compact: { own: 'model', family: 'smg' },
  smg_worn: L({ rec: [-0.14, 0.17, 0.008, 0.058, 0.021, 'round'], bz: 0.425, hg: ['wood', 0.165, 0.29, 0.0225, 0.0235, 0.027], hold: 0.212, woodHg: true, wood: [0.62, 0.38, 0.26], jacket: [0.288, 0.395, 0.0185, 0.0185, 0.034], stock: 'wire', mag: mag('box', 0.115, 0.21, 0.011, 0.018, 0), iron: [-0.09, 0.375], col: [0.4, 0.38, 0.36], worn: true, rail: 0.06 }),
  smg_45: L({ rec: [-0.15, 0.2, -0.012, 0.06, 0.021, 'box'], bz: 0.39, hg: ['box', 0.2, 0.325, 0.02, 0.024, 0.026], stock: 'fold', mag: mag('box', 0.14, 0.2, 0.014, 0.02, 0), iron: [-0.09, 0.3], rail: 0.06, hold: 0.24 }),
  smg_silenced: L({ rec: [-0.14, 0.18, 0.004, 0.062, 0.02, 'round'], bz: 0.5, br: 0.022, hg: ['round', 0.17, 0.3, 0.025, 0.027, 0.032], muzzle: 'none', fat: [0.3, 0.5, 0.022], stock: 'fixed', mag: mag('curve', 0.13, 0.17, 0.011, 0.019, 0.03), iron: [-0.09, 0.27], cock: [0.215, 0.058], rail: 0.062, hold: 0.226 }),
  smg_rapid: L({ rec: [-0.16, 0.16, -0.016, 0.062, 0.022, 'box'], bz: 0.355, br: 0.007, hg: ['box', 0.16, 0.302, 0.02, 0.026, 0.024], muzzle: 'flash', stock: 'fold', mag: mag('curve', 0.105, 0.2, 0.0115, 0.019, 0.026), iron: [-0.1, 0.275], cock: [0.13, 0.05], rail: 0.062, foreGrip: true, hold: 0.2, col: [0.34, 0.35, 0.36] }),
  smg_sup556: L({ rec: [-0.138, 0.175, -0.012, 0.058, 0.0185, 'box'], bz: 0.52, br: 0.0215, hg: ['rail', 0.175, 0.32, 0.024, 0.026, 0.031], muzzle: 'none', fat: [0.32, 0.52, 0.0215], stock: 'tube', mag: mag('curve', 0.108, 0.17, 0.0118, 0.031, 0.022), iron: [-0.1, 0.3], hold: 0.244, col: [0.27, 0.27, 0.29] }),
  rifle_ar: { own: 'model', family: 'rifle' },
  rifle_556: L({ rec: [-0.138, 0.175, -0.012, 0.058, 0.0185, 'box'], bz: 0.67, hg: ['round', 0.175, 0.44, 0.025, 0.029, 0.032], muzzle: 'flash', stock: 'fixed', mag: mag('curve', 0.108, 0.155, 0.0112, 0.031, 0.016), iron: [-0.1, 0.46], handle: true, col: [0.27, 0.27, 0.28], rail: 0.058 }),
  rifle_mil: L({ rec: [-0.138, 0.175, -0.012, 0.058, 0.019, 'box'], bz: 0.66, hg: ['rail', 0.175, 0.5, 0.0235, 0.0265, 0.031], muzzle: 'brake', stock: 'tube', mag: mag('curve', 0.108, 0.17, 0.012, 0.0315, 0.022), iron: [-0.1, 0.47], col: [0.78, 0.66, 0.48], magCol: [0.7, 0.58, 0.42], foreGrip: true }),
  rifle_battle: L({ rec: [-0.16, 0.19, -0.014, 0.062, 0.0195, 'box'], bz: 0.78, br: 0.0095, hg: ['round', 0.19, 0.46, 0.025, 0.028, 0.03], muzzle: 'flash', stock: 'fixed', mag: mag('box', 0.125, 0.145, 0.014, 0.036, 0), iron: [-0.12, 0.49], cock: [0.25, 0.062], rail: 0.062, woodHg: true, wood: [0.72, 0.42, 0.28], top: true }),
  rifle_silenced: L({ rec: [-0.15, 0.17, -0.01, 0.06, 0.0195, 'box'], bz: 0.62, br: 0.0235, hg: ['round', 0.17, 0.295, 0.0255, 0.029, 0.03], muzzle: 'none', fat: [0.295, 0.62, 0.0235], stock: 'skel', wood: [0.62, 0.1, 0.08], recCol: [0.17, 0.17, 0.19], col: [0.2, 0.2, 0.22], magCol: [0.17, 0.17, 0.19], mag: mag('curve', 0.11, 0.115, 0.013, 0.032, 0.012), iron: [-0.1, 0.5], rail: 0.06, hold: 0.222, parts: ['body', 'mag', 'bolt', 'charm'] }),
  rifle_carbine: L({ rec: [-0.12, 0.19, 0.012, 0.062, 0.0185, 'box'], bz: 0.68, by: 0.036, br: 0.0082, hg: ['wood', 0.17, 0.45, 0.024, 0.0275, 0.026], muzzle: 'bare', stock: 'sport', grip: false, wood: WOOD, mag: mag('box', 0.14, 0.075, 0.013, 0.036, 0.008), iron: [0.12, 0.655], rail: 0.062, gas: true }),
  rifle_marksman: L({ rec: [-0.15, 0.19, -0.013, 0.06, 0.0195, 'box'], bz: 0.82, br: 0.0095, hg: ['rail', 0.19, 0.52, 0.024, 0.027, 0.031], muzzle: 'brake', stock: 'skel', mag: mag('box', 0.12, 0.12, 0.014, 0.036, 0), iron: [-0.11, 0.49], rail: 0.06, col: [0.36, 0.38, 0.33], wood: [0.36, 0.38, 0.33] }),
  rifle_dmr: L({ rec: [-0.15, 0.2, -0.013, 0.062, 0.02, 'box'], bz: 0.88, br: 0.0105, hg: ['round', 0.2, 0.52, 0.0255, 0.0285, 0.031], muzzle: 'flash', stock: 'fixed', cheek: true, mag: mag('box', 0.13, 0.095, 0.0145, 0.037, 0), iron: [-0.11, 0.49], rail: 0.062, bipod: 0.47, col: [0.76, 0.66, 0.5] }),
  lmg_556: L({ rec: [-0.18, 0.24, -0.018, 0.07, 0.024, 'box'], bz: 0.8, br: 0.0105, hg: ['box', 0.24, 0.42, 0.027, 0.026, 0.02], muzzle: 'flash', stock: 'fixed', mag: mag('belt', 0.11, 0.13, 0.034, 0.055, 0), iron: [-0.09, 0.62], rail: 0.07, bipod: 0.5, gas: true, carry: true, parts: ['body', 'mag', 'bolt', 'lid'] }),
  shotgun_pump: { own: 'model', family: 'shotgun' },
  shotgun_police: L({ rec: [-0.12, 0.2, -0.02, 0.056, 0.0205, 'box'], bz: 0.86, br: 0.0115, by: 0.036, hg: ['pump', 0.33, 0.53, 0.0245, 0.0245, 0], stock: 'fixed', mag: mag('tube', 0, 0.78), iron: [-0.06, 0.83], rail: 0.058, parts: ['body', 'pump'], port: [0, -0.034, 0.13], shield: true }),
  shotgun_short: L({ rec: [-0.12, 0.2, -0.02, 0.056, 0.0205, 'box'], bz: 0.475, br: 0.0118, by: 0.036, hg: ['pump', 0.25, 0.4, 0.025, 0.025, 0], stock: 'none', wood: WOOD, mag: mag('tube', 0, 0.435), iron: [-0.06, 0.455], rail: 0.058, parts: ['body', 'pump'], port: [0, -0.034, 0.13], woodHg: true, worn: true }),
  shotgun_auto: L({ rec: [-0.13, 0.21, -0.02, 0.058, 0.021, 'box'], bz: 0.82, br: 0.0118, by: 0.037, hg: ['round', 0.21, 0.5, 0.0265, 0.031, 0.014], stock: 'fixed', mag: mag('tube', 0, 0.7), iron: [-0.08, 0.79], rail: 0.06, parts: ['body', 'bolt'], port: [0, -0.034, 0.13], col: [0.25, 0.26, 0.25], ghost: true }),
  shotgun_foreman: L({ rec: [-0.16, 0.2, -0.016, 0.064, 0.0225, 'box'], bz: 0.68, br: 0.0135, by: 0.037, hg: ['box', 0.2, 0.44, 0.0265, 0.029, 0.03], muzzle: 'brake', stock: 'fixed', mag: mag('curve', 0.12, 0.17, 0.017, 0.036, 0.026), iron: [-0.11, 0.42], rail: 0.064, col: [1.15, 0.8, 0.22], recCol: [0.26, 0.26, 0.27], stripes: true, parts: ['body', 'mag', 'bolt', 'charm'] }),
  shotgun_drum: L({ rec: [-0.16, 0.2, -0.016, 0.064, 0.0235, 'box'], bz: 0.6, br: 0.0135, by: 0.037, hg: ['box', 0.2, 0.42, 0.028, 0.03, 0.028], muzzle: 'flash', stock: 'fold', mag: mag('drum', 0.125, 0.14, 0.03, 0.07, 0), iron: [-0.11, 0.4], rail: 0.064 }),
  shotgun_double: L({ rec: [-0.09, 0.07, -0.012, 0.052, 0.021, 'box'], bz: 0.74, br: 0.0115, by: 0.034, twin: 0.0125, hg: ['wood', 0.09, 0.34, 0.026, 0.0165, 0.004], stock: 'sport', grip: false, wood: WOOD, mag: mag('none', 0, 0), iron: [0.02, 0.73], rail: 0.05, parts: ['body', 'barrel'], hinge: [0, 0.0, 0.07], port: [0.012, 0.03, 0.06], openBy: 0.62, col: [0.46, 0.44, 0.42] }),
  sniper_bolt: { own: 'model', family: 'sniper' },
  sniper_mist: { own: 'model', family: 'sniper', sup: true, parts: ['body', 'mag', 'bolt', 'charm'], col: [0.82, 0.88, 0.95] },
  sniper_single: L({ rec: [-0.09, 0.07, -0.012, 0.052, 0.019, 'box'], bz: 0.8, br: 0.0115, by: 0.034, hg: ['wood', 0.09, 0.33, 0.022, 0.0175, 0.006], stock: 'sport', grip: false, wood: [0.8, 0.48, 0.3], mag: mag('none', 0, 0), rail: 0.052, scope: [0.09, -0.02], parts: ['body', 'barrel'], hinge: [0, 0.0, 0.07], port: [0, 0.034, 0.06], openBy: 0.62, shell: 'round', col: [0.42, 0.42, 0.43] }),
  sniper_heavy: L({ rec: [-0.17, 0.22, -0.018, 0.056, 0.0205, 'box'], bz: 1.08, br: 0.0125, by: 0.03, hg: ['box', 0.22, 0.5, 0.0245, 0.026, 0.016], muzzle: 'bigbrake', stock: 'skel', wood: OLIVE, mag: mag('box', 0.13, 0.085, 0.0155, 0.044, 0), rail: 0.058, scope: [0.1, -0.04], bolt: 'turn', bipod: 0.46, col: OLIVE, recCol: BLACK, flute: true }),
  sniper_amr: L({ rec: [-0.2, 0.28, -0.024, 0.066, 0.027, 'box'], bz: 1.3, br: 0.017, by: 0.034, hg: ['rail', 0.28, 0.56, 0.029, 0.031, 0.03], muzzle: 'dragon', stock: 'fixed', mag: mag('box', 0.16, 0.12, 0.02, 0.058, 0), rail: 0.068, scope: [0.115, -0.03], bolt: 'turn', bipod: 0.52, col: [0.32, 0.17, 0.13], recCol: [0.24, 0.2, 0.2], magCol: [0.26, 0.15, 0.12], cheek: true }),
  crossbow: { own: 'cross', col: DARK, wood: WOOD, len: 0.5, wing: 0.3, w: 0.022 },
  bow_steel: { own: 'cross', col: GREY, wood: [0.24, 0.24, 0.25], len: 0.56, wing: 0.27, w: 0.026, steel: true },
  launcher_40: L({ rec: [-0.1, 0.07, -0.016, 0.06, 0.026, 'box'], bz: 0.36, br: 0.0275, by: 0.034, hg: ['ribs', 0.12, 0.29, 0.031, 0.031, 0.034], stock: 'fixed', mag: mag('none', 0, 0), iron: [0.0, 0.33], rail: 0.068, parts: ['body', 'barrel'], hinge: [0, -0.005, 0.07], port: [0, 0.034, 0.05], openBy: 0.7, shell: 'grenade', bore: 0.021, col: [0.36, 0.37, 0.33] }),
  zw_raygun: { own: 'ray' },
  zw_dual: { own: 'dual', len: 0.186, h: 0.03, w: 0.0142, gl: 0.105, col: [0.78, 0.8, 0.83], gripCol: [0.22, 0.2, 0.19], comp: true },
  zw_thunder: L({ rec: [-0.16, 0.17, -0.016, 0.078, 0.027, 'box'], bz: 0.42, by: 0.034, br: 0.024, hg: ['round', 0.17, 0.345, 0.0305, 0.031, 0.03], muzzle: 'none', stock: 'fixed', wood: [0.62, 0.48, 0.36], recCol: [0.34, 0.33, 0.32], mag: mag('can', 0.118, 0.11, 0.0265, 0.0265, 0), iron: [-0.11, 0.32], rail: 0.084, cock: [0.13, 0.062] }),
  zw_tesla: L({ rec: [-0.15, 0.18, -0.014, 0.062, 0.021, 'box'], bz: 0.37, by: 0.034, br: 0.0125, hg: ['round', 0.18, 0.36, 0.0265, 0.029, 0.03], muzzle: 'none', stock: 'skel', col: [0.33, 0.36, 0.42], mag: mag('box', 0.12, 0.13, 0.0155, 0.036, 0), iron: [-0.11, 0.33], rail: 0.062 }),
  zw_nail: L({ rec: [-0.13, 0.17, -0.012, 0.062, 0.025, 'box'], bz: 0.3, br: 0.009, hg: ['box', 0.17, 0.268, 0.0225, 0.0255, 0.03], muzzle: 'none', stock: 'none', col: [1.5, 1.02, 0.2], recCol: [1.5, 1.02, 0.2], mag: mag('box', 0.118, 0.2, 0.0095, 0.027, 0.055), magCol: [0.5, 0.51, 0.53], iron: [-0.08, 0.25], rail: 0.062, hold: 0.196 }),
  zw_lever: L({ rec: [-0.1, 0.16, -0.012, 0.054, 0.0178, 'box'], bz: 0.7, br: 0.0098, by: 0.034, hg: ['wood', 0.16, 0.42, 0.0225, 0.0255, 0.018], stock: 'sport', grip: false, wood: [0.86, 0.5, 0.3], recCol: [0.33, 0.33, 0.34], mag: mag('tube', 0, 0.62), iron: [0.02, 0.67], rail: 0.054, parts: ['body', 'lever'], port: [0, -0.03, 0.12], shell: '762', worn: true }),
  zw_drum: L({ rec: [-0.16, 0.2, -0.016, 0.064, 0.0235, 'box'], bz: 0.62, br: 0.0135, by: 0.037, hg: ['box', 0.2, 0.43, 0.0275, 0.03, 0.028], muzzle: 'brake', stock: 'fixed', mag: mag('drum', 0.125, 0.16, 0.034, 0.08, 0), iron: [-0.11, 0.4], rail: 0.064, cock: [0.165, 0.052], col: [0.24, 0.24, 0.25], magCol: [0.3, 0.3, 0.31] }),
  zw_belt: L({ rec: [-0.18, 0.24, -0.018, 0.07, 0.025, 'box'], bz: 0.86, br: 0.0105, hg: ['box', 0.24, 0.42, 0.027, 0.026, 0.02], jacket: [0.418, 0.8, 0.0205, 0.0205, 0.034], muzzle: 'flash', stock: 'fixed', wood: [0.5, 0.34, 0.24], recCol: [0.3, 0.32, 0.3], mag: mag('belt', 0.11, 0.13, 0.034, 0.055, 0), iron: [-0.09, 0.66], rail: 0.07, bipod: 0.52, carry: true, col: [0.3, 0.32, 0.3], parts: ['body', 'mag', 'bolt', 'lid'] }),
  zw_amr: L({ rec: [-0.19, 0.27, -0.022, 0.062, 0.025, 'box'], bz: 1.22, br: 0.0155, by: 0.032, hg: ['round', 0.27, 0.55, 0.028, 0.0305, 0.028], muzzle: 'bigbrake', stock: 'skel', wood: [0.5, 0.48, 0.4], mag: mag('box', 0.15, 0.11, 0.019, 0.054, 0), rail: 0.064, scope: [0.112, -0.035], bolt: 'turn', bipod: 0.5, col: [0.5, 0.48, 0.4], recCol: [0.27, 0.27, 0.25] }),
};
const FAMILY = {
  pistol: { sight: 0.048, ads: 0.4, drop: 0.0004, tip: [0, 0.032, 0.165], fore: [-0.006, -0.05, -0.02], mag: [0, -0.085, -0.03], lips: [0, 0.018, -0.024], rack: [0, 0.035, -0.02], grip: [0, -0.043, -0.024], rail: 0.044, under: [0.008, 0.1, 0.013], parts: ['body', 'slide', 'mag'] },
  smg: { sight: 0.092, ads: 0.3, drop: 0.0004, tip: [0, 0.034, 0.43], fore: [0, 0.018, 0.236], mag: [0, -0.18, 0.14], lips: [0, -0.028, 0.125], rack: [-0.03, 0.045, 0.17], optic: 0.055, grip: [0, -0.05, -0.055], rail: 0.059, under: [-0.005, 0.27, 0.022], parts: ['body', 'mag', 'bolt'] },
  rifle: { sight: 0.094, ads: 0.25, drop: 0.0004, tip: [0, 0.034, 0.73], fore: [0, 0.022, 0.31], mag: [0, -0.16, 0.13], lips: [0, -0.018, 0.108], rack: [0.04, 0.04, 0.055], grip: [0, -0.05, -0.072], rail: 0.064, under: [0.003, 0.4, 0.0235], parts: ['body', 'mag', 'bolt'] },
  shotgun: { sight: 0.083, ads: 0.28, drop: 0.0004, tip: [0, 0.036, 0.785], fore: [0, 0, 0.42], mag: [0, -0.03, 0.09], rack: [0, 0, 0.42], grip: [0, -0.055, -0.088], stock: true, rail: 0.064, under: [-0.012, 0.61, 0.017], port: [0, -0.034, 0.13], shell: 'shell', parts: ['body', 'pump'] },
  sniper: { sight: 0.088, ads: 0.22, drop: 0, tip: [0, 0.022, 0.92], fore: [0, 0.002, 0.34], mag: [0, -0.07, 0.12], lips: [0, -0.02, 0.118], rack: [0.045, 0.0, 0.095], grip: [0, -0.03, -0.035], stock: true, rail: 0.047, under: [-0.02, 0.45, 0.022], scoped: true, parts: ['body', 'mag', 'bolt'] },
};
const KIND = { model: (s) => ({ ...FAMILY[s.family], ...(s.parts && { parts: s.parts }) }) };
KIND.long = (s, id) => {
  const [, z0, z1, w, h, y] = s.hg;
  const m = s.mag;
  const type = WEAPONS[id].type;
  const pump = s.parts.includes('pump');
  const z = s.hold ?? Math.min(pump ? (z0 + z1) / 2 : z0 + (z1 - z0) * 0.55, 0.42);
  return {
    sight: s.scope ? s.scope[0] : s.rail + 0.03, ads: s.scope ? 0.22 : type === 'smg' ? 0.3 : 0.26, drop: s.scope ? 0 : 0.0004, scoped: Boolean(s.scope),
    tip: [0, s.by, s.bz + (s.muzzle === 'bare' || s.muzzle === 'none' ? 0 : s.muzzle === 'bigbrake' || s.muzzle === 'dragon' ? 0.09 : 0.06)], fore: [0, pump ? y : y - 0.006, z],
    mag: [0, -m.len - 0.02 + 0.03, m.z + m.bend * 0.8], lips: ['box', 'curve', 'drum'].includes(m.kind) ? [0, m.kind === 'drum' ? 0.001 : -0.013, m.z] : null, rack: s.bolt === 'turn' ? [0.05, 0.03, 0.02] : s.cock ? [-s.rec[4] - 0.02, s.cock[1], s.cock[0]] : [s.rec[4] + 0.02, 0.042, s.rack + 0.005], optic: Math.max(0, (s.bolt === 'turn' ? 0.02 : s.rack + 0.005) - 0.05),
    grip: s.grip ? [0, -0.05, s.bolt === 'turn' ? -0.075 : -0.07] : [0, -0.035, -0.06], stock: !s.grip, rail: s.rail, under: [y - h, Math.min(z1 - 0.05, z + 0.12), w],
    port: s.port, shell: s.shell ?? 'shell', hinge: s.hinge, openBy: s.openBy, bores: s.hinge && (s.twin ? [-s.twin, s.twin] : [0]).map((x) => [x, s.by, s.hinge[2] + 0.002]),
    parts: s.parts, pump,
  };
};
KIND.pistol = (s) => ({ ...FAMILY.pistol, sight: 0.02 + s.h, tip: [0, 0.012 + s.h * 0.55, s.len - 0.045 + (s.sup ? 0.13 : s.comp ? 0.03 : 0)], mag: [0, -s.gl + 0.018 - (s.ext ?? 0), -0.03], lips: [0, 0.005, -0.029], rack: [0, 0.012 + s.h * 0.7, -0.02], rail: 0.013 + s.h, under: [0.006, s.len - 0.1, s.w] });
KIND.dual = (s) => ({ ...KIND.pistol(s), pair: true });
KIND.ray = () => ({ ...FAMILY.pistol, sight: 0.055, lips: null, tip: [0, 0.022, 0.166], mag: [0, -0.1, -0.03], rack: [0, 0.038, -0.02], rail: 0.046 });
export const DRUM = [0, 1, 2, 3, 4, 5].map((i) => [Math.cos((i / 3) * Math.PI) * 0.0135, 0.028 + Math.sin((i / 3) * Math.PI) * 0.0135, -0.0145]);
KIND.revolver = () => ({ ...FAMILY.pistol, sight: 0.0625, lips: null, tip: [0, 0.042, 0.215], rail: 0.056, under: [0.01, 0.15, 0.012], port: [-0.045, 0.012, 0.01], shell: 'round', drum: [-0.034, -0.02, 0], bores: DRUM, parts: ['body', 'drum'] });
KIND.cross = (s) => ({ optic: -0.09, sight: 0.088, ads: 0.26, drop: 0.0004, tip: [0, 0.042, s.len], fore: [0, -0.002, 0.27], mag: [0, 0, 0.2], rack: [0, 0.045, 0.1], grip: [0, -0.05, -0.07], rail: 0.058, under: [-0.012, 0.34, s.w], port: [0, 0.05, 0.22], shell: 'arrow', string: 0.3, parts: ['body', 'string', 'arrow'] });
const PISTOL = 0.7;
function mounts(id, s, g) {
  const type = WEAPONS[id].type;
  const tip = g.tip[1];
  if (type === 'pistol') {
    const [y, z, x, ly] = id === 'pistol_service' ? [0.0105, 0.089, 0.0125, 0.02] : id === 'pistol_revolver' ? [0.0178, 0.13, 0.009, 0.027] : [-0.004, 0.082, s.w * 0.92, 0.003];
    const can = Math.min(1, (g.sight - 0.0025 - tip) / 0.0185);
    return { can, laser: [0, y, z, PISTOL], light: [x + 0.0074, ly, z + 0.004, PISTOL] };
  }
  if (s.own === 'cross') return { can: 1, laser: [0, -0.0065, 0.33, 1] };
  if (id === 'sniper_bolt' || id === 'sniper_mist') return { can: 1, laser: [0, -0.0045, 0.46, 1] };
  const [uy, , uw] = g.under;
  const can = Math.max(1, (s.br ?? 0.0085) / 0.01);
  const muz = { flash: 0.06, brake: 0.06, bigbrake: 0.09 }[s.muzzle];
  const bare = id === 'rifle_ar' ? 0.656 : id === 'smg_compact' ? 0.4 : muz ? s.bz : g.tip[2];
  const out = { can, bare };
  if (id === 'shotgun_short') return { ...out, on: 'pump', grip: [0, -0.0235, 0.378, 0.9], laser: [0, -0.0195, 0.18, 1], light: [0.0305, 0.012, 0.2, 1], fixed: true };
  if (type === 'shotgun' && (g.pump || id === 'shotgun_pump')) return { ...out, grip: [0, -0.0092, 0.585, 1], laser: [0, -0.0092, 0.64, 1], light: [0.0225, 0.004, 0.64, 1] };
  if (type === 'sniper') return { ...out, laser: [0, uy + 0.0005, { sniper_heavy: 0.4, sniper_amr: 0.46 }[id] ?? 0.29, 1] };
  const end = s.hg?.[2] ?? (id === 'rifle_ar' ? 0.46 : 0.31);
  const own = id === 'rifle_ar' ? 0.405 : s.foreGrip ? Math.min(end - 0.05, 0.4) : 0;
  const at = own || Math.min(end - 0.013, g.fore[2] + 0.052);
  const room = end - at;
  const laser = room > 0.045 ? [0, uy + 0.0008, at + (room > 0.06 ? 0.05 : 0.04), room > 0.06 ? 1 : 0.75] : { side: [-(s.rec?.[4] ?? 0.0185), 0.021, (s.rec?.[1] ?? 0.2) - 0.035, 0.85] };
  return { ...out, grip: [0, uy + 0.0005, at, 1], laser, light: [uw + 0.0095, uy + 0.022, Math.min(at + 0.036, bare - 0.05), 1] };
}
function swaps(id, s, g) {
  const has = weaponSlots(id);
  if (id.startsWith('zw_')) return g.scoped ? ['glass'] : [];
  const out = [];
  const base = s.family === 'rifle' || s.family === 'smg';
  if (has.includes('sight') && WEAPONS[id].type !== 'pistol') out.push(...(g.scoped ? ['glass'] : ['iron', 'fold']));
  if (has.includes('muzzle') && (base || ['flash', 'brake', 'bigbrake'].includes(s.muzzle))) out.push('muz');
  if (has.includes('grip') && (s.foreGrip || s.family === 'rifle')) out.push('stub');
  if (has.includes('magazine')) out.push('ext');
  return out;
}
export const GUNS = Object.fromEntries(Object.entries(SPECS).map(([id, s]) => {
  const g = { id, ...KIND[s.own](s, id), family: s.family ?? s.own };
  return [id, { ...g, parts: [...g.parts, ...swaps(id, s, g)], mounts: mounts(id, s, g) }];
}));
export const specOf = (id) => SPECS[id];
const STAND_IN = { pistol: 'pistol_service', smg: 'smg_compact', rifle: 'rifle_ar', lmg: 'lmg_556', shotgun: 'shotgun_pump', sniper: 'sniper_bolt', bow: 'crossbow', launcher: 'launcher_40' };
export const shapeOf = (id) => (SPECS[id] ? id : STAND_IN[WEAPONS[id].type] ?? 'rifle_ar');
