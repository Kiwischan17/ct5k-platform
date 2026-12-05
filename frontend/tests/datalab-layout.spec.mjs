import {test,expect} from '@playwright/test';
test('DataLab control rows do not intersect while scrolling',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await page.goto('http://127.0.0.1:5173/analytics?dataset=wdi-fp-cpi-totl');
 await expect(page.locator('.m2-control-stack')).toBeVisible();
 await expect(page.locator('.m2-table-trigger')).toContainText('Chỉ số giá tiêu dùng',{timeout:20000});
 for(const tab of ['Xem dữ liệu','Tiền xử lý','Biểu đồ','Kết quả']){
   await page.locator('.m2-tabs').getByRole('button',{name:tab,exact:true}).click();
   await expect(page.locator('.m2-control-stack')).toBeVisible();
   for(const top of [0,30,120,300,600]){
     await page.locator('main#main').evaluate((el,n)=>el.scrollTop=n,top);
     await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
     const layout=await page.evaluate(()=>{
       const a=document.querySelector('.m2-tabs'),b=document.querySelector('.m2-workbar');
       const x=a.getBoundingClientRect(),y=b.getBoundingClientRect();
       return {gap:y.top-x.bottom,tabHeight:x.height,position:getComputedStyle(a).position};
     });
     expect(layout.gap).toBeGreaterThanOrEqual(5);
     expect(layout.tabHeight).toBeGreaterThanOrEqual(44);
     expect(layout.position).toBe('static');
   }
 }
});
