import React from 'react';
import { act, fireEvent, render, vi, waitFor } from '@tdesign/internal-tests';

import { ConfigContext } from '../../config-provider';
import { defaultGlobalConfig } from '../../config-provider/ConfigContext';
import Popconfirm from '../Popconfirm';

describe('Popconfirm', () => {
  const testId = 'popup-test-id';
  const triggerElement = '触发元素';
  const text = '弹出层描述';

  describe('props', () => {
    it('confirmBtn[null] and cancelBtn[ButtonProps]', async () => {
      const onCancelMock = vi.fn();
      const onConfirmMock = vi.fn();
      const { getByText, queryByTestId, queryByText, queryAllByRole } = render(
        <Popconfirm
          placement="top"
          content={<div data-testid={testId}>{text}</div>}
          onCancel={onCancelMock}
          onConfirm={onConfirmMock}
          destroyOnClose={false}
          // 传入 null
          confirmBtn={null}
          // 传入 object
          cancelBtn={{
            onClick: onCancelMock,
            content: '取消操作',
            theme: 'danger',
          }}
        >
          {triggerElement}
        </Popconfirm>,
      );

      // 鼠标点击前，没有元素存在
      const element1 = await waitFor(() => queryByTestId(testId));
      expect(element1).toBeNull();

      // 模拟鼠标点击
      act(() => {
        fireEvent.click(getByText(triggerElement));
      });

      // 鼠标进入后，有元素，而且内容为 popupText， 且 confirmBtn={null} 只有一个按钮
      const element2 = await waitFor(() => queryByTestId(testId));
      expect(element2).not.toBeNull();

      // 测试只有一个按钮
      const buttons = await waitFor(() => queryAllByRole('button'));
      expect(buttons).toHaveLength(1);

      const cancelBtn = await waitFor(() => queryByText('取消操作'));
      // 查询 content 验证透传成功
      expect(cancelBtn).not.toBeNull();

      // 测试点击事件透传成功
      act(() => {
        fireEvent.click(cancelBtn);
      });
      expect(onCancelMock).toHaveBeenCalledTimes(1);
    });

    it('confirmBtn[ButtonProps]', async () => {
      const onConfirmMock = vi.fn();
      const { getByText, queryByText } = render(
        <Popconfirm
          placement="top"
          content={<div data-testid={testId}>{text}</div>}
          onConfirm={onConfirmMock}
          confirmBtn={{ children: '确认操作', theme: 'success' }}
        >
          {triggerElement}
        </Popconfirm>,
      );
      act(() => {
        fireEvent.click(getByText(triggerElement));
      });
      const confirmBtn = await waitFor(() => queryByText('确认操作'));
      expect(confirmBtn).not.toBeNull();
      expect((confirmBtn as HTMLElement).parentElement).toHaveClass('t-button--theme-success');
      act(() => {
        fireEvent.click(confirmBtn);
      });
      expect(onConfirmMock).toHaveBeenCalledTimes(1);
    });

    it('confirmBtn[TNode]', async () => {
      const onTNodeClick = vi.fn();
      const { getByText, queryByText } = render(
        <Popconfirm
          placement="top"
          content={<div data-testid={testId}>{text}</div>}
          confirmBtn={
            <span className="custom-confirm" onClick={onTNodeClick}>
              自定义确认
            </span>
          }
        >
          {triggerElement}
        </Popconfirm>,
      );
      act(() => {
        fireEvent.click(getByText(triggerElement));
      });
      const confirmNode = await waitFor(() => queryByText('自定义确认'));
      expect(confirmNode).toHaveClass('custom-confirm');
      act(() => {
        fireEvent.click(confirmNode);
      });
      expect(onTNodeClick).toHaveBeenCalledTimes(1);
    });

    it('cancelBtn[TNode]', async () => {
      const onTNodeClick = vi.fn();
      const { getByText, queryByText } = render(
        <Popconfirm
          placement="top"
          content={<div data-testid={testId}>{text}</div>}
          cancelBtn={
            <span className="custom-cancel" onClick={onTNodeClick}>
              自定义取消
            </span>
          }
        >
          {triggerElement}
        </Popconfirm>,
      );
      act(() => {
        fireEvent.click(getByText(triggerElement));
      });
      const cancelNode = await waitFor(() => queryByText('自定义取消'));
      expect(cancelNode).toHaveClass('custom-cancel');
      act(() => {
        fireEvent.click(cancelNode);
      });
      expect(onTNodeClick).toHaveBeenCalledTimes(1);
    });

    it('theme[warning] and content[TNode]', () => {
      render(
        <Popconfirm placement="top" content={<div data-testid={testId}>{text}</div>} theme="warning">
          {triggerElement}
        </Popconfirm>,
      );
    });
  });

  describe('events', () => {
    it('onConfirm and onCancel', async () => {
      const onCancelMock = vi.fn();
      const onConfirmMock = vi.fn();
      const { getByText, queryByTestId, queryByText } = render(
        <Popconfirm
          placement="top"
          content={<div data-testid={testId}>{text}</div>}
          onCancel={onCancelMock}
          onConfirm={onConfirmMock}
          destroyOnClose={false}
          confirmBtn="确认提交"
          cancelBtn="取消操作"
        >
          {triggerElement}
        </Popconfirm>,
      );

      // 鼠标点击前，没有元素存在
      const element1 = await waitFor(() => queryByTestId(testId));
      expect(element1).toBeNull();

      // 模拟鼠标点击
      act(() => {
        fireEvent.click(getByText(triggerElement));
      });

      // 鼠标进入后，有元素，而且内容为 popupText + 两个按钮
      const element2 = await waitFor(() => queryByTestId(testId));
      expect(element2).not.toBeNull();
      const cancelBtn = await waitFor(() => queryByText('取消操作'));
      expect(cancelBtn).not.toBeNull();
      const confirmBtn = await waitFor(() => queryByText('确认提交'));
      expect(confirmBtn).not.toBeNull();
      act(() => {
        fireEvent.click(cancelBtn);
      });

      expect(onCancelMock).toHaveBeenCalledTimes(1);

      act(() => {
        fireEvent.click(confirmBtn);
      });

      expect(onConfirmMock).toHaveBeenCalledTimes(1);
    });
  });

  describe('scenarios', () => {
    it('confirmBtnTheme maps popconfirm theme to the confirm button', () => {
      const { unmount } = render(
        <Popconfirm visible theme="danger" content="锁定分支">
          <span>trigger</span>
        </Popconfirm>,
      );
      expect(document.querySelector('.t-popconfirm__confirm .t-button')).toHaveClass('t-button--theme-primary');
      unmount();

      render(
        <ConfigContext.Provider
          value={{
            globalConfig: {
              ...defaultGlobalConfig,
              popconfirm: {
                ...defaultGlobalConfig.popconfirm,
                confirmBtnTheme: {
                  ...defaultGlobalConfig.popconfirm?.confirmBtnTheme,
                  danger: 'danger',
                },
              },
            },
          }}
        >
          <Popconfirm visible theme="danger" content="锁定分支">
            <span>trigger</span>
          </Popconfirm>
        </ConfigContext.Provider>,
      );
      expect(document.querySelector('.t-popconfirm__confirm .t-button')).toHaveClass('t-button--theme-danger');
    });
  });
});
