import {test,expect} from './fixtures/services';

test('cold cache and restarted services support sales workflows with only localhost',async({page,services})=>{
  const external:string[]=[];
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if (url.hostname==='127.0.0.1') return route.continue();
    external.push(url.href);
    return route.abort();
  });
  await services.restartAll();
  await page.goto(services.url);
  await expect(page.getByRole('heading',{name:'Dashboard',exact:true})).toBeVisible();
  const followUps=page.getByRole('list',{name:'Outstanding follow-ups'});
  await expect(followUps.getByRole('listitem').first()).toBeVisible();
  const count=await followUps.getByRole('listitem').count();
  await followUps.getByRole('button').first().click();
  await expect(followUps.getByRole('listitem')).toHaveCount(count-1);
  await page.getByRole('navigation').getByRole('link',{name:'Organizations'}).click();
  await page.getByRole('button',{name:'Add organization',exact:true}).click();
  await page.getByLabel('Name (required)').fill('Offline example');
  await page.getByRole('button',{name:'Save organization'}).click();
  await page.getByRole('link',{name:'Offline example'}).click();
  await page.getByRole('button',{name:'Edit organization'}).click();
  await page.getByLabel('Name (required)').fill('Offline revised');
  await page.getByRole('button',{name:'Save organization'}).click();
  await expect(page.getByRole('heading',{name:'Offline revised'})).toBeVisible();
  await page.getByRole('button',{name:'Delete organization'}).click();
  await page.getByRole('dialog').getByRole('button',{name:'Delete',exact:true}).click();
  await expect(page).toHaveURL(services.url+'/organizations');
  for (const name of ['Contacts','Deals','Pipeline']) {
    await page.getByRole('navigation').getByRole('link',{name,exact:true}).click();
    await expect(page.getByRole('heading',{name,exact:true})).toBeVisible();
  }
  await page.getByLabel('Stage for Process review',{exact:true}).selectOption('qualified');
  await expect(page.getByText('Saving move…',{exact:true})).toHaveCount(0);
  await expect(page.getByRole('region',{name:'Qualified',exact:true}).getByRole('link',{name:'Process review'})).toBeVisible();
  expect(await page.evaluate(async()=>{await document.fonts.ready;return document.fonts.check('16px Instrument');})).toBeTruthy();
  expect(external).toEqual([]);
});
