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
    if (this.data.storeId) {
      this.refresh();
    }
  },

  async refresh() {
    const data = await callFunction('listOrders', {
      storeId: this.data.storeId,
      page: 1,
      pageSize: 200
    });
    const items = data.items || [];
    const pendingStatus = '\u5f85\u63a5\u5355';
    const cookingStatus = '\u5236\u4f5c\u4e2d';
    const pendingCount = items.filter((row) => row.status === pendingStatus).length;
    const cookingCount = items.filter((row) => row.status === cookingStatus).length;
    this.setData({ pendingCount, cookingCount });
  },

  goOrders() {
    wx.navigateTo({
      url: `/pages/admin/orders/orders?storeId=${this.data.storeId}`
    });
  },

  goDishes() {
    wx.navigateTo({
      url: `/pages/admin/dishes/dishes?storeId=${this.data.storeId}`
    });
  }
});
