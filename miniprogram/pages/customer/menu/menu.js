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
    const parsedScene = parseSceneParams(query.scene || '');
    const storeId = query.storeId || parsedScene.storeId;
    const tableNo = query.tableNo || parsedScene.tableNo;
    this.setData({ storeId, tableNo });
    if (!storeId) {
      wx.showToast({ title: 'storeId is required', icon: 'none' });
      return;
    }
    await this.loadMenu();
  },

  async loadMenu() {
    const data = await callFunction('listMenu', { storeId: this.data.storeId });
    this.setData({
      categories: data.categories || [],
      dishes: data.dishes || []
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
      wx.showToast({ title: 'Please add dishes first', icon: 'none' });
      return;
    }

    const cartItems = this.data.cart.map((item) => ({
      dishId: item.dishId,
      qty: item.qty
    }));

    const result = await callFunction('createOrder', {
      storeId: this.data.storeId,
      tableNo: this.data.tableNo,
      cartItems,
      remark: this.data.remark
    });

    const status = '\u5f85\u63a5\u5355';
    wx.setStorageSync(`order-status-${result.orderId}`, status);
    wx.redirectTo({
      url: `/pages/customer/order-detail/order-detail?storeId=${this.data.storeId}&orderId=${result.orderId}&orderNo=${result.orderNo}&tableNo=${this.data.tableNo}`
    });
  }
});
