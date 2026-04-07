function parseSceneParams(scene) {
  if (!scene) return { storeId: '', tableNo: '' };
  let decoded = '';
  try {
    decoded = decodeURIComponent(scene);
  } catch (err) {
    return { storeId: '', tableNo: '' };
  }
  const pairs = decoded.split('&');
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
