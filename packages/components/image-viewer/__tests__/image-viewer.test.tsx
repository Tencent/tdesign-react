import React from 'react';
import {
  act,
  fireEvent,
  mockDelay,
  mockTimeout,
  normalizeIconMaskIds,
  render,
  vi,
  waitFor,
} from '@tdesign/internal-tests';
import userEvent from '@testing-library/user-event';

import { ImageViewer } from '../index';

const imgUrl = 'https://tdesign.gtimg.com/demo/demo-image-1.png';
const imgUrl2 = 'https://tdesign.gtimg.com/demo/demo-image-2.png';
const imgUrl3 = 'https://tdesign.gtimg.com/demo/demo-image-3.png';

function expectViewerSnapshot(element: HTMLElement, name: string) {
  // 用例顺序会影响 React.useId，统一快照中的图标 ID，保留原始 DOM 供后续交互。
  const snapshot = element.cloneNode(true) as HTMLElement;
  normalizeIconMaskIds(snapshot);
  expect(snapshot).toMatchSnapshot(name);
}

describe('ImageViewer', () => {
  describe('props', () => {
    // ─── innerClassName 属性 ──────────────────────────────────────────────
    it('innerClassName', async () => {
      const BasicImageViewer = () => {
        const trigger = ({ open }) => <span onClick={() => open()}>innerClassName测试</span>;
        return <ImageViewer trigger={trigger} images={[imgUrl]} innerClassName="custom-inner" />;
      };
      render(<BasicImageViewer />);

      act(() => {
        fireEvent.click(document.querySelector('span'));
      });
      await mockDelay();

      const picEl = document.querySelector('.t-image-viewer__modal-pic');
      expect(picEl?.classList.contains('custom-inner')).toBe(true);
    });

    it('showOverlay[false]', async () => {
      const BasicImageViewer = () => {
        const trigger = ({ open }) => <span onClick={() => open()}>遮罩测试</span>;
        return <ImageViewer trigger={trigger} images={[imgUrl]} showOverlay={false} />;
      };
      render(<BasicImageViewer />);

      act(() => {
        fireEvent.click(document.querySelector('span'));
      });
      await mockDelay();

      const mask = document.querySelector('.t-image-viewer__modal-mask');
      expect(mask).toBeNull();
    });

    it('closeOnOverlay[false]', async () => {
      const onClose = vi.fn();
      const BasicImageViewer = () => {
        const trigger = ({ open }) => <span onClick={() => open()}>遮罩不关闭测试</span>;
        return <ImageViewer trigger={trigger} images={[imgUrl]} closeOnOverlay={false} onClose={onClose} />;
      };
      render(<BasicImageViewer />);

      act(() => {
        fireEvent.click(document.querySelector('span'));
      });
      await mockDelay();

      const mask = document.querySelector('.t-image-viewer__modal-mask');
      expect(mask).toBeTruthy();
      act(() => {
        fireEvent.click(mask);
      });
      expect(onClose).not.toHaveBeenCalled();
    });

    it('closeBtn[TNode]', async () => {
      const BasicImageViewer = () => {
        const trigger = ({ open }) => <span onClick={() => open()}>函数关闭按钮</span>;
        const CloseBtnNode = ({ onClose }: any) => (
          <button data-testid="custom-close" onClick={() => onClose?.({ trigger: 'close-btn', e: {} as any })}>
            X
          </button>
        );
        return <ImageViewer trigger={trigger} images={[imgUrl]} closeBtn={<CloseBtnNode />} />;
      };
      render(<BasicImageViewer />);

      act(() => {
        fireEvent.click(document.querySelector('span'));
      });
      await mockDelay();

      const customBtn = document.querySelector('[data-testid="custom-close"]');
      expect(customBtn).toBeTruthy();
      expect(customBtn?.textContent).toBe('X');
    });

    it('images.download[false]', async () => {
      const BasicImageViewer = () => {
        const trigger = ({ open }) => <span onClick={() => open()}>下载测试</span>;
        return <ImageViewer trigger={trigger} images={[{ mainImage: imgUrl, download: false }]} />;
      };
      render(<BasicImageViewer />);

      act(() => {
        fireEvent.click(document.querySelector('span'));
      });
      await mockDelay();

      const downloadIcon = document.querySelector('.t-icon-download');
      expect(downloadIcon).toBeNull();
    });

    it('title[TNode]', async () => {
      const BasicImageViewer = () => {
        const trigger = ({ open }) => <span onClick={() => open()}>标题测试</span>;
        return (
          <ImageViewer
            trigger={trigger}
            images={[imgUrl, imgUrl2]}
            title={<span className="custom-title-node">自定义标题</span>}
          />
        );
      };
      render(<BasicImageViewer />);

      act(() => {
        fireEvent.click(document.querySelector('span'));
      });
      await mockDelay();

      const titleEl = document.querySelector('.custom-title-node');
      expect(titleEl).toBeTruthy();
      expect(titleEl?.textContent).toBe('自定义标题');
    });
  });

  describe('events', () => {
    it('onDownload', async () => {
      const onDownload = vi.fn();
      const BasicImageViewer = () => {
        const trigger = ({ open }) => <span onClick={() => open()}>下载测试</span>;
        return <ImageViewer trigger={trigger} images={[imgUrl]} onDownload={onDownload} />;
      };
      render(<BasicImageViewer />);

      act(() => {
        fireEvent.click(document.querySelector('span'));
      });
      await mockDelay();

      const downloadBtn =
        document
          .querySelector('.t-image-viewer__modal-icon [data-td-icon="download"]')
          ?.closest('.t-image-viewer__modal-icon') ??
        document.querySelector('.t-icon-download')?.closest('.t-image-viewer__modal-icon');
      expect(downloadBtn).toBeTruthy();
      act(() => {
        fireEvent.click(downloadBtn);
      });
      expect(onDownload).toHaveBeenCalledWith(imgUrl);
    });

    describe('onClose', () => {
      const triggerText = '关闭来源测试';

      it('closeBtn', async () => {
        const onClose = vi.fn();
        const BasicImageViewer = () => {
          const trigger = ({ open }) => <span onClick={() => open()}>{triggerText}</span>;
          return <ImageViewer trigger={trigger} images={[imgUrl]} onClose={onClose} />;
        };
        render(<BasicImageViewer />);

        act(() => {
          fireEvent.click(document.querySelector('span'));
        });
        await mockDelay();

        const closeBtn = document.querySelector('.t-image-viewer__modal-close-bt');
        expect(closeBtn).toBeTruthy();
        act(() => {
          fireEvent.click(closeBtn);
        });
        expect(onClose).toHaveBeenCalledWith({
          trigger: 'close-btn',
          e: expect.any(Object),
        });
      });

      it('overlay', async () => {
        const onClose = vi.fn();
        const BasicImageViewer = () => {
          const trigger = ({ open }) => <span onClick={() => open()}>{triggerText}</span>;
          return <ImageViewer trigger={trigger} images={[imgUrl]} onClose={onClose} closeOnOverlay />;
        };
        render(<BasicImageViewer />);

        act(() => {
          fireEvent.click(document.querySelector('span'));
        });
        await mockDelay();

        const mask = document.querySelector('.t-image-viewer__modal-mask');
        expect(mask).toBeTruthy();
        act(() => {
          fireEvent.click(mask);
        });
        expect(onClose).toHaveBeenCalledWith({
          trigger: 'overlay',
          e: expect.any(Object),
        });
      });

      it('esc', async () => {
        const user = userEvent.setup();
        const onClose = vi.fn();
        const BasicImageViewer = () => {
          const trigger = ({ open }) => <span onClick={() => open()}>{triggerText}</span>;
          return <ImageViewer trigger={trigger} images={[imgUrl]} onClose={onClose} />;
        };
        render(<BasicImageViewer />);

        act(() => {
          fireEvent.click(document.querySelector('span'));
        });
        await mockDelay();

        await user.type(document.body, '{Escape}');
        expect(onClose).toHaveBeenCalledWith({
          trigger: 'esc',
          e: expect.any(Object),
        });
      });
    });
  });

  describe('instanceFunctions', () => {
    it('open[number]', async () => {
      const onIndexChange = vi.fn();
      const BasicImageViewer = () => {
        const trigger = ({ open }) => <span onClick={() => open(2)}>指定索引打开</span>;
        return <ImageViewer trigger={trigger} images={[imgUrl, imgUrl2, imgUrl3]} onIndexChange={onIndexChange} />;
      };
      render(<BasicImageViewer />);

      act(() => {
        fireEvent.click(document.querySelector('span'));
      });
      await mockDelay();

      const indexText = document.querySelector('.t-image-viewer__modal-index');
      expect(indexText?.textContent).toContain('3/3');
    });
  });

  describe('scenarios', () => {
    const triggerText = '预览单张图片';

    const fireWheelEvent = (deltaY: number) => {
      act(() => {
        document.dispatchEvent(
          new WheelEvent('wheel', {
            deltaY,
            bubbles: true,
            cancelable: true,
          }),
        );
      });
    };

    const parseTranslate = (style: string) => {
      const match = style.match(/translate\(([-\d.]+)px,\s*([-\d.]+)px\)/);
      return match ? { x: parseFloat(match[1]), y: parseFloat(match[2]) } : { x: 0, y: 0 };
    };

    const TRANSITIONING_CLASS = 't-image-viewer__modal-box--transitioning';

    const toolbarTriggerText = '工具栏测试';

    const openViewer = async (images = [imgUrl]) => {
      const BasicImageViewer = () => {
        const trigger = ({ open }) => <span onClick={() => open()}>{toolbarTriggerText}</span>;
        return <ImageViewer trigger={trigger} images={images} />;
      };
      const { getByText } = render(<BasicImageViewer />);
      act(() => {
        fireEvent.click(getByText(toolbarTriggerText));
      });
      await mockDelay();
      return { getByText };
    };

    const errorTriggerText = '错误状态测试';

    it('toolbar and keyboard controls transform and reset images', async () => {
      const user = userEvent.setup();
      const BasicImageViewer = () => {
        const trigger = ({ open }) => <span onClick={() => open()}>{triggerText}</span>;
        return <ImageViewer trigger={trigger} images={[imgUrl]} />;
      };
      const { getByText } = render(<BasicImageViewer />);

      act(() => {
        fireEvent.click(getByText(triggerText));
      });

      const img = document.querySelector('.t-image-viewer__modal-image');
      expect(getComputedStyle(img).transform).toBe('rotateZ(0deg) scale(1)');

      await user.type(document.body, '{ArrowUp}');
      expect(getComputedStyle(img).transform).toBe('rotateZ(0deg) scale(1.2)');

      await user.type(document.body, '{ArrowDown}');
      expect(getComputedStyle(img).transform).toBe('rotateZ(0deg) scale(1)');

      const rotateIcon = await waitFor(() => document.querySelector('.t-icon-rotation'));
      act(() => {
        fireEvent.click(rotateIcon);
      });
      expect(getComputedStyle(img).transform).toBe('rotateZ(-90deg) scale(1)');

      const resetIcon = await waitFor(() => document.querySelector('.t-icon-image'));
      act(() => {
        fireEvent.click(resetIcon);
      });
      expect(getComputedStyle(img).transform).toBe('rotateZ(0deg) scale(1)');
    });

    it('imageReferrerpolicy forwards policy to the image', async () => {
      const referrerPolicy = 'strict-origin-when-cross-origin';

      const BasicImageViewer = () => {
        const trigger = ({ open }) => <span onClick={() => open()}>{triggerText}</span>;
        return <ImageViewer trigger={trigger} images={[imgUrl, imgUrl2]} imageReferrerpolicy={referrerPolicy} />;
      };
      const { getByText } = render(<BasicImageViewer />);

      act(() => {
        fireEvent.click(getByText(triggerText));
      });

      await mockDelay();

      expect(document.querySelector('.t-image-viewer__modal-image')?.getAttribute('referrerpolicy')).toBe(
        referrerPolicy,
      );
    });

    it('showOverlay hides the overlay when disabled', async () => {
      const BasicImageViewer = () => {
        const trigger = ({ open }) => <span onClick={() => open()}>{triggerText}</span>;
        return <ImageViewer trigger={trigger} images={[imgUrl]} showOverlay={false} />;
      };
      const { getByText } = render(<BasicImageViewer />);

      act(() => {
        fireEvent.click(getByText(triggerText));
      });

      await mockDelay();
      expectViewerSnapshot(document.body, 'image-viewer-no-overlay');
    });

    it('draggable disables image dragging', async () => {
      const BasicImageViewer = () => {
        const trigger = ({ open }) => <span onClick={() => open()}>{triggerText}</span>;
        return <ImageViewer trigger={trigger} images={[imgUrl]} draggable={false} />;
      };
      const { getByText } = render(<BasicImageViewer />);

      act(() => {
        fireEvent.click(getByText(triggerText));
      });

      await mockDelay();
      expectViewerSnapshot(document.body, 'image-viewer-not-draggable');
    });

    it('title renders custom text in the viewer', async () => {
      const BasicImageViewer = () => {
        const trigger = ({ open }) => <span onClick={() => open()}>{triggerText}</span>;
        return <ImageViewer trigger={trigger} images={[imgUrl, imgUrl2]} title="自定义标题" />;
      };
      const { getByText } = render(<BasicImageViewer />);

      act(() => {
        fireEvent.click(getByText(triggerText));
      });

      await mockDelay();
      expectViewerSnapshot(document.body, 'image-viewer-custom-title');
    });

    it('zoomIn increases scale through the wheel handler', async () => {
      const triggerText = '放大路径测试';
      const BasicImageViewer = () => {
        const trigger = ({ open }) => <span onClick={() => open()}>{triggerText}</span>;
        return <ImageViewer trigger={trigger} images={[imgUrl]} imageScale={{ max: 2, min: 0.5, step: 0.5 }} />;
      };
      const { getByText } = render(<BasicImageViewer />);

      act(() => {
        fireEvent.click(getByText(triggerText));
      });
      await mockDelay();

      const scaleText = document.querySelector('.t-image-viewer__utils-scale')?.textContent;
      expect(scaleText).toBe('100%');

      fireWheelEvent(-120);
      await mockDelay();

      const scaleTextAfter = document.querySelector('.t-image-viewer__utils-scale')?.textContent;
      expect(scaleTextAfter).toBe('150%');
    });

    it('wheel handler prevents the default browser action', async () => {
      const triggerText = 'preventDefault测试';
      const BasicImageViewer = () => {
        const trigger = ({ open }) => <span onClick={() => open()}>{triggerText}</span>;
        return <ImageViewer trigger={trigger} images={[imgUrl]} />;
      };
      const { getByText } = render(<BasicImageViewer />);

      act(() => {
        fireEvent.click(getByText(triggerText));
      });
      await mockDelay();

      const wheelEvent = new WheelEvent('wheel', {
        deltaY: -120,
        bubbles: true,
        cancelable: true,
      });
      const preventDefaultSpy = vi.spyOn(wheelEvent, 'preventDefault');

      act(() => {
        document.dispatchEvent(wheelEvent);
      });

      expect(preventDefaultSpy).toHaveBeenCalled();

      preventDefaultSpy.mockRestore();
    });

    it('navigation controls update previous and next snapshots', async () => {
      await openViewer([imgUrl, imgUrl2, imgUrl3]);

      const nextBtn = document.querySelector('.t-icon-chevron-right')?.closest('.t-image-viewer__modal-icon');
      expect(nextBtn).toBeTruthy();
      act(() => {
        fireEvent.click(nextBtn);
      });
      await mockDelay();
      expectViewerSnapshot(document.body, 'toolbar-navigate-next');

      const nextBtn2 = document.querySelector('.t-icon-chevron-right')?.closest('.t-image-viewer__modal-icon');
      expect(nextBtn2).toBeTruthy();
      act(() => {
        fireEvent.click(nextBtn2);
      });
      await mockDelay();

      const prevBtn = document.querySelector('.t-icon-chevron-left')?.closest('.t-image-viewer__modal-icon');
      expect(prevBtn).toBeTruthy();
      act(() => {
        fireEvent.click(prevBtn);
      });
      await mockDelay();
      expectViewerSnapshot(document.body, 'toolbar-navigate-prev');
    });

    it('visible follows external open and close updates', async () => {
      const ControlledViewer = () => {
        const [visible, setVisible] = React.useState(false);
        return (
          <>
            <button data-testid="open" onClick={() => setVisible(true)}>
              打开
            </button>
            <button data-testid="close" onClick={() => setVisible(false)}>
              关闭
            </button>
            <ImageViewer visible={visible} images={[imgUrl]} onClose={() => setVisible(false)} />
          </>
        );
      };
      render(<ControlledViewer />);

      expect(document.querySelector('.t-image-viewer-preview-image')).toBeNull();

      act(() => {
        fireEvent.click(document.querySelector('[data-testid="open"]'));
      });
      await mockDelay();
      expect(document.querySelector('.t-image-viewer-preview-image')).toBeTruthy();

      act(() => {
        fireEvent.click(document.querySelector('[data-testid="close"]'));
      });
      await mockTimeout(() => expect(document.querySelector('.t-image-viewer-preview-image')).toBeNull());
    });

    it('index follows external image selection updates', async () => {
      const ControlledViewer = () => {
        const [index, setIndex] = React.useState(0);
        return (
          <>
            <button data-testid="set-index" onClick={() => setIndex(2)}>
              跳转
            </button>
            <ImageViewer
              visible={true}
              index={index}
              images={[imgUrl, imgUrl2, imgUrl3]}
              onIndexChange={(i) => setIndex(i as number)}
            />
          </>
        );
      };
      render(<ControlledViewer />);
      await mockDelay();

      // 初始 index=0
      const indexText = document.querySelector('.t-image-viewer__modal-index');
      expect(indexText).toBeTruthy();

      // 外部修改 index 为 2
      act(() => {
        fireEvent.click(document.querySelector('[data-testid="set-index"]'));
      });
      await mockDelay();

      // 验证组件已更新到第 3 张
      const updatedIndexText = document.querySelector('.t-image-viewer__modal-index');
      expect(updatedIndexText?.textContent).toContain('3/3');
    });

    describe('trigger', () => {
      it('trigger opens viewer and close button dismisses it', async () => {
        const onClose = vi.fn();
        const BasicImageViewer = () => {
          const trigger = ({ open }) => <span onClick={() => open()}>{triggerText}</span>;
          return <ImageViewer trigger={trigger} images={[imgUrl]} onClose={onClose} />;
        };
        const { getByText } = render(<BasicImageViewer />);

        const imgContainer = document.querySelector('.t-image-viewer-preview-image');
        expect(imgContainer).toBeNull();

        act(() => {
          fireEvent.click(getByText(triggerText));
        });

        expect(onClose).toHaveBeenCalledTimes(0);
        const imgModal = document.querySelector('.t-image-viewer__modal-pic');
        expect(imgModal).toBeTruthy();

        const closeBtn = document.querySelector('.t-image-viewer__modal-close-bt');
        act(() => {
          fireEvent.click(closeBtn);
        });
        expect(onClose).toHaveBeenCalledTimes(1);
        await mockTimeout(() => expect(document.querySelector('.t-image-viewer-preview-image')).toBeNull());
      });

      it('trigger renders a static ReactNode', async () => {
        const BasicImageViewer = () => {
          const trigger = <span>{triggerText}</span>;
          return <ImageViewer trigger={trigger} />;
        };
        const { getByText } = render(<BasicImageViewer />);
        expect(getByText(triggerText)).toBeTruthy();
      });
    });

    describe('keyboard', () => {
      it('keyboard navigation and overlay close emit events', async () => {
        const user = userEvent.setup();
        const onClose = vi.fn();
        const onIndexChange = vi.fn();
        const BasicImageViewer = () => {
          const trigger = ({ open }) => <span onClick={() => open()}>{triggerText}</span>;
          return (
            <ImageViewer
              trigger={trigger}
              images={[imgUrl, imgUrl2]}
              onClose={onClose}
              onIndexChange={onIndexChange}
              closeOnOverlay={true}
            />
          );
        };
        const { getByText } = render(<BasicImageViewer />);

        act(() => {
          fireEvent.click(getByText(triggerText));
        });

        await user.type(document.body, '{ArrowRight}');
        expect(onIndexChange).toHaveBeenCalledTimes(1);

        await user.type(document.body, '{ArrowLeft}');
        expect(onIndexChange).toHaveBeenCalledTimes(2);

        await user.type(document.body, '{Escape}');
        expect(onClose).toHaveBeenCalledTimes(1);

        act(() => {
          fireEvent.click(getByText(triggerText));
        });
        const mask = await waitFor(() => document.querySelector('.t-image-viewer__modal-mask'));
        act(() => {
          fireEvent.click(mask);
        });
        expect(onClose).toHaveBeenCalledTimes(2);
      });

      it('keyboard listeners stop after the viewer closes', async () => {
        const user = userEvent.setup();
        const onIndexChange = vi.fn();
        const BasicImageViewer = () => {
          const trigger = ({ open }) => <span onClick={() => open()}>{triggerText}</span>;
          return <ImageViewer trigger={trigger} images={[imgUrl, imgUrl2]} onIndexChange={onIndexChange} />;
        };
        const { getByText } = render(<BasicImageViewer />);

        act(() => {
          fireEvent.click(getByText(triggerText));
        });
        await user.type(document.body, '{ArrowRight}');
        expect(onIndexChange).toHaveBeenCalledTimes(1);

        await user.type(document.body, '{Escape}');

        await user.type(document.body, '{ArrowRight}');
        await user.type(document.body, '{ArrowLeft}');
        expect(onIndexChange).toHaveBeenCalledTimes(1);
      });

      it('closeOnEscKeydown keeps the viewer open when disabled', async () => {
        const user = userEvent.setup();
        const BasicImageViewer = () => {
          const trigger = ({ open }) => <span onClick={() => open()}>{triggerText}</span>;
          return <ImageViewer trigger={trigger} images={[imgUrl, imgUrl2]} closeOnEscKeydown={false} />;
        };
        const { getByText } = render(<BasicImageViewer />);

        act(() => {
          fireEvent.click(getByText(triggerText));
        });
        expect(document.querySelector('.t-image-viewer-preview-image')).toBeInTheDocument();

        await user.type(document.body, '{Escape}');
        await mockDelay(300);
        expect(document.querySelector('.t-image-viewer-preview-image')).toBeInTheDocument();
      });

      it('only the top modal viewer handles keyboard events', () => {
        const firstOnClose = vi.fn();
        const secondOnClose = vi.fn();
        render(
          <>
            <ImageViewer visible images={[imgUrl]} onClose={firstOnClose} />
            <ImageViewer visible images={[imgUrl2]} onClose={secondOnClose} />
          </>,
        );

        fireEvent.keyDown(document, { key: 'Escape' });

        expect(firstOnClose).not.toHaveBeenCalled();
        expect(secondOnClose).toHaveBeenCalledTimes(1);
      });
    });

    describe('closeBtn', () => {
      it('closeBtn renders a custom ReactNode', async () => {
        const BasicImageViewer = () => {
          const trigger = ({ open }) => <span onClick={() => open()}>{triggerText}</span>;
          return <ImageViewer trigger={trigger} images={[imgUrl]} closeBtn={<span>closeBtn</span>} />;
        };
        const { getByText } = render(<BasicImageViewer />);

        act(() => {
          fireEvent.click(getByText(triggerText));
        });
        expect(getByText('closeBtn')).toBeTruthy();
      });

      it('closeBtn renders a custom node snapshot', async () => {
        const BasicImageViewer = () => {
          const trigger = ({ open }) => <span onClick={() => open()}>{triggerText}</span>;
          return <ImageViewer trigger={trigger} images={[imgUrl]} closeBtn={<span className="custom-close">✕</span>} />;
        };
        const { getByText } = render(<BasicImageViewer />);

        act(() => {
          fireEvent.click(getByText(triggerText));
        });

        await mockDelay();
        expectViewerSnapshot(document.body, 'image-viewer-custom-close-btn');
      });

      it('closeBtn hides the close control when disabled', async () => {
        const BasicImageViewer = () => {
          const trigger = ({ open }) => <span onClick={() => open()}>{triggerText}</span>;
          return <ImageViewer trigger={trigger} images={[imgUrl]} closeBtn={false} />;
        };
        const { getByText } = render(<BasicImageViewer />);

        act(() => {
          fireEvent.click(getByText(triggerText));
        });

        await mockDelay();
        expectViewerSnapshot(document.body, 'image-viewer-close-btn-disabled');
      });
    });

    describe('mode', () => {
      it('mode renders the modeless viewer and handles close', async () => {
        const onClose = vi.fn();
        const BasicImageViewer = () => {
          const trigger = ({ open }) => <span onClick={() => open()}>{triggerText}</span>;
          return <ImageViewer trigger={trigger} images={[imgUrl]} onClose={onClose} mode="modeless" />;
        };
        const { getByText } = render(<BasicImageViewer />);

        act(() => {
          fireEvent.click(getByText(triggerText));
        });

        const miniFooter = await waitFor(() => document.querySelector('.t-image-viewer-mini__footer'));
        expect(miniFooter).toBeTruthy();

        const closeBtn = await waitFor(() => document.querySelector('.t-icon-close'));
        act(() => {
          fireEvent.click(closeBtn);
        });
        expect(onClose).toHaveBeenCalledTimes(1);
      });

      it('mode renders the modeless snapshot', async () => {
        const BasicImageViewer = () => {
          const trigger = ({ open }) => <span onClick={() => open()}>{triggerText}</span>;
          return <ImageViewer trigger={trigger} images={[imgUrl]} mode="modeless" />;
        };
        const { getByText } = render(<BasicImageViewer />);

        act(() => {
          fireEvent.click(getByText(triggerText));
        });

        await mockDelay();
        expectViewerSnapshot(document.body, 'image-viewer-modeless');
      });

      it('mode updates the modeless snapshot after navigation', async () => {
        const BasicImageViewer = () => {
          const trigger = ({ open }) => <span onClick={() => open()}>{triggerText}</span>;
          return <ImageViewer trigger={trigger} images={[imgUrl, imgUrl2]} mode="modeless" />;
        };
        const { getByText } = render(<BasicImageViewer />);

        act(() => {
          fireEvent.click(getByText(triggerText));
        });

        const user = userEvent.setup();
        await user.type(document.querySelector('.t-dialog__ctx') as HTMLElement, '{ArrowRight}');
        await mockDelay();

        expectViewerSnapshot(document.body, 'image-viewer-modeless-second-image');
      });
    });

    describe('attach', () => {
      it('attach mounts the viewer to its default container', async () => {
        const BasicImageViewer = () => {
          const trigger = ({ open }) => <span onClick={() => open()}>{triggerText}</span>;
          return <ImageViewer trigger={trigger} images={[imgUrl]} />;
        };
        const { getByText } = render(<BasicImageViewer />);

        const imgContainer = document.body.querySelector('.t-image-viewer-preview-image');
        expect(imgContainer).toBeNull();

        act(() => {
          fireEvent.click(getByText(triggerText));
        });

        const imgModal = document.body.querySelector('.t-image-viewer__modal-pic');
        expect(imgModal).toBeTruthy();
      });

      it('attach resolves a container from a function', async () => {
        const BasicImageViewer = () => {
          const trigger = ({ open }) => <span onClick={() => open()}>{triggerText}</span>;
          return <ImageViewer trigger={trigger} images={[imgUrl]} attach={() => document.body} />;
        };
        const { getByText } = render(<BasicImageViewer />);

        const imgContainer = document.body.querySelector('.t-image-viewer-preview-image');
        expect(imgContainer).toBeNull();

        act(() => {
          fireEvent.click(getByText(triggerText));
        });

        act(() => {
          const imgModal = document.body.querySelector('.t-image-viewer__modal-pic');
          expect(imgModal).toBeTruthy();
        });
      });

      it('attach mounts the viewer into a custom element', async () => {
        const customContainer = document.createElement('div');
        customContainer.id = 'custom-attach-container';
        document.body.appendChild(customContainer);

        const BasicImageViewer = () => {
          const trigger = ({ open }) => <span onClick={() => open()}>{triggerText}</span>;
          return <ImageViewer trigger={trigger} images={[imgUrl]} attach={() => customContainer} />;
        };
        const { getByText } = render(<BasicImageViewer />);

        act(() => {
          fireEvent.click(getByText(triggerText));
        });

        await mockDelay();
        expectViewerSnapshot(customContainer, 'image-viewer-attach-custom-container');

        document.body.removeChild(customContainer);
      });
    });

    describe('zoom transition', () => {
      it('transitionend removes the transitioning class', async () => {
        const transformModule = await import('@tdesign/common-js/image-viewer/transform');
        const exceedsSpy = vi.spyOn(transformModule, 'isImageExceedsViewport').mockReturnValue(false);

        render(
          <ImageViewer
            trigger={({ open }) => <span onClick={() => open()}>动画测试2</span>}
            images={[imgUrl]}
            imageScale={{ max: 2, min: 0.5, step: 0.5 }}
          />,
        );

        act(() => {
          fireEvent.click(document.querySelector('span'));
        });
        await mockDelay();

        fireWheelEvent(-120);
        fireWheelEvent(-120);
        await mockDelay();

        exceedsSpy.mockReturnValue(true);
        fireWheelEvent(120);

        const box = document.querySelector('.t-image-viewer__modal-box') as HTMLElement;
        expect(box.classList.contains(TRANSITIONING_CLASS)).toBe(true);

        act(() => {
          const e = new Event('transitionend', { bubbles: true });
          Object.defineProperty(e, 'propertyName', { value: 'transform' });
          box.dispatchEvent(e);
        });

        expect(box.classList.contains(TRANSITIONING_CLASS)).toBe(false);

        exceedsSpy.mockRestore();
      });

      it('fallback timer removes the transitioning class', async () => {
        vi.useFakeTimers();

        const transformModule = await import('@tdesign/common-js/image-viewer/transform');
        const exceedsSpy = vi.spyOn(transformModule, 'isImageExceedsViewport').mockReturnValue(false);

        render(
          <ImageViewer
            trigger={({ open }) => <span onClick={() => open()}>动画测试3</span>}
            images={[imgUrl]}
            imageScale={{ max: 2, min: 0.5, step: 0.5 }}
          />,
        );

        act(() => {
          fireEvent.click(document.querySelector('span'));
        });

        act(() => {
          fireWheelEvent(-120);
          fireWheelEvent(-120);
        });

        exceedsSpy.mockReturnValue(true);
        act(() => {
          fireWheelEvent(120);
        });

        const box = document.querySelector('.t-image-viewer__modal-box') as HTMLElement;
        expect(box.classList.contains(TRANSITIONING_CLASS)).toBe(true);

        act(() => {
          vi.advanceTimersByTime(400);
        });
        expect(box.classList.contains(TRANSITIONING_CLASS)).toBe(false);

        vi.useRealTimers();
        exceedsSpy.mockRestore();
      });

      it('repeated zoom resets the transition fallback timer', async () => {
        vi.useFakeTimers();

        const transformModule = await import('@tdesign/common-js/image-viewer/transform');
        const exceedsSpy = vi.spyOn(transformModule, 'isImageExceedsViewport').mockReturnValue(false);

        render(
          <ImageViewer
            trigger={({ open }) => <span onClick={() => open()}>动画测试4</span>}
            images={[imgUrl]}
            imageScale={{ max: 2, min: 0.5, step: 0.5 }}
          />,
        );

        act(() => {
          fireEvent.click(document.querySelector('span'));
        });

        act(() => {
          fireWheelEvent(-120);
          fireWheelEvent(-120);
        });

        exceedsSpy.mockReturnValue(true);

        act(() => {
          fireWheelEvent(120);
        });
        const box = document.querySelector('.t-image-viewer__modal-box') as HTMLElement;
        expect(box.classList.contains(TRANSITIONING_CLASS)).toBe(true);

        act(() => {
          vi.advanceTimersByTime(200);
        });
        act(() => {
          fireWheelEvent(120);
        });
        expect(box.classList.contains(TRANSITIONING_CLASS)).toBe(true);

        act(() => {
          vi.advanceTimersByTime(200);
        });
        expect(box.classList.contains(TRANSITIONING_CLASS)).toBe(true);

        act(() => {
          vi.advanceTimersByTime(200);
        });
        expect(box.classList.contains(TRANSITIONING_CLASS)).toBe(false);

        vi.useRealTimers();
        exceedsSpy.mockRestore();
      });
    });

    describe('toolbar transforms', () => {
      it('rotate control updates the transformed image snapshot', async () => {
        await openViewer();
        const rotateBtn = document.querySelector('.t-icon-rotation')?.closest('.t-image-viewer__modal-icon');
        expect(rotateBtn).toBeTruthy();
        act(() => {
          fireEvent.click(rotateBtn);
        });
        await mockDelay();
        expectViewerSnapshot(document.body, 'toolbar-after-rotate');
      });

      it('zoomIn control updates the scaled image snapshot', async () => {
        await openViewer();
        const zoomInBtn = document.querySelector('.t-icon-zoom-in')?.closest('.t-image-viewer__modal-icon');
        expect(zoomInBtn).toBeTruthy();
        act(() => {
          fireEvent.click(zoomInBtn);
        });
        await mockDelay();
        expectViewerSnapshot(document.body, 'toolbar-after-zoom-in');
      });

      it('mirror control updates the reflected image snapshot', async () => {
        await openViewer();
        const mirrorBtn = document.querySelector('.t-icon-mirror')?.closest('.t-image-viewer__modal-icon');
        expect(mirrorBtn).toBeTruthy();
        act(() => {
          fireEvent.click(mirrorBtn);
        });
        await mockDelay();
        expectViewerSnapshot(document.body, 'toolbar-after-mirror');
      });

      it('reset control restores the image snapshot', async () => {
        await openViewer();
        const resetBtn = document.querySelector('.t-icon-image')?.closest('.t-image-viewer__modal-icon');
        expect(resetBtn).toBeTruthy();
        act(() => {
          fireEvent.click(resetBtn);
        });
        await mockDelay();
        expectViewerSnapshot(document.body, 'toolbar-after-reset');
      });
    });

    describe('zoomOut', () => {
      it('zoomOut recenters an image that exceeds the viewport', async () => {
        const transformModule = await import('@tdesign/common-js/image-viewer/transform');
        const exceedsSpy = vi.spyOn(transformModule, 'isImageExceedsViewport').mockReturnValue(false);

        const triggerText = '预览图片';
        const BasicImageViewer = () => {
          const trigger = ({ open }) => <span onClick={() => open()}>{triggerText}</span>;
          return <ImageViewer trigger={trigger} images={[imgUrl]} imageScale={{ max: 2, min: 0.5, step: 0.5 }} />;
        };
        const { getByText } = render(<BasicImageViewer />);

        act(() => {
          fireEvent.click(getByText(triggerText));
        });
        await mockDelay();

        const modalBox = document.querySelector('.t-image-viewer__modal-box') as HTMLElement;
        expect(modalBox).toBeTruthy();

        fireWheelEvent(-120);
        fireWheelEvent(-120);
        await mockDelay();

        const scaleText = document.querySelector('.t-image-viewer__utils-scale')?.textContent;
        expect(scaleText).toBe('200%');

        exceedsSpy.mockReturnValue(true);
        exceedsSpy.mockClear();

        fireWheelEvent(120);
        await mockDelay();

        expect(exceedsSpy).toHaveBeenCalled();

        const scaleTextAfter = document.querySelector('.t-image-viewer__utils-scale')?.textContent;
        expect(scaleTextAfter).toBe('150%');

        const translateAfter = parseTranslate(modalBox.style.transform);
        expect(translateAfter).toEqual({ x: 0, y: 0 });

        exceedsSpy.mockRestore();
      });

      it('zoomOut preserves translation inside the viewport', async () => {
        const transformModule = await import('@tdesign/common-js/image-viewer/transform');
        const exceedsSpy = vi.spyOn(transformModule, 'isImageExceedsViewport').mockReturnValue(false);

        const triggerText = '预览图片2';
        const BasicImageViewer = () => {
          const trigger = ({ open }) => <span onClick={() => open()}>{triggerText}</span>;
          return <ImageViewer trigger={trigger} images={[imgUrl]} imageScale={{ max: 2, min: 0.5, step: 0.5 }} />;
        };
        const { getByText } = render(<BasicImageViewer />);

        act(() => {
          fireEvent.click(getByText(triggerText));
        });
        await mockDelay();

        const modalBox = document.querySelector('.t-image-viewer__modal-box') as HTMLElement;
        const translateBefore = parseTranslate(modalBox.style.transform);

        exceedsSpy.mockClear();

        fireWheelEvent(120);
        await mockDelay();

        expect(exceedsSpy).toHaveBeenCalled();

        const translateAfter = parseTranslate(modalBox.style.transform);
        expect(translateAfter).toEqual(translateBefore);

        exceedsSpy.mockRestore();
      });

      it('zoomOut adds the transitioning class while recentering', async () => {
        const transformModule = await import('@tdesign/common-js/image-viewer/transform');
        const exceedsSpy = vi.spyOn(transformModule, 'isImageExceedsViewport').mockReturnValue(false);

        const triggerText = '动画测试1';
        render(
          <ImageViewer
            trigger={({ open }) => <span onClick={() => open()}>{triggerText}</span>}
            images={[imgUrl]}
            imageScale={{ max: 2, min: 0.5, step: 0.5 }}
          />,
        );

        act(() => {
          fireEvent.click(document.querySelector('span'));
        });
        await mockDelay();

        fireWheelEvent(-120);
        fireWheelEvent(-120);
        await mockDelay();

        exceedsSpy.mockReturnValue(true);

        fireWheelEvent(120);

        const box = document.querySelector('.t-image-viewer__modal-box') as HTMLElement;
        expect(box.classList.contains(TRANSITIONING_CLASS)).toBe(true);

        exceedsSpy.mockRestore();
      });

      it('zoomOut control updates the scaled image snapshot', async () => {
        await openViewer();
        const zoomOutBtn = document.querySelector('.t-icon-zoom-out')?.closest('.t-image-viewer__modal-icon');
        expect(zoomOutBtn).toBeTruthy();
        act(() => {
          fireEvent.click(zoomOutBtn);
        });
        await mockDelay();
        expectViewerSnapshot(document.body, 'toolbar-after-zoom-out');
      });
    });

    describe('thumbnail selection', () => {
      it('thumbnail click emits onIndexChange for the target image', async () => {
        const onIndexChange = vi.fn();
        const BasicImageViewer = () => {
          const trigger = ({ open }) => <span onClick={() => open()}>缩略图测试</span>;
          return <ImageViewer trigger={trigger} images={[imgUrl, imgUrl2, imgUrl3]} onIndexChange={onIndexChange} />;
        };
        render(<BasicImageViewer />);

        act(() => {
          fireEvent.click(document.querySelector('span'));
        });
        await mockDelay();

        const headerBoxes = document.querySelectorAll('.t-image-viewer__header-box');
        expect(headerBoxes.length).toBe(3);

        act(() => {
          fireEvent.click(headerBoxes[2]);
        });
        expect(onIndexChange).toHaveBeenCalledWith(2, { trigger: 'current' });
      });

      it('index marks the current thumbnail as active', async () => {
        const BasicImageViewer = () => {
          const trigger = ({ open }) => <span onClick={() => open()}>缩略图测试</span>;
          return <ImageViewer trigger={trigger} images={[imgUrl, imgUrl2, imgUrl3]} />;
        };
        render(<BasicImageViewer />);

        act(() => {
          fireEvent.click(document.querySelector('span'));
        });
        await mockDelay();

        const headerBoxes = document.querySelectorAll('.t-image-viewer__header-box');
        expect(headerBoxes[0].classList.contains('t-is-active')).toBe(true);
        expect(headerBoxes[1].classList.contains('t-is-active')).toBe(false);
      });
    });

    describe('DefaultTrigger', () => {
      it('DefaultTrigger renders for a single image', async () => {
        const { container } = render(<ImageViewer images={[imgUrl]} />);
        await mockDelay();
        expectViewerSnapshot(container, 'image-viewer-default-trigger');
      });

      it('DefaultTrigger renders for multiple images', async () => {
        const { container } = render(<ImageViewer images={[imgUrl, imgUrl2, imgUrl3]} />);
        await mockDelay();
        expectViewerSnapshot(container, 'image-viewer-default-trigger-multi');
      });

      it('DefaultTrigger opens the image viewer', async () => {
        render(<ImageViewer images={[imgUrl]} />);

        const triggerEl = document.querySelector('.t-image-viewer__trigger');
        expect(triggerEl).toBeTruthy();

        act(() => {
          fireEvent.click(triggerEl);
        });
        await mockDelay();

        expect(document.querySelector('.t-image-viewer-preview-image')).toBeTruthy();
      });
    });

    describe('navigation boundaries', () => {
      it('prev control is disabled for the first image', async () => {
        const BasicImageViewer = () => {
          const trigger = ({ open }) => <span onClick={() => open()}>箭头测试</span>;
          return <ImageViewer trigger={trigger} images={[imgUrl, imgUrl2, imgUrl3]} />;
        };
        render(<BasicImageViewer />);

        act(() => {
          fireEvent.click(document.querySelector('span'));
        });
        await mockDelay();

        const prevBtn = document.querySelector('.t-image-viewer__modal-prev-bt');
        expect(prevBtn?.classList.contains('t-is-disabled')).toBe(true);

        const nextBtn = document.querySelector('.t-image-viewer__modal-next-bt');
        expect(nextBtn?.classList.contains('t-is-disabled')).toBe(false);
      });

      it('next control is disabled for the last image', async () => {
        const user = userEvent.setup();
        const BasicImageViewer = () => {
          const trigger = ({ open }) => <span onClick={() => open()}>箭头测试2</span>;
          return <ImageViewer trigger={trigger} images={[imgUrl, imgUrl2]} />;
        };
        render(<BasicImageViewer />);

        act(() => {
          fireEvent.click(document.querySelector('span'));
        });
        await mockDelay();

        await user.type(document.body, '{ArrowRight}');
        await mockDelay();

        const nextBtn = document.querySelector('.t-image-viewer__modal-next-bt');
        expect(nextBtn?.classList.contains('t-is-disabled')).toBe(true);
      });
    });

    describe('images', () => {
      it('images renders the default single-image state', async () => {
        const BasicImageViewer = () => {
          const trigger = ({ open }) => <span onClick={() => open()}>{triggerText}</span>;
          return <ImageViewer trigger={trigger} images={[imgUrl]} />;
        };
        const { getByText } = render(<BasicImageViewer />);

        act(() => {
          fireEvent.click(getByText(triggerText));
        });

        await mockDelay();
        expectViewerSnapshot(document.body, 'image-viewer-single-image-default');
      });

      it('images renders the default multi-image state', async () => {
        const BasicImageViewer = () => {
          const trigger = ({ open }) => <span onClick={() => open()}>{triggerText}</span>;
          return <ImageViewer trigger={trigger} images={[imgUrl, imgUrl2, imgUrl3]} />;
        };
        const { getByText } = render(<BasicImageViewer />);

        act(() => {
          fireEvent.click(getByText(triggerText));
        });

        await mockDelay();
        expectViewerSnapshot(document.body, 'image-viewer-multi-image-default');
      });

      it('images displays error UI after loading fails', async () => {
        const BasicImageViewer = () => {
          const trigger = ({ open }) => <span onClick={() => open()}>{errorTriggerText}</span>;
          return <ImageViewer trigger={trigger} images={['invalid-url.jpg']} />;
        };
        render(<BasicImageViewer />);

        act(() => {
          fireEvent.click(document.querySelector('span'));
        });
        await mockDelay();

        const img = document.querySelector('.t-image-viewer__modal-image') as HTMLImageElement;
        expect(img).toBeTruthy();

        act(() => {
          fireEvent.error(img);
        });
        await mockDelay();

        const errorEl = document.querySelector('.t-image-viewer__img-error');
        // In JSDOM, error UI may render; verify either error element appears or image is hidden
        const hasError =
          errorEl !== null || document.querySelector('.t-image-viewer__modal-image[style*="display: none"]') !== null;
        expect(hasError).toBe(true);
      });

      it('images prevents the viewer from opening when empty', async () => {
        const BasicImageViewer = () => {
          const trigger = ({ open }) => <span onClick={() => open()}>空数组测试</span>;
          return <ImageViewer trigger={trigger} images={[]} />;
        };
        render(<BasicImageViewer />);

        act(() => {
          fireEvent.click(document.querySelector('span'));
        });
        await mockDelay();

        expect(document.querySelector('.t-image-viewer-preview-image')).toBeNull();
      });
    });

    describe('imageScale', () => {
      it('imageScale applies an in-range default scale', async () => {
        const BasicImageViewer = () => {
          const trigger = ({ open }) => <span onClick={() => open()}>{triggerText}</span>;
          return (
            <ImageViewer
              trigger={trigger}
              images={[imgUrl, imgUrl2]}
              imageScale={{
                max: 3,
                min: 0.5,
                step: 0.5,
                defaultScale: 2,
              }}
            />
          );
        };
        const { getByText } = render(<BasicImageViewer />);

        act(() => {
          fireEvent.click(getByText(triggerText));
        });

        await mockDelay();

        expect(document.querySelector('.t-image-viewer__modal-image')).toBeInTheDocument();
        expect(document.querySelector('.t-image-viewer__modal-image')).toHaveStyle({
          transform: 'rotateZ(0deg) scale(2)',
        });
      });

      it('imageScale clamps default scale above the maximum', async () => {
        const BasicImageViewer = () => {
          const trigger = ({ open }) => <span onClick={() => open()}>{triggerText}</span>;
          return (
            <ImageViewer
              trigger={trigger}
              images={[imgUrl, imgUrl2]}
              imageScale={{
                max: 3,
                min: 0.5,
                step: 0.5,
                defaultScale: 3.5,
              }}
            />
          );
        };
        const { getByText } = render(<BasicImageViewer />);

        act(() => {
          fireEvent.click(getByText(triggerText));
        });

        await mockDelay();

        expect(document.querySelector('.t-image-viewer__modal-image')).toBeInTheDocument();
        expect(document.querySelector('.t-image-viewer__modal-image')).toHaveStyle({
          transform: 'rotateZ(0deg) scale(3)',
        });
      });

      it('imageScale clamps default scale below the minimum', async () => {
        const BasicImageViewer = () => {
          const trigger = ({ open }) => <span onClick={() => open()}>{triggerText}</span>;
          return (
            <ImageViewer
              trigger={trigger}
              images={[imgUrl, imgUrl2]}
              imageScale={{
                max: 3,
                min: 2.5,
                step: 0.5,
                defaultScale: 2,
              }}
            />
          );
        };
        const { getByText } = render(<BasicImageViewer />);

        act(() => {
          fireEvent.click(getByText(triggerText));
        });

        await mockDelay();

        expect(document.querySelector('.t-image-viewer__modal-image')).toBeInTheDocument();
        expect(document.querySelector('.t-image-viewer__modal-image')).toHaveStyle({
          transform: 'rotateZ(0deg) scale(2.5)',
        });
      });

      it('imageScale uses the minimum for an invalid range', async () => {
        const BasicImageViewer = () => {
          const trigger = ({ open }) => <span onClick={() => open()}>{triggerText}</span>;
          return (
            <ImageViewer
              trigger={trigger}
              images={[imgUrl, imgUrl2]}
              imageScale={{
                max: 2,
                min: 2.5,
                step: 0.5,
                defaultScale: 2,
              }}
            />
          );
        };
        const { getByText } = render(<BasicImageViewer />);

        act(() => {
          fireEvent.click(getByText(triggerText));
        });

        await mockDelay();

        expect(document.querySelector('.t-image-viewer__modal-image')).toBeInTheDocument();
        expect(document.querySelector('.t-image-viewer__modal-image')).toHaveStyle({
          transform: 'rotateZ(0deg) scale(2.5)',
        });
      });

      it('imageScale renders a custom scale configuration', async () => {
        const BasicImageViewer = () => {
          const trigger = ({ open }) => <span onClick={() => open()}>{triggerText}</span>;
          return (
            <ImageViewer
              trigger={trigger}
              images={[imgUrl, imgUrl2]}
              imageScale={{
                max: 3,
                min: 0.5,
                step: 0.5,
                defaultScale: 2,
              }}
            />
          );
        };
        const { getByText } = render(<BasicImageViewer />);

        act(() => {
          fireEvent.click(getByText(triggerText));
        });

        await mockDelay();
        expectViewerSnapshot(document.body, 'image-viewer-custom-scale-config');
      });

      it('imageScale resets after switching images', async () => {
        const user = userEvent.setup();
        const BasicImageViewer = () => {
          const trigger = ({ open }) => <span onClick={() => open()}>重置测试</span>;
          return <ImageViewer trigger={trigger} images={[imgUrl, imgUrl2]} />;
        };
        render(<BasicImageViewer />);

        act(() => {
          fireEvent.click(document.querySelector('span'));
        });
        await mockDelay();

        // 放大
        await user.type(document.body, '{ArrowUp}');
        await mockDelay();
        const scaleText = document.querySelector('.t-image-viewer__utils-scale')?.textContent;
        expect(scaleText).not.toBe('100%');

        // 切换到下一张
        await user.type(document.body, '{ArrowRight}');
        await mockDelay();

        const scaleTextAfter = document.querySelector('.t-image-viewer__utils-scale')?.textContent;
        expect(scaleTextAfter).toBe('100%');
      });

      it('imageScale resets zoom after configuration changes', async () => {
        const DynamicScaleViewer = () => {
          const [scale, setScale] = React.useState({
            max: 2,
            min: 0.5,
            step: 0.2,
          });
          const trigger = ({ open }) => <span onClick={() => open()}>动态缩放</span>;
          return (
            <>
              <button data-testid="change-scale" onClick={() => setScale({ max: 5, min: 0.1, step: 0.5 })}>
                修改缩放
              </button>
              <ImageViewer trigger={trigger} images={[imgUrl]} imageScale={scale} />
            </>
          );
        };
        render(<DynamicScaleViewer />);

        act(() => {
          fireEvent.click(document.querySelector('span'));
        });
        await mockDelay();

        const scaleText = document.querySelector('.t-image-viewer__utils-scale')?.textContent;
        expect(scaleText).toBe('100%');

        act(() => {
          fireEvent.click(document.querySelector('[data-testid="change-scale"]'));
        });
        await mockDelay();

        const scaleTextAfter = document.querySelector('.t-image-viewer__utils-scale')?.textContent;
        expect(scaleTextAfter).toBe('100%');
      });
    });
  });
});
