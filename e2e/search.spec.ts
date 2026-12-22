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

test('keyboard search keeps the active option visible in a long result list', async ({ page, services }) => {
  await page.goto(services.url);
  const search = page.getByRole('combobox', { name: 'Search records' });
  await search.fill('a');

  const options = page.getByRole('option');
  await expect(options.nth(19)).toBeAttached();
  for (let index = 0; index < 20; index++) {
    await search.press('ArrowDown');
  }

  const selected = page.getByRole('option', { selected: true });
  await expect(options.nth(19)).toHaveAttribute('aria-selected', 'true');
  await expect(search).toBeFocused();
  await expect.poll(() => selected.evaluate(option => {
    const panelBounds = option.closest('.workspace-search-results')!.getBoundingClientRect();
    const optionBounds = option.getBoundingClientRect();
    return optionBounds.top >= panelBounds.top && optionBounds.bottom <= panelBounds.bottom;
  })).toBe(true);
});
