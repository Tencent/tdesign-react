import React from 'react';
import {
  CheckCircleFilledIcon,
  ErrorCircleFilledIcon,
  HelpCircleFilledIcon,
  HelpIcon,
  InfoCircleFilledIcon,
  LoadingIcon,
} from 'tdesign-icons-react';
import { fireEvent, mockTimeout, render, vi, waitFor } from '@tdesign/internal-tests';

import Message, { MessagePlugin } from '../index';

import type { MessageInfoOptions, MessageInstance, MessagePlacementList, MessageThemeList } from '../type';

const defaultMessage = '默认的message';

const THEME_MAP: Record<MessageThemeList, typeof InfoCircleFilledIcon> = {
  info: InfoCircleFilledIcon,
  success: CheckCircleFilledIcon,
  warning: ErrorCircleFilledIcon,
  error: ErrorCircleFilledIcon,
  question: HelpCircleFilledIcon,
  loading: LoadingIcon,
};
const THEME_LIST = Object.keys(THEME_MAP) as MessageThemeList[];

beforeAll(() => {
  Element.prototype.animate = function animate(
    _keyframes: Keyframe[] | PropertyIndexedKeyframes,
    options?: number | KeyframeAnimationOptions,
  ) {
    const animation = {
      onfinish: null as (() => void) | null,
      finish: () => {
        if (animation.onfinish) {
          animation.onfinish();
        }
      },
    };
    let delay = 0;
    if (typeof options === 'number') {
      delay = options;
    } else if (typeof options?.duration === 'number') {
      delay = options.duration;
    }
    setTimeout(() => {
      if (animation.onfinish) {
        animation.onfinish();
      }
    }, delay);
    return animation as unknown as Animation;
  };
});

