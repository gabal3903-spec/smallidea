# WeChat Ordering Mini Program Quickstart

## 1. Install Dependencies

```bash
npm install
```

## 2. Run Tests

```bash
npm test
```

## 3. Configure WeChat DevTools

1. Import the `miniprogram` directory as your mini program project.
2. Enable Cloud Development and bind the cloud environment.
3. Upload and deploy cloud functions:
   - `listMenu`
   - `createOrder`
   - `listOrders`
   - `updateOrderStatus`
   - `adminDishCrud`

## 4. Seed Demo Data

```bash
node scripts/seed-dev-data.js
```

Insert output data into cloud collections:

1. `stores`
2. `staff_users`
3. `categories`
4. `dishes`

## 5. QR Scene Example

Use this scene parameter for testing:

- `storeId=store_demo&tableNo=A08`
