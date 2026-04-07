# WeChat Dine-in Ordering Mini Program Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and deploy an MVP WeChat mini program for dine-in QR ordering with offline payment, including customer ordering and merchant dish/order management.

**Architecture:** One mini program contains both customer and merchant pages, with role-based entry and cloud-function authorization. Core business rules (price calculation, status transitions, role checks) are implemented in pure Node service modules and covered by tests first, then wrapped by WeChat cloud function handlers. Frontend pages call cloud functions and keep UI state thin.

**Tech Stack:** WeChat Mini Program (JS/WXML/WXSS), WeChat Cloud Development (Cloud Functions + Cloud Database), Node.js 18, Jest.

---

## File Structure Map

- `package.json`: root scripts for test and lint-style checks.
- `jest.config.cjs`: test runner config.
- `miniprogram/app.{js,json,wxss}`: app bootstrap and route registration.
- `miniprogram/pages/customer/*`: customer ordering flow pages.
- `miniprogram/pages/admin/*`: merchant order and dish management pages.
- `miniprogram/utils/*.js`: shared frontend helpers (`cart`, `currency`, `session`, `api`).
- `cloudfunctions/shared/*.js`: shared backend constants/helpers (`response`, `auth`, `order-status`).
- `cloudfunctions/<fn>/service.js`: pure business logic for each cloud function.
- `cloudfunctions/<fn>/index.js`: cloud function entry wrappers.
- `tests/**/*.test.js`: unit tests for logic modules.
- `docs/quickstart.md`: local run/deploy/seed instructions.

### Task 1: Bootstrap Project Skeleton and Test Harness

**Files:**
- Create: `package.json`
- Create: `jest.config.cjs`
- Create: `.gitignore`
- Create: `miniprogram/app.js`
- Create: `miniprogram/app.json`
- Create: `miniprogram/app.wxss`
- Test: `tests/smoke/app-config.test.js`

- [ ] **Step 1: Write the failing test**

```js
// tests/smoke/app-config.test.js
const fs = require('fs');
const path = require('path');

describe('app config', () => {
  test('registers required pages and cloud capability', () => {
    const appJsonPath = path.join(__dirname, '../../miniprogram/app.json');
    const raw = fs.readFileSync(appJsonPath, 'utf8');
    const appJson = JSON.parse(raw);

    expect(appJson.cloud).toBe(true);
    expect(appJson.pages).toContain('pages/customer/menu/menu');
    expect(appJson.pages).toContain('pages/customer/order-detail/order-detail');
    expect(appJson.pages).toContain('pages/admin/home/home');
    expect(appJson.pages).toContain('pages/admin/orders/orders');
    expect(appJson.pages).toContain('pages/admin/dishes/dishes');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/smoke/app-config.test.js -i`  
Expected: `FAIL tests/smoke/app-config.test.js` with file-not-found for `miniprogram/app.json`.

- [ ] **Step 3: Write minimal implementation**

```json
// package.json
{
  "name": "wechat-ordering-miniapp",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "test": "jest --runInBand"
  },
  "devDependencies": {
    "jest": "^29.7.0"
  }
}
```

```js
// jest.config.cjs
module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.js'],
  collectCoverageFrom: ['cloudfunctions/**/*.js', 'miniprogram/utils/**/*.js']
};
```

```txt
# .gitignore
node_modules/
miniprogram_npm/
.DS_Store
coverage/
```

```js
// miniprogram/app.js
App({
  globalData: {
    storeId: '',
    tableNo: '',
    role: 'customer'
  }
});
```

```json
// miniprogram/app.json
{
  "pages": [
    "pages/customer/menu/menu",
    "pages/customer/order-detail/order-detail",
    "pages/admin/home/home",
    "pages/admin/orders/orders",
    "pages/admin/dishes/dishes"
  ],
  "window": {
    "navigationBarTitleText": "点餐小程序",
    "navigationBarTextStyle": "black",
    "navigationBarBackgroundColor": "#ffffff"
  },
  "cloud": true,
  "style": "v2",
  "sitemapLocation": "sitemap.json"
}
```

```css
/* miniprogram/app.wxss */
page {
  background: #f6f7f9;
  color: #1a1a1a;
  font-size: 28rpx;
}

.card {
  background: #ffffff;
  border-radius: 16rpx;
  padding: 24rpx;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/smoke/app-config.test.js -i`  
Expected: `PASS tests/smoke/app-config.test.js`.

- [ ] **Step 5: Commit**

```bash
git init
npm install
git add package.json jest.config.cjs .gitignore miniprogram/app.js miniprogram/app.json miniprogram/app.wxss tests/smoke/app-config.test.js
git commit -m "chore: bootstrap miniapp skeleton and jest harness"
```

### Task 2: Add Shared Frontend Utilities (Session, Currency, Cart)

**Files:**
- Create: `miniprogram/utils/session.js`
- Create: `miniprogram/utils/currency.js`
- Create: `miniprogram/utils/cart.js`
- Test: `tests/utils/cart-and-session.test.js`

- [ ] **Step 1: Write the failing test**

```js
// tests/utils/cart-and-session.test.js
const { centsToYuan, yuanToCents } = require('../../miniprogram/utils/currency');
const { upsertCartItem, computeCartSummary } = require('../../miniprogram/utils/cart');
const { parseSceneParams } = require('../../miniprogram/utils/session');

describe('utility modules', () => {
  test('converts currency safely', () => {
    expect(yuanToCents('12.30')).toBe(1230);
    expect(centsToYuan(1230)).toBe('12.30');
  });

  test('adds and summarizes cart items', () => {
    const cart = [];
    const nextCart = upsertCartItem(cart, { dishId: 'd1', name: '宫保鸡丁', priceCents: 2800 }, 2);
    const summary = computeCartSummary(nextCart);

    expect(nextCart).toHaveLength(1);
    expect(summary.itemCount).toBe(2);
    expect(summary.totalCents).toBe(5600);
  });

  test('parses scene string for store and table', () => {
    const parsed = parseSceneParams('storeId=s1&tableNo=A08');
    expect(parsed.storeId).toBe('s1');
    expect(parsed.tableNo).toBe('A08');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/utils/cart-and-session.test.js -i`  
