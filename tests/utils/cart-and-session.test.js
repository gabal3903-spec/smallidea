const { yuanToCents, centsToYuan } = require('../../miniprogram/utils/currency');
const { upsertCartItem, computeCartSummary } = require('../../miniprogram/utils/cart');
const { parseSceneParams } = require('../../miniprogram/utils/session');

describe('frontend shared utilities', () => {
  test('converts between yuan and cents', () => {
    expect(yuanToCents('12.30')).toBe(1230);
    expect(centsToYuan(1230)).toBe('12.30');
  });

  test('handles invalid currency values safely', () => {
    expect(yuanToCents('abc')).toBe(0);
    expect(yuanToCents('')).toBe(0);
    expect(yuanToCents('12abc')).toBe(0);
    expect(centsToYuan('abc')).toBe('0.00');
  });

  test('upserts cart items and computes cart summary', () => {
    const cart = [];
    const nextCart = upsertCartItem(cart, { dishId: 'd1', name: 'dish-a', priceCents: 2800 }, 2);
    const updatedCart = upsertCartItem(nextCart, { dishId: 'd1', name: 'dish-a', priceCents: 2800 }, 1);
    const summary = computeCartSummary(updatedCart);

    expect(updatedCart).toEqual([
      {
        dishId: 'd1',
        name: 'dish-a',
        priceCents: 2800,
        qty: 3
      }
    ]);
    expect(summary.itemCount).toBe(3);
    expect(summary.totalCents).toBe(8400);
  });

  test('removes cart item when quantity goes to zero', () => {
    const cart = upsertCartItem([], { dishId: 'd1', name: 'dish-a', priceCents: 2800 }, 1);
    const removed = upsertCartItem(cart, { dishId: 'd1', name: 'dish-a', priceCents: 2800 }, -1);
    expect(removed).toEqual([]);
  });

  test('ignores invalid cart updates and invalid summary rows', () => {
    const base = [{ dishId: 'd1', name: 'dish-a', priceCents: 1000, qty: 1 }];
    const unchangedByDelta = upsertCartItem(base, { dishId: 'd1', name: 'dish-a', priceCents: 1000 }, 1.5);
    const unchangedByPrice = upsertCartItem(base, { dishId: 'd2', name: 'dish-b', priceCents: 'bad' }, 1);
    const summary = computeCartSummary([
      { dishId: 'd1', name: 'dish-a', priceCents: 1000, qty: 2 },
      { dishId: 'x', name: 'bad-row', priceCents: 'oops', qty: 1 }
    ]);

    expect(unchangedByDelta).toEqual(base);
    expect(unchangedByPrice).toEqual(base);
    expect(summary).toEqual({ itemCount: 2, totalCents: 2000 });
  });

  test('parses scene params into an object', () => {
    expect(parseSceneParams('storeId=s1&tableNo=A08')).toEqual({
      storeId: 's1',
      tableNo: 'A08'
    });
  });

  test('returns empty params on malformed encoded scene', () => {
    expect(parseSceneParams('%E0%A4%A')).toEqual({
      storeId: '',
      tableNo: ''
    });
  });
});
