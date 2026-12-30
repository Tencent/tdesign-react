import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Link, TLink } from '..';

describe('link', () => {
  it('renders href, target and content', () => {
    const { container } = render(
      <TLink href="https://example.com" target="_self">
        Go
      </TLink>,
    );
    const link = container.querySelector('[data-slot="link"]') as HTMLAnchorElement;
    expect(link).toBeTruthy();
    expect(link.getAttribute('href')).toBe('https://example.com');
    expect(link.getAttribute('target')).toBe('_self');
    expect(link.textContent).toBe('Go');
  });

  it('adds noopener noreferrer automatically for target _blank', () => {
    render(
      <Link href="https://example.com" target="_blank">
        External
      </Link>,
    );
    const link = screen.getByRole('link');
    expect(link.getAttribute('rel')).toContain('noopener');
    expect(link.getAttribute('rel')).toContain('noreferrer');
  });

  it('merges user rel with blank target defaults', () => {
    render(
      <Link href="https://example.com" target="_blank" rel="nofollow">
        External
      </Link>,
    );
    const rel = screen.getByRole('link').getAttribute('rel') ?? '';
    expect(rel).toContain('nofollow');
    expect(rel).toContain('noopener');
    expect(rel).toContain('noreferrer');
  });

  it('does not add rel for default target', () => {
    render(<Link href="https://example.com">Internal</Link>);
    expect(screen.getByRole('link').getAttribute('rel')).toBeNull();
  });

  it('disabled link drops href and blocks click', () => {
    const onClick = vi.fn();
    const { container } = render(
      <Link href="https://example.com" disabled onClick={onClick}>
        Disabled
      </Link>,
    );
    const link = container.querySelector('[data-slot="link"]') as HTMLAnchorElement;
    expect(link.getAttribute('href')).toBeNull();
    expect(link.getAttribute('aria-disabled')).toBe('true');
    expect(link.getAttribute('tabindex')).toBe('-1');
    expect(link.getAttribute('data-disabled')).toBeTruthy();
    fireEvent.click(link);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('disabled link blocks external click capture listener', () => {
    const onClickCapture = vi.fn();
    const { container } = render(
      <Link href="https://example.com" disabled onClickCapture={onClickCapture}>
        Disabled
      </Link>,
    );
    fireEvent.click(container.querySelector('[data-slot="link"]') as HTMLElement);
    expect(onClickCapture).not.toHaveBeenCalled();
  });

  it('forwards click handlers when not disabled', () => {
    const onClick = vi.fn();
    const { container } = render(
      <Link href="#local" onClick={onClick}>
        Enabled
      </Link>,
    );
    fireEvent.click(container.querySelector('[data-slot="link"]') as HTMLElement);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('forwards dynamically updated attributes to the root element', () => {
    const { container, rerender } = render(<Link href="#local">x</Link>);
    const link = () => container.querySelector('[data-slot="link"]') as HTMLElement;
    expect(link().getAttribute('title')).toBeNull();
    rerender(
      <Link href="#local" title="hello" data-x="1">
        x
      </Link>,
    );
    expect(link().getAttribute('title')).toBe('hello');
    expect(link().getAttribute('data-x')).toBe('1');
  });

  it('applies theme, size and underline variant classes', () => {
    const { container: primary } = render(
      <Link theme="primary" size="large" underline>
        Link
      </Link>,
    );
    const primaryCls = (primary.querySelector('[data-slot="link"]') as HTMLElement).className;
    expect(primaryCls).toContain('layer-td:text-brand');
    expect(primaryCls).toContain('layer-td:text-td-sm');
    expect(primaryCls).toContain('layer-td:after:opacity-100');

    const { container: danger } = render(
      <Link theme="danger" size="small" hover="color">
        Link
      </Link>,
    );
    const dangerCls = (danger.querySelector('[data-slot="link"]') as HTMLElement).className;
    expect(dangerCls).toContain('layer-td:text-error');
    expect(dangerCls).toContain('layer-td:text-td-xs');
  });

  it('renders prefix/suffix icons and children over content', () => {
    const { container } = render(
      <Link content={<span>fallback</span>} prefixIcon={<i className="prefix" />} suffixIcon={<i className="suffix" />}>
        Slot Content
      </Link>,
    );
    expect(container.querySelector('.prefix')).toBeTruthy();
    expect(container.querySelector('.suffix')).toBeTruthy();
    expect(container.textContent).toContain('Slot Content');
    expect(container.textContent).not.toContain('fallback');
  });

  it('renders content prop when children are absent', () => {
    const { container } = render(<Link content={<span>Only Content</span>} />);
    expect(container.textContent).toContain('Only Content');
  });

  it('supports asChild via Slot', () => {
    const { container } = render(
      <Link asChild theme="primary">
        <button type="button">Child</button>
      </Link>,
    );
    const child = container.querySelector('button') as HTMLButtonElement;
    expect(child).toBeTruthy();
    expect(child.className).toContain('layer-td:text-brand');
    expect(container.querySelector('a')).toBeNull();
  });
});
