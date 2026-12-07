import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {test,expect} from '@playwright/test';
test('DataLab control group stays pinned without overlapping its rows',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await page.goto('http://127.0.0.1:5173/analytics?dataset=wdi-fp-cpi-totl');
 await expect(page.locator('.m2-control-stack')).toBeVisible();
 await expect(page.locator('.m2-table-trigger')).toContainText('Chỉ số giá tiêu dùng',{timeout:20000});
 for(const tab of ['Xem dữ liệu','Tiền xử lý','Biểu đồ','Kết quả']){
   await page.locator('.m2-tabs').getByRole('button',{name:tab,exact:true}).click();
   await expect(page.locator('.m2-control-stack')).toBeVisible();
   const natural=await page.evaluate(()=>{
     const main=document.querySelector('main#main'),stack=document.querySelector('.m2-control-stack');
     main.scrollTop=0;
     return stack.getBoundingClientRect().top-main.getBoundingClientRect().top;
   });
   for(const top of [0,30,120,300,600]){
     await page.locator('main#main').evaluate((el,n)=>el.scrollTop=n,top);
     await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
     const layout=await page.evaluate(()=>{
       const main=document.querySelector('main#main'),stack=document.querySelector('.m2-control-stack'),a=document.querySelector('.m2-tabs'),b=document.querySelector('.m2-workbar');
       const x=a.getBoundingClientRect(),y=b.getBoundingClientRect();
       return {gap:y.top-x.bottom,tabHeight:x.height,position:getComputedStyle(a).position,stackPosition:getComputedStyle(stack).position,offset:stack.getBoundingClientRect().top-main.getBoundingClientRect().top,scroll:main.scrollTop,padding:parseFloat(getComputedStyle(main).paddingTop)||0};
     });
     expect(layout.gap).toBeGreaterThanOrEqual(5);
     expect(layout.tabHeight).toBeGreaterThanOrEqual(44);
     expect(layout.position).toBe('static');
     expect(layout.stackPosition).toBe('sticky');
     if(layout.scroll>=natural+2)expect(Math.min(Math.abs(layout.offset),Math.abs(layout.offset-layout.padding))).toBeLessThanOrEqual(2);
   }
 }
 await page.setViewportSize({width:390,height:844});
 await expect(page.locator('.m2-control-stack')).toHaveCSS('position','relative');
});

test('DataLab restores the working data after reload',async({page})=>{
 await page.goto('http://127.0.0.1:5173/analytics?dataset=wdi-fp-cpi-totl');
 await expect(page.locator('.m2-table-trigger')).toContainText('Chỉ số giá tiêu dùng',{timeout:20000});
 await expect(page.locator('.m2-session-status')).toContainText('Đã lưu trên thiết bị');
 await page.goto('http://127.0.0.1:5173/analytics');
 await expect(page.locator('.m2-table-trigger')).toContainText('Chỉ số giá tiêu dùng');
 await page.reload();
 await expect(page.locator('.m2-table-trigger')).toContainText('Chỉ số giá tiêu dùng');
});

test('wheel over a tool panel reaches the main page at its scroll boundary',async({page})=>{
 await page.setViewportSize({width:1440,height:620});
 await page.goto('http://127.0.0.1:5173/analytics?dataset=wdi-fp-cpi-totl');
 await expect(page.locator('.m2-table-trigger')).toContainText('Chỉ số giá tiêu dùng',{timeout:20000});
 await page.locator('.m2-tabs').getByRole('button',{name:'Tiền xử lý',exact:true}).click();
 const panel=page.locator('.m2-clean-tools>.m2-card').first();
 await expect(panel).toBeVisible();
 await expect(panel).toHaveCSS('overscroll-behavior-y','auto');
 const point=await panel.evaluate(el=>{const main=document.querySelector('main#main');main.scrollTop=0;el.scrollTop=el.scrollHeight;const r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:Math.min(r.top+35,r.bottom-5),max:main.scrollHeight-main.clientHeight}});
 expect(point.max).toBeGreaterThan(0);
 await page.mouse.move(point.x,point.y);
 await page.mouse.wheel(0,400);
 await expect.poll(()=>page.locator('main#main').evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
});