Expected: `FAIL tests/utils/cart-and-session.test.js` with module-not-found for utility files.

- [ ] **Step 3: Write minimal implementation**

```js
// miniprogram/utils/currency.js
function yuanToCents(yuan) {
  const normalized = typeof yuan === 'number' ? yuan.toFixed(2) : String(yuan);
  return Math.round(parseFloat(normalized) * 100);
}

function centsToYuan(cents) {
  return (Number(cents || 0) / 100).toFixed(2);
}

module.exports = {
  yuanToCents,
  centsToYuan
};
```

```js
// miniprogram/utils/cart.js
function upsertCartItem(cart, dish, qtyDelta) {
  const next = cart.map((item) => ({ ...item }));
  const idx = next.findIndex((item) => item.dishId === dish.dishId);

  if (idx === -1 && qtyDelta > 0) {
    next.push({
      dishId: dish.dishId,
      name: dish.name,
      priceCents: dish.priceCents,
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
```

```js
// miniprogram/utils/session.js
function parseSceneParams(scene) {
  if (!scene) return { storeId: '', tableNo: '' };
  const pairs = decodeURIComponent(scene).split('&');
  const result = {};
  pairs.forEach((part) => {
    const [key, value] = part.split('=');
    result[key] = value || '';
  });
  return {
    storeId: result.storeId || '',
    tableNo: result.tableNo || ''
  };
}

module.exports = {
  parseSceneParams
};
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/utils/cart-and-session.test.js -i`  
Expected: `PASS tests/utils/cart-and-session.test.js`.

- [ ] **Step 5: Commit**

```bash
git add miniprogram/utils/session.js miniprogram/utils/currency.js miniprogram/utils/cart.js tests/utils/cart-and-session.test.js
git commit -m "feat: add frontend utilities for session, currency, and cart"
```

### Task 3: Implement `listMenu` Cloud Function with Role-Safe Output

**Files:**
- Create: `cloudfunctions/shared/response.js`
- Create: `cloudfunctions/listMenu/service.js`
- Create: `cloudfunctions/listMenu/index.js`
- Test: `tests/cloud/listMenu.test.js`

- [ ] **Step 1: Write the failing test**

```js
// tests/cloud/listMenu.test.js
const { buildMenuPayload } = require('../../cloudfunctions/listMenu/service');

describe('listMenu service', () => {
  test('returns only active categories and on-sale dishes', () => {
    const result = buildMenuPayload({
      categories: [
        { _id: 'c1', name: '热菜', status: 'on', sort: 1 },
        { _id: 'c2', name: '饮品', status: 'off', sort: 2 }
      ],
      dishes: [
        { _id: 'd1', categoryId: 'c1', name: '鱼香肉丝', priceCents: 2600, status: 'on', sort: 1 },
        { _id: 'd2', categoryId: 'c2', name: '可乐', priceCents: 600, status: 'on', sort: 1 },
        { _id: 'd3', categoryId: 'c1', name: '宫保鸡丁', priceCents: 2800, status: 'off', sort: 2 }
      ]
    });

    expect(result.categories).toHaveLength(1);
    expect(result.dishes).toHaveLength(1);
    expect(result.dishes[0].name).toBe('鱼香肉丝');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/cloud/listMenu.test.js -i`  
Expected: `FAIL tests/cloud/listMenu.test.js` with module-not-found for `listMenu/service`.

- [ ] **Step 3: Write minimal implementation**

```js
// cloudfunctions/shared/response.js
function ok(data) {
  return { code: 0, message: 'ok', data };
}

function fail(message, code = 1) {
  return { code, message, data: null };
}

module.exports = {
  ok,
  fail
};
```

```js
// cloudfunctions/listMenu/service.js
function buildMenuPayload({ categories, dishes }) {
  const categoryIds = new Set(
    categories
      .filter((item) => item.status === 'on')
      .sort((a, b) => a.sort - b.sort)
      .map((item) => item._id)
  );

  const filteredDishes = dishes
    .filter((item) => item.status === 'on' && categoryIds.has(item.categoryId))
    .sort((a, b) => a.sort - b.sort);

  const filteredCategories = categories
    .filter((item) => item.status === 'on')
    .sort((a, b) => a.sort - b.sort);

  return {
    categories: filteredCategories,
    dishes: filteredDishes
  };
}

module.exports = {
  buildMenuPayload
};
```

```js
// cloudfunctions/listMenu/index.js
const cloud = require('wx-server-sdk');
const { ok, fail } = require('../shared/response');
const { buildMenuPayload } = require('./service');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event) => {
  try {
    const { storeId } = event;
    const [categoryRes, dishRes] = await Promise.all([
      db.collection('categories').where({ storeId }).get(),
      db.collection('dishes').where({ storeId }).get()
    ]);

    return ok(
      buildMenuPayload({
        categories: categoryRes.data || [],
        dishes: dishRes.data || []
      })
    );
  } catch (err) {
    return fail(err.message || 'listMenu failed');
  }
};
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/cloud/listMenu.test.js -i`  
Expected: `PASS tests/cloud/listMenu.test.js`.

- [ ] **Step 5: Commit**

```bash
git add cloudfunctions/shared/response.js cloudfunctions/listMenu/service.js cloudfunctions/listMenu/index.js tests/cloud/listMenu.test.js
git commit -m "feat: implement listMenu cloud function with filtered menu output"
```

