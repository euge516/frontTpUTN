import { cashDifference, variation, viewState } from './dashboard.utils';

describe('dashboard.utils', () => {
  it('variation: porcentaje contra el período anterior', () => {
    expect(variation(150, 100)).toBe(50);
    expect(variation(50, 100)).toBe(-50);
    expect(variation(0, 0)).toBe(0);
    expect(variation(10, 0)).toBeNull();   // sin base de comparación
  });

  it('cashDifference: contado − esperado, sin ruido de punto flotante', () => {
    expect(cashDifference(100.1, 100)).toBe(0.1);
    expect(cashDifference(90, 100)).toBe(-10);
    expect(cashDifference(100, 100)).toBe(0);
  });

  it('viewState: loading sin datos, empty cuando corresponde, error/forbidden primero', () => {
    const base = { data: null, error: '' };
    expect(viewState({ ...base, status: 'loading' }, () => false)).toBe('loading');
    expect(viewState({ ...base, status: 'error' }, () => false)).toBe('error');
    expect(viewState({ ...base, status: 'forbidden' }, () => false)).toBe('forbidden');
    expect(viewState({ status: 'ready', data: [], error: '' }, d => d.length === 0)).toBe('empty');
    expect(viewState({ status: 'loading', data: [1], error: '' }, d => d.length === 0)).toBe('ready');   // refrescando
  });
});
