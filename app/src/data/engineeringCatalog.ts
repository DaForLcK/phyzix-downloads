import { content78 } from './engineeringContent78';
import { content910 } from './engineeringContent910';
import { content11 } from './engineeringContent11';
import { ENGINEERING_MODELS, type EngineeringModel } from './engineeringModels';
export interface EngineeringEntry {
  id: string; grade: number; title: string; essence: string;
  gradeLaws: {name:string;connection:string}[];
  connections: string; challenge: string; hints: string[]; profession: string;
  source: {title:string;url:string}; model:EngineeringModel;
}
export const ENGINEERING_CATALOG:EngineeringEntry[] = [...content78,...content910,...content11].map(entry=>({...entry,model:ENGINEERING_MODELS[entry.id]}));
export const GRADE_DESCRIPTIONS:Record<number,string> = {
  7:'Механика, давление и простые механизмы',8:'Тепловые явления, электричество и оптика',9:'Движение, колебания и волны',10:'Газы, термодинамика и электростатика',11:'Электродинамика, кванты и ядро',
};
