const { assertTransition } = require('../../cloudfunctions/updateOrderStatus/service');

describe('admin status transitions', () => {
  test('does not allow skipping cooking state', () => {
    expect(() => assertTransition('\u5f85\u63a5\u5355', '\u5df2\u5b8c\u6210')).toThrow('invalid transition');
  });
});
