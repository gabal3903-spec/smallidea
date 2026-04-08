const { buildOrderDraft, toPositiveInt } = require('../../cloudfunctions/createOrder/service');

describe('createOrder service', () => {
  test('recalculates total and snapshots dish fields', () => {
    const result = buildOrderDraft({
      storeId: 's1',
      tableNo: 'A08',
      remark: 'no spicy',
      openid: 'u1',
      cartItems: [{ dishId: 'd1', qty: 2 }],
      dishMap: {
        d1: { _id: 'd1', name: 'dish-a', priceCents: 2800, status: 'on' }
      },
      nowISO: '2026-04-07T12:00:00.000Z'
    });

    expect(result.order.totalAmountCents).toBe(5600);
    expect(result.order.status).toBe('\u5f85\u63a5\u5355');
    expect(result.order.paymentMethod).toBe('offline');
    expect(result.items).toEqual([
      {
        dishId: 'd1',
        dishNameSnapshot: 'dish-a',
        dishPriceSnapshot: 2800,
        qty: 2,
        subtotal: 5600
      }
    ]);
  });

  test('throws when dish is missing or off sale', () => {
    expect(() =>
      buildOrderDraft({
        storeId: 's1',
        tableNo: 'A08',
        remark: '',
        openid: 'u1',
        cartItems: [{ dishId: 'missing', qty: 1 }],
        dishMap: {},
        nowISO: '2026-04-07T12:00:00.000Z'
      })
    ).toThrow('dish unavailable: missing');

    expect(() =>
      buildOrderDraft({
        storeId: 's1',
        tableNo: 'A08',
        remark: '',
        openid: 'u1',
        cartItems: [{ dishId: 'off-1', qty: 1 }],
        dishMap: {
          'off-1': { _id: 'off-1', name: 'dish-off', priceCents: 1800, status: 'off' }
        },
        nowISO: '2026-04-07T12:00:00.000Z'
      })
    ).toThrow('dish unavailable: off-1');
  });

  test('throws when cart is empty or required fields missing', () => {
    expect(() =>
      buildOrderDraft({
        storeId: 's1',
        tableNo: 'A08',
        openid: 'u1',
        cartItems: [],
        dishMap: {},
        nowISO: '2026-04-07T12:00:00.000Z'
      })
    ).toThrow('cart is empty');

    expect(() =>
      buildOrderDraft({
        storeId: '',
        tableNo: 'A08',
        openid: 'u1',
        cartItems: [{ dishId: 'd1', qty: 1 }],
        dishMap: { d1: { _id: 'd1', name: 'dish-a', priceCents: 1000, status: 'on' } },
        nowISO: '2026-04-07T12:00:00.000Z'
      })
    ).toThrow('storeId is required');
  });

  test('validates positive integers for qty and price', () => {
    expect(() => toPositiveInt(0, 'qty')).toThrow('qty must be a positive integer');
    expect(() =>
      buildOrderDraft({
        storeId: 's1',
        tableNo: 'A08',
        openid: 'u1',
        cartItems: [{ dishId: 'd1', qty: 1.5 }],
        dishMap: { d1: { _id: 'd1', name: 'dish-a', priceCents: 1000, status: 'on' } },
        nowISO: '2026-04-07T12:00:00.000Z'
      })
    ).toThrow('qty must be a positive integer');

    expect(() =>
      buildOrderDraft({
        storeId: 's1',
        tableNo: 'A08',
        openid: 'u1',
        cartItems: [{ dishId: 'd1', qty: 1 }],
        dishMap: { d1: { _id: 'd1', name: 'dish-a', priceCents: -10, status: 'on' } },
        nowISO: '2026-04-07T12:00:00.000Z'
      })
    ).toThrow('dish price must be a positive integer');
  });
});
