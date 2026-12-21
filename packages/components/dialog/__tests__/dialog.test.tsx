import React, { useState } from 'react';
import { fireEvent, mockTimeout, render, vi } from '@tdesign/internal-tests';
import userEvent from '@testing-library/user-event';

import { ConfigContext } from '../../config-provider';
import { defaultGlobalConfig } from '../../config-provider/ConfigContext';
import Dialog from '../index';
import { DialogPlugin } from '../plugin';

function DialogDemo(props) {
  const [visible, setVisible] = useState(false);

  const handleClick = () => {
    setVisible(true);
  };

  const handleClose = () => {
    setVisible(false);
  };

  const onConfirm = () => {
    setVisible(false);
  };

  return (
    <>
      <div onClick={handleClick}>Open Dialog Modal</div>
      <div onClick={handleClose}>Close Dialog Modal</div>
      <Dialog
        header="Basic Modal"
        visible={visible}
        confirmOnEnter
        destroyOnClose
        onClose={handleClose}
        onConfirm={onConfirm}
        {...props}
      >
        <p>This is a dialog</p>
      </Dialog>
    </>
  );
}

describe('Dialog', () => {
  const user = userEvent.setup();

  describe('props', () => {
    test('header[false]', async () => {
      const { container } = render(
        <Dialog header={false} visible>
          <p>This is a dialog</p>
        </Dialog>,
      );

      expect(container.querySelector('.t-dialog__header')).toBeNull();
    });

    test('lazy[boolean]', () => {
      const { unmount } = render(
        <Dialog visible={false}>
          <p>This is a dialog</p>
        </Dialog>,
      );

      expect(document.querySelector('.t-dialog')).not.toBeInTheDocument();
      unmount();

      render(
        <Dialog visible={false} lazy={false}>
          <p>This is a dialog</p>
        </Dialog>,
      );

      expect(document.querySelector('.t-dialog')).toBeInTheDocument();
      expect(document.querySelector('.t-dialog__ctx')).toHaveStyle({
        display: 'none',
      });
    });

    test('mode[normal]', () => {
      const { container, rerender } = render(<Dialog mode="normal" visible={false} body="This is a dialog" />);
      expect(container.querySelector('.t-dialog__normal')).not.toBeInTheDocument();

      rerender(<Dialog mode="normal" visible body="This is a dialog" />);

      const dialog = container.querySelector<HTMLElement>('.t-dialog__normal');
      expect(dialog).toBeInTheDocument();
      expect(dialog).not.toHaveClass('t-dialog__ctx--fixed');
      expect(dialog?.querySelector('.t-dialog__mask')).not.toBeInTheDocument();
      expect(dialog?.querySelector('.t-dialog__position')).not.toBeInTheDocument();
      expect(document.querySelector('.t-portal-wrapper .t-dialog__normal')).not.toBeInTheDocument();
    });

    describe('display styles', () => {
      test('style[flex/grid]', () => {
        const { rerender } = render(<Dialog visible style={{ display: 'flex' }} body="Layout" />);

        expect(document.querySelector('.t-dialog')).toHaveStyle({
          display: 'flex',
        });
        expect(document.querySelector('.t-dialog')).toBeVisible();

        rerender(<Dialog visible style={{ display: 'grid' }} body="Layout" />);
        expect(document.querySelector('.t-dialog')).toHaveStyle({
          display: 'grid',
        });
      });

      test('dialogStyle[flex/grid]', () => {
        const { rerender } = render(<Dialog visible dialogStyle={{ display: 'flex' }} body="Layout" />);

        expect(document.querySelector('.t-dialog')).toHaveStyle({
          display: 'flex',
        });
        expect(document.querySelector('.t-dialog')).toBeVisible();

        rerender(<Dialog visible dialogStyle={{ display: 'grid' }} body="Layout" />);
        expect(document.querySelector('.t-dialog')).toHaveStyle({
          display: 'grid',
        });
      });

      test('style and dialogStyle preserve display precedence', () => {
        const { rerender } = render(
          <Dialog visible style={{ display: 'flex' }} dialogStyle={{ display: 'grid' }} body="Layout" />,
        );

        expect(document.querySelector('.t-dialog')).toHaveStyle({
          display: 'grid',
        });

        rerender(<Dialog visible style={{ display: 'flex' }} dialogStyle={{}} body="Layout" />);
        expect(document.querySelector('.t-dialog')).toHaveStyle({
          display: 'flex',
        });

        rerender(<Dialog visible style={{ display: 'flex' }} dialogStyle={{ display: undefined }} body="Layout" />);
        expect(document.querySelector<HTMLElement>('.t-dialog').style.display).toBe('');
        expect(document.querySelector('.t-dialog')).toBeVisible();
      });

      test('display defaults preserve visibility', async () => {
        const { rerender } = render(<Dialog visible lazy={false} body="Layout" />);

        expect(document.querySelector('.t-dialog')).toBeVisible();

        rerender(<Dialog visible={false} lazy={false} body="Layout" />);
        await mockTimeout(() => expect(document.querySelector('.t-dialog')).not.toBeVisible(), 400);

        rerender(<Dialog visible lazy={false} body="Layout" />);
        expect(document.querySelector('.t-dialog')).toBeVisible();
      });
    });

    describe('focusable', () => {
      (['confirm-button', 'cancel-button'] as const).forEach((defaultFocus) => {
        test(`defaultFocus[${defaultFocus}]`, () => {
          render(<Dialog visible focusable={{ defaultFocus, focusTriggerAfterClose: false }} />);

          const className = defaultFocus === 'confirm-button' ? 't-dialog__confirm' : 't-dialog__cancel';
          expect(document.activeElement).toHaveClass(className);
        });
      });

      test('defaultFocus[function]', () => {
        render(
          <Dialog
            visible
            focusable={{
              defaultFocus: () => document.querySelector('#custom-dialog-focus'),
              focusTriggerAfterClose: false,
            }}
          >
            <input id="custom-dialog-focus" />
          </Dialog>,
        );

        expect(document.activeElement).toHaveAttribute('id', 'custom-dialog-focus');
      });

      test('defaultFocus[null]', () => {
        const opener = document.createElement('button');
        document.body.appendChild(opener);
        opener.focus();

        render(<Dialog visible focusable={{ defaultFocus: null, focusTriggerAfterClose: false }} />);

        expect(document.activeElement).toBe(opener);
        opener.remove();
      });

      test('focusTrap', async () => {
        render(
          <>
            <button data-testid="outside-focus">Outside</button>
            <Dialog
              visible
              focusable={{
                defaultFocus: 'confirm-button',
                focusTrap: true,
                focusTriggerAfterClose: false,
              }}
            >
              <button data-testid="body-focus">Body action</button>
            </Dialog>
          </>,
        );

        expect(document.activeElement).toHaveClass('t-dialog__confirm');
        await user.tab();
        expect(document.activeElement).toHaveAttribute('data-testid', 'body-focus');

        document.querySelector<HTMLElement>('[data-testid="outside-focus"]').focus();
        expect(document.activeElement).not.toHaveAttribute('data-testid', 'outside-focus');
        expect(document.querySelector('.t-dialog')).toContainElement(document.activeElement as HTMLElement);
      });

      test('focusTriggerAfterClose', async () => {
        function FocusRestoreDemo() {
          const [visible, setVisible] = useState(false);
          return (
            <>
              <button onClick={() => setVisible(true)}>Open focus dialog</button>
              <Dialog
                visible={visible}
                focusable={{
                  defaultFocus: 'confirm-button',
                  focusTriggerAfterClose: true,
                }}
                onClose={() => setVisible(false)}
              />
            </>
          );
        }

        const { getByText } = render(<FocusRestoreDemo />);
        const opener = getByText('Open focus dialog');
        await user.click(opener);
        expect(document.activeElement).toHaveClass('t-dialog__confirm');

        fireEvent.click(document.querySelector('.t-dialog__close'));
        await mockTimeout(() => expect(document.activeElement).toBe(opener), 400);
      });
    });
  });

  describe('events', () => {
    test('onEscKeydown', async () => {
      const onEscKeydown = vi.fn();
      const { getByText } = render(<DialogDemo mode="modal" draggable={false} onEscKeydown={onEscKeydown} />);

      await fireEvent.click(getByText('Open Dialog Modal'));
      await user.keyboard('{Escape}');
      expect(onEscKeydown).toHaveBeenCalled();
    });

    describe('onConfirm', () => {
      test('triggers on Enter', async () => {
        const onConfirm = vi.fn();
        const { getByText } = render(<DialogDemo mode="modal" draggable={false} onConfirm={onConfirm} />);

        fireEvent.click(getByText('Open Dialog Modal'));
        await user.keyboard('{Enter}');
        expect(onConfirm).toHaveBeenCalled();
      });

      test('confirmOnEnter should ignore textarea, contentEditable, IME and confirmLoading', () => {
        const onConfirm = vi.fn();
        const { getByPlaceholderText, rerender } = render(
          <Dialog header="Confirm" visible confirmOnEnter onConfirm={onConfirm}>
            <textarea placeholder="multiline" />
            <div contentEditable="true" />
            <input placeholder="single" />
          </Dialog>,
        );

        fireEvent.keyDown(getByPlaceholderText('multiline'), { key: 'Enter' });
        fireEvent.keyDown(document.querySelector('[contenteditable="true"]'), {
          key: 'Enter',
        });
        fireEvent.keyDown(getByPlaceholderText('single'), {
          key: 'Enter',
          isComposing: true,
        });
        fireEvent.keyDown(getByPlaceholderText('single'), {
          key: 'Enter',
          keyCode: 229,
        });
        expect(onConfirm).not.toHaveBeenCalled();

        rerender(
          <Dialog header="Confirm" visible confirmOnEnter confirmLoading onConfirm={onConfirm}>
            <input placeholder="single" />
          </Dialog>,
        );
        fireEvent.keyDown(getByPlaceholderText('single'), { key: 'Enter' });
        expect(onConfirm).not.toHaveBeenCalled();

        rerender(
          <Dialog header="Confirm" visible confirmOnEnter onConfirm={onConfirm}>
            <input placeholder="single" />
          </Dialog>,
        );
        fireEvent.keyDown(getByPlaceholderText('single'), { key: 'Enter' });
        expect(onConfirm).toHaveBeenCalledTimes(1);
      });
    });
  });

  describe('scenarios', () => {
    describe('display through visibility transitions', () => {
      test('style and dialogStyle retain their layout after close and reopen', async () => {
        const styles = {
          style: { display: 'flex' },
          dialogStyle: { display: 'grid' },
        } as const;
        const { rerender } = render(<Dialog visible={false} lazy={false} {...styles} body="Layout" />);
        const dialog = document.querySelector('.t-dialog');

        expect(dialog).not.toBeVisible();

        rerender(<Dialog visible lazy={false} {...styles} body="Layout" />);
        expect(dialog).toHaveStyle({ display: 'grid' });
        expect(dialog).toBeVisible();

        rerender(<Dialog visible={false} lazy={false} {...styles} body="Layout" />);
        await mockTimeout(() => expect(dialog).not.toBeVisible(), 400);

        rerender(<Dialog visible lazy={false} {...styles} body="Layout" />);
        expect(document.querySelector('.t-dialog')).toBe(dialog);
        expect(dialog).toHaveStyle({ display: 'grid' });
        expect(dialog).toBeVisible();
      });

      test('dialogClassName keeps CSS display after close and reopen', async () => {
        const stylesheet = document.createElement('style');
        stylesheet.textContent = '.custom-dialog-layout { display: flex; }';
        document.head.appendChild(stylesheet);

        try {
          const { rerender } = render(
            <Dialog visible lazy={false} dialogClassName="custom-dialog-layout" body="Layout" />,
          );
          const dialog = document.querySelector('.t-dialog');

          expect(dialog).toHaveStyle({ display: 'flex' });
          expect(dialog).toBeVisible();

          rerender(<Dialog visible={false} lazy={false} dialogClassName="custom-dialog-layout" body="Layout" />);
          await mockTimeout(() => expect(dialog).not.toBeVisible(), 400);

          rerender(<Dialog visible lazy={false} dialogClassName="custom-dialog-layout" body="Layout" />);
          expect(dialog).toHaveStyle({ display: 'flex' });
          expect(dialog).toBeVisible();
        } finally {
          stylesheet.remove();
        }
      });
    });

    describe('ConfigContext', () => {
      test('placement and zIndex', () => {
        const globalConfig = {
          ...defaultGlobalConfig,
          dialog: {
            ...(defaultGlobalConfig.dialog || {}),
            placement: 'center' as const,
            zIndex: 4321,
          },
        };
        const { rerender } = render(
          <ConfigContext.Provider value={{ globalConfig }}>
            <Dialog header="Global Config" body="This is a dialog" visible />
          </ConfigContext.Provider>,
        );

        expect(document.querySelector('.t-dialog--center')).toBeInTheDocument();
        expect(document.querySelector('.t-dialog--top')).not.toBeInTheDocument();
        expect(document.querySelector('.t-dialog__ctx')).toHaveStyle({
          zIndex: '4321',
        });

        rerender(
          <ConfigContext.Provider value={{ globalConfig }}>
            <Dialog header="Global Config" body="This is a dialog" visible placement="top" zIndex={1234} />
          </ConfigContext.Provider>,
        );

        expect(document.querySelector('.t-dialog--top')).toBeInTheDocument();
        expect(document.querySelector('.t-dialog--center')).not.toBeInTheDocument();
        expect(document.querySelector('.t-dialog__ctx')).toHaveStyle({
          zIndex: '1234',
        });
      });

      test('confirmBtnTheme', () => {
        const { unmount } = render(<Dialog header="Danger" theme="danger" visible />);
        expect(document.querySelector('.t-dialog__confirm')).toHaveClass('t-button--theme-primary');
        unmount();

        const { unmount: unmountMapped } = render(
          <ConfigContext.Provider
            value={{
              globalConfig: {
                ...defaultGlobalConfig,
                dialog: {
                  ...defaultGlobalConfig.dialog,
                  confirmBtnTheme: {
                    ...defaultGlobalConfig.dialog?.confirmBtnTheme,
                    danger: 'danger',
                  },
                },
              },
            }}
          >
            <Dialog header="Danger" theme="danger" visible />
          </ConfigContext.Provider>,
        );
        expect(document.querySelector('.t-dialog__confirm')).toHaveClass('t-button--theme-danger');
        unmountMapped();

        render(
          <ConfigContext.Provider
            value={{
              globalConfig: {
                ...defaultGlobalConfig,
                dialog: {
                  ...defaultGlobalConfig.dialog,
                  confirmBtnTheme: {
                    ...defaultGlobalConfig.dialog?.confirmBtnTheme,
                    danger: 'danger',
                  },
                },
              },
            }}
          >
            <Dialog header="Danger" theme="danger" visible confirmBtn={{ theme: 'warning', content: '继续' }} />
          </ConfigContext.Provider>,
        );
        expect(document.querySelector('.t-dialog__confirm')).toHaveClass('t-button--theme-warning');
      });

      test('confirmOnEnter', () => {
        const onConfirm = vi.fn();
        const globalConfig = {
          ...defaultGlobalConfig,
          dialog: {
            ...defaultGlobalConfig.dialog,
            confirmOnEnter: true,
          },
        };
        const { rerender } = render(
          <ConfigContext.Provider value={{ globalConfig }}>
            <Dialog header="Global Config" visible onConfirm={onConfirm} />
          </ConfigContext.Provider>,
        );

        fireEvent.keyDown(document.querySelector('.t-dialog__ctx'), {
          key: 'Enter',
        });
        expect(onConfirm).toHaveBeenCalledTimes(1);

        rerender(
          <ConfigContext.Provider value={{ globalConfig }}>
            <Dialog header="Global Config" visible confirmOnEnter={false} onConfirm={onConfirm} />
          </ConfigContext.Provider>,
        );
        fireEvent.keyDown(document.querySelector('.t-dialog__ctx'), {
          key: 'Enter',
        });
        expect(onConfirm).toHaveBeenCalledTimes(1);
      });

      test('focusable', () => {
        const globalConfig = {
          ...defaultGlobalConfig,
          dialog: {
            ...defaultGlobalConfig.dialog,
            focusable: {
              defaultFocus: 'confirm-button' as const,
              focusTrap: true,
            },
          },
        };
        const { unmount } = render(
          <ConfigContext.Provider value={{ globalConfig }}>
            <Dialog header="Global Config" visible />
          </ConfigContext.Provider>,
        );
        expect(document.activeElement).toHaveClass('t-dialog__confirm');
        unmount();

        render(
          <ConfigContext.Provider value={{ globalConfig }}>
            <Dialog
              header="Global Config"
              visible
              focusable={{
                defaultFocus: 'cancel-button',
                focusTriggerAfterClose: false,
              }}
            />
          </ConfigContext.Provider>,
        );
        expect(document.activeElement).toHaveClass('t-dialog__cancel');

        const outside = document.createElement('button');
        document.body.appendChild(outside);
        outside.focus();
        expect(document.activeElement).not.toBe(outside);
        expect(document.querySelector('.t-dialog')).toContainElement(document.activeElement as HTMLElement);
        outside.remove();
      });
    });

    test('visible opens the modal through controlled state', () => {
      const { getByText } = render(<DialogDemo mode="modal" draggable={false} />);
      expect(document.querySelector('.t-dialog__modal')).not.toBeInTheDocument();
      fireEvent.click(getByText('Open Dialog Modal'));
      expect(document.querySelector('.t-dialog__modal')).toBeInTheDocument();
    });

    test('keyboard open uses the trigger center as the dialog transform origin', async () => {
      function KeyboardOpenDemo() {
        const [visible, setVisible] = useState(false);
        return (
          <>
            <button onClick={() => setVisible(true)}>Open by keyboard</button>
            <Dialog visible={visible} onClose={() => setVisible(false)} />
          </>
        );
      }

      const { getByText } = render(<KeyboardOpenDemo />);
      const trigger = getByText('Open by keyboard');
      vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue({
        x: 100,
        y: 200,
        left: 100,
        top: 200,
        right: 180,
        bottom: 240,
        width: 80,
        height: 40,
        toJSON: () => ({}),
      });
      trigger.focus();
      await user.keyboard('{Enter}');

      expect(document.querySelector('.t-dialog')).toHaveStyle({
        transformOrigin: '140px 220px',
      });
    });

    test('close button hides the visible modal', async () => {
      const { getByText } = render(<DialogDemo mode="modal" draggable={false} />);
      fireEvent.click(getByText('Open Dialog Modal'));
      expect(document.querySelector('.t-dialog__modal')).toBeInTheDocument();
      fireEvent.click(document.querySelector('.t-dialog__close'));
      await mockTimeout(() => expect(document.querySelector('.t-dialog__modal')).not.toBeInTheDocument(), 400);
    });

    test('onConfirm uses the latest closure', async () => {
      function ClosureDemo() {
        const [visible, setVisible] = useState(true);
        const [count, setCount] = useState(0);
        const [captured, setCaptured] = useState<number | null>(null);

        // 每次渲染都是一个新的函数引用，但源码字符串完全一致
        const onConfirm = () => {
          setCaptured(count);
          setVisible(false);
        };

        return (
          <>
            <div onClick={() => setCount((c) => c + 1)}>Increment</div>
            <div data-testid="captured">{captured}</div>
            <Dialog header="Basic Modal" visible={visible} onClose={() => setVisible(false)} onConfirm={onConfirm}>
              <p>This is a dialog</p>
            </Dialog>
          </>
        );
      }

      const { getByText, getByTestId } = render(<ClosureDemo />);
      expect(document.querySelector('.t-dialog__modal')).toBeInTheDocument();

      // 弹窗保持打开，多次改变闭包捕获的数据
      fireEvent.click(getByText('Increment'));
      fireEvent.click(getByText('Increment'));
      fireEvent.click(getByText('Increment'));

      fireEvent.click(document.querySelector('.t-dialog__confirm'));

      expect(getByTestId('captured').textContent).toBe('3');
    });

    test('draggable updates the modeless dialog position', () => {
      const { getByText } = render(<DialogDemo mode="modeless" draggable={true} />);
      fireEvent.click(getByText('Open Dialog Modal'));
      expect(document.querySelector('.t-dialog__modeless')).toBeInTheDocument();
      fireEvent.mouseDown(document.querySelector('.t-dialog'));
      fireEvent.mouseMove(document.querySelector('.t-dialog'));
      expect(document.querySelector('.t-dialog')).toHaveStyle({
        cursor: 'move',
        position: 'absolute',
      });
      fireEvent.mouseUp(document.querySelector('.t-dialog'));
      userEvent.keyboard('{esc}');
      expect(document.querySelector('.t-dialog')).toHaveStyle({
        left: '0px',
        top: '0px',
      });
    });
  });

  describe('instanceFunctions', () => {
    test('DialogPlugin.focusable', async () => {
      const trigger = document.createElement('button');
      document.body.appendChild(trigger);
      trigger.focus();

      const pluginDialog = DialogPlugin.confirm({
        header: 'Focusable Plugin Dialog',
        focusable: {
          defaultFocus: 'confirm-button',
          focusTrap: true,
          focusTriggerAfterClose: true,
        },
      });

      await mockTimeout(() => expect(document.activeElement).toHaveClass('t-dialog__confirm'), 100);
      pluginDialog.hide();
      await mockTimeout(() => expect(document.activeElement).toBe(trigger), 500);
      trigger.remove();
    });

    test('DialogPlugin', async () => {
      const showDialog = () => {
        const myDialog = DialogPlugin({
          header: 'Dialog-Plugin',
          body: '函数调用Dialog方式一',
          onConfirm: () => {
            myDialog.hide();
          },
          onClose: () => {
            myDialog.hide();
          },
        });
      };
      const onConfirm = () => {
        const confirmDia = DialogPlugin.confirm({
          header: 'Dialog-Confirm-Plugin',
          body: '函数调用Dialog方式二',
          confirmBtn: 'ok',
          cancelBtn: 'cancel',
          onConfirm: () => {
            confirmDia.hide();
          },
          onClose: () => {
            confirmDia.hide();
          },
        });
      };
      const onAlert = () => {
        const alertDia = DialogPlugin.alert({
          header: 'Dialog-Alert-Plugin',
          body: '函数调用Dialog方式三',
          confirmBtn: {
            content: 'Got it!',
            variant: 'base',
            theme: 'danger',
          },
          onConfirm: () => {
            alertDia.hide();
          },
          onClose: () => {
            alertDia.hide();
          },
        });
      };
      const handleDialogNode = () => {
        const dialogNode = DialogPlugin({
          header: 'Dialog-Plugin',
          body: 'HandleDialogNode',
        });
        dialogNode.update({
          header: 'Updated-Dialog-Plugin',
          cancelBtn: null,
          confirmBtn: {
            content: 'GET IT!',
            variant: 'base',
            theme: 'danger',
            id: 'test',
          },
          onConfirm: () => {
            dialogNode.hide();
            dialogNode.destroy();
          },
          onClose: () => {
            dialogNode.hide();
          },
        });
      };

      const { getByText } = render(
        <>
          <div onClick={showDialog}>Show Dialog</div>
          <div onClick={onConfirm}>Confirm Dialog</div>
          <div onClick={onAlert}>Alert Dialog</div>
          <div onClick={handleDialogNode}>Handle Dialog</div>
        </>,
      );
      fireEvent.click(getByText('Show Dialog'));
      expect(document.querySelector('.t-dialog__modal')).toBeInTheDocument();
      await user.keyboard('{Escape}');
      await mockTimeout(() => expect(document.querySelector('.t-dialog__modal')).not.toBeInTheDocument(), 400);
      fireEvent.click(getByText('Confirm Dialog'));
      expect(document.querySelector('.t-dialog__modal')).toBeInTheDocument();
      await user.keyboard('{Escape}');
      await mockTimeout(() => expect(document.querySelector('.t-dialog__modal')).not.toBeInTheDocument(), 400);
      fireEvent.click(getByText('Alert Dialog'));
      expect(document.querySelector('.t-dialog__modal')).toBeInTheDocument();
      await user.keyboard('{Escape}');
      await mockTimeout(() => expect(document.querySelector('.t-dialog__modal')).not.toBeInTheDocument(), 400);
      fireEvent.click(getByText('Handle Dialog'));
      expect(document.querySelector('.t-dialog__modal')).toBeInTheDocument();
      await mockTimeout(() => true, 100);
      fireEvent.click(document.querySelector('#test'));
      await mockTimeout(() => expect(document.querySelector('.t-dialog__modal')).not.toBeInTheDocument(), 400);
    });
  });
});
