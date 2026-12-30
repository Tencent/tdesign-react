import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import { TagCheck, TagCheckGroup } from '..';

describe('TagCheckGroup controlled/uncontrolled', () => {
  const options = [
    { label: 'A', value: 'a' },
    { label: 'B', value: 'b' },
    { label: 'C', value: 'c' },
  ];

  it('uncontrolled: defaultValue initialises selection', () => {
    const { container } = render(<TagCheckGroup defaultValue={['b']} options={options} />);
    const tags = container.querySelectorAll('[data-slot="tag-check"]');
    expect(tags[0].hasAttribute('data-checked')).toBe(false);
    expect(tags[1].hasAttribute('data-checked')).toBe(true);
    expect(tags[2].hasAttribute('data-checked')).toBe(false);
  });

  it('uncontrolled single: clicking a tag selects it and deselects the previous', () => {
    const { container } = render(<TagCheckGroup options={options} />);
    const tags = container.querySelectorAll('[data-slot="tag-check"]');
    fireEvent.click(tags[0]);
    expect(tags[0].hasAttribute('data-checked')).toBe(true);
    fireEvent.click(tags[1]);
    expect(tags[0].hasAttribute('data-checked')).toBe(false);
    expect(tags[1].hasAttribute('data-checked')).toBe(true);
  });

  it('uncontrolled single: clicking the selected tag again deselects it', () => {
    const { container } = render(<TagCheckGroup defaultValue={['a']} options={options} />);
    const tags = container.querySelectorAll('[data-slot="tag-check"]');
    expect(tags[0].hasAttribute('data-checked')).toBe(true);
    fireEvent.click(tags[0]);
    expect(tags[0].hasAttribute('data-checked')).toBe(false);
  });

  it('uncontrolled multiple: clicking adds to selection', () => {
    const { container } = render(<TagCheckGroup multiple options={options} />);
    const tags = container.querySelectorAll('[data-slot="tag-check"]');
    fireEvent.click(tags[0]);
    fireEvent.click(tags[2]);
    expect(tags[0].hasAttribute('data-checked')).toBe(true);
    expect(tags[1].hasAttribute('data-checked')).toBe(false);
    expect(tags[2].hasAttribute('data-checked')).toBe(true);
  });

  it('uncontrolled multiple: clicking a selected tag removes it', () => {
    const { container } = render(<TagCheckGroup multiple defaultValue={['a', 'b']} options={options} />);
    const tags = container.querySelectorAll('[data-slot="tag-check"]');
    fireEvent.click(tags[0]);
    expect(tags[0].hasAttribute('data-checked')).toBe(false);
    expect(tags[1].hasAttribute('data-checked')).toBe(true);
  });

  it('controlled: value prop drives selection', () => {
    const { container } = render(<TagCheckGroup value={['a', 'c']} options={options} />);
    const tags = container.querySelectorAll('[data-slot="tag-check"]');
    expect(tags[0].hasAttribute('data-checked')).toBe(true);
    expect(tags[1].hasAttribute('data-checked')).toBe(false);
    expect(tags[2].hasAttribute('data-checked')).toBe(true);
  });

  it('controlled: fires onChange with next value and check context', () => {
    const onChange = vi.fn();
    const { container } = render(<TagCheckGroup value={[]} onChange={onChange} options={options} />);
    fireEvent.click(container.querySelectorAll('[data-slot="tag-check"]')[0]);
    expect(onChange).toHaveBeenCalledWith(['a'], expect.objectContaining({ type: 'check', value: 'a' }));
  });

  it('controlled: fires onChange with uncheck context when unchecking', () => {
    const onChange = vi.fn();
    const { container } = render(<TagCheckGroup value={['a']} onChange={onChange} options={options} />);
    fireEvent.click(container.querySelectorAll('[data-slot="tag-check"]')[0]);
    expect(onChange).toHaveBeenCalledWith([], expect.objectContaining({ type: 'uncheck', value: 'a' }));
  });

  it('controlled multiple: fires onChange with remaining values when unchecking', () => {
    const onChange = vi.fn();
    const { container } = render(<TagCheckGroup multiple value={['a', 'b']} onChange={onChange} options={options} />);
    fireEvent.click(container.querySelectorAll('[data-slot="tag-check"]')[0]);
    expect(onChange).toHaveBeenCalledWith(['b'], expect.objectContaining({ type: 'uncheck', value: 'a' }));
  });

  it('does not select a disabled option', () => {
    const onChange = vi.fn();
    const { container } = render(
      <TagCheckGroup
        onChange={onChange}
        options={[
          { label: 'A', value: 'a', disabled: true },
          { label: 'B', value: 'b' },
        ]}
      />,
    );
    const tags = container.querySelectorAll('[data-slot="tag-check"]');
    fireEvent.click(tags[0]);
    expect(tags[0].hasAttribute('data-checked')).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('renders custom option content via renderOption', () => {
    const { container } = render(
      <TagCheckGroup
        options={options}
        renderOption={(option) => <span data-testid={`opt-${option.value}`}>{option.label}</span>}
      />,
    );
    expect(container.querySelector('[data-testid="opt-a"]')?.textContent).toBe('A');
    expect(container.querySelector('[data-testid="opt-c"]')?.textContent).toBe('C');
  });

  it('supports custom TagCheck children using group context', () => {
    const onChange = vi.fn();
    const { container } = render(
      <TagCheckGroup onChange={onChange}>
        <TagCheck value="custom">Custom</TagCheck>
      </TagCheckGroup>,
    );
    const tag = container.querySelector('[data-slot="tag-check"]') as HTMLElement;
    fireEvent.click(tag);
    expect(onChange).toHaveBeenCalledWith(['custom'], expect.objectContaining({ type: 'check', value: 'custom' }));
    expect(tag.hasAttribute('data-checked')).toBe(true);
  });

  it('forwards checkedProps and uncheckedProps to options', () => {
    const { container } = render(
      <TagCheckGroup
        value={['a']}
        options={options}
        checkedProps={{ theme: 'success' }}
        uncheckedProps={{ variant: 'outline' }}
      />,
    );
    const tags = container.querySelectorAll('[data-slot="tag-check"]');
    expect(tags[0].className).toContain('layer-td:bg-success');
    expect(tags[1].className).toContain('layer-td:bg-transparent');
  });

  it('merges className and forwards ref to the root element', () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(<TagCheckGroup ref={ref} className="custom-group" options={options} />);
    const root = container.querySelector('[data-slot="tag-check-group"]') as HTMLElement;
    expect(root.className).toContain('custom-group');
    expect(root.className).toContain('layer-td:flex');
    expect(ref.current).toBe(root);
  });
});
