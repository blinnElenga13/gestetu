// Test de bout en bout : npm run e2e
import { test, expect } from '@playwright/test';
test('ajouter un étudiant puis l’utiliser hors ligne', async ({ page, context }) => {
await page.goto('./');
await expect(page.locator('#liste li')).toHaveCount(8);
await page.click('a[href="#/ajout"]');
await page.fill('[name=matricule]', 'GL3-005');
await page.fill('[name=nom]', 'Nkouka');
await page.fill('[name=prenom]', 'Josué');
await page.click('#formulaire button[type=submit]');
await expect(page.locator('#liste li')).toHaveCount(9);
await page.fill('#recherche', 'nkouka');
await expect(page.locator('#liste li')).toHaveCount(1);
await page.evaluate(() => navigator.serviceWorker.ready); // service worker installé
await context.setOffline(true);
await page.reload();
await expect(page.locator('#liste li')).toHaveCount(9); // données et interface disponibles
await expect(page.locator('#reseau')).toHaveText('Hors ligne');
});
