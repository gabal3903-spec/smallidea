const ALLOWED_TRANSITIONS = {
  '\u5f85\u63a5\u5355': ['\u5236\u4f5c\u4e2d'],
  '\u5236\u4f5c\u4e2d': ['\u5df2\u5b8c\u6210'],
  '\u5df2\u5b8c\u6210': []
};

function toPositiveInteger(value, fallback) {
  const parsed = Number(value);
  if (Number.isInteger(parsed) && parsed > 0) {
    return parsed;
  }
  return fallback;
}

function sortByCreatedAtDesc(left, right) {
  const leftTime = Date.parse(left && left.createdAt);
  const rightTime = Date.parse(right && right.createdAt);
  const safeLeft = Number.isFinite(leftTime) ? leftTime : 0;
  const safeRight = Number.isFinite(rightTime) ? rightTime : 0;
  if (safeRight !== safeLeft) {
    return safeRight - safeLeft;
  }
  const leftId = String((left && left._id) || '');
  const rightId = String((right && right._id) || '');
  if (leftId < rightId) return 1;
  if (leftId > rightId) return -1;
  return 0;
}

function paginateOrders(orders, page, pageSize) {
  const safeOrders = Array.isArray(orders) ? orders.slice() : [];
  const currentPage = toPositiveInteger(page, 1);
  const currentPageSize = toPositiveInteger(pageSize, 20);
  const sortedOrders = safeOrders.sort(sortByCreatedAtDesc);
  const start = (currentPage - 1) * currentPageSize;

  return {
    total: sortedOrders.length,
    page: currentPage,
    pageSize: currentPageSize,
    items: sortedOrders.slice(start, start + currentPageSize)
  };
}

function assertTransition(from, to) {
  const nextStates = ALLOWED_TRANSITIONS[from];
  if (!Array.isArray(nextStates) || !nextStates.includes(to)) {
    throw new Error('invalid transition');
  }
  return true;
}

module.exports = {
  ALLOWED_TRANSITIONS,
  assertTransition,
  paginateOrders
};