test('dragging cells at a scroll edge advances the scrollport',async({page})=>{
 await page.setViewportSize({width:1280,height:620});
 await page.goto('http://127.0.0.1:5173/analytics?dataset=wdi-fp-cpi-totl');
 await expect(page.locator('.m2-table-trigger')).toContainText('Chỉ số giá tiêu dùng',{timeout:20000});
 const table=page.locator('.ct-selectable-table').first();
 await expect(table).toBeVisible();
 // Narrow only the test scrollport to guarantee a scrollable fixture.
 await table.evaluate(el=>{el.style.maxHeight='160px';el.style.overflowY='auto';el.scrollTop=0});
 const cell=table.locator('tbody td').first();await cell.scrollIntoViewIfNeeded();
 const start=await cell.boundingBox(),box=await table.boundingBox();
 await page.mouse.move(start.x+start.width/2,start.y+start.height/2);await page.mouse.down();
 await page.mouse.move(start.x+start.width/2,box.y+box.height-6,{steps:10});
 await expect.poll(()=>table.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
 await page.mouse.up();const after=await table.evaluate(el=>el.scrollTop);await page.waitForTimeout(180);
 expect(await table.evaluate(el=>el.scrollTop)).toBe(after);
});

test('Dashboard exports PNG and an independently interactive offline HTML file',async({page,context},info)=>{
 await page.setViewportSize({width:1440,height:900});
 await page.goto('http://127.0.0.1:5173/analytics?dataset=wdi-fp-cpi-totl');
 await expect(page.locator('.m2-table-trigger')).toContainText('Chỉ số giá tiêu dùng',{timeout:20000});
 await page.getByRole('button',{name:'Thêm vào Dashboard',exact:true}).first().click();
 await page.locator('.m2-tabs').getByRole('button',{name:'Biểu đồ',exact:true}).click();
 await page.locator('.m2-gallery').getByRole('button',{name:'Đường',exact:true}).click();
 await page.getByRole('button',{name:'Thêm vào Dashboard',exact:true}).click();
 await page.locator('.m2-tabs').getByRole('button',{name:'Kết quả',exact:true}).click();
 await expect(page.locator('[data-dashboard-id]')).toHaveCount(2);
 await page.locator('.m2-dashboard-report-title').fill('Kiểm thử Dashboard');
 await page.locator('.m2-dashboard-export>summary').click();
 const pngPromise=page.waitForEvent('download');
 await page.getByRole('button',{name:'Hình ảnh PNG',exact:true}).click();
 const png=await pngPromise;
 const bytes=await readFile(await png.path());
 expect(bytes.subarray(0,8).toString('hex')).toBe('89504e470d0a1a0a');
 expect(bytes.readUInt32BE(16)).toBeGreaterThan(320);
 await page.locator('.m2-dashboard-export>summary').click();
 const htmlPromise=page.waitForEvent('download');
 await page.getByRole('button',{name:'HTML tương tác',exact:true}).click();
 const html=await htmlPromise,path=info.outputPath('dashboard.html');await html.saveAs(path);
 await context.setOffline(true);
 const exported=await context.newPage();await exported.goto(pathToFileURL(path).href);
 await expect(exported.locator('h1')).toHaveText('Kiểm thử Dashboard');
 await expect(exported.locator('.card')).toHaveCount(2);
 await expect(exported.locator('.card canvas').first()).toBeVisible();
 await expect(exported.locator('tbody tr').first()).toBeVisible();
 await exported.getByRole('searchbox',{name:'Tìm trong bảng'}).fill('zzzz-khong-co');
 await expect(exported.locator('tbody tr')).toHaveCount(0);
 await exported.getByRole('searchbox',{name:'Tìm trong bảng'}).fill('');
 await expect(exported.locator('tbody tr').first()).toBeVisible();
});

test('chart type and inspector tabs expand mutually exclusively',async({page})=>{
 await page.goto('http://127.0.0.1:5173/analytics?dataset=wdi-fp-cpi-totl');
 await expect(page.locator('.m2-table-trigger')).toContainText('Chỉ số giá tiêu dùng',{timeout:20000});
 await page.locator('.m2-tabs').getByRole('button',{name:'Biểu đồ',exact:true}).click();
 await page.locator('.m2-gallery').getByRole('button',{name:'Đường',exact:true}).click();
 const inspector=page.locator('.m2-visual-inspector'),gallery=inspector.locator('.m2-gallery-collapse'),settings=inspector.locator('.m2-visual-settings');
 for(const name of ['Dữ liệu','Định dạng','Bộ lọc']){
  await gallery.locator('summary').click();await expect(gallery).toHaveAttribute('open','');await expect(settings).toBeHidden();
  await inspector.locator('.m2-visual-tabs').getByRole('button',{name,exact:true}).click();await expect(gallery).not.toHaveAttribute('open','');await expect(settings).toBeVisible();
 }
});

test('English DataHub translates CSA names and dataset counts without changing dataset codes',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('ct5k.preferences.v1',JSON.stringify({lang:'en'})));
 await page.route('**/api/translate',route=>{const p=route.request().postDataJSON();return route.fulfill({json:{translations:p.texts.map(t=>t)}})});
 await page.goto('http://127.0.0.1:5173/datasets');
 const card=page.locator('.m1-domain-card').first();
 await expect(card.locator('h3')).toHaveText('Demographic and social statistics');
 await expect(card.locator('.m1-card-bottom')).toContainText('topics');
 await expect(card.locator('.m1-card-bottom')).toContainText('datasets');
 await expect(page.locator('.m1-section-head a')).toContainText('All datasets');
 await card.click();await expect(page.locator('.m1-topic-banner h1')).toHaveText('Demographic and social statistics');
});

