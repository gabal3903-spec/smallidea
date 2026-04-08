const {
  ALLOWED_TRANSITIONS,
  assertTransition,
  paginateOrders
} = require('../../cloudfunctions/listOrders/service');
const { assertStaffRole } = require('../../cloudfunctions/shared/auth');

describe('order management service', () => {
  test('exposes allowed transition mapping with expected states', () => {
    expect(ALLOWED_TRANSITIONS).toEqual({
      '\u5f85\u63a5\u5355': ['\u5236\u4f5c\u4e2d'],
      '\u5236\u4f5c\u4e2d': ['\u5df2\u5b8c\u6210'],
      '\u5df2\u5b8c\u6210': []
    });
  });

  test('allows valid transitions and rejects invalid or unknown transitions', () => {
    expect(() => assertTransition('\u5f85\u63a5\u5355', '\u5236\u4f5c\u4e2d')).not.toThrow();
    expect(() => assertTransition('\u5236\u4f5c\u4e2d', '\u5df2\u5b8c\u6210')).not.toThrow();

    expect(() => assertTransition('\u5df2\u5b8c\u6210', '\u5f85\u63a5\u5355')).toThrow('invalid transition');
    expect(() => assertTransition('\u672a\u77e5\u72b6\u6001', '\u5f85\u63a5\u5355')).toThrow('invalid transition');
  });

  test('paginates orders by createdAt descending', () => {
    const result = paginateOrders(
      [
        { _id: 'o1', createdAt: '2026-04-07T10:00:00.000Z' },
        { _id: 'o2', createdAt: '2026-04-07T12:00:00.000Z' },
        { _id: 'o3', createdAt: '2026-04-07T11:00:00.000Z' }
      ],
      2,
      2
    );

    expect(result.total).toBe(3);
    expect(result.page).toBe(2);
    expect(result.pageSize).toBe(2);
    expect(result.items.map((item) => item._id)).toEqual(['o1']);
  });

  test('keeps a stable order when createdAt values are the same', () => {
    const result = paginateOrders(
      [
        { _id: 'o1', createdAt: '2026-04-07T10:00:00.000Z' },
        { _id: 'o2', createdAt: '2026-04-07T10:00:00.000Z' },
        { _id: 'o3', createdAt: '2026-04-07T10:00:00.000Z' }
      ],
      1,
      3
    );

    expect(result.items.map((item) => item._id)).toEqual(['o3', 'o2', 'o1']);
  });

  test('assertStaffRole returns staff record when the user belongs to the store', async () => {
    const getMock = jest.fn().mockResolvedValue({
      data: [{ _id: 'staff-1', storeId: 's1', openid: 'u1' }]
    });
    const db = {
      collection: jest.fn(() => ({
        where: jest.fn(() => ({ get: getMock }))
      }))
    };

    const result = await assertStaffRole({ db, storeId: 's1', openid: 'u1' });

    expect(result).toEqual({ _id: 'staff-1', storeId: 's1', openid: 'u1' });
  });

  test('assertStaffRole rejects when the user is not a staff member', async () => {
    const getMock = jest.fn().mockResolvedValue({ data: [] });
    const db = {
      collection: jest.fn(() => ({
        where: jest.fn(() => ({ get: getMock }))
      }))
    };

    await expect(assertStaffRole({ db, storeId: 's1', openid: 'u1' })).rejects.toThrow('permission denied');
  });

  test('listOrders returns paginated store orders after staff authorization', async () => {
    jest.resetModules();

    const staffGetMock = jest.fn().mockResolvedValue({
      data: [{ _id: 'staff-1', storeId: 's1', openid: 'u1' }]
    });
    const ordersGetMock = jest.fn().mockResolvedValue({
      data: [
        { _id: 'o1', storeId: 's1', status: '\u5f85\u63a5\u5355', createdAt: '2026-04-07T10:00:00.000Z' },
        { _id: 'o2', storeId: 's1', status: '\u5f85\u63a5\u5355', createdAt: '2026-04-07T12:00:00.000Z' },
        { _id: 'o3', storeId: 's1', status: '\u5f85\u63a5\u5355', createdAt: '2026-04-07T11:00:00.000Z' }
      ]
    });

    const collectionMock = jest.fn((name) => {
      if (name === 'staff_users') {
        return {
          where: jest.fn(() => ({ get: staffGetMock }))
        };
      }
      if (name === 'orders') {
        return {
          where: jest.fn(() => ({ get: ordersGetMock }))
        };
      }
      throw new Error(`unknown collection: ${name}`);
    });

    jest.doMock('wx-server-sdk', () => ({
      init: jest.fn(),
      DYNAMIC_CURRENT_ENV: 'test-env',
      getWXContext: jest.fn(() => ({ OPENID: 'u1' })),
      database: () => ({ collection: collectionMock })
    }), { virtual: true });

    const { main } = require('../../cloudfunctions/listOrders/index');
    const result = await main({ storeId: 's1', status: '\u5f85\u63a5\u5355', page: 1, pageSize: 2 });

    expect(result.code).toBe(0);
    expect(result.data.total).toBe(3);
    expect(result.data.items.map((item) => item._id)).toEqual(['o2', 'o3']);
  });

  test('listOrders rejects spoofed openid from event payload', async () => {
    jest.resetModules();

    const staffGetMock = jest.fn().mockResolvedValue({ data: [] });
    const ordersGetMock = jest.fn().mockResolvedValue({ data: [] });

    const collectionMock = jest.fn((name) => {
      if (name === 'staff_users') {
        return {
          where: jest.fn(() => ({ get: staffGetMock }))
        };
      }
      if (name === 'orders') {
        return {
          where: jest.fn(() => ({ get: ordersGetMock }))
        };
      }
      throw new Error(`unknown collection: ${name}`);
    });

    jest.doMock('wx-server-sdk', () => ({
      init: jest.fn(),
      DYNAMIC_CURRENT_ENV: 'test-env',
      getWXContext: jest.fn(() => ({})),
      database: () => ({ collection: collectionMock })
    }), { virtual: true });

    const { main } = require('../../cloudfunctions/listOrders/index');
    const result = await main({ storeId: 's1', openid: 'forged-user' });

    expect(result.code).toBe(1);
    expect(result.message).toBe('permission denied');
  });

  test('updateOrderStatus updates order status when transition is valid', async () => {
    jest.resetModules();

    const staffGetMock = jest.fn().mockResolvedValue({
      data: [{ _id: 'staff-1', storeId: 's1', openid: 'u1' }]
    });
    const orderGetMock = jest.fn().mockResolvedValue({
      data: [{ _id: 'o1', storeId: 's1', status: '\u5f85\u63a5\u5355' }]
    });
    const updateMock = jest.fn().mockResolvedValue({ updated: 1 });

    const collectionMock = jest.fn((name) => {
      if (name === 'staff_users') {
        return {
          where: jest.fn(() => ({ get: staffGetMock }))
        };
      }
      if (name === 'orders') {
        return {
          where: jest.fn(() => ({ get: orderGetMock, update: updateMock }))
        };
      }
      throw new Error(`unknown collection: ${name}`);
    });

    jest.doMock('wx-server-sdk', () => ({
      init: jest.fn(),
      DYNAMIC_CURRENT_ENV: 'test-env',
      getWXContext: jest.fn(() => ({ OPENID: 'u1' })),
      database: () => ({ collection: collectionMock })
    }), { virtual: true });

    const { main } = require('../../cloudfunctions/updateOrderStatus/index');
    const result = await main({ storeId: 's1', orderId: 'o1', status: '\u5236\u4f5c\u4e2d' });

    expect(result.code).toBe(0);
    expect(updateMock).toHaveBeenCalled();
    expect(result.data.status).toBe('\u5236\u4f5c\u4e2d');
  });

  test('updateOrderStatus rejects invalid state transitions', async () => {
    jest.resetModules();

    const staffGetMock = jest.fn().mockResolvedValue({
      data: [{ _id: 'staff-1', storeId: 's1', openid: 'u1' }]
    });
    const orderGetMock = jest.fn().mockResolvedValue({
      data: [{ _id: 'o1', storeId: 's1', status: '\u5df2\u5b8c\u6210' }]
    });

    const collectionMock = jest.fn((name) => {
      if (name === 'staff_users') {
        return {
          where: jest.fn(() => ({ get: staffGetMock }))
        };
      }
      if (name === 'orders') {
        return {
          where: jest.fn(() => ({ get: orderGetMock, update: jest.fn() }))
        };
      }
      throw new Error(`unknown collection: ${name}`);
    });

    jest.doMock('wx-server-sdk', () => ({
      init: jest.fn(),
      DYNAMIC_CURRENT_ENV: 'test-env',
      getWXContext: jest.fn(() => ({ OPENID: 'u1' })),
      database: () => ({ collection: collectionMock })
    }), { virtual: true });

    const { main } = require('../../cloudfunctions/updateOrderStatus/index');
    const result = await main({ storeId: 's1', orderId: 'o1', status: '\u5f85\u63a5\u5355' });

    expect(result.code).toBe(1);
    expect(result.message).toBe('invalid transition');
  });

  test('updateOrderStatus reports conflict when conditional update misses', async () => {
    jest.resetModules();

    const staffGetMock = jest.fn().mockResolvedValue({
      data: [{ _id: 'staff-1', storeId: 's1', openid: 'u1' }]
    });
    const orderGetMock = jest.fn().mockResolvedValue({
      data: [{ _id: 'o1', storeId: 's1', status: '\u5f85\u63a5\u5355' }]
    });
    const updateMock = jest.fn().mockResolvedValue({ updated: 0 });

    const collectionMock = jest.fn((name) => {
      if (name === 'staff_users') {
        return {
          where: jest.fn(() => ({ get: staffGetMock }))
        };
      }
      if (name === 'orders') {
        return {
          where: jest.fn(() => ({ get: orderGetMock, update: updateMock }))
        };
      }
      throw new Error(`unknown collection: ${name}`);
    });

    jest.doMock('wx-server-sdk', () => ({
      init: jest.fn(),
      DYNAMIC_CURRENT_ENV: 'test-env',
      getWXContext: jest.fn(() => ({ OPENID: 'u1' })),
      database: () => ({ collection: collectionMock })
    }), { virtual: true });

    const { main } = require('../../cloudfunctions/updateOrderStatus/index');
    const result = await main({ storeId: 's1', orderId: 'o1', status: '\u5236\u4f5c\u4e2d' });

    expect(result.code).toBe(1);
    expect(result.message).toBe('order status conflict');
  });
});
