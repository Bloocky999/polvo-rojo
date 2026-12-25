// Horas del día: sol, cielo y luz de rebote. Las usan el arranque de la partida y Zeus, que puede cambiarla en marcha.
const n3 = (v) => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
export const ENV = {
  dawn: { n: 'Amanecer', label: '06:40', sun: n3([0.86, -0.25, 0.3]), sunC: [2.3, 1.7, 1.25], sky: [0.27, 0.34, 0.5], bounce: [0.36, 0.29, 0.24], cloud: 0.6, expo: 1.08, fog: 0.46, night: false },
  noon: { n: 'Mediodía', label: '12:30', sun: n3([0.22, 0.42, 0.88]), sunC: [2.6, 2.46, 2.18], sky: [0.33, 0.42, 0.57], bounce: [0.4, 0.36, 0.3], cloud: 0.4, expo: 0.66, fog: 0.5, night: false },
  dusk: { n: 'Tarde', label: '17:40', sun: n3([-0.834, 0.291, 0.469]), sunC: [2.55, 2.12, 1.68], sky: [0.29, 0.37, 0.52], bounce: [0.42, 0.33, 0.24], cloud: 0.55, expo: 1.0, fog: 0.46, night: false },
  night: { n: 'Noche', label: '02:10', sun: n3([0.41, 0.49, 0.766]), sunC: [0.044, 0.054, 0.081], sky: [0.0165, 0.0215, 0.0345], bounce: [0.0045, 0.0045, 0.0055], cloud: 0.35, expo: 1.55, fog: 0.22, night: true },
};
