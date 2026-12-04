import {useEffect, useRef} from 'react';
import * as echarts from 'echarts';
import type {Answer} from './analyze';

export default function AdvisorChart({answer}: {answer: Answer}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current || !answer.chart) return;
    const chart = echarts.init(ref.current);
    const profile=answer.sectorProfile;
    chart.setOption({
      animation: false,
      color: ['#005a9c'],
      grid: {left: 62, right: 18, top: 16, bottom: profile?92:42, containLabel: true},
      tooltip: {trigger: 'axis'},
      xAxis: {type: 'category', data: answer.evidence.map(item => item.label), axisLabel: {width: 88, overflow: 'truncate',rotate:profile?35:0,interval:profile?0:'auto'}},
      yAxis: {type: 'value', ...(profile?.unit==='%'?{axisLabel:{formatter:'{value}%'}}:{minInterval:1})},
      series: [{type: answer.chart, data: answer.evidence.map(item => Number(item.value)), barMaxWidth: 48}],
    });
    const element = ref.current;
    let width = element.clientWidth, height = element.clientHeight, frame = 0;
    const resize = new ResizeObserver(() => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const nextWidth = element.clientWidth, nextHeight = element.clientHeight;
        if (!nextWidth || !nextHeight || (nextWidth === width && nextHeight === height)) return;
        width = nextWidth; height = nextHeight;
        chart.resize({width, height});
      });
    });
    resize.observe(element);
    return () => {resize.disconnect(); if (frame) cancelAnimationFrame(frame); chart.dispose();};
  }, [answer]);
  return <><div ref={ref} className="m4-chart" role="img" aria-label={answer.title}/>{answer.sectorProfile&&<SectorTrend profile={answer.sectorProfile}/>}</>;
}

function SectorTrend({profile}:{profile:NonNullable<Answer['sectorProfile']>}){
 const ref=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  if(!ref.current||profile.years.length<2)return;
  const chart=echarts.init(ref.current),top=[...profile.records].sort((a,b)=>b.values.at(-1)!-a.values.at(-1)!).slice(0,5);
  chart.setOption({animation:false,tooltip:{trigger:'axis'},legend:{type:'scroll',bottom:0},grid:{left:55,right:20,top:24,bottom:55,containLabel:true},xAxis:{type:'category',data:profile.years},yAxis:{type:'value',name:'Doanh nghiệp'},series:top.map(r=>({name:r.name,type:'line',data:r.values}))});
    const element = ref.current;
    let width = element.clientWidth, height = element.clientHeight, frame = 0;
    const resize = new ResizeObserver(() => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const nextWidth = element.clientWidth, nextHeight = element.clientHeight;
        if (!nextWidth || !nextHeight || (nextWidth === width && nextHeight === height)) return;
        width = nextWidth; height = nextHeight;
        chart.resize({width, height});
      });
    });
    resize.observe(element);
    return () => {resize.disconnect(); if (frame) cancelAnimationFrame(frame); chart.dispose();};
 },[profile]);
 return profile.years.length>1?<><h4>Xu hướng 5 mục ngành có quy mô lớn nhất năm cuối</h4><div ref={ref} className="m4-chart" role="img" aria-label="Xu hướng doanh nghiệp mới theo ngành"/></>:null;
}
