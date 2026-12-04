import {useEffect, useRef} from 'react';
import * as echarts from 'echarts';
import type {Answer} from './analyze';

export default function AdvisorChart({answer}: {answer: Answer}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current || !answer.chart) return;
    const chart = echarts.init(ref.current);
    chart.setOption({
      animation: false,
      color: ['#005a9c'],
      grid: {left: 62, right: 18, top: 16, bottom: 42, containLabel: true},
      tooltip: {trigger: 'axis'},
      xAxis: {type: 'category', data: answer.evidence.map(item => item.label), axisLabel: {width: 66, overflow: 'truncate'}},
      yAxis: {type: 'value', minInterval: 1},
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
  return <div ref={ref} className="m4-chart" role="img" aria-label="Biểu đồ của các giá trị trong bảng bằng chứng"/>;
}
