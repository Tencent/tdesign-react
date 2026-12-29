// 使用项目已有的 DOM 事件与输入辅助方法，在同一渲染树中检查选择值、搜索词和浮层。
import React from 'react';
import {
  act,
  fireEvent,
  mockDelay,
  render,
  simulateInputChange,
  simulateInputEnter,
  vi,
  waitFor,
} from '@tdesign/internal-tests';

import { SelectInput } from '..';

// 只从组件入口操作，保留真实 Input、TagInput 和 Popup 之间的事件传递。
describe('SelectInput', () => {
  // 将跨多个属性的交互与主文件中的静态展示用例分开。
  describe('scenarios', () => {
    // 单选时选中项属于父组件，搜索词只负责筛选，两者应能分别恢复。
    describe('single selection', () => {
      // 输入新词并回车时需要同时提供原始选项和新词，关闭后重新显示原标签。
      test('keeps the selected option separate from the search text on Enter', async () => {
        // 用自定义字段和编号零，防止把选中项简单替换成输入字符串。
        const value = { id: 0, text: '北京' };
        const onEnter = vi.fn();
        const onInputChange = vi.fn();
        const props = { allowInput: true, keys: { value: 'id', label: 'text' }, value, onEnter, onInputChange };
        const { getByRole, rerender } = render(<SelectInput {...props} popupVisible={false} />);
        const input = getByRole('textbox');
        expect(input).toHaveValue('北京');

        // 展开时让出输入位置，用占位文字提示用户原有选择。
        rerender(<SelectInput {...props} popupVisible />);
        expect(input).toHaveValue('');
        expect(input).toHaveAttribute('placeholder', '北京');
        simulateInputChange(input, '上海');
        simulateInputEnter(input);
        expect(onInputChange).toHaveBeenCalledWith('上海', expect.objectContaining({ trigger: 'input' }));
        expect(onEnter).toHaveBeenCalledWith(value, expect.objectContaining({ inputValue: '上海' }));

        // 搜索没有更改父组件提供的选中项，收起时仍应显示北京。
        rerender(<SelectInput {...props} popupVisible={false} />);
        await mockDelay(0);
        expect(input).toHaveValue('北京');
      });

      // 组字中的拼音不能被选中项遮住，也不能在候选字确认前触发搜索。
      test('hides valueDisplay during composition and restores it when the query is cleared', async () => {
        // 自定义节点与普通字符串使用不同的展示路径，保留可清空的真实输入框。
        const onInputChange = vi.fn();
        const { container, getByRole, queryByText } = render(
          <SelectInput
            allowInput
            clearable
            popupVisible
            valueDisplay={<span>已选城市</span>}
            onInputChange={onInputChange}
          />,
        );
        const input = getByRole('textbox');
        expect(queryByText('已选城市')).toBeInTheDocument();

        // 模拟中文输入法的组合开始、中间拼音和最终选词。
        fireEvent.compositionStart(input);
        simulateInputChange(input, 'bei');
        expect(queryByText('已选城市')).not.toBeInTheDocument();
        expect(onInputChange).not.toHaveBeenCalled();
        fireEvent.compositionEnd(input, { target: { value: '北' } });
        expect(input).toHaveValue('北');
        expect(onInputChange).toHaveBeenCalledWith('北', expect.objectContaining({ trigger: 'input' }));

        // 清除已确认的关键字后重新显示自定义节点，并保留清除来源。
        fireEvent.mouseEnter(container.querySelector('.t-input'));
        await mockDelay(0);
        fireEvent.click(container.querySelector('.t-input__suffix-clear'));
        expect(input).toHaveValue('');
        expect(onInputChange).toHaveBeenCalledWith('', expect.objectContaining({ trigger: 'clear' }));
        expect(queryByText('已选城市')).toBeInTheDocument();
      });

      // 外部固定关闭面板时，短暂失焦再聚焦应抵消前一次失焦通知。
      test('cancels a pending blur on refocus when popupVisible is controlled and false', () => {
        // 固定面板状态，排除点击面板本身引起的焦点变化。
        const onBlur = vi.fn();
        const onFocus = vi.fn();
        const { getByRole } = render(
          <SelectInput value="北京" allowInput popupVisible={false} onBlur={onBlur} onFocus={onFocus} />,
        );
        const input = getByRole('textbox');

        // 分开推进两轮延迟回调，避免在第一次通知到达时过早断言成功。
        vi.useFakeTimers();
        try {
          // 重新聚焦后先跑完已有定时器，此时不应向外报告失焦。
          fireEvent.focus(input);
          fireEvent.blur(input);
          fireEvent.focus(input);
          expect(onFocus).toHaveBeenLastCalledWith('北京', expect.objectContaining({ inputValue: '北京' }));

          // 清空本轮任务队列，确认先前的失焦回调已经取消。
          act(() => {
            vi.runOnlyPendingTimers();
          });
          expect(onBlur).not.toHaveBeenCalled();

          // 用户确实离开后才触发一次通知，且交还原始选择。
          fireEvent.blur(input);

          // 再推进一轮，核对最终通知的次数及选中的城市。
          act(() => {
            vi.runOnlyPendingTimers();
          });
          expect(onBlur).toHaveBeenCalledTimes(1);
          expect(onBlur).toHaveBeenCalledWith('北京', expect.any(Object));
        } finally {
          // 即使断言失败也恢复真实时钟，避免阻塞后续用例。
          vi.useRealTimers();
        }
      });
    });

    // 多选时需要分别核对选项对象、标签名称和用户输入的筛选词。
    describe('multiple selection', () => {
      // 移除标签时要调用用户配置的关闭事件，也要把剩余的标签交给父级，不能打开浮层。
      test('removes only the clicked tag without opening the panel when tagProps.onClose is provided', async () => {
        // 两个可区分的对象选项用于检查删除下标和自定义的标签字段。
        const onTagChange = vi.fn();
        const onClose = vi.fn();
        const onPopupVisibleChange = vi.fn();
        const { container, queryByText } = render(
          <SelectInput
            multiple
            keys={{ label: 'city' }}
            value={[{ city: '北京' }, { city: '上海' }]}
            panel={<div>候选项</div>}
            tagInputProps={{ tagProps: { onClose } }}
            onTagChange={onTagChange}
            onPopupVisibleChange={onPopupVisibleChange}
          />,
        );

        // 点第二个标签而非第一个，避免只检查数组长度掩盖删错项的问题。
        fireEvent.click(container.querySelectorAll('.t-tag__icon-close')[1]);
        await mockDelay(0);
        expect(onClose).toHaveBeenCalledTimes(1);
        expect(onTagChange).toHaveBeenCalledWith(
          ['北京'],
          expect.objectContaining({ trigger: 'tag-remove', index: 1, item: '上海' }),
        );
        expect(onPopupVisibleChange).not.toHaveBeenCalled();
        expect(queryByText('候选项')).not.toBeInTheDocument();
      });

      // 回车确认和点击清空的含义不同，前者保留关键字，后者同时清空标签和关键字。
      test('keeps the filter on Enter but clears it together with the tags on clear', async () => {
        // 使用非受控搜索词，确保检查到组件真正保存和清除的输入内容。
        const onClear = vi.fn();
        const onTagChange = vi.fn();
        const { getByRole, container } = render(
          <SelectInput
            multiple
            allowInput
            clearable
            popupVisible
            value={['北京']}
            onClear={onClear}
            onTagChange={onTagChange}
          />,
        );
        const input = getByRole('textbox');

        // 确认搜索词并验证该词仍在输入框内。
        simulateInputChange(input, '上海');
        simulateInputEnter(input);
        expect(input).toHaveValue('上海');

        // 清空图标需在鼠标进入后才出现，点击后检查两个独立的数据通道。
        fireEvent.mouseEnter(container.querySelector('.t-input'));
        await mockDelay(0);
        fireEvent.click(container.querySelector('.t-tag-input__suffix-clear'));
        expect(input).toHaveValue('');
        expect(onTagChange).toHaveBeenCalledWith([], expect.objectContaining({ trigger: 'clear' }));
        expect(onClear).toHaveBeenCalledTimes(1);
      });

      // 面板打开期间切换到禁用状态，应只结束一次交互，且保留原始选项和输入上下文。
      test('closes the panel with the selected tags and current filter when disabled', async () => {
        // 让组件自行管理打开状态，检验禁用后能够真正收起面板。
        const value = [{ label: '北京', value: 0 }];
        const onBlur = vi.fn();
        const onFocus = vi.fn();
        const onPopupVisibleChange = vi.fn();
        const props = {
          multiple: true,
          allowInput: true,
          value,
          onFocus,
          onBlur,
          onPopupVisibleChange,
          panel: '候选城市',
        };
        const { getByRole, rerender, findByText } = render(<SelectInput {...props} />);
        const input = getByRole('textbox');

        // 聚焦并展开后再输入，确保失焦时读取的是最新关键字。
        fireEvent.focus(input);
        fireEvent.click(input);
        await findByText('候选城市');
        expect(onFocus).toHaveBeenCalledWith(value, expect.objectContaining({ tagInputValue: ['北京'] }));
        simulateInputChange(input, '北');
        expect(input).toHaveValue('北');

        // 禁用后输入框不再展示筛选词，但失焦通知要能交还原始对象和搜索上下文。
        rerender(<SelectInput {...props} disabled />);
        await waitFor(() => expect(onPopupVisibleChange).toHaveBeenLastCalledWith(false, expect.any(Object)));
        expect(input).toBeDisabled();
        expect(input).toHaveValue('');
        expect(onBlur).toHaveBeenCalledTimes(1);
        expect(onBlur).toHaveBeenCalledWith(
          value,
          expect.objectContaining({ inputValue: '北', tagInputValue: ['北京'] }),
        );
      });
    });
  });
});
