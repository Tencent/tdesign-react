import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, waitFor } from '@testing-library/react';
import { Avatar, AvatarGroup, TAvatar } from '..';

function setImageStatus(status: 'loaded' | 'pending' | 'error') {
  Object.defineProperty(HTMLImageElement.prototype, 'complete', {
    configurable: true,
    get: () => status !== 'pending',
  });
  Object.defineProperty(HTMLImageElement.prototype, 'naturalWidth', {
    configurable: true,
    get: () => (status === 'loaded' ? 100 : 0),
  });
}

async function flushTimers() {
  await act(async () => {
    await new Promise((resolve) => {
      setTimeout(resolve, 10);
    });
  });
}

beforeEach(() => {
  setImageStatus('loaded');
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {
        return undefined;
      }

      unobserve(): void {
        return undefined;
      }

      disconnect(): void {
        return undefined;
      }
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  setImageStatus('loaded');
});

describe('avatar image loading status', () => {
  it('renders the img and withholds the fallback when the image loads', async () => {
    const { container } = render(
      <TAvatar.Root>
        <TAvatar.Image src="https://example.com/ok.png" />
        <TAvatar.Fallback delayMs={0}>W</TAvatar.Fallback>
      </TAvatar.Root>,
    );

    expect(container.querySelector('[data-slot="avatar-image"]')).toBeTruthy();

    await flushTimers();
    expect(container.querySelector('[data-slot="avatar-fallback"]')).toBeNull();
  });

  it('withholds the img and renders the fallback when the image fails', async () => {
    setImageStatus('error');
    const { container } = render(
      <TAvatar.Root>
        <TAvatar.Image src="broken://avatar" />
        <TAvatar.Fallback delayMs={0}>W</TAvatar.Fallback>
      </TAvatar.Root>,
    );

    expect(container.querySelector('[data-slot="avatar-image"]')).toBeNull();

    await flushTimers();
    const fallback = container.querySelector('[data-slot="avatar-fallback"]');
    expect(fallback?.textContent).toBe('W');
  });

  it('does not render the fallback before delayMs elapses', () => {
    setImageStatus('error');
    const { container } = render(
      <TAvatar.Root>
        <TAvatar.Image src="broken://avatar" />
        <TAvatar.Fallback delayMs={1000}>W</TAvatar.Fallback>
      </TAvatar.Root>,
    );

    expect(container.querySelector('[data-slot="avatar-fallback"]')).toBeNull();
  });

  it('reports loading status changes through onLoadingStatusChange', () => {
    const onLoadingStatusChange = vi.fn();
    render(
      <TAvatar.Root>
        <TAvatar.Image src="https://example.com/ok.png" onLoadingStatusChange={onLoadingStatusChange} />
      </TAvatar.Root>,
    );

    expect(onLoadingStatusChange).toHaveBeenCalledWith('loaded');
  });
});

