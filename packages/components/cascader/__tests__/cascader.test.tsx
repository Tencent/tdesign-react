import React, { useState } from 'react';
import { fireEvent, mockDelay, mockTimeout, render, userEvent, vi } from '@tdesign/internal-tests';

import Tag from '../../tag';
import Cascader from '../index';

const options = [
  {
    children: [
      {
        label: '子选项一',
        value: '1.1',
      },
      {
        label: '子选项二',
        value: '1.2',
      },
    ],
    label: '选项一',
    value: '1',
  },
  {
    children: [
      {
        label: '子选项一',
        value: '2.1',
      },
      {
        label: '子选项二',
        value: '2.2',
      },
    ],
    label: '选项二',
    value: '2',
  },
];

const AVATAR = 'https://tdesign.gtimg.com/site/avatar.jpg';

const optionsData = [
  {
    label: '选项一',
    value: '1',
    children: [
      {
        label: '子选项一',
        value: '1.1',
        avatar: AVATAR,
      },
      {
        label: '子选项二',
        value: '1.2',
        avatar: AVATAR,
      },
      {
        label: '子选项三',
        value: '1.3',
        avatar: AVATAR,
      },
    ],
  },
  {
    label: '选项二',
    value: '2',
    children: [
      {
        label: '子选项一',
        value: '2.1',
        avatar: AVATAR,
      },
      {
        label: '子选项二',
        value: '2.2',
        avatar: AVATAR,
      },
    ],
  },
];

const popupSelector = '.t-popup';

