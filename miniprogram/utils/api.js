function callFunction(name, data) {
  return wx.cloud.callFunction({ name, data }).then((res) => {
    const payload = res && res.result;
    if (!payload || payload.code !== 0) {
      throw new Error((payload && payload.message) || `${name} failed`);
    }
    return payload.data;
  });
}

module.exports = {
  callFunction
};
