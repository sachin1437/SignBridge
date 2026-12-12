import { renderHook, act } from '@testing-library/react';
import { useDebounce } from './useDebounce.js';

test('only publishes the last value after the delay', () => {
  vi.useFakeTimers();
  const { result, rerender } = renderHook(({ v }) => useDebounce(v, 300), { initialProps: { v: 'a' } });
  rerender({ v: 'ab' }); rerender({ v: 'abc' });
  expect(result.current).toBe('a');
  act(() => { vi.advanceTimersByTime(300); });
  expect(result.current).toBe('abc');
  vi.useRealTimers();
});
