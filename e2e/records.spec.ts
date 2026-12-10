import {test,expect} from './fixtures/services';
test('organization CRUD, sort, search, cancellation and restart persistence',async({page,services})=>{
  await page.goto(`${services.url}/organizations`);
  await page.getByRole('button',{name:'Add organization',exact:true}).click();
  await page.getByLabel('Name (required)').fill('Browser Example');await page.getByLabel('Industry').fill('Testing');
  await page.getByRole('button',{name:'Save organization'}).click();await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByLabel('Search organizations').fill('browser example');await page.getByRole('link',{name:'Browser Example'}).click();
  await page.getByRole('button',{name:'Edit organization'}).click();await page.getByLabel('Name (required)').fill('Browser Revised');await page.getByRole('button',{name:'Save organization'}).click();
  await expect(page.getByRole('heading',{name:'Browser Revised'})).toBeVisible();await page.reload();await expect(page.getByRole('heading',{name:'Browser Revised'})).toBeVisible();const detailUrl=page.url();await page.goto('about:blank');await services.restart();await page.goto(detailUrl);await expect(page.getByRole('heading',{name:'Browser Revised'})).toBeVisible();
  await page.getByRole('button',{name:'Delete organization'}).click();await expect(page.getByRole('button',{name:'Cancel'})).toBeFocused();await page.keyboard.press('Shift+Tab');await expect(page.getByRole('button',{name:'Delete',exact:true})).toBeFocused();await page.getByRole('button',{name:'Cancel'}).click();await expect(page.getByRole('heading',{name:'Browser Revised'})).toBeVisible();
  await page.getByRole('button',{name:'Delete organization'}).click();await page.getByRole('button',{name:'Delete',exact:true}).click();await expect(page).toHaveURL(`${services.url}/organizations`);await page.getByLabel('Search organizations').fill('Browser Revised');await expect(page.getByText('No matching organizations')).toBeVisible();
});
