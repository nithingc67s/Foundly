import { test, expect } from '@playwright/test';

test.describe('Foundly End-to-End Workflows', () => {
  test('homepage loads live listings, submits lost & found reports, searches, claims, tracks, and verifies admin protection', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Lost something/i })).toBeVisible();

    // Verify navigation and report lost workflow
    await page.getByRole('link', { name: 'Report Lost', exact: true }).first().click();
    await page.fill('#lost-itemName', 'Titanium Keyring E2E');
    await page.fill('#lost-location', 'Westlake Concourse');
    await page.fill('#lost-description', 'Lost titanium keyring with two brass office keys near exit B.');
    await page.fill('#lost-contactName', 'Jordan Playwright');
    await page.fill('#lost-contactDetails', 'jordan.e2e@example.com');
    await page.getByRole('button', { name: 'Submit Lost Report' }).click();

    await expect(page.getByText('Lost Report Submitted')).toBeVisible();
    const lostRef = await page.locator('p.font-mono-tabular').first().innerText();
    expect(lostRef).toMatch(/^FND-/);

    // Report found item
    await page.getByRole('link', { name: 'Report Found', exact: true }).first().click();
    await page.fill('#found-itemName', 'Green Canvas Satchel E2E');
    await page.fill('#found-location', 'Main Library Atrium');
    await page.fill('#found-description', 'Found canvas satchel resting near north stairs.');
    await page.fill('#found-contactName', 'Atrium Desk');
    await page.fill('#found-contactDetails', 'atrium@example.com');
    await page.fill('#found-secret', 'Contains red sketchbook inside front pocket');
    await page.getByRole('button', { name: 'Publish Found Item' }).click();

    await expect(page.getByText('Found Item Published')).toBeVisible();
    const foundRef = await page.locator('p.font-mono-tabular').first().innerText();

    // Search and open item details
    await page.goto('/explore');
    await page.fill('input[aria-label="Search keyword"]', 'Green Canvas Satchel E2E');
    await page.getByRole('button', { name: 'Apply Filters' }).click();
    await page.getByText('Green Canvas Satchel E2E').first().click();

    await expect(page.getByRole('heading', { name: 'Green Canvas Satchel E2E' })).toBeVisible();

    // Submit ownership claim
    await page.getByRole('link', { name: /Claim This Item/i }).click();
    await page.fill('#claim-name', 'Owner E2E');
    await page.fill('#claim-contact', 'owner.e2e@example.com');
    await page.fill('#claim-characteristics', 'Red spiral sketchbook inside the front zippered pouch.');
    await page.getByRole('button', { name: 'Submit Verification Claim' }).click();
    await expect(page.getByText('Ownership Claim Received')).toBeVisible();

    // Track report public timeline
    await page.goto(`/track?ref=${encodeURIComponent(foundRef)}`);
    await expect(page.getByText('Claim received')).toBeVisible();

    // Admin route requires authentication before showing moderation controls
    await page.goto('/admin');
    await expect(page.getByRole('button', { name: /Sign In|Initialize/i })).toBeVisible();
  });
});
