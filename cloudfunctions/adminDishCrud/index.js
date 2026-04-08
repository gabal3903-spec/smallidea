const cloud = require('wx-server-sdk');
const { ok, fail } = require('../shared/response');
const { assertStaffRole } = require('../shared/auth');
const { applyDishAction } = require('./service');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

const KNOWN_ERRORS = new Set([
  'permission denied',
  'storeId is required',
  'targetId is required',
  'resource not found',
  'invalid status',
  'unsupported action'
]);

function resolveTargetId(event = {}) {
  return event.targetId || event._id || '';
}

function getContextOpenid(context = {}) {
  const wxContext = typeof cloud.getWXContext === 'function' ? cloud.getWXContext() : {};
  return wxContext.OPENID || context.OPENID || '';
}

function requiresTargetId(action) {
  return action === 'updateDish' || action === 'toggleDish' || action === 'updateCategory';
}

function resolveCollection(action) {
  if (action === 'listDishes') return 'dishes';
  if (action === 'listCategories') return 'categories';
  if (action === 'createDish' || action === 'updateDish' || action === 'toggleDish') {
    return 'dishes';
  }
  if (action === 'createCategory' || action === 'updateCategory') {
    return 'categories';
  }
  throw new Error('unsupported action');
}

async function assertOwnedDocument(collectionName, targetId, storeId) {
  const result = await db.collection(collectionName).where({ _id: targetId, storeId }).get();
  const row = Array.isArray(result && result.data) ? result.data[0] : null;
  if (!row) {
    throw new Error('resource not found');
  }
}

function sanitizeError(error) {
  const message = error && error.message ? error.message : '';
  if (KNOWN_ERRORS.has(message)) {
    return message;
  }
  return 'adminDishCrud failed';
}

exports.main = async (event = {}, context = {}) => {
  try {
    const action = event.action;
    const payload = event.payload && typeof event.payload === 'object' ? event.payload : {};
    const storeId = event.storeId || payload.storeId || '';
    const openid = getContextOpenid(context);

    if (!storeId) {
      throw new Error('storeId is required');
    }

    await assertStaffRole({ db, storeId, openid });

    if (action === 'listDishes' || action === 'listCategories') {
      const collectionName = resolveCollection(action);
      const result = await db.collection(collectionName).where({ storeId }).get();
      return ok({ items: (result && result.data) || [] });
    }

    const nowISO = new Date().toISOString();
    const data = applyDishAction(action, { payload, nowISO });
    const collectionName = resolveCollection(action);
    const targetId = resolveTargetId(event);

    if (action === 'createDish' || action === 'createCategory') {
      const res = await db.collection(collectionName).add({
        data: {
          ...data,
          storeId
        }
      });
      return ok({ id: res && res._id ? res._id : '' });
    }

    if (requiresTargetId(action) && !targetId) {
      throw new Error('targetId is required');
    }

    await assertOwnedDocument(collectionName, targetId, storeId);

    await db.collection(collectionName).doc(targetId).update({
      data
    });

    return ok({ id: targetId });
  } catch (error) {
    return fail(sanitizeError(error));
  }
};