test('SPI shows all sector names in Chinese while retaining ranks and scores',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('ct5k.preferences.v1',JSON.stringify({lang:'zh-CN'})));
 await page.route('**/api/translate',route=>{const p=route.request().postDataJSON();return route.fulfill({json:{translations:p.texts}})});
 await page.goto('http://127.0.0.1:5173/evaluation/spi');
 await expect(page.locator('.ev-rank-row')).toHaveCount(18);
 for(const row of await page.locator('.ev-rank-row').all()){await expect(row.locator('.ev-sector-name')).toContainText(/[\u3400-\u9fff]/);await expect(row.locator('.ev-rank-value b')).toContainText(/\d/)}
 await expect(page.locator('.ev-sector-name').filter({hasText:'采矿业'})).toHaveCount(1);
});

test('About page provides a responsive CT5K introduction and working module links',async({page})=>{
 await page.goto('http://127.0.0.1:5173/about');
 await expect(page.locator('.ct-about h1')).toBeVisible();
 await expect(page.locator('.ct-about-capabilities>div')).toHaveCount(3);
 await expect(page.locator('.ct-about-modules>a')).toHaveCount(5);
 for(const width of [1440,390]){await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy()}
 await page.locator('.ct-about-hero .ct-about-primary').click();await expect(page).toHaveURL(/\/datasets$/);
});

test('Tami retrieves requested historical years from a year-filtered DataHub source',async({page})=>{
 await page.goto('http://127.0.0.1:5173/');
 const result=await page.evaluate(async()=>{
  const {provider}=await import('/src/features/datasets/dataSource.ts');
  const {systemSource,sourceForYears}=await import('/src/features/advisor/sources.ts');
  const {tableContext,makeContext}=await import('/src/features/advisor/copilot.ts');
  const {analyze}=await import('/src/features/advisor/analyze.ts');
  const m=(await provider.list()).find(x=>x.id==='wdi-ny-gdp-mktp-cd');
  const filtered=await systemSource(m,{year:['2025']});
  const reopened=await sourceForYears(filtered,[2023,2024]);
  const q='GDP năm 2023 và 2024 là bao nhiêu?';
  const answer=analyze([reopened],m.id,q);
  const payload=tableContext(q,reopened);
  const context=makeContext(q,[reopened],[],'selected',answer);
  return {original:filtered.rows.length,expanded:reopened.rows.length,years:payload.includedYears,evidence:answer.evidence.map(e=>[e.label,e.value]),sent:context.some(c=>c.id==='verified-calculation'&&c.text.includes('433805036898.465'))};
 });
 expect(result.original).toBe(1);expect(result.expanded).toBe(16);expect(result.years).toContain(2023);expect(result.years).toContain(2024);expect(result.evidence).toEqual([['2023',433805036898.465],['2024',476324572783.807]]);expect(result.sent).toBeTruthy();
});

