/** Ideal massless lever; moments are calculated for the horizontal position. */
export function calculateLever(leftMass: number, leftArmCm: number, rightMass: number, rightArmCm: number) {
  const gravity = 10; // School approximation, N/kg.
  const leftForce = leftMass * gravity;
  const rightForce = rightMass * gravity;
  const leftMoment = leftForce * leftArmCm / 100;
  const rightMoment = rightForce * rightArmCm / 100;
  const difference = leftMoment - rightMoment;
  const balanced = Math.abs(difference) < 1e-8;
  const direction = balanced ? 'balanced' : difference > 0 ? 'left' : 'right';
  const tiltDeg = balanced ? 0 : -24 * difference / (leftMoment + rightMoment);
  return { leftForce, rightForce, leftMoment, rightMoment, balanced, direction, tiltDeg, requiredRightMass: leftMass * leftArmCm / rightArmCm };
}
