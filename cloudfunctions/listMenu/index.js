const cloud = require('wx-server-sdk');
const { ok, fail } = require('../shared/response');
const { buildMenuPayload } = require('./service');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

async function fetchCollection(name, storeId) {
  const hasStoreId = storeId !== undefined && storeId !== null;
  const query = hasStoreId ? db.collection(name).where({ storeId }) : db.collection(name);
  const result = await query.get();
  return result.data || [];
}

exports.main = async (event = {}) => {
  try {
    const [categories, dishes] = await Promise.all([
      fetchCollection('categories', event.storeId),
      fetchCollection('dishes', event.storeId)
    ]);

    return ok(
      buildMenuPayload({
        categories,
        dishes
      })
    );
  } catch (error) {
    return fail(error && error.message ? error.message : 'listMenu failed');
  }
};