### Task 4: Implement `createOrder` with Server-Side Price Recalculation

**Files:**
- Create: `cloudfunctions/shared/order-status.js`
- Create: `cloudfunctions/createOrder/service.js`
- Create: `cloudfunctions/createOrder/index.js`
- Test: `tests/cloud/createOrder.test.js`

- [ ] **Step 1: Write the failing test**

```js
// tests/cloud/createOrder.test.js
const { buildOrderDraft } = require('../../cloudfunctions/createOrder/service');

describe('createOrder service', () => {
  test('recalculates total and snapshots dish fields', () => {
    const result = buildOrderDraft({
      storeId: 's1',
      tableNo: 'A08',
      remark: '少辣',
      openid: 'u1',
      cartItems: [{ dishId: 'd1', qty: 2 }],
      dishMap: {
        d1: { _id: 'd1', name: '宫保鸡丁', priceCents: 2800, status: 'on' }
      },
      nowISO: '2026-04-07T12:00:00.000Z'
    });

    expect(result.order.totalAmountCents).toBe(5600);
    expect(result.items[0].dishNameSnapshot).toBe('宫保鸡丁');
    expect(result.order.status).toBe('待接单');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/cloud/createOrder.test.js -i`  
Expected: `FAIL tests/cloud/createOrder.test.js` with module-not-found for `createOrder/service`.

- [ ] **Step 3: Write minimal implementation**

```js
// cloudfunctions/shared/order-status.js
const ORDER_STATUS = {
  PENDING: '待接单',
  COOKING: '制作中',
  DONE: '已完成'
};

module.exports = {
  ORDER_STATUS
};
```

```js
// cloudfunctions/createOrder/service.js
const { ORDER_STATUS } = require('../shared/order-status');

function genOrderNo(nowISO) {
  const stamp = nowISO.replace(/[-:TZ.]/g, '').slice(0, 14);
  const rand = Math.floor(Math.random() * 9000 + 1000);
  return `O${stamp}${rand}`;
}

function buildOrderDraft({ storeId, tableNo, remark, openid, cartItems, dishMap, nowISO }) {
  const items = [];
  let totalAmountCents = 0;

  cartItems.forEach((cartItem) => {
    const dish = dishMap[cartItem.dishId];
    if (!dish || dish.status !== 'on') {
      throw new Error(`dish unavailable: ${cartItem.dishId}`);
    }
    const subtotal = dish.priceCents * cartItem.qty;
    totalAmountCents += subtotal;
    items.push({
      dishId: dish._id,
      dishNameSnapshot: dish.name,
      dishPriceSnapshot: dish.priceCents,
      qty: cartItem.qty,
      subtotal
    });
  });

  const order = {
    orderNo: genOrderNo(nowISO),
    storeId,
    tableNo,
    remark: remark || '',
    status: ORDER_STATUS.PENDING,
    paymentMethod: 'offline',
    totalAmountCents,
    createdBy: openid,
    createdAt: nowISO,
    updatedAt: nowISO
  };

  return { order, items };
}

module.exports = {
  buildOrderDraft
};
```

```js
// cloudfunctions/createOrder/index.js
const cloud = require('wx-server-sdk');
const { ok, fail } = require('../shared/response');
const { buildOrderDraft } = require('./service');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

exports.main = async (event, context) => {
  try {
    const { storeId, tableNo, cartItems, remark } = event;
    const wxContext = cloud.getWXContext();
    const openid = wxContext.OPENID || context.OPENID;
    const nowISO = new Date().toISOString();

    const dishIds = cartItems.map((item) => item.dishId);
    const dishRes = await db.collection('dishes').where({ _id: _.in(dishIds), storeId }).get();
    const dishMap = {};
    dishRes.data.forEach((item) => {
      dishMap[item._id] = item;
    });

    const draft = buildOrderDraft({ storeId, tableNo, remark, openid, cartItems, dishMap, nowISO });
    const orderRes = await db.collection('orders').add({ data: draft.order });
    const orderId = orderRes._id;
    const itemWrites = draft.items.map((item) =>
      db.collection('order_items').add({
        data: {
          ...item,
          orderId
        }
      })
    );
    await Promise.all(itemWrites);

    return ok({ orderId, orderNo: draft.order.orderNo });
  } catch (err) {
    return fail(err.message || 'createOrder failed');
  }
};
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/cloud/createOrder.test.js -i`  
Expected: `PASS tests/cloud/createOrder.test.js`.

- [ ] **Step 5: Commit**

```bash
git add cloudfunctions/shared/order-status.js cloudfunctions/createOrder/service.js cloudfunctions/createOrder/index.js tests/cloud/createOrder.test.js
git commit -m "feat: implement createOrder with server-side pricing and snapshots"
```

### Task 5: Implement Merchant Order List and Status Transition Functions

**Files:**
- Create: `cloudfunctions/shared/auth.js`
- Create: `cloudfunctions/listOrders/service.js`
- Create: `cloudfunctions/listOrders/index.js`
- Create: `cloudfunctions/updateOrderStatus/service.js`
- Create: `cloudfunctions/updateOrderStatus/index.js`
- Test: `tests/cloud/order-management.test.js`

- [ ] **Step 1: Write the failing test**

```js
// tests/cloud/order-management.test.js
const { assertTransition, ALLOWED_TRANSITIONS } = require('../../cloudfunctions/updateOrderStatus/service');
const { paginateOrders } = require('../../cloudfunctions/listOrders/service');

describe('order management services', () => {
  test('only allows legal status transition', () => {
    expect(() => assertTransition('待接单', '制作中')).not.toThrow();
    expect(() => assertTransition('待接单', '已完成')).toThrow('invalid transition');
  });

  test('paginates orders deterministically', () => {
    const rows = [
      { _id: 'o1', createdAt: '2026-04-07T10:00:00.000Z' },
      { _id: 'o2', createdAt: '2026-04-07T11:00:00.000Z' },
      { _id: 'o3', createdAt: '2026-04-07T12:00:00.000Z' }
    ];
    const page = paginateOrders(rows, 1, 2);
    expect(page).toHaveLength(2);
    expect(page[0]._id).toBe('o3');
  });

  test('transition map contains required statuses', () => {
    expect(ALLOWED_TRANSITIONS['待接单']).toContain('制作中');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/cloud/order-management.test.js -i`  
