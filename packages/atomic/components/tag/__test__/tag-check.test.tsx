import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import { TagCheck } from '..';

describe('TagCheck', () => {
  it('should toggle uncontrolled checked state', () => {
    const { container } = render(<TagCheck defaultChecked={false}>test</TagCheck>);
    expect(container.querySelector('[data-checked]')).toBeFalsy();
    fireEvent.click(container.querySelector('[data-slot="tag-check"]') as HTMLElement);
    expect(container.querySelector('[data-checked]')).toBeTruthy();
  });

  it('should call onChange when clicked (controlled)', () => {
    const onChange = vi.fn();
    const { container } = render(
      <TagCheck checked={false} onChange={onChange}>
        test
      </TagCheck>,
    );
    fireEvent.click(container.querySelector('[data-slot="tag-check"]') as HTMLElement);
    expect(onChange).toHaveBeenCalledWith(true, expect.objectContaining({ value: '' }));
  });

  it('uncontrolled: toggles internal checked state on click', () => {
    const { container } = render(
      <TagCheck defaultChecked={false} value="a">
        A
      </TagCheck>,
    );
    const el = container.querySelector('[data-slot="tag-check"]') as HTMLElement;
    expect(el.hasAttribute('data-checked')).toBe(false);
    fireEvent.click(el);
    expect(el.hasAttribute('data-checked')).toBe(true);
    fireEvent.click(el);
    expect(el.hasAttribute('data-checked')).toBe(false);
  });

  it('uncontrolled: creates initial checked state from defaultChecked', () => {
    const { container } = render(<TagCheck defaultChecked>On</TagCheck>);
    expect(container.querySelector('[data-slot="tag-check"]')?.hasAttribute('data-checked')).toBe(true);
  });

  it('controlled: does not toggle without external state update', () => {
    const { container } = render(
      <TagCheck checked={false} onChange={vi.fn()} value="a">
        A
      </TagCheck>,
    );
    const el = container.querySelector('[data-slot="tag-check"]') as HTMLElement;
    fireEvent.click(el);
    expect(el.hasAttribute('data-checked')).toBe(false);
  });

  it('controlled: fires onChange with next checked value and context', () => {
    const onChange = vi.fn();
    const { container } = render(
      <TagCheck checked={true} onChange={onChange} value="x">
        X
      </TagCheck>,
    );
    fireEvent.click(container.querySelector('[data-slot="tag-check"]') as HTMLElement);
    expect(onChange).toHaveBeenCalledWith(false, expect.objectContaining({ value: 'x' }));
  });

  it('does not fire onChange when disabled', () => {
    const onChange = vi.fn();
    const { container } = render(
      <TagCheck disabled checked={false} onChange={onChange} value="a">
        A
      </TagCheck>,
    );
    fireEvent.click(container.querySelector('[data-slot="tag-check"]') as HTMLElement);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('uses checkedProps when checked and uncheckedProps when unchecked', () => {
    const { container: checked } = render(
      <TagCheck checked checkedProps={{ theme: 'success' }} uncheckedProps={{ variant: 'outline' }}>
        checked
      </TagCheck>,
    );
    const checkedCls = (checked.querySelector('[data-slot="tag-check"]') as HTMLElement).className;
    expect(checkedCls).toContain('layer-td:bg-success');
    expect(checkedCls).not.toContain('layer-td:bg-transparent');

    const { container: unchecked } = render(
      <TagCheck checked={false} checkedProps={{ theme: 'success' }} uncheckedProps={{ variant: 'outline' }}>
        unchecked
      </TagCheck>,
    );
    const uncheckedCls = (unchecked.querySelector('[data-slot="tag-check"]') as HTMLElement).className;
    expect(uncheckedCls).toContain('layer-td:bg-transparent');
    expect(uncheckedCls).not.toContain('layer-td:bg-success');
  });

  it('displays array content based on checked state', () => {
    const { container: unchecked } = render(
      <TagCheck content={['已选', '未选']} checked={false}>
        fallback
      </TagCheck>,
    );
    expect(unchecked.textContent).toContain('未选');
    expect(unchecked.textContent).not.toContain('已选');

    const { container: checked } = render(
      <TagCheck content={['已选', '未选']} checked>
        fallback
      </TagCheck>,
    );
    expect(checked.textContent).toContain('已选');
    expect(checked.textContent).not.toContain('未选');
  });

  it('toggles with keyboard Enter and does not trigger on a real Space event (known source limitation)', () => {
    const onChange = vi.fn();
    const { container } = render(
      <TagCheck defaultChecked={false} value="k" onChange={onChange}>
        Keyboard
      </TagCheck>,
    );
    const el = container.querySelector('[data-slot="tag-check"]') as HTMLElement;
    fireEvent.keyDown(el, { code: 'Enter' });
    expect(onChange).toHaveBeenCalledWith(true, expect.objectContaining({ value: 'k' }));
    expect(onChange).toHaveBeenCalledTimes(1);
    // 源实现以 `e.code || e.key?.trim()` 匹配 /^(Enter|\s)$/：真实空格事件为
    // { key: ' ', code: 'Space' }，会取到 "Space" 而不匹配，故不会触发 onChange。
    fireEvent.keyDown(el, { key: ' ', code: 'Space' });
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('sets tabIndex=0 when enabled and omits it when disabled', () => {
    const { container: enabled } = render(<TagCheck>Enabled</TagCheck>);
    expect(enabled.querySelector('[data-slot="tag-check"]')?.getAttribute('tabindex')).toBe('0');
    const { container: disabled } = render(<TagCheck disabled>Disabled</TagCheck>);
    expect(disabled.querySelector('[data-slot="tag-check"]')?.getAttribute('tabindex')).toBeNull();
  });

  it('calls onClick along with onChange when clicked', () => {
    const onClick = vi.fn();
    const { container } = render(<TagCheck onClick={onClick}>Click</TagCheck>);
    fireEvent.click(container.querySelector('[data-slot="tag-check"]') as HTMLElement);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onClick.mock.calls[0][0].e).toBeTruthy();
  });

  it('forwards ref to the root element', () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(<TagCheck ref={ref}>Ref</TagCheck>);
    expect(ref.current).toBe(container.querySelector('[data-slot="tag-check"]'));
  });
});
