const { callFunction } = require('../../../utils/api');

Page({
  data: {
    storeId: '',
    items: []
  },

  onLoad(query) {
    this.setData({ storeId: query.storeId || '' });
  },

  onShow() {
    if (this.data.storeId) {
      this.pull();
    }
  },

  async pull() {
    const data = await callFunction('adminDishCrud', {
      action: 'listDishes',
      storeId: this.data.storeId
    });
    const items = (data.items || []).sort((a, b) => (a.sort || 0) - (b.sort || 0));
    this.setData({ items });
  },

  async toggleDish(e) {
    const id = e.currentTarget.dataset.id;
    const currentStatus = e.currentTarget.dataset.status;
    const nextStatus = currentStatus === 'on' ? 'off' : 'on';
    await callFunction('adminDishCrud', {
      action: 'toggleDish',
      storeId: this.data.storeId,
      targetId: id,
      payload: {
        status: nextStatus
      }
    });
    this.pull();
  }
});
