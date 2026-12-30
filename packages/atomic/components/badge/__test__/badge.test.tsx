import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { Badge, TBadge } from '..';

describe('badge', () => {
  it('renders default children and wrapper data-slot', () => {
    const { container } = render(<TBadge count={3}>Avatar</TBadge>);
    expect(container.textContent).toContain('Avatar');
    expect(container.querySelector('[data-slot="badge"]')).toBeTruthy();
  });

  it('displays numeric and string counts', () => {
    const { container: numeric } = render(<Badge count={7} />);
    expect(numeric.querySelector('[data-slot="badge-indicator"]')?.textContent).toBe('7');
    const { container: text } = render(<Badge count="new" />);
    expect(text.querySelector('[data-slot="badge-indicator"]')?.textContent).toBe('new');
  });

  it('caps count at maxCount with plus suffix', () => {
    const { container } = render(<Badge count={150} maxCount={99} />);
    expect(container.querySelector('[data-slot="badge-indicator"]')?.textContent).toBe('99+');
    const { container: custom } = render(<Badge count={50} maxCount={9} />);
    expect(custom.querySelector('[data-slot="badge-indicator"]')?.textContent).toBe('9+');
  });

  it('hides count 0 by default and shows it with showZero', () => {
    const { container: hidden } = render(<Badge count={0} />);
    expect(hidden.querySelector('[data-slot="badge-indicator"]')).toBeNull();
    const { container: shown } = render(<Badge count={0} showZero />);
    expect(shown.querySelector('[data-slot="badge-indicator"]')?.textContent).toBe('0');
  });

  it('renders dot mode without text', () => {
    const { container } = render(<Badge dot count={10} />);
    const indicator = container.querySelector('[data-slot="badge-indicator"]') as HTMLElement;
    expect(indicator).toBeTruthy();
    expect(indicator.textContent).toBe('');
    expect(indicator.className).toContain('layer-td:size-1.5');
  });

  it('applies numeric offset as px and string offset as-is', () => {
    const { container: numeric } = render(<Badge count={1} offset={[10, 5]} />);
    const numericEl = numeric.querySelector('[data-slot="badge-indicator"]') as HTMLElement;
    expect(numericEl.style.getPropertyValue('--td-badge-offset-x')).toBe('10px');
    expect(numericEl.style.getPropertyValue('--td-badge-offset-y')).toBe('5px');

    const { container: unit } = render(<Badge count={1} offset={['1rem', '2rem']} />);
    const unitEl = unit.querySelector('[data-slot="badge-indicator"]') as HTMLElement;
    expect(unitEl.style.getPropertyValue('--td-badge-offset-x')).toBe('1rem');
    expect(unitEl.style.getPropertyValue('--td-badge-offset-y')).toBe('2rem');
  });

  it('applies custom color as indicator background and lets caller style override', () => {
    const { container } = render(
      <TBadge count={1} color="rgb(1, 2, 3)" offset={[4, 6]}>
        content
      </TBadge>,
    );
    const indicator = container.querySelector('[data-slot="badge-indicator"]') as HTMLElement;
    expect(indicator.style.background).toContain('rgb(1, 2, 3)');
    expect(indicator.hasAttribute('color')).toBe(false);

    const { container: overridden } = render(
      <TBadge count={1} color="rgb(1, 2, 3)" style={{ background: 'rgb(9, 9, 9)' }}>
        content
      </TBadge>,
    );
    const overriddenEl = overridden.querySelector('[data-slot="badge-indicator"]') as HTMLElement;
    expect(overriddenEl.style.background).toContain('rgb(9, 9, 9)');
  });

  it('applies shape and size variant classes and merges className', () => {
    const { container } = render(<Badge count={2} shape="round" size="small" className="custom-class" />);
    const indicator = container.querySelector('[data-slot="badge-indicator"]') as HTMLElement;
    expect(indicator.className).toContain('layer-td:rounded-sm');
    expect(indicator.className).toContain('layer-td:min-w-4');
    expect(indicator.className).toContain('custom-class');
  });

  it('exports Badge as an alias of TBadge', () => {
    expect(Badge).toBe(TBadge);
  });
});
