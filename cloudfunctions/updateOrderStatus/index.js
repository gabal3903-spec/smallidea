const cloud = require('wx-server-sdk');
const { ok, fail } = require('../shared/response');
const { assertStaffRole } = require('../shared/auth');
const { assertTransition } = require('./service');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event = {}, context = {}) => {
  try {
    const storeId = event.storeId;
    const orderId = event.orderId;
    const nextStatus = event.status;
    const wxContext = typeof cloud.getWXContext === 'function' ? cloud.getWXContext() : {};
    const openid = wxContext.OPENID || context.OPENID || '';

    if (!storeId) throw new Error('storeId is required');
    if (!orderId) throw new Error('orderId is required');
    if (!nextStatus) throw new Error('status is required');

    await assertStaffRole({ db, storeId, openid });

    const result = await db
      .collection('orders')
      .where({
        storeId,
        _id: orderId
      })
      .get();

    const order = Array.isArray(result && result.data) ? result.data[0] : null;
    if (!order) {
      throw new Error('order not found');
    }

    assertTransition(order.status, nextStatus);

    const updatedAt = new Date().toISOString();
    const updateResult = await db
      .collection('orders')
      .where({
        storeId,
        _id: orderId,
        status: order.status
      })
      .update({
        data: {
          status: nextStatus,
          updatedAt
        }
      });

    const updated = (updateResult && (updateResult.updated || updateResult.stats && updateResult.stats.updated)) || 0;
    if (!updated) {
      throw new Error('order status conflict');
    }

    return ok({
      orderId,
      status: nextStatus
    });
  } catch (error) {
    return fail(error && error.message ? error.message : 'updateOrderStatus failed');
  }
};
