import React from 'react';

interface ExamDiagramProps {
  type: string;
  caption?: string;
}

// SVG Helper for high-contrast, non-overlapping text badges
const Badge: React.FC<{
  x: number;
  y: number;
  text: string;
  color?: string;
  bg?: string;
  borderColor?: string;
  fontSize?: number;
  fontWeight?: string;
  anchor?: 'middle' | 'start' | 'end';
}> = ({
  x,
  y,
  text,
  color = '#38bdf8',
  bg = '#090d16',
  borderColor,
  fontSize = 12,
  fontWeight = 'bold',
  anchor = 'middle',
}) => {
  const paddingX = 8;
  const paddingY = 4;
  const charWidth = fontSize * 0.58;
  const width = text.length * charWidth + paddingX * 2;
  const height = fontSize + paddingY * 2;

  let startX = x - width / 2;
  if (anchor === 'start') startX = x;
  if (anchor === 'end') startX = x - width;

  const startY = y - height / 2;

  return (
    <g className="pointer-events-none select-none">
      <rect
        x={startX}
        y={startY}
        width={width}
        height={height}
        rx={5}
        fill={bg}
        fillOpacity={0.94}
        stroke={borderColor || color}
        strokeWidth={1.2}
      />
      <text
        x={startX + width / 2}
        y={startY + height / 2 + fontSize * 0.32}
        textAnchor="middle"
        fill={color}
        fontSize={fontSize}
        fontWeight={fontWeight}
        fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
      >
        {text}
      </text>
    </g>
  );
};

