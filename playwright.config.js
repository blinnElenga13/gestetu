// playwright.config.js – lance un serveur local avant les tests
export default {
testDir: 'tests',
testMatch: '*.spec.js',
use: { baseURL: 'http://localhost:8080/', viewport: { width: 390, height: 844 } },
webServer: { command: 'npx http-server -p 8080 -c-1 --silent', port: 8080, reuseExistingServer: true },
};
