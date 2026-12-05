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
