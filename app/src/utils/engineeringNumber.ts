export const engineeringNumber = (n:number) => n!==0 && (Math.abs(n)<.001 || Math.abs(n)>=1e7) ? n.toExponential(2).replace('.',',') : n.toLocaleString('ru-RU',{maximumFractionDigits:3});
