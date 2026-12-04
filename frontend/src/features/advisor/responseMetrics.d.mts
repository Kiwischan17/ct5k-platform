export type AnnualPoint={year:number;value:number;ref:string};
export type AnnualRow=AnnualPoint&{yoy:number|null};
export type AnnualMetrics={series:AnnualRow[];cagr:number|null;delta:number;mean:number|null;volatility:number|null;peak:AnnualRow;trough:AnnualRow};
export function annualMetrics(points:AnnualPoint[],baseline?:AnnualPoint|null):AnnualMetrics|null;
