import {test, expect, fixtureHeaders, pickUpWithKeyboard} from './fixtures/services';

test('move via controls, preserve the order after restart and recover a stale board', async ({page,services})=>{
  await page.goto(services.url+'/pipeline');
  const stage=(name:string)=>page.getByRole('region',{name,exact:true});
  const move=page.getByLabel('Stage for Process review',{exact:true});
  await expect(stage('New').getByText('Late',{exact:true}).first()).toBeVisible();
  await move.selectOption('qualified');
  await expect(stage('Qualified').getByRole('link',{name:'Process review'})).toBeVisible();
  const up=stage('Qualified').getByRole('button',{name:'Move Process review up'});
  await expect(up).toBeEnabled();
  const saved=page.waitForResponse(response=>response.url().endsWith('/move') && response.ok());
  await up.click();
  const {columns}=await (await saved).json();
  const order=columns.find((column:{stage:string})=>column.stage==='qualified').deals.map((card:{name:string})=>card.name);
  expect(order.at(-2)).toBe('Process review');
  await expect(page.getByText('Saving move…',{exact:true})).toHaveCount(0);
  await services.restart();
  await page.reload();
  await expect(stage('Qualified').getByRole('article').nth(order.length-2)).toContainText('Process review');
  const response=await page.request.get(services.url+'/api/deals?q=Process+review', {headers:fixtureHeaders});
  const {items:[deal]}=await response.json();
  await page.request.patch(services.url+'/api/deals/'+deal.id,{headers:fixtureHeaders,data:{probability:42}});
  services.expectedErrors.push({path:'/api/deals/'+deal.id+'/move',status:409});
  await move.selectOption('proposal');
  await expect(page.getByRole('alert')).toContainText('Review the current order');
  await expect(stage('Qualified').getByRole('article').filter({hasText:'Process review'})).toContainText('42%');
  await move.selectOption('proposal');
  await expect(page.getByText('Saving move…',{exact:true})).toHaveCount(0);
  await expect(stage('Proposal').getByRole('article').filter({hasText:'Process review'})).toContainText('50%');
});

test('refetch a committed move whose response was lost',async({page,services})=>{
  await page.goto(services.url+'/pipeline');
  let moves=0;
  await page.route('**/api/deals/*/move',async route=>{
    moves++;
    const response=await route.fetch();
    expect(response.ok()).toBeTruthy();
    await route.fulfill({status:503,body:'Response lost'});
  });
  const result=await page.request.get(services.url+'/api/deals?q=Process+review', {headers:fixtureHeaders});
  const {items:[deal]}=await result.json();
  services.expectedErrors.push({path:'/api/deals/'+deal.id+'/move',status:503});
  await page.getByLabel('Stage for Process review',{exact:true}).selectOption('qualified');
  await expect(page.getByRole('alert')).toContainText('The board is up to date');
  await expect(page.getByRole('region',{name:'Qualified',exact:true}).getByRole('link',{name:'Process review'})).toBeVisible();
  expect(moves).toBe(1);
  const timeline=await page.request.get(services.url+'/api/deals/'+deal.id+'/timeline', {headers:fixtureHeaders});
  const {items}=await timeline.json();
  expect(items.filter((event:{kind:string;to_stage?:string})=>event.kind==='stage' && event.to_stage==='qualified')).toHaveLength(1);
});

