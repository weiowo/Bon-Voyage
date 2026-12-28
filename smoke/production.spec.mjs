import { test as base, expect } from '@playwright/test';

// Requests that would change production data, or count these visits in Google Analytics.
const BLOCKED = [
  /firestore\.googleapis\.com\/.*(\/Write\/|\/Commit|:commit|:batchWrite)/,
  /identitytoolkit\.googleapis\.com\/.*accounts:(signUp|update|delete)/,
  /(googletagmanager|google-analytics)\.com\//,
];

// Services the pages cannot work without. Photos from Wikimedia and the like may fail.
const isEssential = (url, baseURL) => url.startsWith(baseURL)
  || /^https:\/\/(firestore|identitytoolkit|securetoken|maps)\.googleapis\.com\//.test(url);

/** `page` that cannot write, and fails the test on script errors or broken essential requests. */
const test = base.extend({
  page: async ({ page, baseURL }, use) => {
    const problems = [];
    await Promise.all(BLOCKED.map((url) => page.route(url, (route) => route.abort())));
    page.on('pageerror', (error) => problems.push(`script error: ${error.message}`));
    page.on('console', (message) => {
      // Failed requests are judged by URL below.
      if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) {
        problems.push(`console error: ${message.text()}`);
      }
    });
    page.on('response', (response) => {
      if (response.status() >= 400 && isEssential(response.url(), baseURL)) {
        problems.push(`HTTP ${response.status()}: ${response.url().split('?')[0]}`);
      }
    });
    await use(page);
    expect(problems, 'errors while the page was open').toEqual([]);
  },
});

const open = (page, path) => page.goto(path, { waitUntil: 'domcontentloaded' });
const storyLinks = (page) => page.locator('a[href*="/article?art_id="]');

/** Guides listed by the site's own search index, so renaming one does not break the tests. */
async function searchIndex(request, kind) {
  const response = await request.get('/api/search-index');
  expect(response.status()).toBe(200);
  const items = (await response.json()).items.filter((item) => item.kind === kind);
  expect(items.length).toBeGreaterThan(0);
  return items;
}

test('home shows the hero and stories from Firestore', async ({ page }) => {
  await open(page, '/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('去哪裡');
  await expect(storyLinks(page).first()).toBeAttached();
});

test('guides list shows every written guide', async ({ page, request }) => {
  const posts = await searchIndex(request, 'post');
  await open(page, '/guides');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('旅遊攻略');
  await Promise.all(posts.map(({ href }) => (
    expect(page.locator(`main a[href="${href}"]`).first()).toBeAttached()
  )));
});

test('a written guide shows its full article', async ({ page, request }) => {
  const [post] = await searchIndex(request, 'post');
  await open(page, post.href);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(post.title);
  expect((await page.locator('main').innerText()).length).toBeGreaterThan(1000);
});

test('a trip guide shows its day-by-day route', async ({ page, request }) => {
  const [guide] = await searchIndex(request, 'guide');
  await open(page, guide.href);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(guide.title);
  await expect(page.getByRole('heading', { name: '每日行程' })).toBeVisible();
});

test('stories load from Firestore, and one opens', async ({ page }) => {
  await open(page, '/all-articles');
  const featured = storyLinks(page).first();
  await expect(featured).toBeVisible();
  const title = await featured.getByRole('heading').innerText();
  await open(page, await featured.getAttribute('href'));
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
  await expect(page.locator('#day-1')).toBeVisible();
});

test('my trips asks signed-out visitors to sign in', async ({ page }) => {
  await open(page, '/my-schedules');
  await expect(page.locator('#auth-email')).toBeVisible();
});

test('my trips finishes loading for a signed-in user', async ({ page }) => {
  const { SMOKE_TEST_EMAIL: email, SMOKE_TEST_PASSWORD: password } = process.env;
  test.skip(!email || !password, 'SMOKE_TEST_EMAIL and SMOKE_TEST_PASSWORD are not set');

  await open(page, '/my-schedules');
  await page.locator('#auth-email').fill(email);
  await page.locator('#auth-password').fill(password);
  await page.locator('#auth-password').press('Enter');

  const main = page.locator('main');
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('我的行程');
  // Either the trips or the "no trips yet" message, never an endless 載入中….
  await expect(main.locator('[role="button"]').or(main.getByText('還沒有行程')).first()).toBeVisible();
  await expect(main.getByText('載入中…')).toHaveCount(0);
});
