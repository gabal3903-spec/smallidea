const { buildMenuPayload } = require('../../cloudfunctions/listMenu/service');

describe('listMenu service', () => {
  test('returns only active categories and active dishes in active categories', () => {
    const result = buildMenuPayload({
      categories: [
        { _id: 'c2', name: 'drinks', status: 'off', sort: 2 },
        { _id: 'c1', name: 'hot', status: 'on', sort: 1 }
      ],
      dishes: [
        { _id: 'd3', categoryId: 'c1', name: 'dish-c', status: 'off', sort: 3 },
        { _id: 'd2', categoryId: 'c2', name: 'drink-a', status: 'on', sort: 2 },
        { _id: 'd1', categoryId: 'c1', name: 'dish-a', status: 'on', sort: 1 }
      ]
    });

    expect(result.categories).toEqual([
      { _id: 'c1', name: 'hot', status: 'on', sort: 1 }
    ]);
    expect(result.dishes).toEqual([
      { _id: 'd1', categoryId: 'c1', name: 'dish-a', status: 'on', sort: 1 }
    ]);
  });

  test('sorts categories and dishes by sort ascending', () => {
    const result = buildMenuPayload({
      categories: [
        { _id: 'c2', name: 'drinks', status: 'on', sort: 20 },
        { _id: 'c1', name: 'hot', status: 'on', sort: 10 }
      ],
      dishes: [
        { _id: 'd2', categoryId: 'c2', name: 'drink-b', status: 'on', sort: 8 },
        { _id: 'd1', categoryId: 'c1', name: 'dish-b', status: 'on', sort: 3 }
      ]
    });

    expect(result.categories.map((item) => item._id)).toEqual(['c1', 'c2']);
    expect(result.dishes.map((item) => item._id)).toEqual(['d1', 'd2']);
  });

  test('ignores active categories without id and tolerates non-array input', () => {
    const result = buildMenuPayload({
      categories: [{ name: 'bad-category', status: 'on', sort: 1 }],
      dishes: [{ _id: 'd1', categoryId: undefined, name: 'bad-dish', status: 'on', sort: 1 }]
    });
    const fallback = buildMenuPayload({ categories: null, dishes: {} });

    expect(result.categories).toEqual([]);
    expect(result.dishes).toEqual([]);
    expect(fallback).toEqual({ categories: [], dishes: [] });
  });
});
