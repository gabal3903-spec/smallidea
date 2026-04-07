module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.js'],
  collectCoverageFrom: ['cloudfunctions/**/*.js', 'miniprogram/utils/**/*.js', 'miniprogram/app.js'],
  cache: false,
  transform: {}
};
