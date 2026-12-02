import { describe, it, expect } from 'vitest';

describe('Frontend setup smoke test', () => {
  it('verifies unit test runner is working', () => {
    expect(1 + 1).toBe(2);
  });
});
