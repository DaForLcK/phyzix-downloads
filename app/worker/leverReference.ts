import { calculateLever } from '../src/utils/leverPhysics';
const format = (n: number) => n.toLocaleString('ru-RU', { maximumFractionDigits: 4 });
const number = '(\\d+(?:[.,]\\d+)?)';
const side = (query: string, name: string) => {
  const pattern = new RegExp(`${name}\\s+${number}\\s*кг\\s+на\\s+плече\\s+${number}\\s*(см|м)(?=$|[^\\p{L}])`, 'iu');
  const match = query.match(pattern);
  if (!match) return null;
  const mass = Number(match[1].replace(',', '.'));
  const armCm = Number(match[2].replace(',', '.')) * (match[3].toLowerCase() === 'м' ? 100 : 1);
  if (!Number.isFinite(mass) || !Number.isFinite(armCm) || mass <= 0 || armCm <= 0) return null;
  return { mass, armCm };
};
export function explainLever(query: string): string {
  const intro = '**Правило рычага:** равновесие наступает, когда **F₁ · l₁ = F₂ · l₂**. Здесь F — сила в ньютонах (Н), l — плечо в метрах (м), M = F · l — момент силы в Н·м. В нашей модели g = 10 Н/кг, поэтому **F = m · g**.';
  const left = side(query, 'слева');
  const right = side(query, 'справа');
  if (!left || !right) return intro + '\n\nЧем больше произведение силы на плечо, тем сильнее груз поворачивает рычаг. Сторона с большим моментом опускается. Для одинакового момента на более длинном плече нужна меньшая сила.\n\nДля расчёта укажите обе массы и оба плеча, например: «слева 4 кг на плече 50 см, справа 6,5 кг на плече 100 см». Также можно нажать «Разобрать опыт с помощником» в лаборатории.';
  const result = calculateLever(left.mass, left.armCm, right.mass, right.armCm);
  const comparison = result.balanced
    ? `**M₁ = M₂ = ${format(result.leftMoment)} Н·м**, поэтому рычаг находится в равновесии: моменты взаимно компенсируются.`
    : `**${format(result.leftMoment)} ${result.direction === 'left' ? '>' : '<'} ${format(result.rightMoment)} Н·м**. ${result.direction === 'left' ? 'Левый' : 'Правый'} груз создаёт больший вращающий момент, поэтому **${result.direction === 'left' ? 'левая' : 'правая'} сторона опускается**.`;
  return intro + `\n\n**Дано:** слева m₁ = ${format(left.mass)} кг, l₁ = ${format(left.armCm)} см = ${format(left.armCm / 100)} м; справа m₂ = ${format(right.mass)} кг, l₂ = ${format(right.armCm)} см = ${format(right.armCm / 100)} м.\n\n**Расчёт:**\nСлева F₁ = ${format(left.mass)} × 10 = ${format(result.leftForce)} Н; **M₁ = ${format(result.leftForce)} × ${format(left.armCm / 100)} = ${format(result.leftMoment)} Н·м**.\nСправа F₂ = ${format(right.mass)} × 10 = ${format(result.rightForce)} Н; **M₂ = ${format(result.rightForce)} × ${format(right.armCm / 100)} = ${format(result.rightMoment)} Н·м**.\n\n**Почему так:** ${comparison}\n\n**Как уравновесить:** при этих плечах масса справа должна быть **m₂ = m₁ · l₁ / l₂ = ${format(result.requiredRightMass)} кг**. Измените правый груз в модели и сравните моменты.\n\nРасчёт относится к идеальному невесомому горизонтальному рычагу без трения.`;
}
