function sortBySortAsc(left, right) {
  const leftSort = Number(left && left.sort);
  const rightSort = Number(right && right.sort);
  return (Number.isFinite(leftSort) ? leftSort : 0) - (Number.isFinite(rightSort) ? rightSort : 0);
}

function buildMenuPayload({ categories = [], dishes = [] } = {}) {
  const safeCategories = Array.isArray(categories) ? categories : [];
  const safeDishes = Array.isArray(dishes) ? dishes : [];

  const activeCategories = safeCategories
    .filter((category) => category && category.status === 'on' && category._id)
    .slice()
    .sort(sortBySortAsc);

  const validCategoryIds = new Set(activeCategories.map((category) => category._id));

  const activeDishes = safeDishes
    .filter((dish) => dish && dish.status === 'on' && validCategoryIds.has(dish.categoryId))
    .slice()
    .sort(sortBySortAsc);

  return {
    categories: activeCategories,
    dishes: activeDishes
  };
}

module.exports = {
  buildMenuPayload
};
