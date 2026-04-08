const cloud = require('wx-server-sdk');
const { ok, fail } = require('../shared/response');
const { buildOrderDraft } = require('./service');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const command = db.command;

async function fetchDishMap(storeId, cartItems) {
  const dishIds = Array.from(
    new Set(
      (Array.isArray(cartItems) ? cartItems : [])
        .map((item) => item && item.dishId)
        .filter(Boolean)
    )
  );

  if (dishIds.length === 0) {
    return {};
  }

  const result = await db
    .collection('dishes')
    .where({
      storeId,
      _id: command.in(dishIds)
    })
    .get();

  return (result.data || []).reduce((acc, dish) => {
    acc[dish._id] = dish;
    return acc;
  }, {});
}

async function rollbackOrder(orderId, orderItemIds) {
  await Promise.all(
    orderItemIds.map((id) =>
      db
        .collection('order_items')
        .doc(id)
        .remove()
        .catch(() => null)
    )
  );
  if (orderId) {
    await db
      .collection('orders')
      .doc(orderId)
      .remove()
      .catch(() => null);
  }
}

exports.main = async (event = {}, context = {}) => {
  let orderId = '';
  const orderItemIds = [];

  try {
    const storeId = event.storeId;
    const tableNo = event.tableNo;
    const remark = event.remark;
    const cartItems = Array.isArray(event.cartItems) ? event.cartItems : [];
    const wxContext = typeof cloud.getWXContext === 'function' ? cloud.getWXContext() : {};
    const openid = wxContext.OPENID || context.OPENID || event.openid || '';
    const nowISO = new Date().toISOString();

    if (!storeId) throw new Error('storeId is required');
    if (!tableNo) throw new Error('tableNo is required');
    if (!openid) throw new Error('openid is required');
    if (cartItems.length === 0) throw new Error('cart is empty');

    const dishMap = await fetchDishMap(storeId, cartItems);
    const draft = buildOrderDraft({
      storeId,
      tableNo,
      remark,
      openid,
      cartItems,
      dishMap,
      nowISO
    });

    const orderRes = await db.collection('orders').add({ data: draft.order });
    orderId = orderRes && orderRes._id;

    for (const item of draft.items) {
      const itemRes = await db.collection('order_items').add({
        data: {
          ...item,
          orderId
        }
      });
      orderItemIds.push(itemRes && itemRes._id);
    }

    return ok({
      orderId,
      orderNo: draft.order.orderNo
    });
  } catch (error) {
    if (orderId) {
      await rollbackOrder(orderId, orderItemIds);
    }
    return fail(error && error.message ? error.message : 'createOrder failed');
  }
};
