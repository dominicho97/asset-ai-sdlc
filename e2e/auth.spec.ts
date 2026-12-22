import { expect, fixtureHeaders, signInAs, test } from './fixtures/services';

test.use({ signedIn: false });

test('sign-in from an unknown workspace URL opens Dashboard', async ({page, services})=>{
  await page.goto(services.url+'/missing-workspace-page');
  await expect(page.getByRole('heading',{name:'Sign in'})).toBeVisible();
  await signInAs(page);
  await expect(page).toHaveURL(services.url+'/');
  await expect(page.getByRole('heading',{name:'Dashboard',exact:true})).toBeVisible();
});

test('sign-in restores a deep link and sign-out hides workspace data', async ({page, services})=>{
  expect((await page.request.get(services.url+'/api/health')).status()).toBe(401);
  expect((await page.request.get(services.url+'/api/health',{headers:fixtureHeaders})).ok()).toBeTruthy();
  const rows=await (await page.request.get(services.url+'/api/organizations',{headers:fixtureHeaders})).json();
  const organization=rows.items[0];
  const target=services.url+'/organizations/'+organization.id;
  await page.goto(target);
  await expect(page.getByRole('heading',{name:'Sign in'})).toBeVisible();
  await expect(page.getByRole('navigation')).toHaveCount(0);
  services.expectedErrors.push({path:'/auth/test/auth/v1/token?grant_type=password',status:400});
  await page.getByLabel('Email',{exact:true}).fill('alex@example.test');
  await page.getByLabel('Password',{exact:true}).fill('wrong');
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  await expect(page.getByRole('alert')).toHaveText('Email or password is incorrect.');
  await signInAs(page);
  await expect(page.getByRole('heading',{name:organization.name,exact:true})).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading',{name:organization.name,exact:true})).toBeVisible();
  await page.getByRole('navigation').getByRole('link',{name:'Dashboard'}).click();
  await page.getByRole('button',{name:'User menu'}).click();
  await page.getByRole('menuitem',{name:'Sign out',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Sign in'})).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading',{name:'Sign in'})).toBeVisible();
  await page.reload();
  await expect(page.getByRole('navigation')).toHaveCount(0);
});

test('an expired stored session returns to sign-in', async ({page,services})=>{
  services.expectedErrors.push({path:'/auth/test/auth/v1/token?grant_type=refresh_token',status:400});
  await page.addInitScript(()=>{
    if(location.hostname!=='127.0.0.1' || sessionStorage.getItem('expiry-tested')) return;
    sessionStorage.setItem('expiry-tested','1');
    localStorage.setItem('accountable-auth',JSON.stringify({
      access_token:'expired',refresh_token:'expired',expires_at:1,
      user:{id:'alex',email:'alex@example.test',user_metadata:{}},
    }));
  });
  await page.goto(services.url+'/deals');
  await expect(page.getByRole('heading',{name:'Sign in'})).toBeVisible();
  await expect(page.getByRole('navigation')).toHaveCount(0);
});
