import {test, expect, fixtureHeaders} from './fixtures/services';

test('restart retains order, record edits and history, then explicit reset restores the sample',async({page,services})=>{
  const get=async(path:string)=>(await page.request.get(services.url+'/api'+path, {headers:fixtureHeaders})).json();
  const post=async(path:string,data:object)=>(await page.request.post(services.url+'/api'+path,{headers:fixtureHeaders,data})).json();
  const first=await get('/pipeline');
  const deal=first.columns[0].deals[1];
  await post('/deals/'+deal.id+'/move',{stage:'qualified',insertion_index:1,expected_revision:first.revision});
  await page.request.patch(services.url+'/api/deals/'+deal.id,{headers:fixtureHeaders,data:{name:'Persistence sentinel'}});
  await post('/activities',{deal_id:deal.id,type:'call',description:'Persistence call',follow_up_date:'2026-12-10'});
  const board=await get('/pipeline');
  const timeline=await get('/deals/'+deal.id+'/timeline');
  await page.goto(services.url+'/pipeline');
  await expect(page.getByRole('link',{name:'Persistence sentinel'})).toBeVisible();
  await page.reload();
  await services.restart();
  await page.reload();
  await expect(page.getByRole('link',{name:'Persistence sentinel'})).toBeVisible();
  expect(await get('/pipeline')).toEqual(board);
  expect(await get('/deals/'+deal.id+'/timeline')).toEqual(timeline);
  await services.reset();
  await page.reload();
  await expect(page.getByRole('region',{name:'New',exact:true})).toBeVisible();
  await expect(page.getByRole('link',{name:'Persistence sentinel'})).toHaveCount(0);
  expect((await get('/deals')).total).toBe(36);
  expect((await get('/dashboard')).recent_activity.every((event:{description?:string})=>event.description!=='Persistence call')).toBeTruthy();
});
