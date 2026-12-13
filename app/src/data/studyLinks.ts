import { schoolCourses, schoolGrades } from './schoolCourse';

const indexedLessons = schoolGrades.flatMap(grade =>
  schoolCourses[grade].flatMap(theme => theme.lessons.map(lesson => ({ grade, ...lesson }))));
export type LinkedLesson = typeof indexedLessons[number];
const lessonsById = new Map(indexedLessons.map(lesson => [lesson.id, lesson]));
export const linkedLesson = (id?: string) => id ? lessonsById.get(id) : undefined;

const practiceTopics: Record<string, string[]> = {
  'diffusion-7': ['diffusion-7', 'particles-7', 'states-7', 'density-7'],
  'pressure-7': ['surface', 'gas-pressure-7', 'hydrostatics-7', 'atmosphere-7', 'hydraulics'],
  'archimedes-7': ['buoyancy-7', 'floating-7'],
  'lever-7': ['lever', 'pulley', 'efficiency-7', 'work-7'],
  'thermal-8': ['heat-balance-8', 'melting-8', 'evaporation-8', 'humidity-8', 'engine-8', 'transfer-8', 'internal-8', 'matter-8', 'wetting-8'],
  'ohm-8': ['ohm-8-course', 'circuits-8', 'electric-power-8', 'current-8'],
  'magnetic-8': ['magnets-8', 'motors-8', 'induction-8'],
  'optics-8': ['lens-9', 'reflection-9', 'refraction-9'],
  'newton-9': ['newton-9', 'gravity-9', 'circle-9', 'springs-friction-9'],
  'momentum-9': ['momentum-9-course'],
  'pendulum-9': ['osc-9-course', 'sound-9', 'resonance-9'],
  'nuclear-9': ['atom-9', 'decay-9', 'nuclear-9'],
  'ballistics-10': ['projectile-10', 'constant-accel-10', 'vector-10'],
  'mkt-gaslaws-10': ['gas-laws-10', 'molecules-10'],
  'thermodynamics-10': ['first-law-10', 'second-law-10', 'phases-10'],
  'coulomb-10': ['coulomb-10', 'potential-10', 'capacitor-10'],
  'faraday-11': ['faraday-11', 'self-induction-11'],
  'lorentz-11': ['lorentz-11', 'ampere-11'],
  'oscillatory-circuit-11': ['lc-11', 'ac-11', 'harmonic-11', 'em-spectrum-11'],
  'wave-optics-11': ['interference-11', 'polarization-11', 'photons-11', 'wave-particle-11'],
};

