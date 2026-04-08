const cloud = require('wx-server-sdk');
const { ok, fail } = require('../shared/response');
const { assertStaffRole } = require('../shared/auth');
const { paginateOrders } = require('./service');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event = {}, context = {}) => {
  try {
    const storeId = event.storeId;
    const status = event.status;
    const page = event.page;
    const pageSize = event.pageSize;
    const wxContext = typeof cloud.getWXContext === 'function' ? cloud.getWXContext() : {};
    const openid = wxContext.OPENID || context.OPENID || '';

    if (!storeId) throw new Error('storeId is required');

    await assertStaffRole({ db, storeId, openid });

    const query = { storeId };
    if (typeof status === 'string' && status) {
      query.status = status;
    }

    const result = await db.collection('orders').where(query).get();
    return ok(paginateOrders(result && result.data, page, pageSize));
  } catch (error) {
    return fail(error && error.message ? error.message : 'listOrders failed');
  }
};
