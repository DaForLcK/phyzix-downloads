import type { EngineeringAnswer } from '../data/engineeringAnswers';
interface Unit { dimension:string; factor:number }
const units:Record<string,Unit>={};
const normalizeUnit=(value:string)=>value.normalize('NFKC').replace(/[\s·⋅*^]/g,'').replace(/ё/g,'е');
const unit=(dimension:string,factor:number,aliases:string[])=>{for(const alias of aliases) units[normalizeUnit(alias)]={dimension,factor};};
unit('length',1,['м','m']); unit('length',.001,['мм','mm']); unit('length',.01,['см','cm']); unit('length',1000,['км','km']); unit('length',1e-9,['нм','nm']); unit('length',1e-12,['пм','pm']);
unit('area',1,['м²','м2','m²','m2']); unit('area',1e-4,['см²','см2','cm2']); unit('area',1e-6,['мм²','мм2','mm2']);
unit('length',1e-6,['мкм','µm','μm','um']);
unit('volume',1,['м³','м3','m3']); unit('volume',.001,['л','l','L']); unit('volume',1e-6,['см³','см3','cm3','мл','ml']);
unit('mass',1,['кг','kg']); unit('mass',.001,['г','g']); unit('mass',1000,['т','t']);
unit('mass',1e-6,['мг','mg']);
unit('mass',1e-9,['мкг','μg','µg','ug']);
unit('mass',1.66053906660e-27,['а.е.м.','а.е.м','Da','u']);
unit('density',1,['кг/м³','kg/m³']); unit('density',.001,['г/м³','g/m³']);
unit('density',1000,['г/см³','g/cm³']);
unit('pressure',1,['Па','па','Pa']); unit('pressure',1000,['кПа','кпа','kPa']); unit('pressure',1e6,['МПа','MPa']); unit('pressure',.001,['мПа','mPa']);
unit('pressure',133.3224,['мм рт. ст.','мм рт. ст','mmHg']);
unit('force',1,['Н','н','N']); unit('force',1000,['кН','кн','kN']);
unit('force',.001,['мН','mN']);
unit('force',1e6,['МН','MN']);
unit('spring-stiffness',1,['Н/м','N/m']); unit('spring-stiffness',1e3,['кН/м','kN/m']);
unit('energy',1,['Дж','дж','J']); unit('energy',1000,['кДж','кдж','kJ']); unit('energy',1e6,['МДж','MJ']); unit('energy',1e9,['ГДж','GJ']);
unit('energy',.001,['мДж','mJ']);
unit('energy',1e-6,['мкДж','μJ','uJ']); unit('energy',1e-9,['нДж','nJ']); unit('energy',3.6e6,['кВт·ч','kW·h','kWh']);
unit('energy',1.602176634e-19,['эВ','eV']); unit('energy',1.602176634e-16,['кэВ','keV']); unit('energy',1.602176634e-13,['МэВ','MeV']);
unit('power',1,['Вт','вт','W']); unit('power',1000,['кВт','квт','kW']); unit('power',1e6,['МВт','MW']); unit('power',1e9,['ГВт','GW']); unit('power',.001,['мВт','mW']);
unit('power',1e-6,['мкВт','μW','µW','uW']);
unit('energy-density',1,['Дж/м³','J/m³']); unit('energy-density',1000,['кДж/м³','kJ/m³']);
unit('time',1,['с','сек','s']); unit('time',60,['мин','min']); unit('time',3600,['ч','h']); unit('time',.001,['мс','ms']); unit('time',1e-6,['мкс','μс','µс','us','μs','µs']); unit('time',1e-9,['нс','ns']);
unit('time',86400,['сут','сутки','суток','дн','дней']); unit('time',31557600,['год','года','лет']);
unit('speed',1,['м/с','m/s']); unit('speed',1000/3600,['км/ч','km/h']);
unit('speed',.01,['см/с','cm/s']); unit('speed',299792458,['c']);
unit('resistance',1,['Ом','ом','Ω']); unit('resistance',1000,['кОм','ком','kΩ']);
unit('resistance',1e-3,['мОм','mΩ']); unit('resistivity',1,['Ом·м','Ω·m']); unit('resistivity',1e-6,['Ом·мм²/м','Ω·mm²/m']);
unit('volume-flow',1,['м³/с','m³/s']); unit('volume-flow',1e-6/60,['см³/мин','cm³/min','мл/мин']);
unit('acceleration',1,['м/с²','м/с2','m/s2']);
unit('frequency',1,['Гц','гц','Hz']); unit('frequency',1000,['кГц','кгц','kHz']); unit('frequency',1e6,['МГц','MHz']);
unit('frequency',1e9,['ГГц','GHz']);
unit('frequency',1/60,['об/мин','rpm']);
unit('voltage',1,['В','в','V']); unit('voltage',1000,['кВ','кв','kV']);
unit('voltage',.001,['мВ','mV']);
unit('current',1,['А','а','A']); unit('current',.001,['мА','mA']); unit('current',1e-6,['мкА','μА','µА','uA','μA','µA']); unit('current',1e-9,['нА','nA']);
unit('charge',1,['Кл','кл','C']); unit('charge',1e-9,['нКл','nC']); unit('charge',1e-12,['пКл','pC']);
unit('charge',1e-3,['мКл','mC']);
unit('charge',1e-6,['мкКл','μКл','μC','µC','uC']);
unit('electric-field',1,['Н/Кл','N/C','В/м','V/m']); unit('electric-field',1000,['кВ/м','kV/m']); unit('electric-field',1e6,['МВ/м','MV/m']);
unit('current-density',1,['А/м²','A/m²']); unit('current-density',1e6,['А/мм²','A/mm²']);
unit('surface-charge-density',1,['Кл/м²','C/m²']); unit('surface-charge-density',1e-6,['мкКл/м²','μC/m²','uC/m²']);
unit('capacitance',1,['Ф','ф','F']); unit('capacitance',1e-6,['мкФ','μF','uF']); unit('capacitance',1e-9,['нФ','nF']); unit('capacitance',1e-12,['пФ','pF']);
unit('inductance',1,['Гн','H']); unit('inductance',.001,['мГн','mH']); unit('inductance',1e-6,['мкГн','µH','uH']);
unit('magnetic-flux',1,['Вб','Wb']); unit('magnetic-flux',.001,['мВб','mWb']);
unit('magnetic-field',1,['Тл','T']); unit('magnetic-field',1e-3,['мТл','mT']); unit('magnetic-field',1e-6,['мкТл','μT','µT','uT']);
unit('magnetic-field',1e-9,['нТл','nT']);
unit('magnetic-field-strength',1,['А/м','A/m']); unit('magnetic-field-strength',1000,['кА/м','kA/m']);
unit('magnetic-moment',1,['А·м²','A·m²','Дж/Тл','J/T']);
unit('specific-charge',1,['Кл/кг','C/kg']);
unit('flux-rate',1,['Вб/с','Wb/s']); unit('flux-rate',1e-3,['мВб/с','mWb/s']);
unit('magnetic-field-rate',1,['Тл/с','T/s']); unit('magnetic-field-rate',1e-3,['мТл/с','mT/s']);
unit('current-rate',1,['А/с','A/s']); unit('current-rate',1e-3,['мА/с','mA/s']);
unit('torque',1,['Н·м','N*m']); unit('torque',1e-3,['мН·м','mN·m']); unit('torque',1e-6,['мкН·м','μN·m','uN·m']);
unit('molar-mass',1,['кг/моль','kg/mol']); unit('molar-mass',.001,['г/моль','g/mol']);
unit('molar-heat-capacity',1,['Дж/(моль·К)','Дж/(моль·°C)','Дж/(моль·°С)','J/(mol·K)']);
unit('amount',1,['моль','моля','молей','mol']); unit('amount',1000,['кмоль','kmol']);
unit('angular-frequency',1,['рад/с','rad/s']);
unit('momentum',1,['кг·м/с','kg*m/s','Н·с','N*s']);
unit('temperature',1,['К','K','к','k','°C','°С','°c','°с']);
unit('heat-capacity',1,['Дж/К','Дж/°C','Дж/°С','J/K','J/°C']);
unit('heat-capacity',1000,['кДж/К','кДж/°C','кДж/°С','kJ/K','kJ/°C']);
unit('specific-heat-capacity',1,['Дж/(кг·К)','Дж/(кг·°C)','Дж/(кг·°С)','J/(kg·K)','J/(kg·°C)']);
unit('specific-heat-capacity',1000,['кДж/(кг·К)','кДж/(кг·°C)','кДж/(кг·°С)','kJ/(kg·K)','kJ/(kg·°C)']);
unit('angle',1,['°','град','градусов','deg']); unit('angle',180/Math.PI,['рад','rad']);
unit('percent',1,['%']); unit('percent',100,['доля']);
unit('count',1,['фотон','фотона','фотонов','шт']);
unit('count',1,['молекула','молекулы','молекул']);
unit('count',1,['нуклон','нуклона','нуклонов']);
unit('atom-count',1,['атом','атома','атомов']);
unit('electron-count',1,['электрон','электрона','электронов']);
unit('proton-count',1,['протон','протона','протонов']);
unit('neutron-count',1,['нейтрон','нейтрона','нейтронов']);
unit('nucleus-count',1,['ядро','ядра','ядер']);
unit('turn-count',1,['виток','витка','витков']);
unit('ratio',1,['раз','раза']);
const superscript:Record<string,string>={'⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9','⁻':'-','⁺':'+'};
export type AnswerCheck = { state:'correct'|'wrong'|'invalid'|'missing'; message:string };
export function parseEngineeringNumber(input:string): {value:number;unit:string}|null {
  if(input.length>200) return null;
  let text=input.trim().replace(/10([⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+)/g,(_,power:string)=>'10^'+[...power].map(c=>superscript[c]).join(''))
    .normalize('NFKC').replace(/[−–]/g,'-').replace(/(?<=\d)\s+(?=\d)/g,'').replace(/,/g,'.');
  const number='[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)';
  const positiveNumber='(?:\\d+(?:\\.\\d*)?|\\.\\d+)';
  const pi=text.match(new RegExp(`^([+-]?)\\s*(?:(${positiveNumber})\\s*[·×*]?\\s*)?(?:π|pi)(?:\\s*/\\s*(${positiveNumber}))?\\s*([\\p{L}°%].*)?$`,'iu'));
  if(pi) {
    const [, sign, coefficient = '1', denominator = '1', suffix = ''] = pi;
    const dimension = units[normalizeUnit(suffix)]?.dimension;
    if (suffix && dimension !== 'angle' && dimension !== 'angular-frequency') return null;
    const value = (sign === '-' ? -1 : 1) * Number(coefficient) * Math.PI / Number(denominator);
    return Number.isFinite(value) ? { value, unit:suffix.trim() } : null;
  }
  // Explicit numeric formats only: no eval and no arbitrary expressions.
  const match=text.match(new RegExp(`^(${number})(?:[eе]([+-]?\\d+)|\\s*[·×*xх]\\s*10\\s*\\^\\s*([+-]?\\d+)|\\s*/\\s*(${number}))?\\s*(.*)$`,'u'));
  if(!match) return null;
  let value=Number(match[1]); let suffix=match[5];
  const exponent=match[2]??match[3];
  if(exponent!==undefined) {if(Math.abs(Number(exponent))>308)return null;value*=10**Number(exponent);}
  if(match[4]!==undefined) {const denominator=Number(match[4]);if(denominator===0)return null;value/=denominator;}
  if(exponent===undefined && match[4]===undefined && value===10) {
    const power=suffix.match(/^\^\s*([+-]?\d+)\s*(.*)$/);
    if(power) {if(Math.abs(Number(power[1]))>308)return null;value=10**Number(power[1]);suffix=power[2];}
  }
  suffix=suffix.trim();
  if(suffix && !/^[\p{L}°%]/u.test(suffix)) return null;
  return Number.isFinite(value)?{value,unit:suffix}:null;
}
export function numberInUnit(parsed: { value: number; unit: string }, target: string, temperatureKind: 'absolute' | 'difference' = 'absolute'): number | null {
  if (!parsed.unit || normalizeUnit(parsed.unit) === normalizeUnit(target)) return parsed.value;
  const entered = units[normalizeUnit(parsed.unit)];
  const expected = units[normalizeUnit(target)];
  if (!entered || !expected || entered.dimension !== expected.dimension) return null;
  const offset = (symbol: string) => normalizeUnit(symbol).startsWith('°') ? 273.15 : 0;
  const value = entered.dimension === 'temperature' && temperatureKind === 'absolute'
    ? parsed.value + (offset(parsed.unit) - offset(target))
    : parsed.value * entered.factor / expected.factor;
  return Number.isFinite(value) ? value : null;
}

export function checkEngineeringAnswer(field:EngineeringAnswer,input:string):AnswerCheck {
  if(!input.trim()) return {state:'missing',message:field.kind==='choice'?'Выберите вариант ответа.':'Введите ответ.'};
  if(field.kind==='choice') return input===field.value?{state:'correct',message:'Верно.'}:{state:'wrong',message:'Пока неверно. Попробуйте ещё раз.'};
  const parsed=parseEngineeringNumber(input);
  if(!parsed) return {state:'invalid',message:'Запишите число, например 2,5 или 1,5e3. Можно указать единицу измерения.'};
  const value = numberInUnit(parsed, field.unit, field.temperatureKind);
  if (value === null) return {state:'invalid',message:`Проверьте единицу измерения: в поле указаны ${field.unit}.`};
  const tolerance=Math.abs(field.value)*field.relativeTolerance;
  return Math.abs(value-field.value)<=tolerance ? {state:'correct',message:'Верно.'} : {state:'wrong',message:'Пока неверно. Попробуйте ещё раз.'};
}
