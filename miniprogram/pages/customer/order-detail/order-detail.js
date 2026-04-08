Page({
  data: {
    storeId: '',
    orderId: '',
    orderNo: '',
    tableNo: '',
    status: ''
  },

  onLoad(query) {
    const orderId = query.orderId || '';
    this.setData({
      storeId: query.storeId || '',
      orderId,
      orderNo: query.orderNo || '',
      tableNo: query.tableNo || '',
      status: wx.getStorageSync(`order-status-${orderId}`) || '\u5f85\u63a5\u5355'
    });
  },

  onShow() {
    const status = wx.getStorageSync(`order-status-${this.data.orderId}`) || this.data.status;
    this.setData({ status });
  }
});