test('Tami joins GDP, imports and exports by year and derives verified trade measures',async({page})=>{
 await page.goto('http://127.0.0.1:5173/');
 const result=await page.evaluate(async()=>{const {provider}=await import('/src/features/datasets/dataSource.ts');const {systemSource}=await import('/src/features/advisor/sources.ts');const {researchIds,runResearch}=await import('/src/features/advisor/researchTools.ts');const q='Đánh giá phụ thuộc nhập khẩu giai đoạn 2010–2025';const catalog=await provider.list(),ids=researchIds(q,catalog),inputs=await Promise.all(ids.map(id=>systemSource(catalog.find(m=>m.id===id))));const result=runResearch(q,inputs,ids);return {ids,profile:result.researchProfile}});
 expect(result.ids).toHaveLength(3);expect(result.profile.rows).toHaveLength(16);const last=result.profile.rows.at(-1);expect(last.year).toBe(2025);expect(last.values[1]).toBe(473997023086.435);expect(last.values[3]).toBeCloseTo(100*last.values[1]/last.values[0],8);expect(last.values[4]).toBeCloseTo(100*(last.values[1]+last.values[2])/last.values[0],8);expect(last.values[5]).toBeCloseTo(last.values[2]-last.values[1],3);
});

test('outlier tools use consistent sample Z-score and Tukey IQR fences',async({page})=>{
 await page.goto('http://127.0.0.1:5173/');
 const result=await page.evaluate(async()=>{const {outlierRows}=await import('/src/features/analytics/profiling.ts');const rows=[1,2,3,4,100].map((value,i)=>({row:i+1,value}));return {iqr:outlierRows(rows,'iqr',1.5),wide:outlierRows(rows,'iqr',100),z:outlierRows(rows,'z',1.5),constant:outlierRows([1,1,1,1].map((value,i)=>({row:i+1,value})),'z',3),short:outlierRows(rows.slice(0,2),'iqr',1.5)}});
 expect(result.iqr.q1).toBe(2);expect(result.iqr.q3).toBe(4);expect(result.iqr.lower).toBe(-1);expect(result.iqr.upper).toBe(7);expect(result.iqr.rows.map(r=>r.row)).toEqual([5]);expect(result.iqr.rate).toBe(20);expect(result.iqr.whiskers).toEqual([1,2,3,4,4]);expect(result.wide.rows).toHaveLength(0);expect(result.z.rows.map(r=>r.row)).toEqual([5]);expect(result.constant.lower).toBeNull();expect(result.short.lower).toBeNull();
});

test('shared read-only grids support row and column selection without editing data',async({page})=>{
 await page.goto('http://127.0.0.1:5173/analytics?dataset=wdi-fp-cpi-totl');
 const grid=page.locator('.ct-selectable-table').filter({has:page.locator('tbody td')}).first();
 await expect(grid).toBeVisible({timeout:20000});
 const first=grid.locator('tbody td').first();await first.click();
 await expect(first).toHaveClass(/ct-cell-active/);
 await page.keyboard.press('Shift+Space');
 const row=first.locator('..');await expect(row.locator('td.ct-cell-selected')).toHaveCount(await row.locator('td').count());
 await page.keyboard.press('Escape');await expect(grid.locator('.ct-cell-selected')).toHaveCount(0);
 await first.click();await page.keyboard.press('Control+Space');
 await expect(grid.locator('td.ct-cell-selected')).toHaveCount(await grid.locator('tbody tr').count());
 await page.keyboard.press('Escape');await expect(grid.locator('.ct-cell-selected')).toHaveCount(0);
});

test('boxplot renders IQR outliers and Vietnamese tooltips from the same result',async({page})=>{
 await page.goto('http://127.0.0.1:5173/');
 const result=await page.evaluate(async()=>{const {boxGroup,boxplotOption}=await import('/src/features/analytics/charts.tsx');const g=boxGroup('Toàn bộ',[1,2,3,4,100].map((value,i)=>({row:i+1,value}))),opt=boxplotOption([g]),clean=boxplotOption([boxGroup('Không ngoại lai',[1,2,3,4,5].map((value,i)=>({row:i+1,value})))]);return {box:opt.series[0].data[0],points:opt.series[1].data,subtitle:opt.title.subtext,hover:opt.tooltip.formatter({seriesIndex:0,dataIndex:0}),pointHover:opt.tooltip.formatter({seriesIndex:1,value:opt.series[1].data[0]}),clean:clean.title.subtext}});
 expect(result.box).toEqual([1,2,3,4,4]);expect(result.points[0].slice(0,3)).toEqual([0,100,5]);expect(result.subtitle).toContain('1 / 5');expect(result.hover).toContain('Trung vị (Q2)');expect(result.hover).toContain('Ngưỡng trên');expect(result.pointHover).toContain('Giá trị ngoại lai');expect(result.clean).toContain('0 / 5');
});