describe('Message', () => {
  describe('props', () => {
    const style = { backgroundColor: 'rgb(51, 51, 51)' };

    it('content and children', () => {
      const { container, unmount } = render(<Message>{defaultMessage}</Message>);
      const contentWrapper = render(<Message content={defaultMessage} />);

      expect(container).toHaveTextContent(defaultMessage);
      expect(contentWrapper.container).toHaveTextContent(defaultMessage);
      expect(container.firstChild).toHaveClass('t-message');
      expect(container.firstChild).toHaveClass('t-is-info');
      expect(container.querySelector('.t-message__close')).not.toBeInTheDocument();
      expect(() => {
        unmount();
      }).not.toThrow();
    });

    it('duration[number]', async () => {
      const onClose = vi.fn();
      const duration = 300;
      render(
        <Message duration={300} onClose={onClose}>
          {defaultMessage}
        </Message>,
      );
      expect(onClose).not.toHaveBeenCalled();
      await mockTimeout(() => expect(onClose).toHaveBeenCalledTimes(1), duration);
      expect(onClose).toHaveBeenCalledWith({
        trigger: 'duration-end',
      });
    });

    THEME_LIST.forEach((t) => {
      it(`theme[${t}]`, () => {
        const { container, unmount } = render(<Message theme={t}>{t}</Message>);
        expect(container.firstChild).toHaveClass(`t-is-${t}`);
        expect(() => {
          unmount();
        }).not.toThrow();
      });
    });

    THEME_LIST.forEach((t) => {
      it(`style[object] and theme[${t}]`, () => {
        const { container } = render(
          <Message theme={t} style={style}>
            {defaultMessage}
          </Message>,
        );
        expect(container.firstChild).toHaveStyle(`background-color: ${style.backgroundColor};`);
      });
    });

    describe('icon', () => {
      it('icon[false]', () => {
        const { container } = render(<Message icon={false}>{defaultMessage}</Message>);
        expect(container.querySelector('.t-icon')).not.toBeInTheDocument();
      });

      it('icon[TNode]', () => {
        const { container } = render(<Message icon={<HelpIcon />}>{defaultMessage}</Message>);
        expect(container.querySelector('.t-icon-help')).toBeInTheDocument();
      });
    });

    describe('content', () => {
      THEME_LIST.forEach((t) => {
        it(`content[string] and theme[${t}]`, () => {
          const { container } = render(<Message theme={t} content={defaultMessage} />);
          expect(container.firstChild).toHaveTextContent(defaultMessage);
        });
      });

      THEME_LIST.forEach((t) => {
        it(`content[ReactNode] and theme[${t}]`, () => {
          const { container } = render(<Message theme={t} content={<p className="wrapper">{defaultMessage}</p>} />);
          expect(container.querySelector('.wrapper')).not.toBe(null);
          expect(container.querySelector('.wrapper')).toHaveTextContent(defaultMessage);
        });
      });
    });

    describe('closeBtn', () => {
      it('closeBtn[string]', () => {
        const closeBtnTxt = '关闭';
        const { container, getByText } = render(<Message closeBtn={closeBtnTxt}>{defaultMessage}</Message>);
        expect(container.querySelectorAll('.t-message__close')).toHaveLength(1);
        expect(getByText(closeBtnTxt)).toBeInTheDocument();
      });

      it('closeBtn[TNode]', () => {
        const { container, getByText } = render(<Message closeBtn={<b>x</b>}>{defaultMessage}</Message>);
        expect(container.querySelectorAll('.t-message__close')).toHaveLength(1);
        expect(getByText('x')).toBeInTheDocument();
      });
    });
  });

  describe('events', () => {
    it('onCloseBtnClick and onClose', () => {
      const onCloseBtnClick = vi.fn();
      const onClose = vi.fn();
      const { container } = render(
        <Message closeBtn onCloseBtnClick={onCloseBtnClick} onClose={onClose}>
          {defaultMessage}
        </Message>,
      );
      expect(container.firstChild).toHaveClass('t-is-closable');
      const buttons = container.querySelectorAll('.t-message__close');
      expect(buttons).toHaveLength(1);
      fireEvent.click(buttons[0]);
      expect(onCloseBtnClick).toHaveBeenCalledTimes(1);
      expect(onClose).toHaveBeenCalledWith({ trigger: 'close-click' });
    });
  });

  describe('instanceFunctions', () => {
    afterEach(() => {
      document.getElementsByTagName('html')[0].innerHTML = '';
    });

    it('open and close', async () => {
      const openText = 'open';
      const closeText = 'close';
      const TestComponent = () => {
        let message: Promise<MessageInstance>;
        const handleOpen = () => {
          message = MessagePlugin.info(defaultMessage);
        };
        const handleClose = () => {
          MessagePlugin.close(message);
        };

        return (
          <>
            <button onClick={handleOpen}>{openText}</button>
            <button onClick={handleClose}>{closeText}</button>
          </>
        );
      };

      const { getByText } = render(<TestComponent />);
      expect(document.querySelector('.t-message')).toBe(null);
      fireEvent.click(getByText(openText));
      await mockTimeout(() => expect(document.querySelector('.t-message')).not.toBeNull());
      await mockTimeout(() => expect(document.querySelector('.t-message')).toHaveTextContent(defaultMessage));
      fireEvent.click(getByText(closeText));
      await waitFor(
        () => {
          expect(document.querySelector('.t-message')).toBeNull();
        },
        // 动画缓冲时间
        { timeout: 500 },
      );
    });

    it('onCloseBtnClick', async () => {
      const openText = 'open';
      const option: MessageInfoOptions = {
        content: defaultMessage,
        duration: 0,
        closeBtn: <div id="testId">关闭</div>,
        onCloseBtnClick: () => 1,
      };
      const spy = vi.spyOn(option, 'onCloseBtnClick');
      const TestComponent = () => {
        const handleOpen = () => {
          MessagePlugin.info(option);
        };

        return (
          <>
            <button onClick={handleOpen}>{openText}</button>
          </>
        );
      };

      const { getByText } = render(<TestComponent />);
      fireEvent.click(getByText(openText));
      await mockTimeout(() => expect(document.querySelector('#testId')).not.toBeNull());
      fireEvent.click(document.querySelector('#testId'));
      await mockTimeout(() => expect(spy).toHaveBeenCalled());
      expect(document.querySelector('#testId')).toBeNull();
    });

    it('duration', async () => {
      const duration = 2000;
      const openText = 'open';
      const { getByText } = render(
        <button onClick={() => MessagePlugin.info(defaultMessage, duration)}>{openText}</button>,
      );
      fireEvent.click(getByText(openText));
      await mockTimeout(() => expect(document.querySelector('.t-message')).not.toBeNull());
      await mockTimeout(() => expect(document.querySelector('.t-message')).toBeNull(), duration + 100);

      const option: MessageInfoOptions = {
        content: defaultMessage,
        onDurationEnd: () => 1,
      };
      const durationEndOpenText = 'open with duration end';
      const spy = vi.spyOn(option, 'onDurationEnd');
      const { getByText: getByTextWithEnd } = render(
        <button onClick={() => MessagePlugin.info(option, duration)}>{durationEndOpenText}</button>,
      );
      fireEvent.click(getByTextWithEnd(durationEndOpenText));
      await mockTimeout(() => expect(spy).toHaveBeenCalled(), duration + 100);
    });

    it('offset', async () => {
      const openText = 'open';
      const [offsetX, offsetY] = [-10, 20];
      const option: MessageInfoOptions = {
        content: defaultMessage,
        offset: [offsetX, offsetY],
      };
      const TestComponent = () => {
        const handleOpen = () => MessagePlugin.info(option);

        return (
          <>
            <button onClick={handleOpen}>{openText}</button>
          </>
        );
      };
      const expectStyle = `left: ${offsetX}px; top: ${offsetY}px;`;
      const { getByText } = render(<TestComponent />);
      fireEvent.click(getByText(openText));
      await mockTimeout(() => expect(document.querySelector('.t-message')).toHaveStyle(expectStyle));
    });

    it('hover pause', async () => {
      const openText = 'open';
      const option: MessageInfoOptions = {
        content: defaultMessage,
        duration: 300,
      };
      const TestComponent = () => {
        const handleOpen = () => {
          MessagePlugin.info(option);
        };

        return <button onClick={handleOpen}>{openText}</button>;
      };

      const { getByText, queryByText } = render(<TestComponent />);
      fireEvent.click(getByText(openText));

      await waitFor(() => {
        expect(queryByText(option.content as string)).toBeInTheDocument();
      });

      const messageElement = getByText(option.content as string);
      fireEvent.mouseEnter(messageElement);

      await mockTimeout(() => {
        const element = queryByText(option.content as string);
        expect(element).toBeInTheDocument();
      }, option.duration);

      fireEvent.mouseLeave(messageElement);

      // 等待 duration + 动画缓冲时间
      await waitFor(
        () => {
          expect(queryByText(option.content as string)).not.toBeInTheDocument();
        },
        { timeout: option.duration + 500 },
      );
    });

    it.each(['center', 'top', 'left', 'right', 'bottom', 'top-left', 'top-right', 'bottom-left', 'bottom-right'])(
      'placement[%s]',
      async (placement: MessagePlacementList) => {
        const option: MessageInfoOptions = {
          content: defaultMessage,
          duration: 0,
          placement,
        };
        const openText = `open${placement}`;
        const TestComponent = () => {
          const handleOpen = () => MessagePlugin.info(option);

          return (
            <>
              <button onClick={handleOpen}>{openText}</button>
            </>
          );
        };

        const { getByText } = render(<TestComponent />);
        fireEvent.click(getByText(openText));
        await mockTimeout(() => expect(document.querySelector(`.t-message-placement--${placement}`)).not.toBeNull());
        await mockTimeout(() =>
          expect(
            document.querySelector(`.t-message-placement--${placement}`).querySelector('.t-message'),
          ).not.toBeNull(),
        );
      },
    );

    describe('attach', () => {
      it('attach[string]', async () => {
        const openText = 'open';
        const option: MessageInfoOptions = {
          content: defaultMessage,
          attach: '#testId',
        };
        const TestComponent = () => {
          const handleOpen = () => MessagePlugin.info(option);

          return (
            <>
              <div id="testId" />
              <button onClick={handleOpen}>{openText}</button>
            </>
          );
        };

        const { getByText } = render(<TestComponent />);
        fireEvent.click(getByText(openText));
        await mockTimeout(() => expect(document.querySelector('#testId').querySelector('.t-message')).not.toBeNull());
      });

      it('attach[function]', async () => {
        const openText = 'open';
        const option: MessageInfoOptions = {
          content: defaultMessage,
          attach: () => document.querySelector('#testId'),
        };
        const TestComponent = () => {
          const handleOpen = () => MessagePlugin.info(option);

          return (
            <>
              <div id="testId" />
              <button onClick={handleOpen}>{openText}</button>
            </>
          );
        };

        const { getByText } = render(<TestComponent />);
        fireEvent.click(getByText(openText));
        await mockTimeout(() => expect(document.querySelector('#testId').querySelector('.t-message')).not.toBeNull());
      });
    });
  });
});
