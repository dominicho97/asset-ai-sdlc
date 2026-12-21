import { expect, fixtureHeaders, test } from './fixtures/services';

test('workspace search ignores table filters and finds all record types by mixed-case name', async ({page,services})=>{
  const contactResponse=await page.request.post(services.url+'/api/contacts',{
    headers:fixtureHeaders,data:{name:'Searchable teammate',status:'lead'},
  });
  expect(contactResponse.ok()).toBeTruthy();
  await page.goto(services.url+'/contacts');
  await page.getByRole('combobox',{name:'Filter by status'}).selectOption('customer');
  const search=page.getByRole('combobox',{name:'Search records'});
  await search.fill('aBLe tEaM');
  await expect(page.getByRole('option',{name:'Searchable teammate Contact'})).toBeVisible();
  await search.press('ArrowDown');
  await search.press('Enter');
  await expect(page.getByRole('heading',{name:'Searchable teammate'})).toBeVisible();
  await search.fill('sTaR StU');
  await expect(page.getByRole('option',{name:'Northstar Studio Organization'})).toBeVisible();
  await page.getByRole('option',{name:'Northstar Studio Organization'}).click();
  await expect(page.getByRole('heading',{name:'Northstar Studio'})).toBeVisible();
  await search.fill('cESs rEv');
  await expect(page.getByRole('option',{name:'Process review Deal'})).toBeVisible();
  await page.getByRole('option',{name:'Process review Deal'}).click();
  await expect(page.getByRole('heading',{name:'Process review'})).toBeVisible();
  await search.fill('no matching record at all');
  await expect(page.getByText('No records found')).toBeVisible();
  await search.press('Escape');
  await expect(search).toBeFocused();
  await expect(page.getByRole('listbox',{name:'Search results'})).toHaveCount(0);
});
