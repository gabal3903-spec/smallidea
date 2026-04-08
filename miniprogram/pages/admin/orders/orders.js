const { callFunction } = require('../../../utils/api');

Page({
  data: {
    storeId: '',
    items: [],
    timer: null
  },

  onLoad(query) {
    this.setData({ storeId: query.storeId || '' });
  },

  onShow() {
    if (!this.data.storeId) return;
    this.pull();
    const timer = setInterval(() => this.pull(), 3000);
    this.setData({ timer });
  },

  onHide() {
    if (this.data.timer) {
      clearInterval(this.data.timer);
      this.setData({ timer: null });
    }
  },

  async pull() {
    const data = await callFunction('listOrders', {
      storeId: this.data.storeId,
      page: 1,
      pageSize: 100
    });
    this.setData({ items: data.items || [] });
  },

  async toCooking(e) {
    await callFunction('updateOrderStatus', {
      storeId: this.data.storeId,
      orderId: e.currentTarget.dataset.id,
      status: '\u5236\u4f5c\u4e2d'
    });
    this.pull();
  },

  async toDone(e) {
    await callFunction('updateOrderStatus', {
      storeId: this.data.storeId,
      orderId: e.currentTarget.dataset.id,
      status: '\u5df2\u5b8c\u6210'
    });
    this.pull();
  }
});
