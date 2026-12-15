// Pruebas de extremo a extremo (E2E): navegador real contra la aplicación de Ciber Sudoku 2077.
// Ejecuta:  npm run test:e2e   (la primera vez: npx playwright install chromium)
import { expect, test } from '@playwright/test';

test('muestra la portada de Ciber Sudoku 2077 sin errores de consola', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.goto('/');

  await expect(page.getByRole('heading', { level: 1, name: 'Ciber Sudoku 2077' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: /Estadísticas/ })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: /Catálogo de retos/ })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: /Partidas recientes/ })).toBeVisible();

  await expect(page.locator('#stats-summary .stat-card')).toHaveCount(4);
  expect(errors).toEqual([]);
});

test('el endpoint /api/health responde ok', async ({ request }) => {
  const response = await request.get('/api/health');
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ status: 'ok' });
});
