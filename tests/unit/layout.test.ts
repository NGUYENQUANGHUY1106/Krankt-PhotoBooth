import { composition, cover } from '../../src/features/prototype/layout';

test.each([['grid', 1600, 6], ['strip', 800, 4]] as const)(
  '%s places all slots within the intended output and leaves a footer',
  (layout, width, count) => {
    const result = composition(layout);
    expect(result).toMatchObject({ width, height: 2400 });
    expect(result.slots).toHaveLength(count);
    result.slots.forEach((slot, index) => {
      expect(slot.x).toBeGreaterThan(0);
      expect(slot.y).toBeGreaterThan(0);
      expect(slot.x + slot.width).toBeLessThan(width);
      expect(slot.y + slot.height).toBeLessThan(2232);
      for (const other of result.slots.slice(index + 1)) {
        expect(slot.x + slot.width <= other.x || slot.y + slot.height <= other.y).toBe(true);
      }
    });
  },
);

test.each([[800, 400, 200, 0], [400, 800, 0, 200]])(
  'cover crops %i × %i at the center without distorting the image',
  (width, height, x, y) => {
    expect(cover(width, height, { x: 48, y: 48, width: 720, height: 720 }))
      .toEqual({ x, y, width: 400, height: 400 });
  },
);
