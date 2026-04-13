import { describe, expect, it, vi, afterEach } from 'vitest';
import { calculateStreak } from '../streak.js';

afterEach(() => {
  vi.useRealTimers();
});

describe('calculateStreak', () => {
  it('retourne 0 si aucune révision', () => {
    expect(calculateStreak([])).toBe(0);
  });

  it('retourne 1 si une révision aujourd\'hui', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-04-13T10:00:00'));
    expect(calculateStreak([new Date('2026-04-13T09:00:00')])).toBe(1);
  });

  it('retourne 0 si la dernière révision date d\'avant-hier', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-04-13T10:00:00'));
    expect(calculateStreak([new Date('2026-04-11T09:00:00')])).toBe(0);
  });

  it('calcule un streak de 3 jours consécutifs', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-04-13T10:00:00'));
    const dates = [
      new Date('2026-04-13T09:00:00'),
      new Date('2026-04-12T09:00:00'),
      new Date('2026-04-11T09:00:00'),
    ];
    expect(calculateStreak(dates)).toBe(3);
  });

  it('s\'arrête à une interruption', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-04-13T10:00:00'));
    const dates = [
      new Date('2026-04-13T09:00:00'),
      new Date('2026-04-12T09:00:00'),
      // gap le 11
      new Date('2026-04-10T09:00:00'),
    ];
    expect(calculateStreak(dates)).toBe(2);
  });
});
