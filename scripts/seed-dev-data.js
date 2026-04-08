const seed = {
  stores: [{ _id: 'store_demo', name: 'Demo Store', status: 'on' }],
  staff_users: [{ storeId: 'store_demo', openid: 'REPLACE_WITH_OPENID', role: 'admin', status: 'active' }],
  categories: [{ _id: 'cat_main', storeId: 'store_demo', name: 'Main', sort: 1, status: 'on' }],
  dishes: [
    { storeId: 'store_demo', categoryId: 'cat_main', name: 'dish-a', priceCents: 2800, status: 'on', sort: 1 },
    { storeId: 'store_demo', categoryId: 'cat_main', name: 'dish-b', priceCents: 2600, status: 'on', sort: 2 }
  ]
};

console.log(JSON.stringify(seed, null, 2));
