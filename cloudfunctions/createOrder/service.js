const { ORDER_STATUS } = require('../shared/order-status');

function buildOrderNo(nowISO) {
  const stamp = String(nowISO || new Date().toISOString()).replace(/[-:TZ.]/g, '').slice(0, 17);
  const suffix = Math.floor(Math.random() * 900000 + 100000);
  return `O${stamp}${suffix}`;
}

function toPositiveInt(value, label) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`${label} must be a positive integer`);
  }
  return parsed;
}

function buildOrderDraft({ storeId, tableNo, remark, openid, cartItems = [], dishMap = {}, nowISO }) {
  if (!storeId) throw new Error('storeId is required');
  if (!tableNo) throw new Error('tableNo is required');
  if (!openid) throw new Error('openid is required');
  if (!Array.isArray(cartItems) || cartItems.length === 0) {
    throw new Error('cart is empty');
  }

  const items = [];
  let totalAmountCents = 0;

  cartItems.forEach((cartItem) => {
    const dishId = cartItem && cartItem.dishId;
    const dish = dishMap[dishId];
    if (!dish || dish.status !== 'on') {
      throw new Error(`dish unavailable: ${dishId}`);
    }

    const qty = toPositiveInt(cartItem.qty, 'qty');
    const dishPriceSnapshot = toPositiveInt(dish.priceCents, 'dish price');
    const subtotal = dishPriceSnapshot * qty;

    totalAmountCents += subtotal;
    items.push({
      dishId: dish._id,
      dishNameSnapshot: dish.name,
      dishPriceSnapshot,
      qty,
      subtotal
    });
  });

  const timestamp = nowISO || new Date().toISOString();

  return {
    order: {
      orderNo: buildOrderNo(timestamp),
      storeId,
      tableNo,
      remark: remark || '',
      status: ORDER_STATUS.PENDING,
      paymentMethod: 'offline',
      totalAmountCents,
      createdBy: openid,
      createdAt: timestamp,
      updatedAt: timestamp
    },
    items
  };
}

module.exports = {
  buildOrderDraft,
  toPositiveInt
};
