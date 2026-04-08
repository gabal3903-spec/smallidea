const { applyDishAction } = require('../../cloudfunctions/adminDishCrud/service');

function setupMainRuntime({ wxOpenid = 'u1', staffRows = [], dishRows = [], categoryRows = [] } = {}) {
  const addMock = jest.fn().mockResolvedValue({ _id: 'new-id' });
  const updateMock = jest.fn().mockResolvedValue({ updated: 1 });

  const collectionMock = jest.fn((name) => {
    if (name === 'staff_users') {
      return {
        where: jest.fn((query) => ({
          get: jest.fn().mockResolvedValue({
            data: staffRows.filter((row) => row.storeId === query.storeId && row.openid === query.openid)
          })
        }))
      };
    }

    if (name === 'dishes') {
      return {
        add: addMock,
        where: jest.fn((query) => ({
          get: jest.fn().mockResolvedValue({
            data: dishRows.filter((row) => row._id === query._id && row.storeId === query.storeId)
          })
        })),
        doc: jest.fn(() => ({ update: updateMock }))
      };
    }

    if (name === 'categories') {
      return {
        add: addMock,
        where: jest.fn((query) => ({
          get: jest.fn().mockResolvedValue({
            data: categoryRows.filter((row) => row._id === query._id && row.storeId === query.storeId)
          })
        })),
        doc: jest.fn(() => ({ update: updateMock }))
      };
    }

    throw new Error(`unknown collection: ${name}`);
  });

  jest.resetModules();
  jest.doMock('wx-server-sdk', () => ({
    init: jest.fn(),
    DYNAMIC_CURRENT_ENV: 'test-env',
    getWXContext: jest.fn(() => (wxOpenid ? { OPENID: wxOpenid } : {})),
    database: () => ({ collection: collectionMock })
  }), { virtual: true });

  const { main } = require('../../cloudfunctions/adminDishCrud/index');

  return {
    main,
    addMock,
    updateMock,
    collectionMock
  };
}

describe('adminDishCrud service', () => {
  test('createDish applies default status and sort and ignores protected fields', () => {
    const result = applyDishAction('createDish', {
      payload: {
        name: 'dish-a',
        priceCents: 1800,
        categoryId: 'c1',
        storeId: 'bad-store',
        createdAt: 'bad-time'
      },
      nowISO: '2026-04-07T12:00:00.000Z'
    });

    expect(result).toEqual({
      name: 'dish-a',
      priceCents: 1800,
      categoryId: 'c1',
      status: 'on',
      sort: 999,
      createdAt: '2026-04-07T12:00:00.000Z',
      updatedAt: '2026-04-07T12:00:00.000Z'
    });
  });

  test('toggleDish rejects invalid status', () => {
    expect(() =>
      applyDishAction('toggleDish', {
        payload: { status: 'archived' },
        nowISO: '2026-04-07T12:00:00.000Z'
      })
    ).toThrow('invalid status');
  });

  test('unsupported action is rejected', () => {
    expect(() =>
      applyDishAction('deleteDish', {
        payload: {},
        nowISO: '2026-04-07T12:00:00.000Z'
      })
    ).toThrow('unsupported action');
  });

  test('updateDish only keeps whitelisted fields', () => {
    const result = applyDishAction('updateDish', {
      payload: {
        name: 'dish-a',
        priceCents: 1800,
        storeId: 's2',
        createdAt: '2020-01-01T00:00:00.000Z'
      },
      nowISO: '2026-04-07T12:00:00.000Z'
    });

    expect(result).toEqual({
      name: 'dish-a',
      priceCents: 1800,
      updatedAt: '2026-04-07T12:00:00.000Z'
    });
  });
});

describe('adminDishCrud index', () => {
  afterEach(() => {
    jest.dontMock('wx-server-sdk');
  });

  test('createDish writes into dishes with event storeId', async () => {
    const { main, addMock } = setupMainRuntime({
      staffRows: [{ _id: 'staff-1', storeId: 's1', openid: 'u1', status: 'active' }]
    });

    const result = await main({
      action: 'createDish',
      storeId: 's1',
      payload: { name: 'dish-a', priceCents: 1200, categoryId: 'c1' }
    });

    expect(result.code).toBe(0);
    expect(addMock).toHaveBeenCalled();
    expect(result.data.id).toBe('new-id');
  });

  test('updateDish rejects missing targetId', async () => {
    const { main } = setupMainRuntime({
      staffRows: [{ _id: 'staff-1', storeId: 's1', openid: 'u1', status: 'active' }]
    });

    const result = await main({
      action: 'updateDish',
      storeId: 's1',
      payload: { name: 'new-name' }
    });

    expect(result.code).toBe(1);
    expect(result.message).toBe('targetId is required');
  });

  test('updateDish rejects cross-store target', async () => {
    const { main, updateMock } = setupMainRuntime({
      staffRows: [{ _id: 'staff-1', storeId: 's1', openid: 'u1', status: 'active' }],
      dishRows: [{ _id: 'd-other', storeId: 's2' }]
    });

    const result = await main({
      action: 'updateDish',
      storeId: 's1',
      targetId: 'd-other',
      payload: { name: 'new-name' }
    });

    expect(result.code).toBe(1);
    expect(result.message).toBe('resource not found');
    expect(updateMock).not.toHaveBeenCalled();
  });

  test('rejects spoofed openid from event payload', async () => {
    const { main } = setupMainRuntime({
      wxOpenid: '',
      staffRows: [{ _id: 'staff-1', storeId: 's1', openid: 'u1', status: 'active' }]
    });

    const result = await main({
      action: 'createCategory',
      storeId: 's1',
      openid: 'forged',
      payload: { name: 'cat-a' }
    });

    expect(result.code).toBe(1);
    expect(result.message).toBe('permission denied');
  });
});
