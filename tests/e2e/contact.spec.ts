import { test, expect } from '@playwright/test';

test('booking enquiries are validated before a single form submission', async ({
  page,
}) => {
  const submissions: URLSearchParams[] = [];
  await page.route('**/*', async (route) => {
    const request = route.request();
    if (request.method() !== 'POST') return route.continue();
    submissions.push(new URLSearchParams(request.postData() ?? ''));
    await route.fulfill({ status: 200, body: 'Received' });
  });
  await page.goto('/contact');
  const action = await page.locator('form').getAttribute('action');
  await page.getByRole('button', { name: 'Send enquiry' }).click();
  await expect(page.locator('#name-error')).not.toBeEmpty();
  await expect(page.locator('#email-error')).not.toBeEmpty();
  await expect(page.locator('#name')).toBeFocused();
  await page.getByLabel('Name *', { exact: true }).fill('Test Person');
  await page.getByLabel('Email *', { exact: true }).fill('test@example.com');
  await page.getByLabel('Project type').selectOption('commercial');
  await page
    .getByLabel('Message')
    .fill('A commercial shoot brief with usage details.');
  const send = page.getByRole('button', { name: 'Send enquiry' });
  const trap = page.locator('#website');
  await trap.evaluate((el: HTMLInputElement) => {
    el.value = 'spam';
  });
  await send.click();
  await expect(page.getByRole('status')).toContainText('Please check');
  expect(submissions).toHaveLength(0);
  await trap.evaluate((el: HTMLInputElement) => {
    el.value = '';
  });
  await send.click();
  if (!action) {
    await expect(page.getByRole('status')).toContainText(
      'currently unavailable',
    );
    expect(submissions).toHaveLength(0);
    return;
  }
  await expect(page).toHaveURL(action);
  expect(submissions).toHaveLength(1);
  expect(submissions[0].get('email')).toBe('test@example.com');
  expect(submissions[0].get('message')).toBe(
    'A commercial shoot brief with usage details.',
  );
  if (action.startsWith('https://formsubmit.co/')) {
    expect(submissions[0].get('_subject')).toContain('Booking enquiry');
    expect(submissions[0].get('_honey')).toBe('');
    expect(submissions[0].has('website')).toBe(false);
  }
});