test('read-only grid context menu selects a row and resizes columns locally',async({page})=>{
 await page.goto('http://127.0.0.1:5173/analytics?dataset=wdi-fp-cpi-totl');
 const grid=page.locator('.ct-selectable-table').filter({has:page.locator('tbody td')}).first();
 await expect(grid).toBeVisible({timeout:20000});
 const first=grid.locator('tbody td').first(),original=await first.textContent();
 await first.click({button:'right'});
 const menu=page.getByRole('menu',{name:'Thao tác bảng dữ liệu'});await expect(menu).toBeVisible();
 await menu.getByRole('menuitem',{name:/Chọn hàng/}).click();
 const row=first.locator('..');await expect(row.locator('td.ct-cell-selected')).toHaveCount(await row.locator('td').count());
 const head=grid.locator('thead th').last(),b=await head.boundingBox();expect(b).toBeTruthy();
 await page.mouse.move(b.x+b.width-3,b.y+b.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width+47,b.y+b.height/2,{steps:5});await page.mouse.up();
 await expect(grid.locator('table')).toHaveClass(/ct-table-resized/);
 await expect(first).toHaveText(original);
 await first.click({button:'right'});await menu.getByRole('menuitem',{name:'Đặt lại độ rộng cột'}).click();await expect(grid.locator('table')).not.toHaveClass(/ct-table-resized/);
});

test('non-contiguous import columns preserve the selected row interval',async({page})=>{
 await page.goto('http://127.0.0.1:5173/');
 const r=await page.evaluate(async()=>{const {prepare,toFrame}=await import('/src/shared/components/importTable.ts');const rows=[['Ngày','Tên món','Topping','Giá bán'],['2026-10-19','Trà sữa','',20],['2026-10-20','Cà phê',null,25],['2026-10-21','Trà',null,30]],range={header:1,headerRows:1,lastRow:4,firstCol:1,lastCol:4,hasHeader:true,selectedCols:[1,4]};const p=prepare(rows,range),frame=toFrame('test',{name:'CSV',rows},range),blank=toFrame('test',{name:'CSV',rows},{...range,firstCol:3,lastCol:3,selectedCols:[3]});return {headers:p.headers,data:p.data,fields:frame.fields.map(c=>c.label),count:frame.rows.length,blank:blank.rows.length}});
 expect(r.headers).toEqual(['Ngày','Giá bán']);expect(r.data).toEqual([['2026-10-19',20],['2026-10-20',25],['2026-10-21',30]]);expect(r.fields).toEqual(r.headers);expect(r.count).toBe(3);expect(r.blank).toBe(3);
});

test('remove multiple columns in one operation without mutating the source',async({page})=>{
 await page.goto('http://127.0.0.1:5173/');
 const r=await page.evaluate(async()=>{const {rowsToFrame,transform}=await import('/src/features/analytics/engine.ts');const frame=rowsToFrame('Test','Test',[['Ngày','Tên món','Topping','Giá bán'],['2026-10-19','Trà',null,20],['2026-10-20','Cà phê','Kem',25]]);const op={op:'drop-column',key:'',arg:'',other:'',group:'',keys:['c1','c2']};const result=transform(frame,op);let rejected=false;try{transform(frame,{...op,keys:frame.fields.map(c=>c.key)})}catch{rejected=true}const legacy=transform(frame,{op:'drop-column',key:'c2',arg:'',other:'',group:''});return {fields:result.fields.map(c=>c.label),rows:result.rows,original:frame.fields.length,legacy:legacy.fields.length,rejected}});
 expect(r.fields).toEqual(['Ngày','Giá bán']);expect(r.rows).toEqual([{c0:'2026-10-19',c3:20},{c0:'2026-10-20',c3:25}]);expect(r.original).toBe(4);expect(r.legacy).toBe(3);expect(r.rejected).toBe(true);
});
