import {test, expect} from './fixtures/services';

test('log each activity type, edit the follow-up and see the deal event on its contact', async ({page, services})=>{
  await page.goto(services.url+'/deals');
  await page.getByRole('link',{name:'Annual renewal',exact:true}).click();
  const dialog = page.getByRole('dialog');
  for (const kind of ['note','call','email']) {
    await page.getByRole('button',{name:'Log activity'}).click();
    await dialog.getByLabel('Activity type').selectOption(kind);
    await dialog.getByLabel('Description (required)').fill('Browser '+kind);
    await dialog.getByLabel('Follow-up date').fill('2026-12-10');
    await dialog.getByRole('button',{name:'Save activity'}).click();
    await expect(page.getByText('Browser '+kind,{exact:true})).toBeVisible();
  }
  const email = page.getByRole('listitem').filter({hasText:'Browser email'});
  await email.getByRole('button',{name:'Complete follow-up'}).click();
  await expect(email.getByRole('button',{name:'Reopen follow-up'})).toBeVisible();
  await email.getByRole('button',{name:'Edit activity'}).click();
  await dialog.getByLabel('Description (required)').fill('Updated email');
  await dialog.getByRole('button',{name:'Save activity'}).click();
  const updated = page.getByRole('listitem').filter({hasText:'Updated email'});
  await expect(updated).toBeVisible();
  await page.locator('dd a[href^="/contacts/"]').click();
  await expect(updated).toHaveCount(1);
  await updated.getByRole('button',{name:'Delete activity'}).click();
  await dialog.getByRole('button',{name:'Delete',exact:true}).click();
  await expect(updated).toHaveCount(0);
});