Expected: `FAIL tests/cloud/order-management.test.js` with module-not-found for order management services.

- [ ] **Step 3: Write minimal implementation**

```js
// cloudfunctions/shared/auth.js
async function assertStaffRole({ db, storeId, openid }) {
  const staffRes = await db.collection('staff_users').where({ storeId, openid, status: 'active' }).get();
  if (!staffRes.data || staffRes.data.length === 0) {
    throw new Error('permission denied');
  }
  return staffRes.data[0];
}

module.exports = {
  assertStaffRole
};
```

```js
// cloudfunctions/listOrders/service.js
function paginateOrders(orders, page = 1, pageSize = 20) {
  const sorted = [...orders].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  const start = (page - 1) * pageSize;
  return sorted.slice(start, start + pageSize);
}

module.exports = {
  paginateOrders
};
```

```js
// cloudfunctions/listOrders/index.js
const cloud = require('wx-server-sdk');
const { ok, fail } = require('../shared/response');
const { assertStaffRole } = require('../shared/auth');
const { paginateOrders } = require('./service');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  try {
    const { storeId, status = '', page = 1, pageSize = 20 } = event;
    const wxContext = cloud.getWXContext();
    const openid = wxContext.OPENID || context.OPENID;

    await assertStaffRole({ db, storeId, openid });

    const where = status ? { storeId, status } : { storeId };
    const ordersRes = await db.collection('orders').where(where).get();
    const rows = paginateOrders(ordersRes.data || [], page, pageSize);
    return ok({ rows, page, pageSize });
  } catch (err) {
    return fail(err.message || 'listOrders failed');
  }
};
```

```js
// cloudfunctions/updateOrderStatus/service.js
const ALLOWED_TRANSITIONS = {
  待接单: ['制作中'],
  制作中: ['已完成'],
  已完成: []
};

function assertTransition(fromStatus, toStatus) {
  const allowed = ALLOWED_TRANSITIONS[fromStatus] || [];
  if (!allowed.includes(toStatus)) {
    throw new Error('invalid transition');
  }
}

module.exports = {
  ALLOWED_TRANSITIONS,
  assertTransition
};
```

```js
// cloudfunctions/updateOrderStatus/index.js
const cloud = require('wx-server-sdk');
const { ok, fail } = require('../shared/response');
const { assertStaffRole } = require('../shared/auth');
const { assertTransition } = require('./service');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  try {
    const { storeId, orderId, nextStatus } = event;
    const wxContext = cloud.getWXContext();
    const openid = wxContext.OPENID || context.OPENID;
    await assertStaffRole({ db, storeId, openid });

    const orderRes = await db.collection('orders').doc(orderId).get();
    const current = orderRes.data;
    assertTransition(current.status, nextStatus);

    await db.collection('orders').doc(orderId).update({
      data: {
        status: nextStatus,
        updatedAt: new Date().toISOString()
      }
    });

    return ok({ orderId, status: nextStatus });
  } catch (err) {
    return fail(err.message || 'updateOrderStatus failed');
  }
};
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/cloud/order-management.test.js -i`  
Expected: `PASS tests/cloud/order-management.test.js`.

- [ ] **Step 5: Commit**

```bash
git add cloudfunctions/shared/auth.js cloudfunctions/listOrders/service.js cloudfunctions/listOrders/index.js cloudfunctions/updateOrderStatus/service.js cloudfunctions/updateOrderStatus/index.js tests/cloud/order-management.test.js
git commit -m "feat: add merchant order query and guarded status transitions"
```

### Task 6: Implement `adminDishCrud` for Dish and Category Management

**Files:**
- Create: `cloudfunctions/adminDishCrud/service.js`
- Create: `cloudfunctions/adminDishCrud/index.js`
- Test: `tests/cloud/adminDishCrud.test.js`

- [ ] **Step 1: Write the failing test**

```js
// tests/cloud/adminDishCrud.test.js
const { applyDishAction } = require('../../cloudfunctions/adminDishCrud/service');

describe('adminDishCrud service', () => {
  test('creates dish payload with defaults', () => {
    const result = applyDishAction('createDish', {
      payload: { name: '番茄炒蛋', priceCents: 1800, categoryId: 'c1' },
      nowISO: '2026-04-07T12:00:00.000Z'
    });
    expect(result.name).toBe('番茄炒蛋');
    expect(result.status).toBe('on');
    expect(result.sort).toBe(999);
  });

  test('toggle action only accepts on/off', () => {
    expect(() =>
      applyDishAction('toggleDish', {
        payload: { status: 'archived' }
      })
    ).toThrow('invalid status');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/cloud/adminDishCrud.test.js -i`  
Expected: `FAIL tests/cloud/adminDishCrud.test.js` with module-not-found.

- [ ] **Step 3: Write minimal implementation**

