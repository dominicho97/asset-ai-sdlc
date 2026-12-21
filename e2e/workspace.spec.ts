import { type Locator, type Page } from '@playwright/test';
import { test, expect, pickUpWithKeyboard, fixtureHeaders } from './fixtures/services';

async function openBoard(page: Page, url: string) {
  await page.goto(`${url}/feasibility`);
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByLabel('Saved order')).toContainText('"New":["A","B","C"]');
}

function liveDragStatus(page: Page) {
  return page.locator('[aria-live="assertive"]');
}

async function dragCard(page: Page, id: string, target: Locator, targetId: string, heightFraction = 0.5) {
  await test.step(`Drag ${id} to ${targetId}`, async () => {
    const handle = page.getByRole('button', { name: `Move ${id}`, exact: true });
    const card = page.locator(`[data-card="${id}"]`);
    await handle.hover();
    const [handleBox, cardBox, targetBox] = await Promise.all([
      handle.boundingBox(), card.boundingBox(), target.boundingBox(),
    ]);
    if (!handleBox || !cardBox || !targetBox) throw new Error('Missing drag geometry');
    const x = handleBox.x + handleBox.width / 2;
    const y = handleBox.y + handleBox.height / 2;
    // dnd-kit compares card centers. Keep the grab offset when moving to the target.
    const destX = targetBox.x + targetBox.width / 2 + x - (cardBox.x + cardBox.width / 2);
    const destY = targetBox.y + targetBox.height * heightFraction + y - (cardBox.y + cardBox.height / 2);
    await expect.poll(
      () => handle.evaluate((element, point) =>
        element.contains(document.elementFromPoint(point.x, point.y)), { x, y }),
      { message: `The pickup point hits the Move ${id} handle` },
    ).toBe(true);
    await page.mouse.move(x, y);
    await page.mouse.down();
    try {
      // Let Chrome process the press before sending the movement that activates the sensor.
      await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => resolve())));
      await page.mouse.move(x + 24, y, { steps: 4 });
      await expect(handle, 'The pointer sensor picked up the card').toHaveAttribute('aria-pressed', 'true');
      await page.mouse.move(destX, destY, { steps: 12 });
      await expect(liveDragStatus(page), 'dnd-kit selected the intended drop target')
        .toHaveText(`Draggable item ${id} was moved over droppable area ${targetId}.`);
    } finally {
      await page.mouse.up();
    }
    await expect(handle).not.toHaveAttribute('aria-pressed', 'true');
  });
}

test('local smoke, cold-cache assets and owned backend restart', async ({ page, services }) => {
  await page.route('**/*', route =>
    new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort(),
  );
  await page.goto(services.url);
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
  await services.restart();
  expect((await page.request.get(`${services.url}/api/health`, {headers:fixtureHeaders})).ok()).toBeTruthy();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Current pipeline' })).toBeVisible();
});

test('board scrolls and accepts pointer and keyboard placement', { tag: '@drag-regression' }, async ({ page, services }) => {
  await openBoard(page, services.url);
  const a = page.getByRole('button', { name: 'Move A', exact: true });
  await pickUpWithKeyboard(a);
  await page.keyboard.press('ArrowDown');
  await expect(liveDragStatus(page)).toHaveText('Draggable item A was moved over droppable area B.');
  await page.keyboard.press('Space');
  await expect(page.getByLabel('Saved order')).toContainText('"New":["B","A","C"]');
  await expect(a).not.toHaveAttribute('aria-pressed', 'true');

  const proposal = page.locator('[data-column="Proposal"]');
  await dragCard(page, 'A', proposal, 'Proposal', 0.3);
  await expect(proposal.locator('[data-card="A"]')).toBeVisible();

  const board = page.locator('.board');
  await page.getByRole('heading', { name: /^Lost/ }).scrollIntoViewIfNeeded();
  await expect.poll(() => board.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
});

test('arbitrary pointer insertion first, middle, last and same-column order', { tag: '@drag-regression' }, async ({ page, services }) => {
  await page.setViewportSize({ width: 1600, height: 1100 });
  await openBoard(page, services.url);
  const order = page.getByLabel('Saved order');
  const card = (id: string) => page.locator(`[data-card="${id}"]`);

  await dragCard(page, 'A', card('D'), 'D', 0.7);
  await expect(order).toContainText('"Qualified":["D","A","E"]');
  await dragCard(page, 'B', card('D'), 'D', 0.3);
  await expect(order).toContainText('"Qualified":["B","D","A","E"]');
  await dragCard(page, 'C', card('E'), 'E', 0.7);
  await expect(order).toContainText('"Qualified":["B","D","A","E","C"]');
  await dragCard(page, 'E', card('B'), 'B');
  await expect(order).toContainText('"Qualified":["E","B","D","A","C"]');
});
