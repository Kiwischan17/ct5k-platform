export const reportFonts=['Times New Roman','Arial','Calibri','Roboto','Inter','Be Vietnam Pro','Raleway','MuseoModerno'] as const;
export type ReportFormat={font:string;size:number;headingSize:number;lineHeight:number;align:'left'|'justify';includeCharts:boolean};
export const defaultReportFormat:ReportFormat={font:'Times New Roman',size:13,headingSize:16,lineHeight:1.5,align:'justify',includeCharts:true};
export function getReportFormat(value?:Partial<ReportFormat>):ReportFormat{return {...defaultReportFormat,...value}}
export function reportStyle(f:ReportFormat){return {'--report-font':'"'+f.font+'", serif','--report-size':f.size+'pt','--report-heading':f.headingSize+'pt','--report-line':f.lineHeight,'--report-align':f.align} as import('react').CSSProperties}
