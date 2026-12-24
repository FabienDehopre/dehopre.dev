import { expect, test } from '@playwright/test';

const PAGES = ['/', '/about', '/projects'];

test('navigate between pages without a missing file', async ({ page }) => {
  const failures: string[] = [];
  page.on('response', (response) => {
    if (response.status() >= 400) {
      failures.push(`${response.status()} ${response.url()}`);
    }
  });
  const navigation = page.getByRole('navigation');

  await page.goto('/about');
  await navigation.getByRole('link', { name: 'Projects' }).first().click();
  await expect(page.getByTestId('projectCard')).toHaveCount(6);
  await page.getByRole('link', { name: 'Home' }).first().click();
  await expect(page.getByRole('region', { name: 'Featured Projects' }).getByTestId('projectCard')).toHaveCount(3);

  expect(failures).toEqual([]);
});

for (const path of PAGES) {
  test(`serve the Open Graph image of ${path}`, async ({ page, request }) => {
    await page.goto(path);
    const imageUrl = await page.locator('meta[name="og:image"]').getAttribute('content');

    const response = await request.get(new URL(imageUrl ?? '').pathname);

    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toBe('image/png');
  });
}

test('answer an unknown URL with the not-found page and a 404', async ({ page }) => {
  const response = await page.goto('/does-not-exist');

  expect(response?.status()).toBe(404);
  expect(response?.headers()['cache-control']).toBe('no-store');
  await expect(page.getByRole('heading', { name: 'Oops' })).toBeVisible();
});

test('list only the pages in the sitemap', async ({ request }) => {
  const response = await request.get('/sitemap.xml');
  const sitemap = await response.text();

  const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url).pathname);

  expect(paths).toEqual(PAGES);
});

test('let browsers cache hashed assets but revalidate pages', async ({ page, request }) => {
  const response = await page.goto('/');
  const script = await page.locator('script[type="module"][src]').first().getAttribute('src');

  const asset = await request.get(script ?? '');

  expect(response?.headers()['cache-control']).toBe('public, max-age=0, must-revalidate');
  expect(asset.headers()['cache-control']).toBe('public, max-age=31536000, immutable');
});
