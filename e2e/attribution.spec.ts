import { expect, fixtureHeaders, signInAs, test } from './fixtures/services';

test('two signed-in users share records and keep the original creator', async ({page,browser,services})=>{
  const create = async (resource:string,data:object) => {
    const response=await page.request.post(services.url+'/api/'+resource,{headers:fixtureHeaders,data});
    expect(response.ok()).toBeTruthy();
    return (await response.json()).item.id as string;
  };
  const organization=await create('organizations',{name:'Shared account'});
  const contact=await create('contacts',{name:'Shared contact',organization_id:organization});
  const deal=await create('deals',{
    name:'Shared deal',organization_id:organization,main_contact_id:contact,
    value_cents:10000,expected_close_date:'2026-12-20',
  });
  await create('activities',{type:'note',description:'Shared note',deal_id:deal});
  const context=await browser.newContext({storageState:{cookies:[],origins:[]}});
  try {
    const second=await context.newPage();
    await second.goto(services.url+'/organizations/'+organization);
    await signInAs(second,'sam');
    await expect(second.getByText('Alex Rivera',{exact:true})).toBeVisible();
    await second.getByRole('button',{name:'Edit organization'}).click();
    await second.getByLabel('Name (required)').fill('Shared account revised');
    await second.getByRole('button',{name:'Save organization'}).click();
    await expect(second.getByRole('heading',{name:'Shared account revised'})).toBeVisible();
    await expect(second.getByText('Alex Rivera',{exact:true})).toBeVisible();
    await second.goto(services.url+'/contacts/'+contact);
    await expect(second.getByText('Alex Rivera',{exact:true})).toBeVisible();
    await second.goto(services.url+'/deals/'+deal);
    await expect(second.getByText('Alex Rivera',{exact:true})).toBeVisible();
    await expect(second.getByText('Added by Alex Rivera',{exact:true})).toBeVisible();
    await second.goto(services.url+'/organizations');
    await second.getByRole('link',{name:'Northstar Studio'}).click();
    await expect(second.getByText('Sample data',{exact:true})).toBeVisible();
  } finally {
    await context.close();
  }
});
