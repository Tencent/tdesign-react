import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { Divider, Separator, TDivider, TSeparator } from '..';

describe('divider', () => {
  it('renders horizontal center divider by default', () => {
    const { container } = render(<Divider />);
    const el = container.querySelector('[data-slot="divider"]') as HTMLElement;
    expect(el).toBeTruthy();
    expect(el.className).toContain('layer-td:w-full');
    expect(el.className).toContain('layer-td:my-6');
    expect(el.className).toContain('layer-td:after:w-1/2');
  });

  it('renders vertical layout classes', () => {
    const { container } = render(<Divider layout="vertical" />);
    const el = container.querySelector('[data-slot="divider"]') as HTMLElement;
    expect(el.className).toContain('layer-td:inline-block');
    expect(el.className).toContain('layer-td:w-0');
    expect(el.className).toContain('layer-td:border-l');
  });

  it.each([
    ['left', 'layer-td:before:w-(--td-divider-left,5%)'],
    ['right', 'layer-td:after:w-(--td-divider-right,5%)'],
    ['center', 'layer-td:after:w-1/2'],
  ] as const)('applies align %s classes', (align, cls) => {
    const { container } = render(<Divider align={align} />);
    const el = container.querySelector('[data-slot="divider"]') as HTMLElement;
    expect(el.className).toContain(cls);
  });

  it('applies dashed classes', () => {
    const { container } = render(<Divider dashed />);
    const el = container.querySelector('[data-slot="divider"]') as HTMLElement;
    expect(el.className).toContain('layer-td:border-dashed');
    expect(el.className).toContain('layer-td:after:border-dashed');
  });

  it('renders children inside content wrapper', () => {
    const { container } = render(<Divider>Content</Divider>);
    const divider = container.querySelector('[data-slot="divider"]');
    const wrapper = divider?.querySelector('div');
    expect(wrapper).toBeTruthy();
    expect(wrapper?.textContent).toBe('Content');
  });

  it('applies size as margin according to layout', () => {
    const { container: horizontal } = render(<Divider size={12} style={{ color: 'red' }} />);
    const hEl = horizontal.querySelector('[data-slot="divider"]') as HTMLElement;
    expect(hEl.style.margin).toMatch(/^12px 0(px)?$/);
    expect(hEl.style.color).toBe('red');
    expect(hEl.hasAttribute('size')).toBe(false);

    const { container: vertical } = render(<Divider layout="vertical" size="1rem" />);
    const vEl = vertical.querySelector('[data-slot="divider"]') as HTMLElement;
    expect(vEl.style.margin).toMatch(/^0(px)? 1rem$/);
  });

  it('uses radix Separator semantics for orientation', () => {
    const { container: horizontal } = render(<Divider />);
    const hEl = horizontal.querySelector('[data-slot="divider"]') as HTMLElement;
    expect(hEl.getAttribute('role')).toBe('separator');
    expect(hEl.getAttribute('data-orientation')).toBe('horizontal');

    const { container: vertical } = render(<Divider layout="vertical" />);
    const vEl = vertical.querySelector('[data-slot="divider"]') as HTMLElement;
    expect(vEl.getAttribute('role')).toBe('separator');
    expect(vEl.getAttribute('data-orientation')).toBe('vertical');
    expect(vEl.getAttribute('aria-orientation')).toBe('vertical');
  });

  it('derives separator orientation from layout and ignores a conflicting orientation prop', () => {
    const { container: baseline } = render(<Divider layout="horizontal" />);
    const baseEl = baseline.querySelector('[data-slot="divider"]') as HTMLElement;
    const { container: conflicting } = render(
      <Divider layout="horizontal" {...({ orientation: 'vertical' } as Record<string, unknown>)} />,
    );
    const el = conflicting.querySelector('[data-slot="divider"]') as HTMLElement;
    expect(el.className).toBe(baseEl.className);
    expect(el.getAttribute('data-orientation')).toBe('horizontal');
    expect(el.hasAttribute('aria-orientation')).toBe(false);
    expect(el.getAttribute('role')).toBe('separator');
  });

  it('exports TDivider and Separator aliases', () => {
    expect(TSeparator).toBe(Divider);
    expect(Separator).toBe(Divider);
    expect(TDivider).toBe(Divider);
    const { container } = render(<Separator />);
    expect(container.querySelector('[data-slot="divider"]')).toBeTruthy();
  });
});