const devicesByLesson: Record<string, string[]> = {
  surface: ['g7-8', 'g7-2'], 'gas-pressure-7': ['g7-2'], 'hydrostatics-7': ['g7-6', 'g7-1'],
  hydraulics: ['g7-5'], 'atmosphere-7': ['g7-9'], 'buoyancy-7': ['g7-1', 'g7-10', 'g7-6'],
  'floating-7': ['g7-10', 'g7-6'], 'friction-7': ['g7-4', 'g7-8'], lever: ['g7-3'],
  pulley: ['g7-7'], 'work-7': ['g7-7'], 'weight-7': ['g7-7'],
  'transfer-8': ['g8-5', 'g8-6', 'g8-8'], 'heat-balance-8': ['g8-6'], 'engine-8': ['g8-3'],
  'evaporation-8': ['g8-2', 'g8-3'], 'humidity-8': ['g8-2'], 'electric-power-8': ['g8-9', 'g8-1'],
  'induction-8': ['g8-1'], 'current-8': ['g8-4', 'g8-9'],
  'newton-9': ['g9-4', 'g9-1'], 'gravity-9': ['g9-1'], 'circle-9': ['g9-8', 'g9-9'],
  'equilibrium-9': ['g9-9'], 'momentum-9-course': ['g9-5', 'g9-1'], 'energy-9-course': ['g9-2', 'g9-8'],
  'osc-9-course': ['g9-6'], 'resonance-9': ['g9-3', 'g9-6'], 'sound-9': ['g9-3', 'g9-7', 'g9-6'],
  'emwave-9': ['g9-10'], 'reflection-9': ['g8-7', 'g9-10'], 'refraction-9': ['g8-10'], 'lens-9': ['g8-7'],
  'newton-10': ['g10-4'], 'fluid-10': ['g10-1'], 'collision-10': ['g10-4', 'g10-5'],
  'work-energy-10': ['g10-2', 'g10-10'], 'gas-laws-10': ['g10-8', 'g10-9', 'g10-10'],
  'first-law-10': ['g10-6', 'g10-5', 'g10-10'], 'second-law-10': ['g10-6', 'g10-2', 'g10-5'],
  'phases-10': ['g10-3', 'g10-9'], 'materials-10': ['g10-3'], 'capacitor-10': ['g10-7'],
  'potential-10': ['g10-7'], 'semiconductor-10': ['g11-3'], 'media-10': ['g8-4', 'g11-8'],
  'ampere-11': ['g11-6'], 'lorentz-11': ['g11-8', 'g11-10'], 'faraday-11': ['g11-2', 'g11-6'],
  'self-induction-11': ['g11-2'], 'lc-11': ['g11-2'], 'ac-11': ['g11-2', 'g11-3'],
  'harmonic-11': ['g11-5'], 'em-spectrum-11': ['g11-9', 'g11-5', 'g8-8'],
  'ray-11': ['g8-7', 'g8-10'], 'polarization-11': ['g11-4'], 'photons-11': ['g11-3', 'g11-4'],
  'spectra-11': ['g11-7', 'g11-4', 'g11-5'], 'wave-particle-11': ['g11-8'],
  'relativity-11': ['g11-9'], 'nuclear-11': ['g11-1', 'g11-10'], 'particles-11': ['g11-10', 'g11-1'],
};

const primaryDeviceLessons: Record<number, string[]> = {
  7: ['buoyancy-7', 'gas-pressure-7', 'lever', 'friction-7', 'hydraulics', 'hydrostatics-7', 'weight-7', 'surface', 'atmosphere-7', 'floating-7'],
  8: ['induction-8', 'evaporation-8', 'engine-8', 'current-8', 'transfer-8', 'heat-balance-8', 'reflection-9', 'transfer-8', 'electric-power-8', 'refraction-9'],
  9: ['momentum-9-course', 'energy-9-course', 'sound-9', 'newton-9', 'momentum-9-course', 'osc-9-course', 'sound-9', 'circle-9', 'equilibrium-9', 'emwave-9'],
  10: ['fluid-10', 'work-energy-10', 'phases-10', 'collision-10', 'first-law-10', 'second-law-10', 'capacitor-10', 'gas-laws-10', 'phases-10', 'gas-laws-10'],
  11: ['nuclear-11', 'faraday-11', 'photons-11', 'spectra-11', 'em-spectrum-11', 'ampere-11', 'spectra-11', 'wave-particle-11', 'relativity-11', 'particles-11'],
};

const lessonsIn = (ids: string[]) => ids.flatMap(id => {
  const lesson = linkedLesson(id);
  return lesson ? [lesson] : [];
});
export const linksToDevices = (lessonId: string) => devicesByLesson[lessonId] ?? [];
export const linksFromPractice = (topicId: string) => lessonsIn(practiceTopics[topicId] ?? []);
export const practiceForLesson = (lessonId: string) => Object.entries(practiceTopics).find(([, ids]) => ids.includes(lessonId))?.[0];
export function linksFromDevice(deviceId: string) {
  const [, grade, number] = deviceId.match(/^g(7|8|9|10|11)-(10|[1-9])$/) ?? [];
  if (!grade) return [];
  const primary = primaryDeviceLessons[Number(grade)]?.[Number(number) - 1];
  return lessonsIn([...new Set([primary, ...Object.keys(devicesByLesson).filter(id => devicesByLesson[id].includes(deviceId))])]);
}
