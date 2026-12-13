export function hydraulicMotion(inputArea: number, outputArea: number, canLift: boolean, time: number) {
  const phase = (1 - Math.cos(time * 2)) / 2;
  const input = canLift ? phase : 0;
  return { input, output: input * inputArea / outputArea };
}
