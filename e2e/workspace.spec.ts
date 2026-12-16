import {test,expect,pickUpWithKeyboard} from './fixtures/services';
test('local smoke, cold-cache assets and owned backend restart',async({page,services})=>{
  await page.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
  await page.goto(services.url);
  await expect(page.getByRole('heading',{name:'Dashboard',exact:true})).toBeVisible();
  await services.restart();
  expect((await page.request.get(`${services.url}/api/health`)).ok()).toBeTruthy();
  await page.reload();await expect(page.getByRole('heading',{name:'Current pipeline'})).toBeVisible();
});
test('board scrolls and accepts pointer and keyboard placement',{tag:'@drag-regression'},async({page,services})=>{
  await page.goto(`${services.url}/feasibility`);
  await page.evaluate(()=>document.fonts.ready);
  const a=page.getByRole('button',{name:'Move A',exact:true});
  await pickUpWithKeyboard(a);
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('[aria-live="assertive"]')).toContainText('B');
  await page.keyboard.press('Space');
  await expect(page.getByLabel('Saved order')).toContainText('"New":["B","A","C"]');
  const box=await a.boundingBox();const target=await page.locator('[data-column="Proposal"]').boundingBox();
  if(!box||!target)throw new Error('Missing drag geometry');
  await page.mouse.move(box.x+30,box.y+10);await page.mouse.down();await page.mouse.move(target.x+100,target.y+120,{steps:20});await page.mouse.up();
  await expect(page.locator('[data-column="Proposal"] [data-card="A"]')).toBeVisible();
  expect(await page.locator('.board').evaluate(el=>el.scrollWidth>el.clientWidth)).toBeTruthy();
});
test('arbitrary pointer insertion first, middle, last and same-column order',{tag:'@drag-regression'},async({page,services})=>{
  await page.setViewportSize({width:1600,height:1100});
  await page.goto(`${services.url}/feasibility`);await page.evaluate(()=>document.fonts.ready);
  async function drag(id:string,target:string,after=false){
    const handle=page.getByRole('button',{name:`Move ${id}`,exact:true});
    const position = { x: 16, y: 12 };
    await handle.hover({ position });
    const source = await handle.boundingBox();
    if (!source) throw new Error('Missing source handle');
    const x = source.x + position.x;
    const y = source.y + position.y;
    await page.mouse.move(x, y);
    await page.mouse.down();
    try {
      // Start from the same point used for pickup and cross the sensor threshold.
      await page.mouse.move(x + 24, y);
      await expect(handle).toHaveAttribute('aria-pressed', 'true');
      const dest = await page.locator(`[data-card="${target}"]`).boundingBox();
      if (!dest) throw new Error('Missing destination card');
      await page.mouse.move(dest.x + dest.width / 2, dest.y + dest.height * (after ? 0.85 : 0.15), { steps: 20 });
    } finally {
      await page.mouse.up();
    }
    await expect(handle).not.toHaveAttribute('aria-pressed', 'true');
  }
  await drag('A','D',true);await expect(page.getByLabel('Saved order')).toContainText('"Qualified":["D","A","E"]');
  await drag('B','D');await expect(page.getByLabel('Saved order')).toContainText('"Qualified":["B","D","A","E"]');
  await drag('C','E',true);await expect(page.getByLabel('Saved order')).toContainText('"Qualified":["B","D","A","E","C"]');
  await drag('E','B');await expect(page.getByLabel('Saved order')).toContainText('"Qualified":["E","B","D","A","C"]');
  await page.locator('.board').hover();await page.mouse.wheel(1500,0);await expect.poll(()=>page.locator('.board').evaluate(el=>el.scrollLeft)).toBeGreaterThan(0);
});

