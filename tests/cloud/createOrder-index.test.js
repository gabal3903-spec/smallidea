function setupMainWithMocks() {
  const dishesGetMock = jest.fn();
  const ordersAddMock = jest.fn();
  const orderItemsAddMock = jest.fn();
  const ordersRemoveMock = jest.fn().mockResolvedValue({});
  const orderItemsRemoveMock = jest.fn().mockResolvedValue({});
  const ordersDocMock = jest.fn(() => ({ remove: ordersRemoveMock }));
  const orderItemsDocMock = jest.fn(() => ({ remove: orderItemsRemoveMock }));

  const collectionMock = jest.fn((name) => {
    if (name === 'dishes') {
      return {
        where: jest.fn(() => ({ get: dishesGetMock }))
      };
    }
    if (name === 'orders') {
      return {
        add: ordersAddMock,
        doc: ordersDocMock
      };
    }
    if (name === 'order_items') {
      return {
        add: orderItemsAddMock,
        doc: orderItemsDocMock
      };
    }
    throw new Error(`unknown collection: ${name}`);
  });

  const cloudMock = {
    init: jest.fn(),
    DYNAMIC_CURRENT_ENV: 'test-env',
    getWXContext: jest.fn(() => ({})),
    database: () => ({
      collection: collectionMock,
      command: { in: (arr) => arr }
    })
  };

  jest.resetModules();
  jest.doMock('wx-server-sdk', () => cloudMock, { virtual: true });
  const { main } = require('../../cloudfunctions/createOrder/index');

  return {
    main,
    dishesGetMock,
    ordersAddMock,
    orderItemsAddMock,
    ordersDocMock,
    orderItemsDocMock
  };
}

describe('createOrder index', () => {
  afterEach(() => {
    jest.dontMock('wx-server-sdk');
  });

  test('returns ok when order and items are written', async () => {
    const { main, dishesGetMock, ordersAddMock, orderItemsAddMock } = setupMainWithMocks();
    dishesGetMock.mockResolvedValue({
      data: [{ _id: 'd1', name: 'dish-a', priceCents: 1200, status: 'on' }]
    });
    ordersAddMock.mockResolvedValue({ _id: 'o1' });
    orderItemsAddMock.mockResolvedValue({ _id: 'i1' });

    const result = await main({
      storeId: 's1',
      tableNo: 'A08',
      openid: 'u1',
      cartItems: [{ dishId: 'd1', qty: 2 }]
    });

    expect(result.code).toBe(0);
    expect(result.data.orderId).toBe('o1');
    expect(result.data.orderNo).toBeTruthy();
  });

  test('rolls back order when item write fails', async () => {
    const { main, dishesGetMock, ordersAddMock, orderItemsAddMock, ordersDocMock } = setupMainWithMocks();
    dishesGetMock.mockResolvedValue({
      data: [{ _id: 'd1', name: 'dish-a', priceCents: 1200, status: 'on' }]
    });
    ordersAddMock.mockResolvedValue({ _id: 'o1' });
    orderItemsAddMock.mockRejectedValue(new Error('item write failed'));

    const result = await main({
      storeId: 's1',
      tableNo: 'A08',
      openid: 'u1',
      cartItems: [{ dishId: 'd1', qty: 1 }]
    });

    expect(result.code).toBe(1);
    expect(result.message).toBe('item write failed');
    expect(ordersDocMock).toHaveBeenCalledWith('o1');
  });

  test('rolls back written items when later item write fails', async () => {
    const { main, dishesGetMock, ordersAddMock, orderItemsAddMock, orderItemsDocMock } = setupMainWithMocks();
    dishesGetMock.mockResolvedValue({
      data: [
        { _id: 'd1', name: 'dish-a', priceCents: 1200, status: 'on' },
        { _id: 'd2', name: 'dish-b', priceCents: 1000, status: 'on' }
      ]
    });
    ordersAddMock.mockResolvedValue({ _id: 'o1' });
    orderItemsAddMock
      .mockResolvedValueOnce({ _id: 'i1' })
      .mockRejectedValueOnce(new Error('second item failed'));

    const result = await main({
      storeId: 's1',
      tableNo: 'A08',
      openid: 'u1',
      cartItems: [
        { dishId: 'd1', qty: 1 },
        { dishId: 'd2', qty: 1 }
      ]
    });

    expect(result.code).toBe(1);
    expect(result.message).toBe('second item failed');
    expect(orderItemsDocMock).toHaveBeenCalledWith('i1');
  });

  test('rejects empty cart before db writes', async () => {
    const { main, ordersAddMock } = setupMainWithMocks();
    const result = await main({
      storeId: 's1',
      tableNo: 'A08',
      openid: 'u1',
      cartItems: []
    });

    expect(result.code).toBe(1);
    expect(result.message).toBe('cart is empty');
    expect(ordersAddMock).not.toHaveBeenCalled();
  });
});
