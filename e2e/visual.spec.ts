import {test,expect} from './fixtures/services';

for (const viewport of [{width:1280,height:720},{width:1600,height:1100}]) {
  test('review dashboard and pipeline at '+viewport.width+'×'+viewport.height,async({page,services},info)=>{
    await page.setViewportSize(viewport);
    await page.goto(services.url);
    await expect(page.getByRole('heading',{name:'Current pipeline'})).toBeVisible();
    await page.evaluate(()=>document.fonts.ready);
    await expect(page.locator('.recharts-line')).toBeVisible();
    await page.screenshot({path:info.outputPath('dashboard.png'),fullPage:true});
    await info.attach('dashboard',{path:info.outputPath('dashboard.png'),contentType:'image/png'});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(viewport.width);
    await page.getByRole('navigation').getByRole('link',{name:'Pipeline',exact:true}).click();
    await expect(page.getByRole('region',{name:'New',exact:true})).toBeVisible();
    expect(await page.locator('.pipeline-board').evaluate(board=>board.scrollWidth>board.clientWidth)).toBe(viewport.width===1280);
    await page.screenshot({path:info.outputPath('pipeline.png'),fullPage:true});
    await info.attach('pipeline',{path:info.outputPath('pipeline.png'),contentType:'image/png'});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(viewport.width);
    if (viewport.width===1280) {
      for (const [section,name] of [['Organizations','Northstar Studio'],['Contacts','Alex Morgan'],['Deals','Annual renewal']]) {
        await page.getByRole('navigation').getByRole('link',{name:section,exact:true}).click();
        await page.getByRole('link',{name,exact:true}).first().click();
        await expect(page.getByRole('heading',{name,exact:true})).toBeVisible();
        await page.getByRole('button',{name:/^Edit (organization|contact|deal)$/}).click();
        await expect(page.getByRole('dialog')).toBeVisible();
        await expect(page.getByRole('dialog').getByRole('button',{name:/Save/})).toBeInViewport();
        const path=info.outputPath(section.toLowerCase()+'-dialog.png');
        await page.screenshot({path});
        await info.attach(section+' detail and dialog',{path,contentType:'image/png'});
        await page.keyboard.press('Escape');
      }
    }
  });
}
