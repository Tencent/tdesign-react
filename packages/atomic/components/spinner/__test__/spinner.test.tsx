import { createRef } from 'react';
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { TSpinner } from '..';

describe('spinner', () => {
  it('renders with role="status"', () => {
    const { container } = render(<TSpinner />);
    expect(container.querySelector('[role="status"]')).not.toBeNull();
  });

  it('renders with default aria-label="Loading"', () => {
    const { container } = render(<TSpinner />);
    const el = container.querySelector('[data-slot="spinner"]');
    expect(el?.getAttribute('aria-label')).toBe('Loading');
  });

  it('accepts custom label prop', () => {
    const { container } = render(<TSpinner label="Loading..." />);
    const el = container.querySelector('[data-slot="spinner"]');
    expect(el?.getAttribute('aria-label')).toBe('Loading...');
  });

  it('renders with data-slot="spinner" and spinner classes', () => {
    const { container } = render(<TSpinner />);
    const el = container.querySelector('[data-slot="spinner"]') as HTMLElement;
    expect(el).not.toBeNull();
    expect(el.className).toContain('layer-td:animate-spin');
    expect(el.className).toContain('layer-td:text-brand');
  });

  it('merges custom className and forwards other props', () => {
    const { container } = render(<TSpinner className="custom-spinner" id="s1" />);
    const el = container.querySelector('[data-slot="spinner"]') as HTMLElement;
    expect(el.className).toContain('custom-spinner');
    expect(el.id).toBe('s1');
  });

  it('renders an inner span with inline conic-gradient style', () => {
    const { container } = render(<TSpinner />);
    const inner = container.querySelector('[data-slot="spinner"] span') as HTMLElement;
    expect(inner).toBeTruthy();
    expect(inner.className).toContain('layer-td:block');
    expect(inner.style.background).toContain('conic-gradient');
  });

  it('forwards ref to the root span', () => {
    const ref = createRef<HTMLSpanElement>();
    const { container } = render(<TSpinner ref={ref} />);
    expect(ref.current).toBe(container.querySelector('[data-slot="spinner"]'));
  });
});