```js
// cloudfunctions/adminDishCrud/service.js
function applyDishAction(action, { payload, nowISO = new Date().toISOString() }) {
  if (action === 'createDish') {
    return {
      name: payload.name,
      categoryId: payload.categoryId,
      priceCents: payload.priceCents,
      image: payload.image || '',
      desc: payload.desc || '',
      stock: Number.isInteger(payload.stock) ? payload.stock : -1,
      sort: Number.isInteger(payload.sort) ? payload.sort : 999,
      status: 'on',
      createdAt: nowISO,
      updatedAt: nowISO
    };
  }

  if (action === 'updateDish') {
    return {
      ...payload,
      updatedAt: nowISO
    };
  }

  if (action === 'toggleDish') {
    if (!['on', 'off'].includes(payload.status)) {
      throw new Error('invalid status');
    }
    return {
      status: payload.status,
      updatedAt: nowISO
    };
  }

  if (action === 'createCategory') {
    return {
      name: payload.name,
      sort: Number.isInteger(payload.sort) ? payload.sort : 999,
      status: 'on',
      createdAt: nowISO,
      updatedAt: nowISO
    };
  }

  if (action === 'updateCategory') {
    return {
      ...payload,
      updatedAt: nowISO
    };
  }

  throw new Error('unsupported action');
}

module.exports = {
  applyDishAction
};
```

```js
// cloudfunctions/adminDishCrud/index.js
const cloud = require('wx-server-sdk');
const { ok, fail } = require('../shared/response');
const { assertStaffRole } = require('../shared/auth');
const { applyDishAction } = require('./service');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  try {
    const { storeId, action, targetId = '', payload = {} } = event;
    const wxContext = cloud.getWXContext();
    const openid = wxContext.OPENID || context.OPENID;
    await assertStaffRole({ db, storeId, openid });

    const data = applyDishAction(action, { payload });

    if (action === 'createDish') {
      const res = await db.collection('dishes').add({ data: { ...data, storeId } });
      return ok({ id: res._id });
    }
    if (action === 'updateDish' || action === 'toggleDish') {
      await db.collection('dishes').doc(targetId).update({ data });
      return ok({ id: targetId });
    }
    if (action === 'createCategory') {
      const res = await db.collection('categories').add({ data: { ...data, storeId } });
      return ok({ id: res._id });
    }
    if (action === 'updateCategory') {
      await db.collection('categories').doc(targetId).update({ data });
      return ok({ id: targetId });
    }

    return fail('unsupported action');
  } catch (err) {
    return fail(err.message || 'adminDishCrud failed');
  }
};
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/cloud/adminDishCrud.test.js -i`  
Expected: `PASS tests/cloud/adminDishCrud.test.js`.

- [ ] **Step 5: Commit**

```bash
git add cloudfunctions/adminDishCrud/service.js cloudfunctions/adminDishCrud/index.js tests/cloud/adminDishCrud.test.js
git commit -m "feat: implement admin dish/category CRUD function"
```

### Task 7: Build Customer Pages (Menu, Cart, Submit, Order Detail)

**Files:**
- Create: `miniprogram/utils/api.js`
- Create: `miniprogram/pages/customer/menu/menu.js`
- Create: `miniprogram/pages/customer/menu/menu.json`
- Create: `miniprogram/pages/customer/menu/menu.wxml`
- Create: `miniprogram/pages/customer/menu/menu.wxss`
- Create: `miniprogram/pages/customer/order-detail/order-detail.js`
- Create: `miniprogram/pages/customer/order-detail/order-detail.json`
- Create: `miniprogram/pages/customer/order-detail/order-detail.wxml`
- Create: `miniprogram/pages/customer/order-detail/order-detail.wxss`
- Test: `tests/utils/menu-view-model.test.js`

- [ ] **Step 1: Write the failing test**

```js
// tests/utils/menu-view-model.test.js
const { computeCartSummary } = require('../../miniprogram/utils/cart');

describe('menu cart view model', () => {
  test('builds summary text from cart items', () => {
    const summary = computeCartSummary([
      { dishId: 'd1', qty: 1, priceCents: 1200 },
      { dishId: 'd2', qty: 2, priceCents: 800 }
    ]);
    expect(summary.itemCount).toBe(3);
    expect(summary.totalCents).toBe(2800);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/utils/menu-view-model.test.js -i`  
Expected: `PASS` (already green, intentional guard test) and then proceed to UI implementation.

- [ ] **Step 3: Write minimal implementation**

```js
// miniprogram/utils/api.js
function callFunction(name, data) {
  return wx.cloud.callFunction({ name, data }).then((res) => {
    const payload = res.result;
    if (!payload || payload.code !== 0) {
      throw new Error((payload && payload.message) || `${name} failed`);
    }
    return payload.data;
  });
}

module.exports = {
  callFunction
};
```

```js
// miniprogram/pages/customer/menu/menu.js
const { callFunction } = require('../../../utils/api');
const { parseSceneParams } = require('../../../utils/session');
const { upsertCartItem, computeCartSummary } = require('../../../utils/cart');
const { centsToYuan } = require('../../../utils/currency');

Page({
  data: {
    storeId: '',
    tableNo: '',
    categories: [],
    dishes: [],
    cart: [],
    itemCount: 0,
    totalText: '0.00',
    remark: ''
  },

  async onLoad(query) {
    const parsed = parseSceneParams(query.scene || '');
    const storeId = query.storeId || parsed.storeId;
    const tableNo = query.tableNo || parsed.tableNo;
    this.setData({ storeId, tableNo });
    await this.loadMenu();
  },

  async loadMenu() {
    const data = await callFunction('listMenu', { storeId: this.data.storeId });
    this.setData({
      categories: data.categories,
      dishes: data.dishes
    });
  },

  adjustQty(e) {
    const dish = e.currentTarget.dataset.dish;
    const delta = Number(e.currentTarget.dataset.delta);
    const cart = upsertCartItem(this.data.cart, dish, delta);
    const summary = computeCartSummary(cart);
    this.setData({
      cart,
      itemCount: summary.itemCount,
      totalText: centsToYuan(summary.totalCents)
    });
  },

  onRemarkInput(e) {
    this.setData({ remark: e.detail.value });
  },

  async submitOrder() {
    if (!this.data.cart.length) {
      wx.showToast({ title: '请先选择菜品', icon: 'none' });
      return;
    }
    const cartItems = this.data.cart.map((item) => ({ dishId: item.dishId, qty: item.qty }));
    const result = await callFunction('createOrder', {
      storeId: this.data.storeId,
      tableNo: this.data.tableNo,
      cartItems,
      remark: this.data.remark
    });
    wx.redirectTo({
      url: `/pages/customer/order-detail/order-detail?orderId=${result.orderId}&storeId=${this.data.storeId}`
    });
  }
});
```

