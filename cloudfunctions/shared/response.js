function ok(data) {
  return {
    code: 0,
    message: 'ok',
    data
  };
}

function fail(message, code = 1) {
  return {
    code,
    message: typeof message === 'string' && message ? message : 'unknown error',
    data: null
  };
}

module.exports = {
  ok,
  fail
};