export const ExamDiagram: React.FC<ExamDiagramProps> = ({ type, caption }) => {
  const renderSvgContent = () => {
    switch (type) {
      case 'radioactive_decay':
        return (
          <svg viewBox="0 0 500 240" role="img" aria-label="Экспоненциальный график радиоактивного распада" className="w-full h-auto max-h-64">
            <path d="M65 25 V198 H446" fill="none" stroke="#94a3b8" />
            <text x="16" y="29" fill="#cbd5e1">N/N₀</text>
            <text x="445" y="223" fill="#cbd5e1">t/T</text>
            {['1', '½', '¼', '⅛'].map((label, i) => {
              const x = 65 + 120 * i;
              const y = 198 - 152 * 2 ** -i;
              return <g key={i}>
                <path d={`M65 ${y} H${x} V198`} fill="none" stroke="#64748b" strokeDasharray="4 4" />
                <text x="45" y={y + 5} fill="#cbd5e1">{label}</text>
                <text x={x} y="220" textAnchor="middle" fill="#cbd5e1">{i}</text>
              </g>;
            })}
            <polyline points={Array.from({ length: 61 }, (_, i) => `${65 + 6 * i},${198 - 152 * 2 ** (-i / 20)}`).join(' ')} fill="none" stroke="#38bdf8" strokeWidth="3" />
          </svg>
        );
      case 'diffraction_grating':
        return (
          <svg viewBox="0 0 500 240" role="img" aria-label="Дифракционная решётка и три максимума на экране" className="w-full h-auto max-h-64">
            <path d="M35 120 H175 M175 120 L390 50 M175 120 H390 M175 120 L390 190" fill="none" stroke="#38bdf8" strokeWidth="2" />
            <path d="M175 42 V198" stroke="#94a3b8" strokeWidth="5" strokeDasharray="9 5" />
            <path d="M390 30 V210" stroke="#94a3b8" strokeWidth="4" />
            {[50, 120, 190].map((y, i) => <g key={y}>
              <circle cx="390" cy={y} r="6" fill="#38bdf8" />
              <text x="407" y={y + 5} fill="#cbd5e1">k = {1 - i}</text>
            </g>)}
            <text x="27" y="106" fill="#cbd5e1">Свет</text>
            <text x="175" y="223" fill="#cbd5e1" textAnchor="middle">Решётка</text>
            <text x="390" y="229" fill="#cbd5e1" textAnchor="middle">Экран</text>
          </svg>
        );
      case 'ballistics':
        return (
          <svg viewBox="0 0 500 250" className="w-full h-auto max-h-64 select-none">
            <defs>
              <pattern id="grid-bal" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#334155" strokeWidth="0.5" strokeDasharray="2 2" />
              </pattern>
              <marker id="arrow-sky" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#38bdf8" />
              </marker>
              <marker id="arrow-red" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#f43f5e" />
              </marker>
              <marker id="arrow-green" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#10b981" />
              </marker>
            </defs>
            <rect width="500" height="250" fill="#090d16" rx="12" />
            <rect width="500" height="250" fill="url(#grid-bal)" rx="12" />

            {/* Coordinate axes */}
            <line x1="40" y1="205" x2="475" y2="205" stroke="#94a3b8" strokeWidth="2" markerEnd="url(#arrow-sky)" />
            <line x1="40" y1="205" x2="40" y2="25" stroke="#94a3b8" strokeWidth="2" markerEnd="url(#arrow-sky)" />
            <Badge x={470} y={222} text="x" color="#94a3b8" borderColor="#475569" />
            <Badge x={22} y={30} text="y" color="#94a3b8" borderColor="#475569" />
            <Badge x={22} y={218} text="O" color="#94a3b8" borderColor="#475569" />

            {/* Gravity vector g */}
            <line x1="390" y1="45" x2="390" y2="95" stroke="#f43f5e" strokeWidth="2.5" markerEnd="url(#arrow-red)" />
            <Badge x={425} y={70} text="g = 10 м/с²" color="#f43f5e" borderColor="#f43f5e" />

            {/* Trajectory Parabola */}
            <path d="M 40 205 Q 240 25 440 205" fill="none" stroke="#38bdf8" strokeWidth="2.5" strokeDasharray="6 4" />

            {/* Initial velocity vector v0 */}
            <line x1="40" y1="205" x2="125" y2="110" stroke="#10b981" strokeWidth="3" markerEnd="url(#arrow-green)" />
            <Badge x={155} y={98} text="v₀" color="#10b981" borderColor="#10b981" fontSize={13} />

            {/* Projections v0x, v0y */}
            <line x1="40" y1="205" x2="125" y2="205" stroke="#10b981" strokeWidth="2" strokeDasharray="3 3" />
            <line x1="40" y1="205" x2="40" y2="110" stroke="#10b981" strokeWidth="2" strokeDasharray="3 3" />
            <line x1="125" y1="205" x2="125" y2="110" stroke="#64748b" strokeWidth="1" strokeDasharray="2 2" />
            <Badge x={82} y={222} text="v₀ₓ = v₀ cos α" color="#10b981" borderColor="#059669" fontSize={11} />
            <Badge x={18} y={150} text="v₀ᵧ" color="#10b981" borderColor="#059669" fontSize={11} />

            {/* Angle alpha arc */}
            <path d="M 80 205 A 40 40 0 0 0 68 174" fill="none" stroke="#f59e0b" strokeWidth="2" />
            <Badge x={85} y={188} text="α" color="#f59e0b" borderColor="#f59e0b" fontSize={12} />

            {/* Apex (H_max) */}
            <circle cx="240" cy="115" r="5" fill="#f59e0b" />
            <line x1="240" y1="115" x2="240" y2="205" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="3 3" />
            <Badge x={190} y={160} text="H_max" color="#f59e0b" borderColor="#f59e0b" />
            <line x1="240" y1="115" x2="305" y2="115" stroke="#10b981" strokeWidth="2.5" markerEnd="url(#arrow-green)" />
            <Badge x={370} y={115} text="v_x = v₀ₓ" color="#10b981" borderColor="#10b981" fontSize={11} />

            {/* Range L */}
            <line x1="40" y1="238" x2="440" y2="238" stroke="#cbd5e1" strokeWidth="1.5" />
            <line x1="40" y1="232" x2="40" y2="244" stroke="#cbd5e1" strokeWidth="1.5" />
            <line x1="440" y1="232" x2="440" y2="244" stroke="#cbd5e1" strokeWidth="1.5" />
            <Badge x={240} y={238} text="L (дальность полета)" color="#cbd5e1" borderColor="#64748b" fontSize={11} />
          </svg>
        );

      case 'archimedes':
        return (
          <svg viewBox="0 0 500 250" className="w-full h-auto max-h-64 select-none">
            <defs>
              <marker id="arrow-f" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#38bdf8" />
              </marker>
              <marker id="arrow-mg" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#f43f5e" />
              </marker>
              <marker id="arrow-t" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#10b981" />
              </marker>
            </defs>
            <rect width="500" height="250" fill="#090d16" rx="12" />

            {/* Beaker with water */}
            <rect x="140" y="75" width="220" height="145" rx="6" fill="#0284c7" fillOpacity="0.15" stroke="#38bdf8" strokeWidth="2" />
            <line x1="135" y1="100" x2="365" y2="100" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="4 2" />
            <Badge x={315} y={92} text="ρ_в = 1000 кг/м³" color="#38bdf8" borderColor="#0284c7" fontSize={11} />

            {/* Submerged body (60x60 square) centered at (250, 155) */}
            <rect x="220" y="125" width="60" height="60" rx="4" fill="#334155" stroke="#94a3b8" strokeWidth="2" />
            <text x="250" y="159" textAnchor="middle" fill="#f8fafc" fontSize="13" fontWeight="bold" fontFamily="monospace">m, V</text>

            {/* Dynamometer body & string */}
            <line x1="250" y1="15" x2="250" y2="125" stroke="#f59e0b" strokeWidth="2" />
            <rect x="238" y="15" width="24" height="45" rx="3" fill="#1e293b" stroke="#f59e0b" strokeWidth="1.5" />
            <line x1="243" y1="30" x2="257" y2="30" stroke="#ef4444" strokeWidth="2" />
            <Badge x={305} y={35} text="Динамометр P₁ / P₂" color="#f59e0b" borderColor="#d97706" fontSize={11} />

            {/* Force vectors with distinct non-overlapping horizontal positions */}
            {/* 1. Archimedes Force F_A (applied on left side of top face x=232) */}
            <line x1="232" y1="125" x2="232" y2="55" stroke="#38bdf8" strokeWidth="2.5" markerEnd="url(#arrow-f)" />
            <Badge x={115} y={65} text="F_A = ρ_в · g · V" color="#38bdf8" borderColor="#0284c7" fontSize={12} />

            {/* 2. Tension Force T (applied on right side of top face x=268) */}
            <line x1="268" y1="125" x2="268" y2="55" stroke="#10b981" strokeWidth="2.5" markerEnd="url(#arrow-t)" />
            <Badge x={335} y={65} text="T = P₂ (натяжение)" color="#10b981" borderColor="#059669" fontSize={12} />

            {/* 3. Gravity Force F_тяж (applied downwards from center x=250) */}
            <line x1="250" y1="185" x2="250" y2="230" stroke="#f43f5e" strokeWidth="2.5" markerEnd="url(#arrow-mg)" />
            <Badge x={335} y={225} text="F_тяж = m · g" color="#f43f5e" borderColor="#e11d48" fontSize={12} />

            {/* Axis Oy */}
            <line x1="60" y1="215" x2="60" y2="45" stroke="#94a3b8" strokeWidth="1.5" markerEnd="url(#arrow-f)" />
            <Badge x={60} y={30} text="Oy" color="#94a3b8" borderColor="#475569" fontSize={12} />
          </svg>
        );

      case 'lever':
        return (
          <svg viewBox="0 0 500 250" className="w-full h-auto max-h-64 select-none">
            <defs>
              <marker id="arrow-lev" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#f43f5e" />
              </marker>
              <marker id="arrow-lev2" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#10b981" />
              </marker>
              <marker id="arrow-n" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#38bdf8" />
              </marker>
            </defs>
            <rect width="500" height="250" fill="#090d16" rx="12" />

            {/* Fulcrum prism O */}
            <polygon points="180,140 160,180 200,180" fill="#334155" stroke="#94a3b8" strokeWidth="2" />
            <circle cx="180" cy="140" r="4" fill="#f59e0b" />
            <Badge x={180} y={125} text="O" color="#f59e0b" borderColor="#f59e0b" fontSize={13} />

            {/* Support reaction N of fulcrum */}
            <line x1="180" y1="135" x2="180" y2="70" stroke="#38bdf8" strokeWidth="2.5" markerEnd="url(#arrow-n)" />
            <Badge x={180} y={55} text="N (реакция опоры)" color="#38bdf8" borderColor="#0284c7" fontSize={11} />

            {/* Lever beam */}
            <rect x="60" y="135" width="370" height="10" rx="3" fill="#cbd5e1" stroke="#475569" strokeWidth="1" />

            {/* Left arm l1 */}
            <line x1="60" y1="100" x2="180" y2="100" stroke="#38bdf8" strokeWidth="1.5" />
            <line x1="60" y1="95" x2="60" y2="105" stroke="#38bdf8" strokeWidth="1.5" />
            <line x1="180" y1="95" x2="180" y2="105" stroke="#38bdf8" strokeWidth="1.5" />
            <Badge x={120} y={95} text="l₁ = 0.2 м" color="#38bdf8" borderColor="#0284c7" fontSize={12} />

            {/* Right arm l2 */}
            <line x1="180" y1="100" x2="430" y2="100" stroke="#38bdf8" strokeWidth="1.5" />
            <line x1="430" y1="95" x2="430" y2="105" stroke="#38bdf8" strokeWidth="1.5" />
            <Badge x={305} y={95} text="l₂ = 0.8 м" color="#38bdf8" borderColor="#0284c7" fontSize={12} />

            {/* Left load m1 */}
            <rect x="50" y="155" width="40" height="28" rx="3" fill="#f43f5e" fillOpacity="0.8" stroke="#f43f5e" strokeWidth="1.5" />
            <text x="70" y="173" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="bold">m₁</text>
            <line x1="70" y1="145" x2="70" y2="155" stroke="#94a3b8" strokeWidth="1.5" />
            <line x1="70" y1="183" x2="70" y2="220" stroke="#f43f5e" strokeWidth="2.5" markerEnd="url(#arrow-lev)" />
            <Badge x={70} y={235} text="F₁ = m₁·g" color="#f43f5e" borderColor="#e11d48" fontSize={12} />

            {/* Right pulling force F2 */}
            <line x1="430" y1="145" x2="430" y2="220" stroke="#10b981" strokeWidth="2.5" markerEnd="url(#arrow-lev2)" />
            <Badge x={430} y={235} text="F₂ (удерживающая сила)" color="#10b981" borderColor="#059669" fontSize={12} />

            {/* Rule of moments badge */}
            <Badge x={250} y={190} text="M₁ = M₂ ⟹ F₁·l₁ = F₂·l₂" color="#38bdf8" borderColor="#0284c7" fontSize={12} />
          </svg>
        );

      case 'ohm_circuit':
        return (
          <svg viewBox="0 0 500 250" className="w-full h-auto max-h-64 select-none">
            <defs>
              <marker id="arrow-f" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#38bdf8" />
              </marker>
            </defs>
            <rect width="500" height="250" fill="#090d16" rx="12" />

            {/* Main loop rectangle */}
            <path d="M 80 65 L 420 65 L 420 185 L 80 185 Z" fill="none" stroke="#64748b" strokeWidth="2" />

            {/* Power source EMF (top) */}
            <rect x="220" y="55" width="60" height="20" fill="#090d16" />
            <line x1="235" y1="56" x2="235" y2="74" stroke="#f43f5e" strokeWidth="3" />
            <line x1="245" y1="48" x2="245" y2="82" stroke="#38bdf8" strokeWidth="2" />
            <Badge x={240} y={32} text="ℰ, r (ИП)" color="#38bdf8" borderColor="#0284c7" fontSize={12} />
            <text x={253} y={48} fill="#38bdf8" fontSize={12} fontWeight="bold">+</text>
            <text x={228} y={48} fill="#f43f5e" fontSize={12} fontWeight="bold">-</text>

            {/* Key K (top right) */}
            <rect x="340" y="55" width="30" height="20" fill="#090d16" />
            <line x1="340" y1="65" x2="365" y2="52" stroke="#f59e0b" strokeWidth="2" />
            <circle cx="340" cy="65" r="3" fill="#f59e0b" />
            <circle cx="370" cy="65" r="3" fill="#f59e0b" />
            <Badge x={355} y={35} text="Ключ K" color="#f59e0b" borderColor="#d97706" fontSize={11} />

            {/* Ammeter A (left side) */}
            <circle cx="80" cy="125" r="17" fill="#090d16" stroke="#38bdf8" strokeWidth="2" />
            <text x="80" y="130" textAnchor="middle" fill="#38bdf8" fontSize="14" fontWeight="bold" fontFamily="monospace">A</text>
            <Badge x={40} y={125} text="I" color="#38bdf8" borderColor="#0284c7" fontSize={12} />

            {/* Parallel Resistors R1 & R2 (bottom) */}
            <path d="M 200 185 L 200 150 L 300 150 L 300 185" fill="none" stroke="#64748b" strokeWidth="2" />
            <path d="M 200 185 L 200 220 L 300 220 L 300 185" fill="none" stroke="#64748b" strokeWidth="2" />
            <rect x="230" y="141" width="40" height="18" fill="#1e293b" stroke="#10b981" strokeWidth="1.5" />
            <text x="250" y="154" textAnchor="middle" fill="#10b981" fontSize="11" fontWeight="bold">R₁</text>
            <rect x="230" y="211" width="40" height="18" fill="#1e293b" stroke="#10b981" strokeWidth="1.5" />
            <text x="250" y="224" textAnchor="middle" fill="#10b981" fontSize="11" fontWeight="bold">R₂</text>

            {/* Voltmeter V over parallel block */}
            <path d="M 170 185 L 170 115 L 330 115 L 330 185" fill="none" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="3 3" />
            <circle cx="250" cy="115" r="16" fill="#090d16" stroke="#f59e0b" strokeWidth="2" />
            <text x="250" y="120" textAnchor="middle" fill="#f59e0b" fontSize="14" fontWeight="bold" fontFamily="monospace">V</text>

            {/* Current direction arrow */}
            <line x1="120" y1="65" x2="165" y2="65" stroke="#38bdf8" strokeWidth="2.5" markerEnd="url(#arrow-f)" />
            <Badge x={140} y={48} text="Ток I" color="#38bdf8" borderColor="#0284c7" fontSize={11} />
          </svg>
        );

      case 'optics_lens':
        return (
          <svg viewBox="0 0 500 250" className="w-full h-auto max-h-64 select-none">
            <defs>
              <marker id="arrow-opt" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#38bdf8" />
              </marker>
              <marker id="arrow-ray" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 8 5 L 0 9 z" fill="#f59e0b" />
              </marker>
            </defs>
            <rect width="500" height="250" fill="#090d16" rx="12" />

            {/* Principal optical axis */}
            <line x1="20" y1="125" x2="480" y2="125" stroke="#64748b" strokeWidth="1.5" />
            <Badge x={470} y={142} text="Г.О.О." color="#64748b" borderColor="#475569" fontSize={11} />

            {/* Converging lens */}
            <line x1="250" y1="20" x2="250" y2="230" stroke="#38bdf8" strokeWidth="2.5" />
            <polygon points="250,15 243,28 257,28" fill="#38bdf8" />
            <polygon points="250,235 243,222 257,222" fill="#38bdf8" />
            <Badge x={250} y={30} text="Собирающая линза" color="#38bdf8" borderColor="#0284c7" fontSize={11} />

            {/* Left F & 2F */}
            <circle cx="170" cy="125" r="3.5" fill="#38bdf8" />
            <Badge x={170} y={142} text="F" color="#38bdf8" borderColor="#0284c7" fontSize={11} />
            <circle cx="90" cy="125" r="3.5" fill="#38bdf8" />
            <Badge x={90} y={142} text="2F" color="#38bdf8" borderColor="#0284c7" fontSize={11} />

            {/* Right F & 2F */}
            <circle cx="330" cy="125" r="3.5" fill="#38bdf8" />
            <Badge x={330} y={142} text="F" color="#38bdf8" borderColor="#0284c7" fontSize={11} />
            <circle cx="410" cy="125" r="3.5" fill="#38bdf8" />
            <Badge x={410} y={142} text="2F" color="#38bdf8" borderColor="#0284c7" fontSize={11} />

            {/* Object AB (between F and 2F at x=130) */}
            <line x1="130" y1="125" x2="130" y2="65" stroke="#10b981" strokeWidth="3" markerEnd="url(#arrow-opt)" />
            <Badge x={130} y={50} text="A" color="#10b981" borderColor="#059669" fontSize={12} />
            <Badge x={130} y={142} text="B" color="#10b981" borderColor="#059669" fontSize={11} />

            {/* Ray 1: Parallel to axis then through right F */}
            <line x1="130" y1="65" x2="250" y2="65" stroke="#f59e0b" strokeWidth="1.8" markerEnd="url(#arrow-ray)" />
            <line x1="250" y1="65" x2="410" y2="185" stroke="#f59e0b" strokeWidth="1.8" />

            {/* Ray 2: Through optical center O (250, 125) without refraction */}
            <line x1="130" y1="65" x2="410" y2="185" stroke="#f59e0b" strokeWidth="1.8" strokeDasharray="5 3" />

            {/* Inverted real image A'B' at x=410, y=185 */}
            <line x1="410" y1="125" x2="410" y2="185" stroke="#f43f5e" strokeWidth="3" markerEnd="url(#arrow-opt)" />
            <Badge x={410} y={202} text="A'" color="#f43f5e" borderColor="#e11d48" fontSize={12} />
            <Badge x={410} y={108} text="B'" color="#f43f5e" borderColor="#e11d48" fontSize={11} />
            <Badge x={250} y={225} text="Изображение: действительное, перевернутое, увеличенное" color="#f43f5e" borderColor="#e11d48" fontSize={11} />
          </svg>
        );

      case 'newton_inclined':
        return (
          <svg viewBox="0 0 500 260" className="w-full h-auto max-h-64 select-none">
            <defs>
              <marker id="arrow-n" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#38bdf8" />
              </marker>
              <marker id="arrow-mg2" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#f43f5e" />
              </marker>
              <marker id="arrow-fr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#f59e0b" />
              </marker>
              <marker id="arrow-acc" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#10b981" />
              </marker>
            </defs>
            <rect width="500" height="260" fill="#090d16" rx="12" />

            {/* Wedge / Inclined Plane (angle ~23 deg) */}
            <polygon points="40,210 420,210 420,50" fill="#1e293b" stroke="#475569" strokeWidth="2" />
            {/* Angle alpha arc */}
            <path d="M 120 210 A 70 70 0 0 1 110 185" fill="none" stroke="#f59e0b" strokeWidth="2" />
            <Badge x={125} y={198} text="α" color="#f59e0b" borderColor="#f59e0b" fontSize={13} />

            {/* Block on incline (at center 220, 134) */}
            <g transform="translate(220, 134) rotate(-23)">
              <rect x="-30" y="-20" width="60" height="40" rx="4" fill="#334155" stroke="#94a3b8" strokeWidth="2" />
              <text x="0" y="5" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="bold">m</text>

              {/* 1. Support reaction N (perpendicular up from top surface) */}
              <line x1="0" y1="-20" x2="0" y2="-90" stroke="#38bdf8" strokeWidth="2.5" markerEnd="url(#arrow-n)" />
              <g transform="rotate(23, 20, -85)">
                <Badge x={20} y={-85} text="N (реакция опоры)" color="#38bdf8" borderColor="#0284c7" fontSize={12} />
              </g>

              {/* 2. Friction force F_tr (up incline from back center) */}
              <line x1="-30" y1="0" x2="-105" y2="0" stroke="#f59e0b" strokeWidth="2.5" markerEnd="url(#arrow-fr)" />
              <g transform="rotate(23, -85, -22)">
                <Badge x={-85} y={-22} text="F_тр (трение)" color="#f59e0b" borderColor="#d97706" fontSize={12} />
              </g>

              {/* 3. Acceleration vector a (down incline) */}
              <line x1="35" y1="-30" x2="105" y2="-30" stroke="#10b981" strokeWidth="2.5" markerEnd="url(#arrow-acc)" />
              <g transform="rotate(23, 115, -30)">
                <Badge x={115} y={-30} text="a (ускорение)" color="#10b981" borderColor="#059669" fontSize={12} />
              </g>

              {/* Projections Ox, Oy dashed lines */}
              <line x1="0" y1="0" x2="110" y2="0" stroke="#64748b" strokeWidth="1.5" strokeDasharray="3 3" />
              <line x1="0" y1="0" x2="0" y2="-105" stroke="#64748b" strokeWidth="1.5" strokeDasharray="3 3" />
              <text x="115" y="4" fill="#64748b" fontSize="11" fontFamily="monospace">x</text>
              <text x="5" y="-100" fill="#64748b" fontSize="11" fontFamily="monospace">y</text>
            </g>

            {/* 4. Gravity vector F_тяж (strictly vertical down from block center 220, 134) */}
            <line x1="220" y1="134" x2="220" y2="230" stroke="#f43f5e" strokeWidth="2.5" markerEnd="url(#arrow-mg2)" />
            <Badge x={280} y={225} text="F_тяж = m · g" color="#f43f5e" borderColor="#e11d48" fontSize={12} />

            {/* Equations badge top right */}
            <Badge x={370} y={30} text="Ox: m·g·sin α - F_тр = m·a" color="#38bdf8" borderColor="#0284c7" fontSize={11} />
            <Badge x={370} y={52} text="Oy: N - m·g·cos α = 0" color="#38bdf8" borderColor="#0284c7" fontSize={11} />
          </svg>
        );

      case 'pendulum_energy':
        return (
          <svg viewBox="0 0 500 250" className="w-full h-auto max-h-64 select-none">
            <defs>
              <marker id="arrow-red" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#f43f5e" />
              </marker>
              <marker id="arrow-green" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#10b981" />
              </marker>
              <marker id="arrow-sky" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#38bdf8" />
              </marker>
            </defs>
            <rect width="500" height="250" fill="#090d16" rx="12" />

            {/* Ceiling support */}
            <line x1="180" y1="30" x2="320" y2="30" stroke="#64748b" strokeWidth="3" />
            <polygon points="250,30 245,35 255,35" fill="#f59e0b" />

            {/* Vertical equilibrium line */}
            <line x1="250" y1="30" x2="250" y2="190" stroke="#475569" strokeWidth="1.5" strokeDasharray="3 3" />
            <circle cx="250" cy="190" r="14" fill="#38bdf8" stroke="#0284c7" strokeWidth="2" />
            <text x="250" y="194" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="bold">m</text>

            {/* Bottom velocity vector v_max */}
            <line x1="250" y1="190" x2="315" y2="190" stroke="#38bdf8" strokeWidth="2.5" markerEnd="url(#arrow-sky)" />
            <Badge x={345} y={190} text="v_max" color="#38bdf8" borderColor="#0284c7" fontSize={12} />
            <Badge x={250} y={225} text="E_p = 0, E_k = m·v²/2" color="#38bdf8" borderColor="#0284c7" fontSize={11} />

            {/* Deflected string at angle alpha */}
            <line x1="250" y1="30" x2="130" y2="150" stroke="#f59e0b" strokeWidth="2" />
            <circle cx="130" cy="150" r="14" fill="#f59e0b" stroke="#d97706" strokeWidth="2" />
            <text x="130" y="154" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="bold">m</text>
            <Badge x={70} y={140} text="E_p = mgh, v = 0" color="#f59e0b" borderColor="#d97706" fontSize={11} />

            {/* Force vectors on deflected bob */}
            {/* Gravity mg */}
            <line x1="130" y1="150" x2="130" y2="210" stroke="#f43f5e" strokeWidth="2.5" markerEnd="url(#arrow-red)" />
            <Badge x={130} y={225} text="F_тяж = m·g" color="#f43f5e" borderColor="#e11d48" fontSize={11} />

            {/* Tension T */}
            <line x1="130" y1="150" x2="190" y2="90" stroke="#10b981" strokeWidth="2.5" markerEnd="url(#arrow-green)" />
            <Badge x={205} y={80} text="T (натяжение)" color="#10b981" borderColor="#059669" fontSize={11} />

            {/* Angle alpha arc */}
            <path d="M 250 75 A 45 45 0 0 0 218 64" fill="none" stroke="#f59e0b" strokeWidth="1.5" />
            <Badge x={225} y={85} text="α" color="#f59e0b" borderColor="#f59e0b" fontSize={12} />

            {/* Height h diff */}
            <line x1="130" y1="150" x2="250" y2="150" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="2 2" />
            <line x1="270" y1="150" x2="270" y2="190" stroke="#10b981" strokeWidth="2" />
            <line x1="265" y1="150" x2="275" y2="150" stroke="#10b981" strokeWidth="1.5" />
            <line x1="265" y1="190" x2="275" y2="190" stroke="#10b981" strokeWidth="1.5" />
            <Badge x={350} y={170} text="h = l(1 - cos α)" color="#10b981" borderColor="#059669" fontSize={11} />

            {/* Arc trajectory */}
            <path d="M 130 150 Q 180 190 250 190" fill="none" stroke="#64748b" strokeWidth="1" strokeDasharray="3 3" />
          </svg>
        );

      case 'coulomb_threads':
        return (
          <svg viewBox="0 0 500 250" className="w-full h-auto max-h-64 select-none">
            <defs>
              <marker id="arrow-red" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#f43f5e" />
              </marker>
              <marker id="arrow-pur" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#a855f7" />
              </marker>
              <marker id="arrow-green" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#10b981" />
              </marker>
            </defs>
            <rect width="500" height="250" fill="#090d16" rx="12" />

            {/* Ceiling */}
            <line x1="180" y1="25" x2="320" y2="25" stroke="#64748b" strokeWidth="3" />
            <circle cx="250" cy="25" r="3" fill="#f59e0b" />

            {/* Vertical symmetry line */}
            <line x1="250" y1="25" x2="250" y2="185" stroke="#475569" strokeWidth="1" strokeDasharray="3 3" />

            {/* Two strings */}
            <line x1="250" y1="25" x2="160" y2="145" stroke="#cbd5e1" strokeWidth="1.5" />
            <line x1="250" y1="25" x2="340" y2="145" stroke="#cbd5e1" strokeWidth="1.5" />

            {/* Balls q1, q2 */}
            <circle cx="160" cy="145" r="13" fill="#38bdf8" stroke="#0284c7" strokeWidth="2" />
            <text x="160" y="149" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="bold">+q</text>

            <circle cx="340" cy="145" r="13" fill="#38bdf8" stroke="#0284c7" strokeWidth="2" />
            <text x="340" y="149" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="bold">+q</text>

            {/* Non-overlapping force vectors on left ball */}
            {/* 1. Repulsion F_кул (pointing LEFT) */}
            <line x1="160" y1="145" x2="80" y2="145" stroke="#f43f5e" strokeWidth="2.5" markerEnd="url(#arrow-red)" />
            <Badge x={42} y={145} text="F_кул" color="#f43f5e" borderColor="#e11d48" fontSize={12} />

            {/* 2. Gravity mg (pointing DOWN) */}
            <line x1="160" y1="145" x2="160" y2="210" stroke="#a855f7" strokeWidth="2.5" markerEnd="url(#arrow-pur)" />
            <Badge x={160} y={225} text="m·g" color="#a855f7" borderColor="#9333ea" fontSize={12} />

            {/* 3. Tension T (pointing UP-RIGHT along thread) */}
            <line x1="160" y1="145" x2="205" y2="85" stroke="#10b981" strokeWidth="2.5" markerEnd="url(#arrow-green)" />
            <Badge x={220} y={75} text="T" color="#10b981" borderColor="#059669" fontSize={12} />

            {/* Repulsion force on right ball */}
            <line x1="340" y1="145" x2="420" y2="145" stroke="#f43f5e" strokeWidth="2.5" markerEnd="url(#arrow-red)" />
            <Badge x={455} y={145} text="F_кул" color="#f43f5e" borderColor="#e11d48" fontSize={12} />

            {/* Distance r (shifted low to y=235 so it never touches mg) */}
            <line x1="160" y1="235" x2="340" y2="235" stroke="#f59e0b" strokeWidth="1.5" />
            <line x1="160" y1="230" x2="160" y2="240" stroke="#f59e0b" strokeWidth="1.5" />
            <line x1="340" y1="230" x2="340" y2="240" stroke="#f59e0b" strokeWidth="1.5" />
            <Badge x={250} y={235} text="r (расстояние)" color="#f59e0b" borderColor="#d97706" fontSize={11} />

            {/* Angle alpha */}
            <path d="M 250 65 A 40 40 0 0 0 232 58" fill="none" stroke="#f59e0b" strokeWidth="1.5" />
            <Badge x={238} y={72} text="α" color="#f59e0b" borderColor="#f59e0b" fontSize={11} />
          </svg>
        );

      case 'faraday_rod':
        return (
          <svg viewBox="0 0 500 250" className="w-full h-auto max-h-64 select-none">
            <defs>
              <marker id="arrow-green" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#10b981" />
              </marker>
              <marker id="arrow-amber" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#f59e0b" />
              </marker>
              <marker id="arrow-red" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#f43f5e" />
              </marker>
            </defs>
            <rect width="500" height="250" fill="#090d16" rx="12" />

            {/* Conducting rails */}
            <line x1="80" y1="70" x2="430" y2="70" stroke="#cbd5e1" strokeWidth="4" />
            <line x1="80" y1="170" x2="430" y2="170" stroke="#cbd5e1" strokeWidth="4" />

            {/* Resistor R closing circuit on left */}
            <line x1="80" y1="70" x2="80" y2="170" stroke="#cbd5e1" strokeWidth="4" />
            <rect x="70" y="105" width="20" height="30" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
            <Badge x={45} y={120} text="R" color="#38bdf8" borderColor="#0284c7" fontSize={13} />

            {/* Magnetic field B (into screen ⊗) */}
            {[140, 200, 260, 320, 380].map((x) =>
              [95, 145].map((y) => (
                <g key={`${x}-${y}`} transform={`translate(${x}, ${y})`}>
                  <circle cx="0" cy="0" r="7" fill="none" stroke="#475569" strokeWidth="1.5" />
                  <line x1="-4" y1="-4" x2="4" y2="4" stroke="#475569" strokeWidth="1.5" />
                  <line x1="-4" y1="4" x2="4" y2="-4" stroke="#475569" strokeWidth="1.5" />
                </g>
              ))
            )}
            <Badge x={170} y={40} text="Магнитное поле B (вглубь ⊗)" color="#94a3b8" borderColor="#475569" fontSize={11} />

            {/* Moving rod at x=275 */}
            <rect x="270" y="55" width="12" height="130" rx="3" fill="#f59e0b" stroke="#d97706" strokeWidth="2" />
            <Badge x={276} y={35} text="Стержень l" color="#f59e0b" borderColor="#d97706" fontSize={11} />

            {/* Velocity vector v (pointing RIGHT) */}
            <line x1="282" y1="120" x2="365" y2="120" stroke="#10b981" strokeWidth="3" markerEnd="url(#arrow-green)" />
            <Badge x={395} y={120} text="v" color="#10b981" borderColor="#059669" fontSize={13} />

            {/* Ampere resistance force F_Ампер (pointing LEFT by Lenz law) */}
            <line x1="270" y1="120" x2="195" y2="120" stroke="#f59e0b" strokeWidth="2.5" markerEnd="url(#arrow-amber)" />
            <Badge x={155} y={120} text="F_Ампер" color="#f59e0b" borderColor="#d97706" fontSize={12} />

            {/* Induced current I_i (pointing UP along rod) */}
            <line x1="276" y1="155" x2="276" y2="85" stroke="#f43f5e" strokeWidth="2.5" markerEnd="url(#arrow-red)" />
            <Badge x={276} y={65} text="I_i" color="#f43f5e" borderColor="#e11d48" fontSize={12} />

            {/* Formula badge */}
            <Badge x={250} y={220} text="ℰ_i = B · v · l ,   I_i = ℰ_i / R" color="#38bdf8" borderColor="#0284c7" fontSize={12} />
          </svg>
        );

      case 'gaslaws_piston':
        return (
          <svg viewBox="0 0 500 250" className="w-full h-auto max-h-64 select-none">
            <defs>
              <marker id="arrow-sky" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#38bdf8" />
              </marker>
              <marker id="arrow-amber" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#f59e0b" />
              </marker>
              <marker id="arrow-red" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#f43f5e" />
              </marker>
            </defs>
            <rect width="500" height="250" fill="#090d16" rx="12" />

            {/* Cylinder vessel */}
            <rect x="170" y="60" width="160" height="145" rx="4" fill="#1e293b" fillOpacity="0.5" stroke="#64748b" strokeWidth="2" />
            {/* Gas inside */}
            <rect x="172" y="112" width="156" height="91" fill="#0284c7" fillOpacity="0.12" />
            <Badge x={250} y={155} text="Газ под поршнем (p, V, T)" color="#38bdf8" borderColor="#0284c7" fontSize={11} />

            {/* Piston */}
            <rect x="165" y="102" width="170" height="16" rx="3" fill="#475569" stroke="#94a3b8" strokeWidth="2" />
            <rect x="242" y="45" width="16" height="60" fill="#64748b" stroke="#94a3b8" strokeWidth="1" />

            {/* Forces on piston */}
            {/* 1. Gas pressure force F_газ = p * S (pointing UP from top x=250) */}
            <line x1="250" y1="102" x2="250" y2="40" stroke="#38bdf8" strokeWidth="2.5" markerEnd="url(#arrow-sky)" />
            <Badge x={250} y={25} text="F_газ = p · S" color="#38bdf8" borderColor="#0284c7" fontSize={12} />

            {/* 2. Atmospheric pressure force F_атм = p0 * S (pointing DOWN from left side x=205) */}
            <line x1="205" y1="118" x2="205" y2="180" stroke="#f59e0b" strokeWidth="2.5" markerEnd="url(#arrow-amber)" />
            <Badge x={145} y={180} text="F_атм = p₀ · S" color="#f59e0b" borderColor="#d97706" fontSize={12} />

            {/* 3. Gravity of piston F_тяж = M * g (pointing DOWN from right side x=295) */}
            <line x1="295" y1="118" x2="295" y2="180" stroke="#f43f5e" strokeWidth="2.5" markerEnd="url(#arrow-red)" />
            <Badge x={355} y={180} text="F_тяж = M · g" color="#f43f5e" borderColor="#e11d48" fontSize={12} />

            {/* Formula balance badge */}
            <Badge x={250} y={225} text="Баланс сил: p · S = p₀ · S + M · g" color="#38bdf8" borderColor="#0284c7" fontSize={12} />
          </svg>
        );

      default:
        // Generic physics coordinate diagram
        return (
          <svg viewBox="0 0 500 250" className="w-full h-auto max-h-64 select-none">
            <rect width="500" height="250" fill="#090d16" rx="12" />
            <line x1="40" y1="190" x2="460" y2="190" stroke="#64748b" strokeWidth="2" />
            <line x1="40" y1="190" x2="40" y2="40" stroke="#64748b" strokeWidth="2" />
            <circle cx="250" cy="115" r="42" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
            <text x="250" y="120" textAnchor="middle" fill="#38bdf8" fontSize="15" fontWeight="bold">ФИПИ</text>
            <Badge x={250} y={220} text="Расчетная схема к задаче" color="#cbd5e1" borderColor="#475569" fontSize={12} />
          </svg>
        );
    }
  };

  return (
    <div className="rounded-2xl overflow-hidden border border-slate-800 bg-slate-950/80 shadow-inner my-3">
      {renderSvgContent()}
      {caption && (
        <div className="px-4 py-2.5 bg-slate-900/90 border-t border-slate-800/80 text-center text-xs text-slate-300 font-medium tracking-wide">
          {caption}
        </div>
      )}
    </div>
  );
};
