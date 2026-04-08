const { computeCartSummary } = require('../../miniprogram/utils/cart');

describe('menu cart view model', () => {
  test('builds summary values from cart items', () => {
    const summary = computeCartSummary([
      { dishId: 'd1', qty: 1, priceCents: 1200 },
      { dishId: 'd2', qty: 2, priceCents: 800 }
    ]);

    expect(summary.itemCount).toBe(3);
    expect(summary.totalCents).toBe(2800);
  });
});
