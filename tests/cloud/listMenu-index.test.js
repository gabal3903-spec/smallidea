function setupMockedMain() {
  const getMock = jest.fn();
  const whereMock = jest.fn(() => ({ get: getMock }));
  const collectionMock = jest.fn(() => ({ where: whereMock, get: getMock }));
  const cloudMock = {
    init: jest.fn(),
    DYNAMIC_CURRENT_ENV: 'test-env',
    database: () => ({ collection: collectionMock })
  };

  jest.resetModules();
  jest.doMock('wx-server-sdk', () => cloudMock, { virtual: true });
  const moduleUnderTest = require('../../cloudfunctions/listMenu/index');

  return {
    main: moduleUnderTest.main,
    getMock,
    whereMock,
    collectionMock
  };
}

describe('listMenu index', () => {
  afterEach(() => {
    jest.dontMock('wx-server-sdk');
  });

  test('returns ok payload on successful reads', async () => {
    const { main, getMock, whereMock } = setupMockedMain();
    getMock
      .mockResolvedValueOnce({
        data: [{ _id: 'c1', name: 'hot', status: 'on', sort: 1 }]
      })
      .mockResolvedValueOnce({
        data: [{ _id: 'd1', categoryId: 'c1', name: 'dish-a', status: 'on', sort: 1 }]
      });

    const result = await main({ storeId: 's1' });

    expect(whereMock).toHaveBeenCalledWith({ storeId: 's1' });
    expect(result.code).toBe(0);
    expect(result.message).toBe('ok');
    expect(result.data.categories).toHaveLength(1);
    expect(result.data.dishes).toHaveLength(1);
  });

  test('returns fail payload on db error', async () => {
    const { main, getMock } = setupMockedMain();
    getMock.mockRejectedValueOnce(new Error('db down'));

    const result = await main({ storeId: 's1' });

    expect(result.code).toBe(1);
    expect(result.data).toBeNull();
    expect(result.message).toBe('db down');
  });
});