// TODO
describe('Cascader', () => {
  describe('props', () => {
    test('value', async () => {
      const views = [0, 0n, 42n].map((value) =>
        render(<Cascader value={value} options={[{ value, label: 'target' }]} />),
      );
      await mockDelay(100);
      views.forEach(({ container, unmount }) => {
        expect(container.querySelector('input')).toHaveValue('target');
        unmount();
      });
    });

    test('valueType[full]', async () => {
      const nestedOptions = [
        {
          value: 1n,
          label: 'parent',
          children: [{ value: 0n, label: 'child' }],
        },
      ];
      const nested = render(<Cascader valueType="full" value={[1n, 0n]} options={nestedOptions} />);
      const options = [
        { value: 1n, label: 'bigint' },
        { value: 1, label: 'number' },
        { value: '1', label: 'string' },
      ];
      const views = (
        [
          [1n, 'bigint'],
          [1, 'number'],
          ['1', 'string'],
        ] as const
      ).map(([value, label]) => ({
        label,
        ...render(<Cascader valueType="full" value={[value]} options={options} />),
      }));
      await mockDelay(100);
      expect(nested.container.querySelector('input')).toHaveValue('parent / child');
      nested.unmount();
      views.forEach(({ container, unmount, label }) => {
        expect(container.querySelector('input')).toHaveValue(label);
        unmount();
      });
    });

    test('filterable', async () => {
      const placeholder = 'filter';
      const filterContent = '子选项一';
      const { getByPlaceholderText, getByText } = render(
        <Cascader placeholder={placeholder} options={options} filterable />,
      );
      // 搜索 子选项一 ，共有两个结果，成功匹配的内容应该高亮
      fireEvent.focus(getByPlaceholderText(placeholder));
      await userEvent.type(getByPlaceholderText(placeholder), filterContent);
      await mockTimeout(() =>
        expect(document.querySelector(popupSelector).querySelectorAll('.t-cascader__item-label--filter').length).toBe(
          2,
        ),
      );
      // 清空搜索项，无匹配任何高亮内容
      await userEvent.type(getByPlaceholderText(placeholder), '{backspace}{backspace}{backspace}{backspace}');
      await mockTimeout(() =>
        expect(document.querySelector(popupSelector).querySelectorAll('.t-cascader__item-label--filter').length).toBe(
          0,
        ),
      );
      // 匹配不到任何内容
      await userEvent.type(getByPlaceholderText(placeholder), 'null');
      await mockTimeout(() => expect(getByText('暂无数据')).toBeInTheDocument());
    });

    test('label[string]', async () => {
      const label = '单选:';
      const { getByText } = render(<Cascader label={label} value={'1.1'} options={optionsData} clearable />);
      expect(getByText(label)).toBeInTheDocument();
    });

    test('valueDisplay[TNode]', async () => {
      const SingleValueDisplay = ({ value, selectedOptions }: any) =>
        value && (
          <div className="valueDisplay">
            <img
              src={selectedOptions?.[0]?.avatar}
              style={{
                width: '16px',
                height: '16px',
                marginTop: '2px',
                verticalAlign: '-4px',
                marginRight: '4px',
              }}
            />
            <span>{selectedOptions?.[0]?.label}</span>
            <span>({value})</span>
          </div>
        );
      const { container } = render(
        <Cascader
          value={'2.2'}
          label="单选："
          options={optionsData}
          valueDisplay={<SingleValueDisplay />}
          clearable
        ></Cascader>,
      );
      expect(container.querySelector('.valueDisplay')).toBeInTheDocument();
    });

    test('panelTopContent[string]', async () => {
      const panelTopContent = 'panelTopContent';
      const { getByText } = render(
        <Cascader value={'1.1'} options={optionsData} panelTopContent={panelTopContent} clearable />,
      );

      await fireEvent.click(document.querySelector('input'));
      expect(getByText(panelTopContent)).toBeInTheDocument();
    });

    test('panelBottomContent[string]', async () => {
      const panelBottomContent = 'panelBottomContent';
      const { getByText } = render(
        <Cascader value={'1.1'} options={optionsData} panelBottomContent={panelBottomContent} clearable />,
      );

      await fireEvent.click(document.querySelector('input'));
      expect(getByText(panelBottomContent)).toBeInTheDocument();
    });
  });

  describe('events', () => {
    test('onChange returns a zero bigint', async () => {
      const onChange = vi.fn();
      const { container, getByText } = render(
        <Cascader options={[{ value: 0n, label: 'target' }]} onChange={onChange} />,
      );
      fireEvent.click(container.querySelector('.t-input'));
      await mockDelay(100);
      fireEvent.click(getByText('target'));
      expect(onChange.mock.calls[0][0]).toBe(0n);
    });

    test('onBlur', async () => {
      const onBlur = vi.fn();
      const { container } = render(<Cascader options={options} onBlur={onBlur} filterable />);
      // 模拟 blur 时触发 onBlur
      fireEvent.click(container.querySelector('.t-input'));
      await mockDelay(100);
      fireEvent.mouseDown(document);
      expect(onBlur).toHaveBeenCalled();
    });

    test('selectInputProps.onInputChange', async () => {
      const selectInputProps = {
        onInputChange: () => 1,
      };
      const enterText = 'test';
      const spy = vi.spyOn(selectInputProps, 'onInputChange');
      render(<Cascader options={options} selectInputProps={selectInputProps} filterable />);
      // 模拟用户键盘输入 "test" ，一共会触发四次 onInputChange
      await userEvent.type(document.querySelector('input'), enterText);
      await mockTimeout(() => expect(spy).toHaveBeenCalledTimes(enterText.length));
    });

    test('selectInputProps.onTagChange', async () => {
      const selectInputProps = {
        onTagChange: () => 1,
        allowInput: true,
      };
      const TextComponent = (props) => {
        const [value, setValue] = useState(['1.1', '1.2']);
        const onChange = (val) => {
          setValue(val);
        };

        return (
          <Cascader
            options={options}
            value={value}
            onChange={onChange}
            selectInputProps={props.selectInputProps}
            multiple
          />
        );
      };

      const spy = vi.spyOn(selectInputProps, 'onTagChange');
      const { container } = render(<TextComponent selectInputProps={selectInputProps} />);
      const wrapper = container.querySelector('.t-input__prefix');
      // 初始时有两个 tag
      expect(wrapper.querySelectorAll('.t-tag').length).toBe(2);
      fireEvent.click(container.querySelector('.t-icon-close'));
      expect(spy).toHaveBeenCalledTimes(1);
      fireEvent.click(container.querySelector('.t-icon-close'));
      // 删除两次后清空全部 tag，触发两次 onTagChange
      expect(wrapper.querySelectorAll('.t-tag').length).toBe(0);
      expect(spy).toHaveBeenCalledTimes(2);
      // trigger 为 'enter' 时不执行，调用次数依然为 2
      const input = container.querySelector('input');
      await userEvent.type(input, 'abc{enter}');
      expect(input).toHaveValue('abc');
      expect(spy).toHaveBeenCalledTimes(2);
    });

    test('selectInputProps.onClear', () => {
      const selectInputProps = {
        onClear: () => 1,
      };
      const TextComponent = (props) => {
        const [value, setValue] = useState(['1.1', '1.2']);
        const onChange = (val) => {
          setValue(val);
        };

        return (
          <Cascader
            options={options}
            value={value}
            onChange={onChange}
            selectInputProps={props.selectInputProps}
            multiple
            clearable
          />
        );
      };
      const spy = vi.spyOn(selectInputProps, 'onClear');
      const { container } = render(<TextComponent selectInputProps={selectInputProps} />);
      const wrapper = container.querySelector('.t-input__prefix');
      fireEvent.mouseOver(wrapper);
      fireEvent.click(container.querySelector('.t-input__suffix').querySelector('.t-icon'));
      expect(wrapper.querySelectorAll('.t-tag').length).toBe(0);
      expect(spy).toHaveBeenCalled();
    });

    test('selectInputProps.onPopupVisibleChange', async () => {
      const selectInputProps = {
        onPopupVisibleChange: () => 1,
      };
      const placeholderId = 'placeholder-id';
      const btnText = 'change';
      const TextComponent = (props) => {
        const [disabled, setDisabled] = useState(false);
        const onClick = () => {
          setDisabled(!disabled);
        };
        return (
          <>
            <button onClick={onClick}>{btnText}</button>
            <Cascader
              options={options}
              selectInputProps={props.selectInputProps}
              disabled={disabled}
              placeholder={placeholderId}
            />
          </>
        );
      };
      const spy = vi.spyOn(selectInputProps, 'onPopupVisibleChange');
      const { getByPlaceholderText, getByText } = render(<TextComponent selectInputProps={selectInputProps} />);
      // 展开收起一共触发 onPopupVisibleChange 2次
      fireEvent.click(getByPlaceholderText(placeholderId));
      expect(spy).toHaveBeenCalled();
      fireEvent.click(getByPlaceholderText(placeholderId));
      expect(spy).toHaveBeenCalledTimes(2);
      await mockTimeout(() =>
        expect(document.querySelector(popupSelector)).toHaveStyle({
          display: 'none',
        }),
      );

      // disabled 不会展开 popup，且不执行 onPopupVisibleChange
      fireEvent.click(getByText(btnText));
      fireEvent.click(getByPlaceholderText(placeholderId));
      expect(document.querySelector(popupSelector)).toHaveStyle({
        display: 'none',
      });
      expect(spy).toHaveBeenCalledTimes(2);
    });

    test('onChange and onRemove', async () => {
      const onChange = vi.fn();
      const onRemove = vi.fn();
      const { container } = render(
        <Cascader value={['1.1']} options={optionsData} multiple onChange={onChange} onRemove={onRemove} clearable />,
      );
      fireEvent.mouseEnter(container.querySelector('.t-input'));
      await mockDelay();
      // 点击清除按钮只触发一次onChange,不触发onRemove
      expect(container.querySelector('.t-tag-input__suffix-clear')).toBeTruthy();
      fireEvent.click(container.querySelector('.t-tag-input__suffix-clear'));
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onRemove).toHaveBeenCalledTimes(0);
      // 点击tag onRemove,触发一次onRemove,触发两次onChange
      fireEvent.click(container.querySelectorAll('.t-tag__icon-close')[0]);
      expect(onRemove).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledTimes(2);
    });

    test('closing a tag removes that tag when some values are not in the options', () => {
      const onChange = vi.fn();
      const onRemove = vi.fn();
      const { container } = render(
        <Cascader value={['x', '1.1', '2.2']} options={options} multiple onChange={onChange} onRemove={onRemove} />,
      );
      const closeIcons = container.querySelectorAll('.t-tag__icon-close');
      expect(closeIcons).toHaveLength(2);

      fireEvent.click(closeIcons[0]);
      expect(onChange).toHaveBeenLastCalledWith(['x', '2.2'], {
        source: 'uncheck',
        node: expect.objectContaining({ value: '1.1' }),
      });
      expect(onRemove).toHaveBeenLastCalledWith({
        value: ['x', '2.2'],
        node: expect.objectContaining({ value: '1.1' }),
      });

      fireEvent.click(closeIcons[1]);
      expect(onChange).toHaveBeenLastCalledWith(['x', '1.1'], {
        source: 'uncheck',
        node: expect.objectContaining({ value: '2.2' }),
      });
    });

    test('closing a tag with valueType[full] reports the removed node', () => {
      const onChange = vi.fn();
      const onRemove = vi.fn();
      const { container } = render(
        <Cascader
          value={[
            ['1', '1.1'],
            ['2', '2.2'],
          ]}
          options={options}
          multiple
          valueType="full"
          onChange={onChange}
          onRemove={onRemove}
        />,
      );
      fireEvent.click(container.querySelectorAll('.t-tag__icon-close')[1]);
      const node = expect.objectContaining({ value: '2.2' });
      expect(onChange).toHaveBeenLastCalledWith([['1', '1.1']], { source: 'uncheck', node });
      expect(onRemove).toHaveBeenLastCalledWith({ value: [['1', '1.1']], node });
    });

    test('valueDisplay can remove a value that is not in the options', () => {
      const onChange = vi.fn();
      const { getByText } = render(
        <Cascader
          value={['1.1', 'x']}
          options={options}
          multiple
          onChange={onChange}
          valueDisplay={({ value, onClose }) =>
            (value as unknown as string[]).map((item, index) => (
              <span key={item} onClick={() => onClose(index)}>
                {`remove ${item}`}
              </span>
            ))
          }
        />,
      );
      fireEvent.click(getByText('remove x'));
      expect(onChange).toHaveBeenLastCalledWith(['1.1'], { source: 'uncheck', node: undefined });
    });
  });

  describe('scenarios', () => {
    test('checkStrictly switches selection behavior dynamically', async () => {
      const btnText = 'change';
      const TestComponent = () => {
        const [strict, setStrict] = useState(false);
        return (
          <>
            <button onClick={() => setStrict(!strict)}>{btnText}</button>
            <Cascader options={options} checkStrictly={strict} />
          </>
        );
      };
      const { getByText } = render(<TestComponent />);
      // 默认值为 false
      fireEvent.click(document.querySelector('input'));
      fireEvent.click(getByText('选项一'));
      expect(getByText('子选项一')).toHaveTextContent('子选项一');
      fireEvent.click(getByText('子选项一'));
      expect(document.querySelector('.t-input__inner')).toHaveValue('选项一 / 子选项一');
      // 设置值为 true，可直接选择选项一
      await mockTimeout(() => fireEvent.click(getByText(btnText)));
      fireEvent.click(document.querySelector('input'));
      fireEvent.click(getByText('选项一'));
      expect(document.querySelector('.t-input__inner')).toHaveValue('选项一');
    });

    test('options and value support controlled numeric selection', async () => {
      const popupSelector = '.t-popup';
      const labelText = 'my value is 0 that typeof number';
      const TestComponent = () => {
        const [value, setValue] = useState('');
        const options = [
          {
            value: 0,
            label: labelText,
          },
        ];
        const onChange = (value) => {
          setValue(value);
        };

        return <Cascader options={options} value={value} onChange={onChange} checkStrictly />;
      };
      const { getByText } = render(<TestComponent />);
      fireEvent.click(document.querySelector('input'));
      expect(document.querySelector(popupSelector)).toHaveTextContent(labelText);
      await mockTimeout(() => fireEvent.click(getByText(labelText)));
      expect(document.querySelector('.t-input__inner')).toHaveValue(labelText);
    });

    test('valueDisplay and multiple preserve linked selection state', async () => {
      const MultipleValueDisplay = ({ value, selectedOptions, onClose }: any) =>
        value && value.length
          ? selectedOptions.map((option, index) => (
              <Tag key={option.value} closable onClose={() => onClose(index)}>
                <img
                  src={option.avatar}
                  style={{
                    width: '16px',
                    height: '16px',
                    marginTop: '2px',
                    verticalAlign: '-4px',
                    marginRight: '4px',
                  }}
                />
                <span>{option.label}</span>
                <span className="options-value">({option.value})</span>
              </Tag>
            ))
          : null;
      const { container } = render(
        <Cascader
          value={['1.3', '2.1', '2.2']}
          label="多选："
          options={optionsData}
          valueDisplay={<MultipleValueDisplay />}
          multiple
          clearable
        ></Cascader>,
      );
      const optionsValue = container.querySelectorAll('.options-value');
      expect(optionsValue[0]).toHaveTextContent('(1.3)');
      expect(optionsValue[1]).toHaveTextContent('(2.1)');
      expect(optionsValue[2]).toHaveTextContent('(2.2)');
      fireEvent.click(container.querySelector('.t-input'));
      await mockDelay();
      expect(document.querySelectorAll('.t-is-checked')).toHaveLength(2);
      expect(document.querySelectorAll('.t-is-checked')[1].children[0]).toHaveAttribute('checked');
    });

    test('multiple preserves user selection order', async () => {
      const onChange = vi.fn();
      const TestComponent = () => {
        const [value, setValue] = useState<any[]>([]);
        return (
          <Cascader
            options={options}
            value={value}
            multiple
            checkStrictly
            onChange={(val, ctx) => {
              onChange(val, ctx);
              setValue(val as any[]);
            }}
          />
        );
      };
      const { getByText } = render(<TestComponent />);
      fireEvent.click(document.querySelector('input'));
      await mockDelay();

      // 切到「选项二」面板，勾选 2.1
      fireEvent.click(getByText('选项二'));
      fireEvent.click(document.querySelector('.t-checkbox input[name="2.1"]'));
      expect(onChange).toHaveBeenLastCalledWith(['2.1'], expect.any(Object));

      // 切到「选项一」面板，勾选 1.1（最新点击的项应排在末尾）
      fireEvent.click(getByText('选项一'));
      fireEvent.click(document.querySelector('.t-checkbox input[name="1.1"]'));
      expect(onChange).toHaveBeenLastCalledWith(['2.1', '1.1'], expect.any(Object));

      // 继续切到「选项二」勾选 2.2
      fireEvent.click(getByText('选项二'));
      fireEvent.click(document.querySelector('.t-checkbox input[name="2.2"]'));
      expect(onChange).toHaveBeenLastCalledWith(['2.1', '1.1', '2.2'], expect.any(Object));

      // 取消勾选 2.1，已有项的相对顺序应保留
      fireEvent.click(document.querySelector('.t-checkbox input[name="2.1"]'));
      expect(onChange).toHaveBeenLastCalledWith(['1.1', '2.2'], expect.any(Object));
    });

    test('multiple with valueType[full] preserves user selection order', async () => {
      const onChange = vi.fn();
      const TestComponent = () => {
        const [value, setValue] = useState<any[]>([]);
        return (
          <Cascader
            options={options}
            value={value}
            multiple
            checkStrictly
            valueType="full"
            onChange={(val, ctx) => {
              onChange(val, ctx);
              setValue(val as any[]);
            }}
          />
        );
      };
      const { getByText } = render(<TestComponent />);
      fireEvent.click(document.querySelector('input'));
      await mockDelay();

      fireEvent.click(getByText('选项二'));
      fireEvent.click(document.querySelector('.t-checkbox input[name="2.1"]'));
      expect(onChange).toHaveBeenLastCalledWith([['2', '2.1']], expect.any(Object));

      fireEvent.click(getByText('选项一'));
      fireEvent.click(document.querySelector('.t-checkbox input[name="1.1"]'));
      expect(onChange).toHaveBeenLastCalledWith(
        [
          ['2', '2.1'],
          ['1', '1.1'],
        ],
        expect.any(Object),
      );

      fireEvent.click(getByText('选项二'));
      fireEvent.click(document.querySelector('.t-checkbox input[name="2.2"]'));
      expect(onChange).toHaveBeenLastCalledWith(
        [
          ['2', '2.1'],
          ['1', '1.1'],
          ['2', '2.2'],
        ],
        expect.any(Object),
      );
    });
  });
});