```json
// miniprogram/pages/customer/menu/menu.json
{
  "navigationBarTitleText": "点餐"
}
```

```xml
<!-- miniprogram/pages/customer/menu/menu.wxml -->
<view class="page">
  <view class="card table-row">桌号：{{tableNo}}</view>

  <view class="card list">
    <block wx:for="{{dishes}}" wx:key="_id">
      <view class="dish-row">
        <view>
          <view class="dish-name">{{item.name}}</view>
          <view class="dish-price">¥{{(item.priceCents / 100).toFixed(2)}}</view>
        </view>
        <view class="qty-actions">
          <button size="mini" data-dish="{{item}}" data-delta="-1" bindtap="adjustQty">-</button>
          <button size="mini" data-dish="{{item}}" data-delta="1" bindtap="adjustQty">+</button>
        </view>
      </view>
    </block>
  </view>

  <view class="card">
    <input placeholder="备注（可选）" bindinput="onRemarkInput" />
    <view class="summary">共 {{itemCount}} 份，合计 ¥{{totalText}}</view>
    <button type="primary" bindtap="submitOrder">提交订单（线下收款）</button>
  </view>
</view>
```

```css
/* miniprogram/pages/customer/menu/menu.wxss */
.page { padding: 20rpx; display: flex; flex-direction: column; gap: 20rpx; }
.table-row { font-weight: 600; }
.dish-row { display: flex; justify-content: space-between; align-items: center; padding: 14rpx 0; border-bottom: 1rpx solid #efefef; }
.dish-name { font-size: 30rpx; }
.dish-price { color: #f97316; margin-top: 8rpx; }
.qty-actions { display: flex; gap: 12rpx; }
.summary { margin: 20rpx 0; font-weight: 600; }
```

```js
// miniprogram/pages/customer/order-detail/order-detail.js
const { callFunction } = require('../../../utils/api');

Page({
  data: {
    orderId: '',
    storeId: '',
    order: null,
    timer: null
  },

  onLoad(query) {
    this.setData({ orderId: query.orderId, storeId: query.storeId });
  },

  onShow() {
    this.pullOrder();
    const timer = setInterval(() => this.pullOrder(), 3000);
    this.setData({ timer });
  },

  onHide() {
    clearInterval(this.data.timer);
  },

  async pullOrder() {
    const data = await callFunction('listOrders', {
      storeId: this.data.storeId,
      page: 1,
      pageSize: 50
    });
    const order = (data.rows || []).find((row) => row._id === this.data.orderId) || null;
    this.setData({ order });
  }
});
```

```json
// miniprogram/pages/customer/order-detail/order-detail.json
{
  "navigationBarTitleText": "订单详情"
}
```

```xml
<!-- miniprogram/pages/customer/order-detail/order-detail.wxml -->
<view class="page">
  <view wx:if="{{order}}" class="card">
    <view>订单号：{{order.orderNo}}</view>
    <view>桌号：{{order.tableNo}}</view>
    <view>状态：{{order.status}}</view>
    <view>总价：¥{{(order.totalAmountCents / 100).toFixed(2)}}</view>
  </view>
  <view wx:else class="card">正在加载订单...</view>
</view>
```

```css
/* miniprogram/pages/customer/order-detail/order-detail.wxss */
.page { padding: 20rpx; }
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/utils/menu-view-model.test.js -i`  
Expected: `PASS tests/utils/menu-view-model.test.js`.

- [ ] **Step 5: Commit**

```bash
git add miniprogram/utils/api.js miniprogram/pages/customer/menu/menu.js miniprogram/pages/customer/menu/menu.json miniprogram/pages/customer/menu/menu.wxml miniprogram/pages/customer/menu/menu.wxss miniprogram/pages/customer/order-detail/order-detail.js miniprogram/pages/customer/order-detail/order-detail.json miniprogram/pages/customer/order-detail/order-detail.wxml miniprogram/pages/customer/order-detail/order-detail.wxss tests/utils/menu-view-model.test.js
git commit -m "feat: add customer menu, cart, and order detail pages"
```

### Task 8: Build Merchant Pages (Dashboard, Orders, Dishes)

**Files:**
- Create: `miniprogram/pages/admin/home/home.js`
- Create: `miniprogram/pages/admin/home/home.json`
- Create: `miniprogram/pages/admin/home/home.wxml`
- Create: `miniprogram/pages/admin/home/home.wxss`
- Create: `miniprogram/pages/admin/orders/orders.js`
- Create: `miniprogram/pages/admin/orders/orders.json`
- Create: `miniprogram/pages/admin/orders/orders.wxml`
- Create: `miniprogram/pages/admin/orders/orders.wxss`
- Create: `miniprogram/pages/admin/dishes/dishes.js`
- Create: `miniprogram/pages/admin/dishes/dishes.json`
- Create: `miniprogram/pages/admin/dishes/dishes.wxml`
- Create: `miniprogram/pages/admin/dishes/dishes.wxss`
- Test: `tests/utils/admin-status-map.test.js`

- [ ] **Step 1: Write the failing test**

