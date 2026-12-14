import {test, expect} from './fixtures/services';

test('unavailable API and rejected writes preserve recovery and focus',async({page,services})=>{
  services.expectedErrors.push({path:'/api/dashboard?recent_limit=10',status:503});
  await page.route(/\/api\/dashboard\?/,route=>route.fulfill({status:503,body:'Unavailable'}));
  await page.goto(services.url);
  await expect(page.getByRole('heading',{name:'API unavailable'})).toBeVisible();
  await page.unroute(/\/api\/dashboard\?/);
  await page.getByRole('button',{name:'Try again'}).click();
  await expect(page.getByRole('figure',{name:/Revenue won by month/})).toBeVisible();
  await page.emulateMedia({reducedMotion:'reduce'});
  expect(await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)).toBeTruthy();
  await page.getByRole('navigation').getByRole('link',{name:'Organizations'}).click();
  const add=page.getByRole('button',{name:'Add organization',exact:true}).first();
  await add.click();
  const dialog=page.getByRole('dialog');
  const name=dialog.getByLabel('Name (required)');
  await expect(name).toBeFocused();
  await name.fill('Retained draft');
  services.expectedErrors.push({path:'/api/organizations',status:422});
  await page.route('**/api/organizations',route=>route.request().method()==='POST'
    ? route.fulfill({status:422,json:{error:{message:'Check the highlighted fields',fields:{name:'Enter another name'}}}})
    : route.continue());
  await dialog.getByRole('button',{name:'Save organization'}).click();
  await expect(dialog.getByText('Enter another name')).toBeVisible();
  await expect(name).toHaveValue('Retained draft');
  await page.keyboard.press('Escape');
  await dialog.getByRole('button',{name:'Discard changes'}).click();
  await expect(add).toBeFocused();
  await page.getByLabel('Search organizations').fill('Nothing matches this');
  await expect(page.getByRole('heading',{name:'No matching organizations'})).toBeVisible();
  services.expectedErrors.push({path:'/api/deals/nonexistent',status:404});
  await page.goto(services.url+'/deals/nonexistent');
  await expect(page.getByRole('heading',{name:'Deal not found'})).toBeVisible();
});
