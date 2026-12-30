import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import { Tag } from '..';

describe('tag', () => {
  it('renders content prop and children, with content taking precedence', () => {
    const { container: withContent } = render(<Tag content="from-content" />);
    expect(withContent.textContent).toContain('from-content');

    const { container: withChildren } = render(<Tag>children</Tag>);
    expect(withChildren.textContent).toContain('children');

    const { container: withBoth } = render(<Tag content="from-content">children</Tag>);
    expect(withBoth.textContent).toContain('from-content');
    expect(withBoth.textContent).not.toContain('children');
  });

  it('should not trigger onClick when disabled', () => {
    const onClick = vi.fn();
    const { container } = render(
      <Tag disabled onClick={onClick}>
        test
      </Tag>,
    );
    fireEvent.click(container.querySelector('[data-slot="tag"]') as HTMLElement);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('should call onClick with native mouse event when enabled', () => {
    const onClick = vi.fn();
    const { container } = render(<Tag onClick={onClick}>test</Tag>);
    fireEvent.click(container.querySelector('[data-slot="tag"]') as HTMLElement);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onClick.mock.calls[0][0].e).toBeTruthy();
  });

  it('should call onClose when close icon clicked', () => {
    const onClose = vi.fn();
    const { container } = render(
      <Tag closable onClose={onClose}>
        test
      </Tag>,
    );
    fireEvent.click(container.querySelector('[data-slot="tag-close"]') as HTMLElement);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('does not render close icon when not closable or when disabled', () => {
    const { container: plain } = render(<Tag>plain</Tag>);
    expect(plain.querySelector('[data-slot="tag-close"]')).toBeNull();

    const { container: disabled } = render(
      <Tag closable disabled>
        disabled
      </Tag>,
    );
    expect(disabled.querySelector('[data-slot="tag-close"]')).toBeNull();
    expect(disabled.querySelector('[data-slot="tag"]')?.hasAttribute('data-disabled')).toBe(true);
  });

  it('renders icon prop and renderIcon callback', () => {
    const { container: withIcon } = render(<Tag icon={<span data-testid="custom-icon" />}>icon tag</Tag>);
    expect(withIcon.querySelector('[data-slot="tag-icon"]')).toBeTruthy();
    expect(withIcon.querySelector('[data-testid="custom-icon"]')).toBeTruthy();

    const { container: withRender } = render(
      <Tag renderIcon={(p) => <i data-testid="render-icon" className={p.className} />}>render tag</Tag>,
    );
    expect(withRender.querySelector('[data-slot="tag-icon"]')).toBeNull();
    const rendered = withRender.querySelector('[data-testid="render-icon"]') as HTMLElement;
    expect(rendered).toBeTruthy();
    expect(rendered.className).toContain('layer-td:shrink-0');
  });

  it('applies maxWidth style as px for numbers and as-is for strings', () => {
    const { container: numeric } = render(<Tag maxWidth={100}>long</Tag>);
    const numericContent = numeric.querySelector('[data-slot="tag-content"]') as HTMLElement;
    expect(numericContent.style.maxWidth).toBe('100px');
    expect(numericContent.className).toContain('layer-td:truncate');

    const { container: string } = render(<Tag maxWidth="50px">long</Tag>);
    const stringContent = string.querySelector('[data-slot="tag-content"]') as HTMLElement;
    expect(stringContent.style.maxWidth).toBe('50px');
  });

  it('applies theme / variant classes', () => {
    const { container: primaryDark } = render(
      <Tag theme="primary" variant="dark">
        tag
      </Tag>,
    );
    const darkCls = (primaryDark.querySelector('[data-slot="tag"]') as HTMLElement).className;
    expect(darkCls).toContain('layer-td:bg-brand');
    expect(darkCls).toContain('layer-td:text-font-white-1');

    const { container: primaryLight } = render(
      <Tag theme="primary" variant="light">
        tag
      </Tag>,
    );
    const lightCls = (primaryLight.querySelector('[data-slot="tag"]') as HTMLElement).className;
    expect(lightCls).toContain('layer-td:bg-brand-light');
    expect(lightCls).toContain('layer-td:text-brand');

    const { container: dangerOutline } = render(
      <Tag theme="danger" variant="outline">
        tag
      </Tag>,
    );
    const outlineCls = (dangerOutline.querySelector('[data-slot="tag"]') as HTMLElement).className;
    expect(outlineCls).toContain('layer-td:bg-transparent');
    expect(outlineCls).toContain('layer-td:text-error');
    expect(outlineCls).toContain('layer-td:border-error');
  });

  it('applies size and shape classes including disabled data attribute', () => {
    const { container: small } = render(<Tag size="small">small</Tag>);
    expect((small.querySelector('[data-slot="tag"]') as HTMLElement).className).toContain('layer-td:h-5');
    const { container: large } = render(<Tag size="large">large</Tag>);
    expect((large.querySelector('[data-slot="tag"]') as HTMLElement).className).toContain('layer-td:h-8');
    const { container: mark } = render(<Tag shape="mark">mark</Tag>);
    expect((mark.querySelector('[data-slot="tag"]') as HTMLElement).className).toContain('layer-td:rounded-l-none');
    const { container: disabled } = render(<Tag disabled>disabled</Tag>);
    const disabledCls = (disabled.querySelector('[data-slot="tag"]') as HTMLElement).className;
    expect(disabledCls).toContain('layer-td:data-[disabled]:bg-component-disabled');
    expect(disabledCls).toContain('layer-td:data-[disabled]:text-text-disabled');
  });

  it('applies custom color style for each variant', () => {
    const { container: light } = render(
      <Tag color="#0052d9" variant="light">
        custom
      </Tag>,
    );
    const lightEl = light.querySelector('[data-slot="tag"]') as HTMLElement;
    expect(lightEl.style.getPropertyValue('--td-tag-color')).toBe('#0052d9');
    expect(lightEl.style.getPropertyValue('--td-tag-color-light')).toBe('rgba(0, 82, 217, 0.1)');
    expect(lightEl.style.getPropertyValue('--td-tag-color-contrast')).toBe('white');
    expect(lightEl.getAttribute('style')).toContain('background-color: var(--td-tag-color-light)');
    expect(lightEl.getAttribute('style')).toContain('color: var(--td-tag-color)');

    const { container: outline } = render(
      <Tag color="#0052d9" variant="outline">
        custom
      </Tag>,
    );
    const outlineStyle = (outline.querySelector('[data-slot="tag"]') as HTMLElement).getAttribute('style');
    expect(outlineStyle).toContain('border-color: var(--td-tag-color)');
    expect(outlineStyle).not.toContain('background-color');

    const { container: dark } = render(
      <Tag color="#ffffff" variant="dark">
        custom
      </Tag>,
    );
    const darkEl = dark.querySelector('[data-slot="tag"]') as HTMLElement;
    expect(darkEl.style.getPropertyValue('--td-tag-color-contrast')).toBe('black');
    expect(darkEl.getAttribute('style')).toContain('background-color: var(--td-tag-color)');
  });

  it('applies close icon color classes per theme and variant', () => {
    const { container: defaultClose } = render(
      <Tag closable variant="dark">
        default
      </Tag>,
    );
    const defaultCloseCls = defaultClose.querySelector('[data-slot="tag-close"]')?.getAttribute('class');
    expect(defaultCloseCls).toContain('layer-td:text-text-placeholder');
    expect(defaultCloseCls).toContain('layer-td:hover:text-text-primary');

    const { container: primaryDarkClose } = render(
      <Tag closable theme="primary" variant="dark">
        primary
      </Tag>,
    );
    const primaryDarkCls = primaryDarkClose.querySelector('[data-slot="tag-close"]')?.getAttribute('class');
    expect(primaryDarkCls).toContain('layer-td:text-font-white-2');
    expect(primaryDarkCls).toContain('layer-td:hover:text-font-white-1');
  });

  it('stops click propagation when clicking the close icon', () => {
    const onClick = vi.fn();
    const onClose = vi.fn();
    const { container } = render(
      <Tag closable onClick={onClick} onClose={onClose}>
        tag
      </Tag>,
    );
    fireEvent.click(container.querySelector('[data-slot="tag-close"]') as HTMLElement);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onClick).not.toHaveBeenCalled();
  });
});
