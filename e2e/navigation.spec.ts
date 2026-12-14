import {test, expect} from './fixtures/services';

test('all sections and record links open directly and after refresh',async({page,services})=>{
  await page.goto(services.url);
  await expect(page.getByRole('heading',{name:'Dashboard',exact:true})).toBeVisible();
  for (const [section,name] of [['Organizations','Northstar Studio'],['Contacts','Alex Morgan'],['Deals','Annual renewal']]) {
    await page.getByRole('navigation').getByRole('link',{name:section,exact:true}).click();
    await expect(page.getByRole('heading',{name:section,exact:true})).toBeVisible();
    await page.getByRole('link',{name,exact:true}).first().click();
    await expect(page.getByRole('heading',{name,exact:true})).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading',{name,exact:true})).toBeVisible();
  }
  await page.getByRole('navigation').getByRole('link',{name:'Pipeline',exact:true}).click();
  await expect(page.getByRole('region',{name:'Won',exact:true})).toBeVisible();
});