describe('avatar', () => {
  it('renders default medium circle avatar', () => {
    const { container } = render(<Avatar>W</Avatar>);
    const root = container.querySelector('[data-slot="avatar-root"]') as HTMLElement;
    expect(root).toBeTruthy();
    expect(root.className).toContain('layer-td:size-8');
    expect(root.className).toContain('layer-td:rounded-full');
    expect(container.textContent).toContain('W');
  });

  it('applies preset sizes and shape', () => {
    const sizes: Array<['small' | 'medium' | 'large', string]> = [
      ['small', 'layer-td:size-6'],
      ['medium', 'layer-td:size-8'],
      ['large', 'layer-td:size-10'],
    ];
    for (const [size, cls] of sizes) {
      const { container } = render(<Avatar size={size} content="W" />);
      const root = container.querySelector('[data-slot="avatar-root"]') as HTMLElement;
      expect(root.className).toContain(cls);
    }
    const { container: round } = render(<Avatar shape="round" content="W" />);
    expect((round.querySelector('[data-slot="avatar-root"]') as HTMLElement).className).toContain(
      'layer-td:rounded-md',
    );
  });

  it('supports custom pixel size via css variables', () => {
    const { container } = render(<Avatar size="100px" content="W" />);
    const root = container.querySelector('[data-slot="avatar-root"]') as HTMLElement;
    expect(root.className).toContain('layer-td:size-(--local-size)');
    expect(root.style.getPropertyValue('--local-size')).toBe('100px');
    expect(root.style.getPropertyValue('--local-font-size')).toBe('50px');
  });

  it('renders content prop, default prop and children', () => {
    const { container: content } = render(<Avatar content="AB" />);
    expect(content.textContent).toContain('AB');
    const { container: defaultContent } = render(<Avatar default="CD" />);
    expect(defaultContent.textContent).toContain('CD');
    const { container: children } = render(<Avatar>EF</Avatar>);
    expect(children.textContent).toContain('EF');
  });

  it('renders image and calls onError when image fails', () => {
    const onError = vi.fn();
    const { container } = render(<Avatar image="https://example.com/a.jpg" alt="avatar" onError={onError} />);
    const img = container.querySelector('img') as HTMLImageElement;
    expect(img).toBeTruthy();
    expect(img.getAttribute('src')).toBe('https://example.com/a.jpg');
    expect(img.getAttribute('alt')).toBe('avatar');
    fireEvent.error(img);
    expect(onError).toHaveBeenCalled();
  });

  it('hides failed image when hideOnLoadFailed is true', () => {
    const onError = vi.fn();
    const { container } = render(<Avatar image="https://example.com/b.jpg" hideOnLoadFailed onError={onError} />);
    const img = container.querySelector('img') as HTMLImageElement;
    expect(img).toBeTruthy();
    fireEvent.error(img);
    expect(onError).toHaveBeenCalled();
    expect(container.querySelector('img')).toBeNull();
  });

  it('resets hideOnFailed when TAvatar.Image src changes after an error', async () => {
    const { container, rerender } = render(
      <TAvatar.Root hideOnLoadFailed>
        <TAvatar.Image src="https://example.com/bad.png" />
      </TAvatar.Root>,
    );
    const img = container.querySelector('img');
    expect(img).toBeTruthy();
    fireEvent.error(img as HTMLImageElement);
    expect(container.querySelector('img')).toBeNull();

    rerender(
      <TAvatar.Root hideOnLoadFailed>
        <TAvatar.Image src="https://example.com/ok.png" />
      </TAvatar.Root>,
    );
    await waitFor(() => {
      expect(container.querySelector('img')).toBeTruthy();
    });
  });

  it('resets hideOnFailed when TAvatar.Root image changes to empty', async () => {
    const { container, rerender } = render(
      <TAvatar.Root image="https://example.com/bad.png" hideOnLoadFailed>
        <TAvatar.Image src="https://example.com/ok.png" />
      </TAvatar.Root>,
    );
    const img = container.querySelector('img');
    expect(img).toBeTruthy();
    fireEvent.error(img as HTMLImageElement);
    expect(container.querySelector('img')).toBeNull();

    rerender(
      <TAvatar.Root hideOnLoadFailed>
        <TAvatar.Image src="https://example.com/ok.png" />
      </TAvatar.Root>,
    );
    await waitFor(() => {
      expect(container.querySelector('img')).toBeTruthy();
    });
  });

  it('resets hideOnFailed when Avatar image changes after a failure', async () => {
    const { container, rerender } = render(
      <Avatar image="https://example.com/bad.png" hideOnLoadFailed content="AB" />,
    );
    const img = container.querySelector('img');
    expect(img).toBeTruthy();
    fireEvent.error(img as HTMLImageElement);
    expect(container.textContent).toContain('AB');

    rerender(<Avatar hideOnLoadFailed content="AB" />);
    rerender(<Avatar image="https://example.com/ok.png" hideOnLoadFailed content="AB" />);
    await waitFor(() => {
      expect(container.querySelector('img')).toBeTruthy();
    });
  });

  it('forwards imageProps to the image element', async () => {
    const { container } = render(
      <Avatar
        image="https://tdesign.gtimg.com/site/avatar.jpg"
        alt="outer-alt"
        imageProps={{
          alt: 'inner-alt',
          referrerpolicy: 'no-referrer',
          fit: 'contain',
          position: 'left top',
        }}
      />,
    );
    await waitFor(() => {
      const img = container.querySelector('img') as HTMLImageElement;
      expect(img).toBeTruthy();
      expect(img.getAttribute('alt')).toBe('inner-alt');
      expect(img.getAttribute('referrerpolicy')).toBe('no-referrer');
      expect(img.style.objectFit).toBe('contain');
      expect(img.style.objectPosition).toBe('left top');
    });
    const root = container.querySelector('[data-slot="avatar-root"]') as HTMLElement;
    expect(root.hasAttribute('imageprops')).toBe(false);
    expect(root.hasAttribute('imageProps')).toBe(false);
  });

  it('forwards ref to the root span', () => {
    const ref = { current: null as HTMLSpanElement | null };
    const { container } = render(<Avatar ref={ref}>W</Avatar>);
    expect(ref.current).toBe(container.querySelector('[data-slot="avatar-root"]'));
  });
});

describe('avatar group', () => {
  it('collapses extra avatars into +N', () => {
    const { container } = render(
      <AvatarGroup max={2}>
        <Avatar content="A" />
        <Avatar content="B" />
        <Avatar content="C" />
      </AvatarGroup>,
    );
    const avatars = container.querySelectorAll('[data-slot="avatar-root"]');
    expect(avatars).toHaveLength(3);
    expect(avatars[2].textContent).toBe('+1');
  });

  it('ignores text nodes and expands container children between avatars', () => {
    const { container } = render(
      <AvatarGroup max={2}>
        <Avatar content="A" /> <Avatar content="B" />
        <Avatar content="C" />
      </AvatarGroup>,
    );
    const avatars = container.querySelectorAll('[data-slot="avatar-root"]');
    expect(avatars).toHaveLength(3);
    expect(Array.from(avatars).map((item) => item.textContent)).toEqual(['A', 'B', '+1']);

    const { container: nested } = render(
      <AvatarGroup max={2}>
        <div>
          <Avatar content="A" />
          <Avatar content="B" />
        </div>
        <Avatar content="C" />
      </AvatarGroup>,
    );
    const nestedAvatars = nested.querySelectorAll('[data-slot="avatar-root"]');
    expect(Array.from(nestedAvatars).map((item) => item.textContent)).toEqual(['A', 'B', '+1']);
  });

  it('supports custom collapseAvatar, cascading class and group size', () => {
    const { container } = render(
      <AvatarGroup max={1} collapseAvatar="more" cascading="left-up" size="large">
        <Avatar content="A" />
        <Avatar content="B" />
      </AvatarGroup>,
    );
    const group = container.querySelector('[data-slot="avatar-group"]') as HTMLElement;
    expect(group.className).toContain('layer-td:[&>*]:z-(--local-index)');
    const avatars = container.querySelectorAll('[data-slot="avatar-root"]');
    expect(avatars[0].className).toContain('layer-td:size-10');
    expect(avatars[1].textContent).toBe('more');
  });
});
