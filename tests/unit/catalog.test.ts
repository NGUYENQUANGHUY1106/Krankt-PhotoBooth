import { catalogFilters, validateSlots } from '../../src/features/catalog/catalog-data';
import { createStudioSession } from '../../src/stores/studio-session';

test('normalizes search syntax and bounds catalog pagination', () => {
  expect(catalogFilters({ search: '*/cặp_đôi,()', page: -1, size: 80 }))
    .toMatchObject({ search: 'cặp đôi', page: 0, size: 50 });
  expect(catalogFilters({ page: Number.NaN })).toMatchObject({ page: 0, size: 24 });
});

test('rejects missing, overlapping, or out-of-bounds snapshot slots', () => {
  const a = { slot_index: 0, x: 0, y: 0, w: 1, h: 0.5 };
  const b = { ...a, slot_index: 1, y: 0.5 };
  expect(validateSlots([a, b], 'two')).toHaveLength(2);
  expect(() => validateSlots([a], 'two')).toThrow();
  expect(() => validateSlots([a, { ...b, y: 0.4 }], 'two')).toThrow();
  expect(() => validateSlots([a, { ...b, h: 0.51 }], 'two')).toThrow();
  expect(() => validateSlots([b, a], 'two')).toThrow();
});

test('a canceled layout reset retains captures until explicitly confirmed', () => {
  const session = createStudioSession();
  expect(session.getState().chooseLayout('four')).toBe(true);
  const photo = { uri: 'file:///fixture.png', width: 320, height: 240, slotIndex: 0, facing: 'front', orientation: 'landscape' } as const;
  session.setState({ captures: [photo] });
  expect(session.getState().chooseLayout('six')).toBe(false);
  expect(session.getState()).toMatchObject({ layout: 'four', captures: [photo] });
  expect(session.getState().chooseLayout('six', true)).toBe(true);
  expect(session.getState()).toMatchObject({ layout: 'six', captures: [] });
});