test('drag within a stage and across stages, including an empty stage',async({page,services})=>{
  for (const stage of ['proposal','negotiation']) {
    const result=await page.request.get(services.url+'/api/pipeline', {headers:fixtureHeaders});
    const {columns}=await result.json();
    for (const deal of columns.find((col:{stage:string})=>col.stage===stage).deals) {
      expect((await page.request.delete(services.url+'/api/deals/'+deal.id, {headers:fixtureHeaders})).ok()).toBeTruthy();
    }
  }
  await page.setViewportSize({width:1600,height:1100});
  await page.goto(services.url+'/pipeline');
  const source=page.getByRole('button',{name:'Move Process review',exact:true});
  const region=(name:string)=>page.getByRole('region',{name,exact:true});
  async function drag(target:ReturnType<typeof region>, verticalFraction=.25) {
    await source.scrollIntoViewIfNeeded();
    const handle=await source.boundingBox();
    const destination=await target.boundingBox();
    if (!handle || !destination) throw new Error('Missing drag geometry');
    const x=handle.x+handle.width/2,y=handle.y+handle.height/2;
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x+8,y,{steps:4});
    await expect(source).toHaveAttribute('aria-pressed','true');
    const saved=page.waitForResponse(response=>response.url().endsWith('/move') && response.ok());
    await page.mouse.move(destination.x+destination.width/2,destination.y+destination.height*verticalFraction,{steps:20});
    await page.mouse.up();
    await saved;
    await expect(page.getByText('Saving move…',{exact:true})).toHaveCount(0);
  }
  const adjacent=region('New').getByRole('article').nth(1);
  await drag(adjacent,.8);
  await expect(region('New').getByRole('article').nth(1)).toContainText('Process review');
  await drag(region('New').getByRole('article').nth(2),1.04);
  await expect(region('New').getByRole('article').nth(2)).toContainText('Process review');
  await drag(region('Proposal').getByRole('heading',{name:/Proposal/}));
  await expect(region('Proposal').getByRole('link',{name:'Process review'})).toBeVisible();
  await page.reload();
  await expect(region('Proposal').getByRole('link',{name:'Process review'})).toBeVisible();
});

test('create in a column and retry a confirmed rejected move',async({page,services})=>{
  await page.goto(services.url+'/pipeline');
  await page.getByRole('button',{name:'Add deal to Proposal',exact:true}).click();
  const dialog=page.getByRole('dialog');
  await expect(dialog.getByLabel('Stage',{exact:true})).toHaveValue('proposal');
  await dialog.getByLabel('Name (required)').fill('Column-created opportunity');
  await dialog.getByLabel('Organization (required)').selectOption({label:'Northstar Studio'});
  await dialog.getByLabel('Main contact (required)').selectOption({label:'Alex Morgan'});
  await dialog.getByLabel('Value (USD)').fill('100.01');
  await dialog.getByLabel('Expected close date').fill('2026-12-10');
  await dialog.getByRole('button',{name:'Save deal'}).click();
  const link=page.getByRole('link',{name:'Column-created opportunity',exact:true});
  await expect(page.getByRole('region',{name:'Proposal',exact:true}).getByRole('link',{name:'Column-created opportunity',exact:true})).toBeVisible();
  const id=(await link.getAttribute('href'))!.split('/').at(-1);
  const path='/api/deals/'+id+'/move';
  services.expectedErrors.push({path,status:422});
  await page.route('**'+path,route=>route.fulfill({status:422,json:{error:{message:'Move rejected'}}}),{times:1});
  await page.getByLabel('Stage for Column-created opportunity',{exact:true}).selectOption('negotiation');
  await expect(page.getByRole('alert')).toContainText('Move rejected');
  await expect(page.getByLabel('Stage for Column-created opportunity',{exact:true})).toHaveValue('proposal');
  await page.getByRole('button',{name:'Retry move',exact:true}).click();
  await expect(page.getByRole('region',{name:'Negotiation',exact:true}).getByRole('link',{name:'Column-created opportunity',exact:true})).toBeVisible();
});

test('keyboard reorder persists on the production board',{tag:'@drag-regression'},async({page,services})=>{
  await page.goto(services.url+'/pipeline');
  const first=page.getByRole('button',{name:'Move Process review',exact:true});
  const next=await page.getByRole('region',{name:'New',exact:true}).getByRole('article').nth(1).getByRole('link').innerText();
  await page.evaluate(()=>document.fonts.ready);
  await pickUpWithKeyboard(first);
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('[aria-live="assertive"]')).toContainText(next);
  const saved=page.waitForResponse(response=>response.url().endsWith('/move') && response.ok(),{timeout:10000});
  await page.keyboard.press('Space');
  await saved;
  const region=page.getByRole('region',{name:'New',exact:true});
  await expect(region.getByRole('article').nth(1)).toContainText('Process review');
  await page.reload();
  await expect(region.getByRole('article').nth(1)).toContainText('Process review');
});
