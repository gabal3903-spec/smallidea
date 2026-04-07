const fs = require('fs');
const path = require('path');

describe('app config', () => {
  test('registers required pages and cloud capability', () => {
    const appJsonPath = path.join(__dirname, '../../miniprogram/app.json');
    const raw = fs.readFileSync(appJsonPath, 'utf8');
    const appJson = JSON.parse(raw);

    expect(appJson.cloud).toBe(true);
    expect(appJson.pages[0]).toBe('pages/customer/menu/menu');
    expect(appJson.pages).toContain('pages/customer/menu/menu');
    expect(appJson.pages).toContain('pages/customer/order-detail/order-detail');
    expect(appJson.pages).toContain('pages/admin/home/home');
    expect(appJson.pages).toContain('pages/admin/orders/orders');
    expect(appJson.pages).toContain('pages/admin/dishes/dishes');
  });
});
