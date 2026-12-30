import type { TdButtonProps } from '..';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { TButton } from '..';

// jsdom 未实现 PointerEvent；波纹 handler 只消费 MouseEvent 级属性（e.button），
// 浏览器中 pointerdown 携带 PointerEvent（MouseEvent 子类）——优先真实类，回退 MouseEvent
function dispatchPointerdown(el: Element, button = 0): void {
  const Ctor = globalThis.PointerEvent ?? MouseEvent;
  el.dispatchEvent(new Ctor('pointerdown', { button, bubbles: true }));
}

describe('button', () => {
  it('should be disabled when disabled prop is true', () => {
    render(<TButton disabled>Disabled Button</TButton>);
    const button = screen.getByText('Disabled Button');
    expect((button as HTMLButtonElement).disabled).toBe(true);
  });

  it('should show loading icon and be disabled when loading', () => {
    render(<TButton loading>Loading</TButton>);
    const button = screen.getByText('Loading');

    expect((button as HTMLButtonElement).disabled).toBe(true);
    const spinner = button.querySelector('[data-slot="spinner"]');
    expect(spinner).toBeTruthy();
  });

  it('type=submit should render with type="submit"', () => {
    const { container } = render(<TButton type="submit">Submit</TButton>);
    expect((container.firstChild as HTMLElement).getAttribute('type')).toBe('submit');
  });

  it('should create ripple container on pointerdown', () => {
    const { container } = render(<TButton>Ripple</TButton>);
    const button = container.firstChild as HTMLElement;

    dispatchPointerdown(button);

    expect(button.querySelector('[data-slot="ripple"]')).not.toBeNull();
    expect(button.querySelector('[data-slot="ripple-inner"]')).not.toBeNull();
  });

  it('should not create ripple when disabled', () => {
    const { container } = render(<TButton disabled>Disabled Ripple</TButton>);
    const button = container.firstChild as HTMLElement;

    dispatchPointerdown(button);

    expect(button.querySelector('[data-slot="ripple"]')).toBeNull();
  });

  it('should not create ripple on non-left button pointerdown', () => {
    const { container } = render(<TButton>Right Ripple</TButton>);
    const button = container.firstChild as HTMLElement;

    dispatchPointerdown(button, 2);

    expect(button.querySelector('[data-slot="ripple"]')).toBeNull();
  });

  // --- ghost ---

  it.each(['base', 'outline', 'dashed', 'text'] as const)('ghost modifier composes with %s variant', (variant) => {
    const { container } = render(
      <TButton variant={variant} ghost>
        Ghost {variant}
      </TButton>,
    );
    const cls = (container.firstChild as HTMLElement).className;
    expect(cls).toContain('dark');
    if (variant === 'base') {
      // variant=base 默认 theme 解析为 primary
      expect(cls).toContain('layer-td:text-brand');
    } else {
      expect(cls).toContain('layer-td:text-font-white-1');
    }
    if (variant === 'outline' || variant === 'dashed') {
      expect(cls).toContain('layer-td:border-current');
    }
    if (variant === 'dashed') {
      expect(cls).toContain('layer-td:border-dashed');
    }
    expect(cls).toContain('layer-td:[--td-ripple-color:var(--td-ripple-color-gray)]');
  });

  it('ghost uses the white ghost text color for the default theme', () => {
    const { container } = render(
      <TButton variant="outline" ghost>
        Ghost Default
      </TButton>,
    );
    const cls = (container.firstChild as HTMLElement).className;
    expect(cls).toContain('layer-td:text-font-white-1');
    expect(cls).toContain('layer-td:hover:not-disabled:not-active:text-brand-hover');
  });

  it('ghost with primary theme uses the primary text color', () => {
    const { container } = render(
      <TButton variant="outline" theme="primary" ghost>
        Ghost Primary
      </TButton>,
    );
    const cls = (container.firstChild as HTMLElement).className;
    expect(cls).toContain('layer-td:text-brand');
    expect(cls).not.toContain('layer-td:text-font-white-1');
  });

  it('legacy variant="ghost" does not produce ghost styles at runtime', () => {
    const { container } = render(<TButton variant={'ghost' as never}>Legacy Ghost</TButton>);
    const cls = (container.firstChild as HTMLElement).className;
    expect(cls).not.toContain('text-font-white-1');
    expect(cls).not.toContain('--td-ripple-color-gray');
  });

  // --- content / form / disabled ---

  it('renders content prop when children are absent', () => {
    const { container } = render(<TButton content="From content" />);
    expect(container.textContent).toContain('From content');
  });

  it('exports ReactNode content on TdButtonProps and renders node content', () => {
    const props: TdButtonProps = { content: <span>Node content</span> };
    expect(props.content).toBeTruthy();
    const { container } = render(<TButton content={<span>Node content</span>} />);
    expect(container.querySelector('span')?.textContent).toBe('Node content');
  });

  it('children win over content prop', () => {
    const { container } = render(<TButton content="Fallback content">Children content</TButton>);
    expect(container.textContent).toContain('Children content');
    expect(container.textContent).not.toContain('Fallback content');
  });

  it('forwards form attribute to the rendered element', () => {
    const { container } = render(<TButton form="my-form">Form Button</TButton>);
    expect((container.firstChild as HTMLElement).getAttribute('form')).toBe('my-form');
  });

  it('disabled=false and disabled=undefined keep the button enabled', () => {
    const { container: falseContainer } = render(<TButton disabled={false}>Enabled False</TButton>);
    expect((falseContainer.firstChild as HTMLButtonElement).disabled).toBe(false);
    const { container: undefinedContainer } = render(<TButton>Enabled Undefined</TButton>);
    expect((undefinedContainer.firstChild as HTMLButtonElement).disabled).toBe(false);
  });

  // --- tag / href / asChild ---

  it('renders tag="div" as a div element', () => {
    const { container } = render(<TButton tag="div">Div Button</TButton>);
    expect((container.firstChild as HTMLElement).tagName).toBe('DIV');
  });

  it('renders an anchor automatically when href is set', () => {
    const { container } = render(<TButton href="/x">Link Button</TButton>);
    const el = container.firstChild as HTMLElement;
    expect(el.tagName).toBe('A');
    expect(el.getAttribute('href')).toBe('/x');
    expect(el.getAttribute('type')).toBeNull();
  });

  it('does not forward href when rendered as a native button', () => {
    const { container } = render(
      <TButton tag="button" href="/x">
        Native Button
      </TButton>,
    );
    const el = container.firstChild as HTMLElement;
    expect(el.tagName).toBe('BUTTON');
    expect(el.hasAttribute('href')).toBe(false);
    expect(el.getAttribute('type')).toBe('button');
  });

  it('tag wins over href, and asChild wins over tag and href', () => {
    const { container: tagWins } = render(
      <TButton tag="div" href="/x">
        Div Wins
      </TButton>,
    );
    expect((tagWins.firstChild as HTMLElement).tagName).toBe('DIV');

    const { container: asChildWins } = render(
      <TButton asChild tag="div" href="/x">
        <a href="/child">Child Wins</a>
      </TButton>,
    );
    expect(asChildWins.querySelector('a')?.getAttribute('href')).toBe('/child');
    expect(asChildWins.querySelector('div')).toBeNull();
  });

  it('non-native disabled element uses aria-disabled, tabindex=-1 and blocks clicks', () => {
    const onClick = vi.fn();
    const { container } = render(
      <TButton href="/x" disabled onClick={onClick}>
        Disabled Link
      </TButton>,
    );
    const el = container.firstChild as HTMLElement;
    expect(el.tagName).toBe('A');
    expect(el.getAttribute('aria-disabled')).toBe('true');
    expect(el.getAttribute('tabindex')).toBe('-1');
    expect(el.hasAttribute('disabled')).toBe(false);
    fireEvent.click(el);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('non-native loading element sets disabled semantics and blocks clicks', () => {
    const onClick = vi.fn();
    const { container } = render(
      <TButton tag="div" loading onClick={onClick}>
        Loading Div
      </TButton>,
    );
    const el = container.firstChild as HTMLElement;
    expect(el.tagName).toBe('DIV');
    expect(el.getAttribute('aria-disabled')).toBe('true');
    expect(el.getAttribute('tabindex')).toBe('-1');
    expect(el.querySelector('[data-slot="spinner"]')).toBeTruthy();
    fireEvent.click(el);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('native button keeps the native disabled attribute and no aria-disabled/tabindex', () => {
    const { container } = render(<TButton disabled>Disabled Native</TButton>);
    const el = container.firstChild as HTMLElement;
    expect(el.tagName).toBe('BUTTON');
    expect(el.hasAttribute('disabled')).toBe(true);
    expect(el.getAttribute('aria-disabled')).toBeNull();
    expect(el.getAttribute('tabindex')).toBeNull();
  });

  it('enabled non-native button still fires onClick', () => {
    const onClick = vi.fn();
    const { container } = render(
      <TButton tag="div" onClick={onClick}>
        Clickable Div
      </TButton>,
    );
    fireEvent.click(container.firstChild as HTMLElement);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  // --- theme / variant / size / shape / block ---

  it('uses primary bg by default for base variant and component bg for default theme', () => {
    const { container: primary } = render(<TButton>Primary</TButton>);
    const primaryCls = (primary.firstChild as HTMLElement).className;
    expect(primaryCls).toContain('layer-td:bg-brand');
    expect(primaryCls).toContain('layer-td:text-font-white-1');

    const { container: defaultTheme } = render(<TButton theme="default">Default</TButton>);
    const defaultCls = (defaultTheme.firstChild as HTMLElement).className;
    expect(defaultCls).toContain('layer-td:bg-component');
    expect(defaultCls).toContain('layer-td:text-text-primary');
  });

  it('applies theme colors for danger / warning / success base buttons', () => {
    expect((render(<TButton theme="danger">Danger</TButton>).container.firstChild as HTMLElement).className).toContain(
      'layer-td:bg-error',
    );
    expect(
      (render(<TButton theme="warning">Warning</TButton>).container.firstChild as HTMLElement).className,
    ).toContain('layer-td:bg-warning');
    expect(
      (render(<TButton theme="success">Success</TButton>).container.firstChild as HTMLElement).className,
    ).toContain('layer-td:bg-success');
  });

  it('applies outline / dashed / text variant modifiers', () => {
    const { container: outline } = render(<TButton variant="outline">Outline</TButton>);
    expect((outline.firstChild as HTMLElement).className).toContain('layer-td:border-component-border');
    const { container: dashed } = render(<TButton variant="dashed">Dashed</TButton>);
    expect((dashed.firstChild as HTMLElement).className).toContain('layer-td:border-dashed');
    const { container: text } = render(<TButton variant="text">Text</TButton>);
    const textCls = (text.firstChild as HTMLElement).className;
    expect(textCls).toContain('layer-td:text-text-primary');
    expect(textCls).toContain('layer-td:hover:not-disabled:not-active:bg-container-hover');
  });

  it.each([
    ['small', 'layer-td:h-6'],
    ['medium', 'layer-td:h-8'],
    ['large', 'layer-td:h-10'],
  ] as const)('applies %s size classes', (size, expected) => {
    const { container } = render(<TButton size={size}>Size</TButton>);
    expect((container.firstChild as HTMLElement).className).toContain(expected);
  });

  it('applies shape and block classes', () => {
    const { container: round } = render(<TButton shape="round">Round</TButton>);
    expect((round.firstChild as HTMLElement).className).toContain('layer-td:rounded-full');
    const { container: block } = render(<TButton block>Block</TButton>);
    const blockCls = (block.firstChild as HTMLElement).className;
    expect(blockCls).toContain('layer-td:flex');
    expect(blockCls).toContain('layer-td:w-full');
  });

  it('adds icon-only sizing when only an icon is provided and merges className', () => {
    const { container } = render(
      <TButton icon={<span data-testid="icon" />} className="custom-class">
        {null}
      </TButton>,
    );
    const el = container.firstChild as HTMLElement;
    expect(el.className).toContain('layer-td1:size-8');
    expect(el.className).toContain('layer-td1:px-0');
    expect(el.className).toContain('custom-class');
    expect(el.querySelector('[data-testid="icon"]')).toBeTruthy();
  });

  it('renders suffix content alongside children', () => {
    const { container } = render(<TButton suffix={<span data-testid="suffix">S</span>}>Label</TButton>);
    expect(container.querySelector('[data-testid="suffix"]')).toBeTruthy();
    expect(container.textContent).toContain('Label');
  });

  it('forwards ref to the native button element', () => {
    const ref = { current: null as HTMLButtonElement | null };
    const { container } = render(<TButton ref={ref}>Ref</TButton>);
    expect(ref.current).toBe(container.firstChild);
  });
});