```js
// tests/utils/admin-status-map.test.js
const { assertTransition } = require('../../cloudfunctions/updateOrderStatus/service');

describe('admin status transitions remain strict', () => {
  test('does not allow skipping cooking state', () => {
    expect(() => assertTransition('待接单', '已完成')).toThrow();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/utils/admin-status-map.test.js -i`  
Expected: `PASS` (guard test against regression), then proceed with admin UI implementation.

- [ ] **Step 3: Write minimal implementation**

```js
// miniprogram/pages/admin/home/home.js
const { callFunction } = require('../../../utils/api');

Page({
  data: {
    storeId: '',
    pendingCount: 0,
    cookingCount: 0
  },

  onLoad(query) {
    this.setData({ storeId: query.storeId || '' });
  },

  onShow() {
    this.refresh();
  },

  async refresh() {
    const data = await callFunction('listOrders', { storeId: this.data.storeId, page: 1, pageSize: 200 });
    const rows = data.rows || [];
    const pendingCount = rows.filter((o) => o.status === '待接单').length;
    const cookingCount = rows.filter((o) => o.status === '制作中').length;
    this.setData({ pendingCount, cookingCount });
  },

  goOrders() {
    wx.navigateTo({ url: `/pages/admin/orders/orders?storeId=${this.data.storeId}` });
  },

  goDishes() {
    wx.navigateTo({ url: `/pages/admin/dishes/dishes?storeId=${this.data.storeId}` });
  }
});
```

```json
// miniprogram/pages/admin/home/home.json
{
  "navigationBarTitleText": "商家工作台"
}
```

```xml
<!-- miniprogram/pages/admin/home/home.wxml -->
<view class="page">
  <view class="card">待接单：{{pendingCount}}</view>
  <view class="card">制作中：{{cookingCount}}</view>
  <button type="primary" bindtap="goOrders">订单管理</button>
  <button bindtap="goDishes">菜品管理</button>
</view>
```

```css
/* miniprogram/pages/admin/home/home.wxss */
.page { padding: 20rpx; display: flex; flex-direction: column; gap: 20rpx; }
```

```js
// miniprogram/pages/admin/orders/orders.js
const { callFunction } = require('../../../utils/api');

Page({
  data: {
    storeId: '',
    status: '',
    rows: [],
    timer: null
  },

  onLoad(query) {
    this.setData({ storeId: query.storeId || '' });
  },

  onShow() {
    this.pull();
    const timer = setInterval(() => this.pull(), 3000);
    this.setData({ timer });
  },

  onHide() {
    clearInterval(this.data.timer);
  },

  async pull() {
    const data = await callFunction('listOrders', {
      storeId: this.data.storeId,
      status: this.data.status,
      page: 1,
      pageSize: 100
    });
    this.setData({ rows: data.rows || [] });
  },

  async setCooking(e) {
    await callFunction('updateOrderStatus', {
      storeId: this.data.storeId,
      orderId: e.currentTarget.dataset.id,
      nextStatus: '制作中'
    });
    this.pull();
  },

  async setDone(e) {
    await callFunction('updateOrderStatus', {
      storeId: this.data.storeId,
      orderId: e.currentTarget.dataset.id,
      nextStatus: '已完成'
    });
    this.pull();
  }
});
```

```json
// miniprogram/pages/admin/orders/orders.json
{
  "navigationBarTitleText": "订单管理"
}
```

```xml
<!-- miniprogram/pages/admin/orders/orders.wxml -->
<view class="page">
  <block wx:for="{{rows}}" wx:key="_id">
    <view class="card item">
      <view>订单号：{{item.orderNo}}</view>
      <view>桌号：{{item.tableNo}}</view>
      <view>状态：{{item.status}}</view>
      <view class="btns">
        <button size="mini" data-id="{{item._id}}" bindtap="setCooking">标记制作中</button>
        <button size="mini" type="primary" data-id="{{item._id}}" bindtap="setDone">标记完成</button>
      </view>
    </view>
  </block>
</view>
```

```css
/* miniprogram/pages/admin/orders/orders.wxss */
.page { padding: 20rpx; display: flex; flex-direction: column; gap: 16rpx; }
.item { display: flex; flex-direction: column; gap: 10rpx; }
.btns { display: flex; gap: 12rpx; }
```

```js
// miniprogram/pages/admin/dishes/dishes.js
const { callFunction } = require('../../../utils/api');

Page({
  data: {
    storeId: '',
    dishes: []
  },

  onLoad(query) {
    this.setData({ storeId: query.storeId || '' });
  },

  onShow() {
    this.pull();
  },

  async pull() {
    const menu = await callFunction('listMenu', { storeId: this.data.storeId });
    this.setData({ dishes: menu.dishes || [] });
  },

  async toggleDish(e) {
    const id = e.currentTarget.dataset.id;
    const current = e.currentTarget.dataset.status;
    const next = current === 'on' ? 'off' : 'on';
    await callFunction('adminDishCrud', {
      storeId: this.data.storeId,
      action: 'toggleDish',
      targetId: id,
      payload: { status: next }
    });
    this.pull();
  }
});
```

```json
// miniprogram/pages/admin/dishes/dishes.json
{
  "navigationBarTitleText": "菜品管理"
}
```

```xml
<!-- miniprogram/pages/admin/dishes/dishes.wxml -->
<view class="page">
  <block wx:for="{{dishes}}" wx:key="_id">
    <view class="card row">
      <view>
        <view>{{item.name}}</view>
        <view>¥{{(item.priceCents / 100).toFixed(2)}}</view>
      </view>
      <button size="mini" data-id="{{item._id}}" data-status="{{item.status}}" bindtap="toggleDish">
        {{item.status === 'on' ? '下架' : '上架'}}
      </button>
    </view>
  </block>
</view>
```

