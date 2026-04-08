function normalizeNowISO(nowISO) {
  return nowISO || new Date().toISOString();
}

function ensureObject(payload) {
  return payload && typeof payload === 'object' ? payload : {};
}

function pickFields(source, allowedFields) {
  return allowedFields.reduce((acc, key) => {
    if (Object.prototype.hasOwnProperty.call(source, key) && source[key] !== undefined) {
      acc[key] = source[key];
    }
    return acc;
  }, {});
}

function buildCreateDish(payload, timestamp) {
  return {
    ...pickFields(payload, ['name', 'priceCents', 'categoryId', 'image', 'desc', 'stock']),
    sort: Number.isInteger(payload.sort) ? payload.sort : 999,
    status: 'on',
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

function buildUpdateDish(payload, timestamp) {
  return {
    ...pickFields(payload, ['name', 'priceCents', 'categoryId', 'image', 'desc', 'stock', 'sort']),
    updatedAt: timestamp
  };
}

function buildCreateCategory(payload, timestamp) {
  return {
    ...pickFields(payload, ['name']),
    sort: Number.isInteger(payload.sort) ? payload.sort : 999,
    status: 'on',
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

function buildUpdateCategory(payload, timestamp) {
  return {
    ...pickFields(payload, ['name', 'sort', 'status']),
    updatedAt: timestamp
  };
}

function applyDishAction(action, { payload, nowISO } = {}) {
  const safePayload = ensureObject(payload);
  const timestamp = normalizeNowISO(nowISO);

  if (action === 'createDish') {
    return buildCreateDish(safePayload, timestamp);
  }

  if (action === 'updateDish') {
    return buildUpdateDish(safePayload, timestamp);
  }

  if (action === 'toggleDish') {
    if (safePayload.status !== 'on' && safePayload.status !== 'off') {
      throw new Error('invalid status');
    }
    return {
      status: safePayload.status,
      updatedAt: timestamp
    };
  }

  if (action === 'createCategory') {
    return buildCreateCategory(safePayload, timestamp);
  }

  if (action === 'updateCategory') {
    return buildUpdateCategory(safePayload, timestamp);
  }

  throw new Error('unsupported action');
}

module.exports = {
  applyDishAction
};
