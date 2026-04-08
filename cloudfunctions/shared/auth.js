async function assertStaffRole({ db, storeId, openid } = {}) {
  if (!db || !storeId || !openid) {
    throw new Error('permission denied');
  }

  const result = await db
    .collection('staff_users')
    .where({
      storeId,
      openid
    })
    .get();

  const staffUser = Array.isArray(result && result.data) ? result.data[0] : null;
  if (!staffUser) {
    throw new Error('permission denied');
  }
  if (staffUser.status && staffUser.status !== 'active') {
    throw new Error('permission denied');
  }

  return staffUser;
}

module.exports = {
  assertStaffRole
};
