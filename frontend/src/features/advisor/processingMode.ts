export type ProcessingMode='auto'|'fast'|'deep'|'data';
export const modes: {id:ProcessingMode;label:string;description:string;icon:string}[]=[
 {id:'auto',label:'Tự động',description:'Tự chọn cách xử lý phù hợp',icon:'auto_awesome'},
 {id:'fast',label:'Nhanh',description:'Hỏi đáp và tra cứu nhanh',icon:'bolt'},
 {id:'deep',label:'Phân tích sâu',description:'Lập luận, nghiên cứu và phản biện',icon:'psychology'},
 {id:'data',label:'Phân tích dữ liệu',description:'Tính toán, bảng và biểu đồ',icon:'query_stats'}
];
