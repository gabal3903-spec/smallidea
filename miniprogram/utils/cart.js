function upsertCartItem(cart, dish, qtyDelta) {
  const next = cart.map((item) => ({ ...item }));
  if (!dish || !dish.dishId || !Number.isInteger(qtyDelta)) {
    return next;
  }
  const priceCents = Number(dish.priceCents);
  if (!Number.isInteger(priceCents) || priceCents < 0) {
    return next;
  }
  const idx = next.findIndex((item) => item.dishId === dish.dishId);

  if (idx === -1 && qtyDelta > 0) {
    next.push({
      dishId: dish.dishId,
      name: dish.name,
      priceCents,
      qty: qtyDelta
    });
    return next;
  }

  if (idx >= 0) {
    const qty = next[idx].qty + qtyDelta;
    if (qty <= 0) {
      next.splice(idx, 1);
    } else {
      next[idx].qty = qty;
    }
  }

  return next;
}

function computeCartSummary(cart) {
  return cart.reduce(
    (acc, item) => {
      if (!Number.isInteger(item.qty) || !Number.isInteger(item.priceCents)) {
        return acc;
      }
      acc.itemCount += item.qty;
      acc.totalCents += item.qty * item.priceCents;
      return acc;
    },
    { itemCount: 0, totalCents: 0 }
  );
}

module.exports = {
  upsertCartItem,
  computeCartSummary
};
