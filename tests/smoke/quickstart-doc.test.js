const fs = require('fs');
const path = require('path');

describe('quickstart doc', () => {
  test('contains deploy and seed instructions', () => {
    const doc = fs.readFileSync(path.join(__dirname, '../../docs/quickstart.md'), 'utf8');
    expect(doc).toContain('Upload and deploy cloud functions');
    expect(doc).toContain('node scripts/seed-dev-data.js');
    expect(doc).toContain('staff_users');
  });
});