```css
/* miniprogram/pages/admin/dishes/dishes.wxss */
.page { padding: 20rpx; display: flex; flex-direction: column; gap: 16rpx; }
.row { display: flex; justify-content: space-between; align-items: center; }
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/utils/admin-status-map.test.js -i`  
Expected: `PASS tests/utils/admin-status-map.test.js`.

- [ ] **Step 5: Commit**

```bash
git add miniprogram/pages/admin/home/home.js miniprogram/pages/admin/home/home.json miniprogram/pages/admin/home/home.wxml miniprogram/pages/admin/home/home.wxss miniprogram/pages/admin/orders/orders.js miniprogram/pages/admin/orders/orders.json miniprogram/pages/admin/orders/orders.wxml miniprogram/pages/admin/orders/orders.wxss miniprogram/pages/admin/dishes/dishes.js miniprogram/pages/admin/dishes/dishes.json miniprogram/pages/admin/dishes/dishes.wxml miniprogram/pages/admin/dishes/dishes.wxss tests/utils/admin-status-map.test.js
git commit -m "feat: add merchant dashboard, order board, and dish toggle pages"
```

### Task 9: Add Deployment Seed Script and Quickstart Documentation

**Files:**
- Create: `scripts/seed-dev-data.js`
- Create: `docs/quickstart.md`
- Modify: `package.json`
- Test: `tests/smoke/quickstart-doc.test.js`

- [ ] **Step 1: Write the failing test**

```js
// tests/smoke/quickstart-doc.test.js
const fs = require('fs');
const path = require('path');

describe('quickstart doc', () => {
  test('contains cloud deploy and seed instructions', () => {
    const doc = fs.readFileSync(path.join(__dirname, '../../docs/quickstart.md'), 'utf8');
    expect(doc).toContain('上传并部署云函数');
    expect(doc).toContain('node scripts/seed-dev-data.js');
    expect(doc).toContain('staff_users');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/smoke/quickstart-doc.test.js -i`  
Expected: `FAIL tests/smoke/quickstart-doc.test.js` because quickstart file is missing.

- [ ] **Step 3: Write minimal implementation**

```js
// scripts/seed-dev-data.js
/**
 * Local helper script:
 * 1) prints seed JSON templates
 * 2) copy into WeChat cloud DB console for first-time setup
 */
const seed = {
  stores: [{ _id: 'store_demo', name: '演示门店', status: 'on' }],
  staff_users: [{ storeId: 'store_demo', openid: 'REPLACE_WITH_OPENID', role: 'admin', status: 'active' }],
  categories: [{ _id: 'cat_hot', storeId: 'store_demo', name: '热菜', sort: 1, status: 'on' }],
  dishes: [
    { storeId: 'store_demo', categoryId: 'cat_hot', name: '宫保鸡丁', priceCents: 2800, status: 'on', sort: 1 },
    { storeId: 'store_demo', categoryId: 'cat_hot', name: '鱼香肉丝', priceCents: 2600, status: 'on', sort: 2 }
  ]
};

console.log(JSON.stringify(seed, null, 2));
```

````md
<!-- docs/quickstart.md -->
# 微信点餐小程序快速启动

## 1. 安装依赖

```bash
npm install
```

## 2. 本地测试

```bash
npm test
```

## 3. 微信开发者工具配置

1. 导入 `miniprogram` 目录为小程序项目。
2. 打开“云开发”，创建环境并绑定当前项目。
3. 在“云函数”面板上传并部署云函数：
   - `listMenu`
   - `createOrder`
   - `listOrders`
   - `updateOrderStatus`
   - `adminDishCrud`

## 4. 初始化演示数据

```bash
node scripts/seed-dev-data.js
```

将输出内容按集合写入云数据库：

1. `stores`
2. `staff_users`
3. `categories`
4. `dishes`

## 5. 生成扫码参数

测试二维码参数示例：

- `storeId=store_demo&tableNo=A08`

扫码后进入顾客菜单页，商家端可通过携带 `storeId` 打开管理页面。
````

```json
// package.json (add script)
{
  "name": "wechat-ordering-miniapp",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "test": "jest --runInBand",
    "seed": "node scripts/seed-dev-data.js"
  },
  "devDependencies": {
    "jest": "^29.7.0"
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/smoke/quickstart-doc.test.js -i`  
Expected: `PASS tests/smoke/quickstart-doc.test.js`.

- [ ] **Step 5: Commit**

```bash
git add scripts/seed-dev-data.js docs/quickstart.md package.json tests/smoke/quickstart-doc.test.js
git commit -m "docs: add quickstart and seed instructions for first deployment"
```

## Plan Self-Review

### 1. Spec Coverage Check

- 顾客扫码点餐流程：Task 7 (`menu` + `order-detail`) + Task 4 (`createOrder`)。
- 商家订单查看与状态流转：Task 5 + Task 8 (`admin/orders`)。
- 商家菜品/分类管理：Task 6 + Task 8 (`admin/dishes`)。
- 服务端金额计算与价格快照：Task 4 (`buildOrderDraft`)。
- 鉴权：Task 5 (`shared/auth`) + Task 6 (`adminDishCrud` guarded by staff check)。
- 轮询刷新（3 秒）：Task 7、Task 8 页面逻辑。
- 快速部署路径（云开发）：Task 9 `docs/quickstart.md`。

### 2. Placeholder Scan

- No `TBD` / `TODO` / “later” placeholders remain.
- Each coding step includes concrete code blocks and exact commands.
- Each test step has explicit expected PASS/FAIL output.

### 3. Type/Name Consistency Check

- 订单状态统一为：`待接单` / `制作中` / `已完成`。
- 金额字段统一为 `priceCents` / `totalAmountCents`。
- 鉴权入口统一使用 `assertStaffRole({ db, storeId, openid })`。
- Cloud function names consistent with page calls: `listMenu`, `createOrder`, `listOrders`, `updateOrderStatus`, `adminDishCrud`.
