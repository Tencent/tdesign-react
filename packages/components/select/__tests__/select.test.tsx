import React, { useState } from 'react';
import {
  act,
  fireEvent,
  mockElementSizes,
  mockResizeObserver,
  mockTimeout,
  render,
  vi,
  waitFor,
} from '@tdesign/internal-tests';
import userEvent from '@testing-library/user-event';

import Popup from '../../popup';
import Space from '../../space';
import Tag from '../../tag';
import { Select } from '../index';

import type { SelectProps } from '../index';

const { Option, OptionGroup } = Select;

const selectSelector = '.t-select';
const popupSelector = '.t-popup';

const options = [
  {
    label: 'Apple',
    value: 'apple',
    disabled: true,
  },
  {
    label: 'Banana',
    value: 'banana',
  },
  {
    label: 'Orange',
    value: 'orange',
  },
];

const filterableOptions = [
  { label: '选项一', value: '1' },
  { label: '选项二', value: '2' },
  { label: '选项三', value: '3' },
];

const RemoteSearchSelect = ({ multiple }: { multiple?: boolean }) => {
  const defaultOptions = [
    {
      label: 'Apple',
      value: 'apple',
    },
    {
      label: 'Banana',
      value: 'banana',
    },
    {
      label: 'Orange',
      value: 'orange',
    },
  ];
  const [value, setValue] = useState();
  const [loading, setLoading] = useState(false);
  const [remoteOptions, setRemoteOptions] = useState(defaultOptions);

  const onChange = (nextValue) => {
    setValue(nextValue);
  };

  const handleRemoteSearch = (search) => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      let nextOptions: typeof defaultOptions = [];
      if (search) {
        nextOptions = [
          {
            value: `${search}_test1`,
            label: `${search}_test1`,
          },
          {
            value: `${search}_test2`,
            label: `${search}_test2`,
          },
          {
            value: `${search}_test3`,
            label: `${search}_test3`,
          },
        ];
      } else {
        nextOptions = defaultOptions;
      }
      setRemoteOptions(nextOptions);
    });
  };

  return (
    <Select
      filterable
      multiple={multiple}
      value={value}
      onChange={onChange}
      loading={loading}
      onSearch={handleRemoteSearch}
    >
      {remoteOptions.map((item) => (
        <Option key={item.value} label={item.label} value={item.value} />
      ))}
    </Select>
  );
};

const createCollapsedItems =
  (minCollapsedNum: number, extraClassName?: string): SelectProps['collapsedItems'] =>
  ({ collapsedSelectedItems, onClose }) => (
    <Popup
      key="tags"
      overlayInnerStyle={{
        padding: '5px',
      }}
      content={
        <Space size={5} align="center" className={extraClassName}>
          {collapsedSelectedItems.map((item, index) => (
            <Tag
              color="red"
              key={index}
              onClose={(context) => onClose({ e: context.e, index: minCollapsedNum + index })}
            >
              {item.label}
            </Tag>
          ))}
        </Space>
      }
    >
      <Tag>More({collapsedSelectedItems?.length})</Tag>
    </Popup>
  );

describe('Select', () => {
  describe('props', () => {
    test('valueDisplay[string]', () => {
      const { container } = render(
        <Select value="china" valueDisplay="+86" options={[{ label: '中国', value: 'china' }]} />,
      );
      expect(container.querySelector('.t-input__prefix')).toHaveTextContent('+86');
      expect(container.querySelector('.t-input__inner')).toHaveValue(' ');
    });

    test('options.label[TNode]', () => {
      const { container } = render(
        <Select
          value="ai"
          options={[
            {
              label: <span className="custom-label">人工智能</span>,
              value: 'ai',
            },
          ]}
        />,
      );
      expect(container.querySelector('.t-input__prefix .custom-label')).toHaveTextContent('人工智能');
      expect(container.querySelector('.t-input__inner')).toHaveValue(' ');
    });

    test('label[string]', async () => {
      const text = 'test-label';
      const { getByText } = await render(<Select options={[]} label={text} />);

      act(() => {
        expect(getByText(text)).toBeTruthy();
      });
    });

    test('prefixIcon[TNode]', async () => {
      const text = 'test-prefixIcon';
      const { getByText } = await render(<Select options={[]} prefixIcon={<span>{text}</span>} />);

      act(() => {
        expect(getByText(text)).toBeTruthy();
      });
    });
  });

  describe('scenarios', () => {
    test('realigns the open popup and arrow after its trigger shrinks', async () => {
      let triggerWidth = 400;
      const onPosition = vi.fn();
      const notifyResize = new Map<Element, () => void>();
      const restoreObserver = mockResizeObserver(
        {},
        {
          observe: (element, callback, contentRect) => {
            notifyResize.set(element, () => callback([{ target: element, contentRect }]));
          },
        },
      );
      const restoreSizes = mockElementSizes([
        { selector: '.t-input__wrap', width: () => triggerWidth, left: () => 600 - triggerWidth },
        {
          selector: '.t-popup',
          width: (popup: HTMLElement) => parseFloat((popup.firstElementChild as HTMLElement).style.width) || 180,
          left: (popup: HTMLElement) => parseFloat(popup.style.transform.split('(')[1]) || 0,
        },
      ]);

      try {
        const { container } = render(
          <Select
            options={options}
            popupProps={{
              placement: 'bottom-right',
              showArrow: true,
              popperOptions: {
                modifiers: [
                  { name: 'flip', enabled: false },
                  { name: 'preventOverflow', enabled: false },
                  { name: 'computeStyles', options: { adaptive: false } },
                  { name: 'trackPosition', enabled: true, phase: 'afterWrite', fn: onPosition },
                ],
              },
            }}
          />,
        );
        fireEvent.click(container.querySelector('.t-input'));
        const trigger = container.querySelector('.t-input__wrap');
        const popup = document.querySelector('.t-popup');
        const content = popup.firstElementChild;
        const arrow = popup.querySelector('.t-popup__arrow');
        await waitFor(() => {
          expect(content).toHaveStyle({ width: '400px' });
          expect(arrow).toHaveStyle({ left: '196px' });
        });
        onPosition.mockClear();
        // 父容器变窄后，先匹配新宽度，再按浮层的新尺寸重新对齐右边缘
        triggerWidth = 240;
        act(() => {
          notifyResize.get(trigger)();
          notifyResize.get(trigger)();
        });
        await waitFor(() => expect(content).toHaveStyle({ width: '240px' }));
        expect(onPosition).toHaveBeenCalledTimes(1);
        act(() => notifyResize.get(popup)());
        await waitFor(() => {
          expect(popup).toHaveStyle({ transform: 'translate(360px, 40px)' });
          expect(arrow).toHaveStyle({ left: '116px' });
        });
      } finally {
        restoreSizes();
        restoreObserver();
      }
    });

    test('clicking the arrow inside a label toggles the popup once', async () => {
      const user = userEvent.setup();
      const onPopupVisibleChange = vi.fn();
      const { container } = render(
        <label>
          <Select options={options} onPopupVisibleChange={onPopupVisibleChange} />
        </label>,
      );
      const arrow = container.querySelector('.t-fake-arrow path');
      const select = container.querySelector('.t-select-input');

      await user.click(arrow);

      expect(onPopupVisibleChange.mock.calls.map(([visible]) => visible)).toEqual([true]);
      expect(select).toHaveClass('t-select-input--popup-visible');

      await user.click(arrow);

      expect(onPopupVisibleChange.mock.calls.map(([visible]) => visible)).toEqual([true, false]);
      expect(select).not.toHaveClass('t-select-input--popup-visible');
    });

    test('collapsedItems with multiple and minCollapsedNum reveals hidden selections on hover', async () => {
      const minCollapsedNum = 1;
      const MultipleSelect = () => {
        const selectAllValue = ['apple', 'banana', 'orange'];

        return (
          <Select
            options={options}
            multiple
            minCollapsedNum={1}
            value={selectAllValue}
            collapsedItems={createCollapsedItems(minCollapsedNum)}
          />
        );
      };
      const { container } = render(<MultipleSelect />);

      const tags = container.querySelectorAll('.t-tag');
      expect(tags[0]).toHaveTextContent('Apple');
      expect(tags[1]).toHaveTextContent('More(2)');

      const selectPopups = document.querySelectorAll(popupSelector);
      expect(selectPopups.length).toBe(0);

      fireEvent.mouseEnter(tags[1]);
      const collapsedPopups = document.querySelectorAll(popupSelector);
      expect(collapsedPopups.length).toBe(1);
      const collapsedTags = collapsedPopups[0].querySelectorAll('.t-tag');
      expect(collapsedTags.length).toBe(2);
      expect(collapsedTags[0]).toHaveTextContent('Banana');
      expect(collapsedTags[1]).toHaveTextContent('Orange');
    });

    test('single selection updates value and closes popup', async () => {
      const SingleSelect = () => {
        const [value, setValue] = useState('apple');
        const onChange = (nextValue) => {
          setValue(nextValue);
        };
        return (
          <Select value={value} onChange={onChange} style={{ width: '40%' }}>
            <Option key="apple" label="Apple" value="apple" />
            <Option key="orange" label="Orange" value="orange" />
            <Option key="banana" label="Banana" value="banana" />
          </Select>
        );
      };
      const { getByText } = render(<SingleSelect />);

      expect(document.querySelector(popupSelector)).toBeNull();

      fireEvent.click(document.querySelector('input'));
      expect(document.querySelector(popupSelector)).not.toBeNull();
      expect(document.querySelector(popupSelector)).toHaveStyle({
        display: 'block',
      });
      expect(document.querySelector(popupSelector)).toHaveTextContent('Apple');
      expect(document.querySelector(popupSelector)).toHaveTextContent('Orange');
      expect(document.querySelector(popupSelector)).toHaveTextContent('Banana');

      fireEvent.click(getByText('Banana'));
      expect(document.querySelector('.t-input__inner')).toHaveValue('Banana');

      await mockTimeout(() => expect(document.querySelector(popupSelector)).not.toBeNull());
      await mockTimeout(() =>
        expect(document.querySelector(popupSelector)).toHaveStyle({
          display: 'none',
        }),
      );
    });

    test('multiple options render checkbox icons inside the checked box', () => {
      render(
        <Select multiple value={['apple', 'orange']}>
          <Option label="Apple" value="apple" />
          <Option label="Orange" value="orange" />
          <Option label="Banana" value="banana" />
        </Select>,
      );

      fireEvent.click(document.querySelector('.t-input'));

      const options = Array.from(document.querySelectorAll('.t-select-option'));
      expect(options.map((option) => option.textContent)).toEqual(['Apple', 'Orange', 'Banana']);
      options.forEach((option) => {
        expect(option.querySelector('.t-checkbox__input .t-icon')).not.toBeNull();
      });

      const checkedLabels = options
        .filter((option) => option.querySelector('.t-checkbox.t-is-checked'))
        .map((option) => option.textContent);
      expect(checkedLabels).toEqual(['Apple', 'Orange']);
      expect(options[2].querySelector('.t-checkbox.t-is-checked')).toBeNull();
    });

    test('multiple selection keeps popup open', async () => {
      const MultipleSelect = () => {
        const [value, setValue] = useState([{ label: 'Apple', value: 'apple' }]);
        const onChange = (nextValue) => {
          setValue(nextValue);
        };
        return (
          <Select value={value} onChange={onChange} multiple valueType="object">
            <Option key="apple" label="Apple" value="apple" />
            <Option key="orange" label="Orange" value="orange" />
            <Option key="banana" label="Banana" value="banana" />
          </Select>
        );
      };

      const { getByText } = render(<MultipleSelect />);
      expect(document.querySelector(popupSelector)).toBeNull();

      fireEvent.click(document.querySelector('.t-input'));

      expect(document.querySelector(popupSelector)).not.toBeNull();
      expect(document.querySelector(popupSelector)).toHaveStyle({
        display: 'block',
      });
      expect(document.querySelector(popupSelector)).toHaveTextContent('Apple');
      expect(document.querySelector(popupSelector)).toHaveTextContent('Orange');
      expect(document.querySelector(popupSelector)).toHaveTextContent('Banana');

      fireEvent.click(getByText('Banana'));
      fireEvent.click(getByText('Orange'));

      expect(document.querySelector(selectSelector)).toHaveTextContent('Apple');
      expect(document.querySelector(selectSelector)).toHaveTextContent('Banana');
      expect(document.querySelector(selectSelector)).toHaveTextContent('Orange');

      expect(document.querySelector(selectSelector)).not.toBeNull();
      expect(document.querySelector(selectSelector)).toHaveStyle({
        display: 'block',
      });
    });

    test('checkAll toggles enabled options', async () => {
      const MultipleSelect = () => {
        const [value, setValue] = useState(['apple']);
        const onChange = (nextValue) => {
          setValue(nextValue);
        };
        return (
          <Select value={value} onChange={onChange} multiple>
            <Option key="all" label="All" value="all" checkAll />
            <Option key="apple" label="Apple" value="apple" disabled />
            <Option key="orange" label="Orange" value="orange" />
            <Option key="banana" label="Banana" value="banana" />
          </Select>
        );
      };

      const { getByText } = render(<MultipleSelect />);

      fireEvent.click(document.querySelector('.t-input'));

      const disabledApple = document.querySelector('.t-select-option.t-is-disabled');
      expect(disabledApple).toHaveTextContent('Apple');

      fireEvent.click(getByText('All'));
      expect(document.querySelector(selectSelector)).toHaveTextContent('Apple');
      expect(document.querySelector(selectSelector)).toHaveTextContent('Banana');
      expect(document.querySelector(selectSelector)).toHaveTextContent('Orange');

      fireEvent.click(getByText('All'));
      expect(document.querySelector(selectSelector)).toHaveTextContent('Apple');
      expect(document.querySelector(selectSelector)).not.toHaveTextContent('Banana');
      expect(document.querySelector(selectSelector)).not.toHaveTextContent('Orange');
    });

    test('checkAll after filter change uses the current list and keeps selections outside the filter', () => {
      const allOptions = [
        { label: 'Apple iPhone (Series A)', value: 'A1' },
        { label: 'Apple iPad (Series A)', value: 'A2' },
        { label: 'Lenovo ThinkPad (Series B)', value: 'B1' },
        { label: 'Lenovo Yoga (Series B)', value: 'B2' },
      ];
      const onChange = vi.fn();

      const SearchCheckAllSelect = () => {
        const [keyword, setKeyword] = useState('');
        const [value, setValue] = useState([{ label: 'Apple iPhone (Series A)', value: 'A1' }]);
        const filtered = keyword ? allOptions.filter((opt) => opt.label.includes(keyword)) : allOptions;
        const displayOptions =
          keyword && filtered.length > 1
            ? [{ label: 'All', checkAll: true, value: '__CHECK_ALL__' }, ...filtered]
            : filtered;

        return (
          <Select
            multiple
            filterable
            valueType="object"
            options={displayOptions}
            value={value}
            onSearch={setKeyword}
            onChange={(nextValue, context) => {
              onChange(nextValue, context);
              setValue(nextValue as any[]);
            }}
          />
        );
      };

      const { getByText } = render(<SearchCheckAllSelect />);
      const input = document.querySelector('input');

      fireEvent.click(input);
      fireEvent.change(input, { target: { value: 'A' } });
      const partialCheckAll = getByText('All').closest('.t-select-option');
      expect(partialCheckAll.querySelector('.t-checkbox')).toHaveClass('t-is-indeterminate');
      expect(partialCheckAll.querySelector('.t-checkbox')).not.toHaveClass('t-is-checked');

      fireEvent.click(getByText('All'));

      expect(onChange).toHaveBeenLastCalledWith(
        expect.arrayContaining([expect.objectContaining({ value: 'A1' }), expect.objectContaining({ value: 'A2' })]),
        expect.objectContaining({ trigger: 'check' }),
      );
      expect(onChange.mock.lastCall[0]).toHaveLength(2);

      fireEvent.change(input, { target: { value: 'B' } });
      const checkAllOption = getByText('All').closest('.t-select-option');
      expect(checkAllOption.querySelector('.t-checkbox')).not.toHaveClass('t-is-checked');
      expect(checkAllOption.querySelector('.t-checkbox')).not.toHaveClass('t-is-indeterminate');

      fireEvent.click(getByText('All'));
      expect(onChange).toHaveBeenLastCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ value: 'A1' }),
          expect.objectContaining({ value: 'A2' }),
          expect.objectContaining({ value: 'B1' }),
          expect.objectContaining({ value: 'B2' }),
        ]),
        expect.objectContaining({ trigger: 'check' }),
      );
      expect(onChange.mock.lastCall[0]).toHaveLength(4);

      fireEvent.click(getByText('All'));
      expect(onChange).toHaveBeenLastCalledWith(
        expect.arrayContaining([expect.objectContaining({ value: 'A1' }), expect.objectContaining({ value: 'A2' })]),
        expect.objectContaining({ trigger: 'uncheck' }),
      );
      expect(onChange.mock.lastCall[0]).toHaveLength(2);
    });

    test('checkAll honors keys.disabled and keeps those selections', () => {
      const optionList = [
        { text: 'All', checkAll: true, id: 'all' },
        { text: 'Apple', id: 'apple', isDisabled: true },
        { text: 'Banana', id: 'banana' },
        { text: 'Orange', id: 'orange' },
      ];
      const onChange = vi.fn();

      const KeysSelect = () => {
        const [value, setValue] = useState(['apple']);
        return (
          <Select
            multiple
            keys={{ label: 'text', value: 'id', disabled: 'isDisabled' }}
            options={optionList}
            value={value}
            onChange={(nextValue) => {
              onChange(nextValue);
              setValue(nextValue as string[]);
            }}
          />
        );
      };

      const { getByText } = render(<KeysSelect />);
      fireEvent.click(document.querySelector('input'));

      expect(document.querySelector('.t-select-option.t-is-disabled')).toHaveTextContent('Apple');

      fireEvent.click(getByText('All'));
      expect(onChange).toHaveBeenLastCalledWith(expect.arrayContaining(['apple', 'banana', 'orange']));
      expect(onChange.mock.lastCall[0]).toHaveLength(3);

      fireEvent.click(getByText('All'));
      expect(onChange).toHaveBeenLastCalledWith(['apple']);
    });

    test('OptionGroup selection updates value', async () => {
      const OptionGroupSelect = () => {
        const [value, setValue] = useState('apple');
        const onChange = (nextValue) => {
          setValue(nextValue);
        };

        return (
          <Select value={value} onChange={onChange}>
            <OptionGroup label="Fruit">
              {options.map((item, index) => (
                <Option label={item.label} value={item.value} key={index} />
              ))}
            </OptionGroup>
          </Select>
        );
      };

      const { getByText } = render(<OptionGroupSelect />);
      expect(document.querySelector(popupSelector)).toBeNull();

      fireEvent.click(document.querySelector('.t-input'));
      expect(document.querySelector(popupSelector)).not.toBeNull();
      expect(document.querySelector(popupSelector)).toHaveStyle({
        display: 'block',
      });
      expect(document.querySelector(popupSelector)).toHaveTextContent('Fruit');
      expect(document.querySelector(popupSelector)).toHaveTextContent('Apple');
      expect(document.querySelector(popupSelector)).toHaveTextContent('Orange');
      expect(document.querySelector(popupSelector)).toHaveTextContent('Banana');

      fireEvent.click(getByText('Banana'));
      expect(document.querySelector('.t-input__inner')).toHaveValue('Banana');
      await mockTimeout(() =>
        expect(document.querySelector(popupSelector)).toHaveStyle({
          display: 'none',
        }),
      );
    });

    test('OptionGroup with checkAll toggles enabled options', async () => {
      const OptionGroupCheckAllSelect = () => {
        const [value, setValue] = useState(['apple']);
        const onChange = (nextValue) => {
          setValue(nextValue);
        };

        return (
          <Select value={value} onChange={onChange} multiple>
            <Option key="all" label="All" value="all" checkAll />
            <OptionGroup label="Fruit">
              {options.map((item, index) => (
                <Option label={item.label} value={item.value} disabled={item.disabled} key={index} />
              ))}
            </OptionGroup>
          </Select>
        );
      };

      const { getByText } = render(<OptionGroupCheckAllSelect />);
      fireEvent.click(document.querySelector('.t-input'));

      fireEvent.click(getByText('All'));
      expect(document.querySelector(selectSelector)).toHaveTextContent('Apple');
      expect(document.querySelector(selectSelector)).toHaveTextContent('Banana');
      expect(document.querySelector(selectSelector)).toHaveTextContent('Orange');

      fireEvent.click(getByText('All'));
      expect(document.querySelector(selectSelector)).toHaveTextContent('Apple');
      expect(document.querySelector(selectSelector)).not.toHaveTextContent('Banana');
      expect(document.querySelector(selectSelector)).not.toHaveTextContent('Orange');
    });

    test('filterable selection narrows options', async () => {
      const testId = 'test-id';
      const FilterableSelect = () => {
        const [value, setValue] = useState();
        const onChange = (nextValue) => {
          setValue(nextValue);
        };

        return (
          <Select filterable value={value} onChange={onChange} placeholder={testId}>
            {options.map((item, index) => (
              <Option key={index} label={item.label} value={item.value} />
            ))}
          </Select>
        );
      };
      const { getByPlaceholderText } = render(<FilterableSelect />);

      expect(document.querySelector(popupSelector)).toBeNull();

      fireEvent.click(getByPlaceholderText(testId));
      fireEvent.change(getByPlaceholderText(testId), {
        target: { value: 'an' },
      });
      expect(getByPlaceholderText(testId)).toHaveValue('an');
      expect(document.querySelector(popupSelector)).toHaveStyle({
        display: 'block',
      });

      fireEvent.change(getByPlaceholderText(testId), {
        target: { value: 'test' },
      });
      expect(getByPlaceholderText(testId)).toHaveValue('test');
      expect(document.querySelector(popupSelector)).toHaveTextContent('无数据');
    });

    test('filterable selection handles IME composition', async () => {
      const testId = 'test-id-ime';
      const onSelectedChange = vi.fn();
      const imeInput = (input: HTMLInputElement, value: string) => {
        fireEvent.compositionStart(input, { target: { value: input.value } });
        fireEvent.change(input, { target: { value } });
        fireEvent.compositionEnd(input, { target: { value } });
      };
      const cnOptions = [
        { label: '苹果', value: 'apple' },
        { label: '香蕉', value: 'banana' },
        { label: '橙子', value: 'orange' },
      ];

      const FilterableSelect = () => {
        const [value, setValue] = useState();
        const onChange = (nextValue) => {
          onSelectedChange(nextValue);
          setValue(nextValue);
        };

        return (
          <Select filterable value={value} onChange={onChange} placeholder={testId}>
            {cnOptions.map((item, index) => (
              <Option key={index} label={item.label} value={item.value} />
            ))}
          </Select>
        );
      };
      const { getByPlaceholderText, getByText } = render(<FilterableSelect />);
      const input = getByPlaceholderText(testId) as HTMLInputElement;

      fireEvent.click(input);
      imeInput(input, '苹');
      expect(input).toHaveValue('苹');
      expect(document.querySelector(popupSelector)).toHaveTextContent('苹果');
      expect(document.querySelector(popupSelector)).not.toHaveTextContent('香蕉');
      expect(document.querySelector(popupSelector)).not.toHaveTextContent('橙子');
      expect(onSelectedChange).not.toHaveBeenCalled();

      fireEvent.click(getByText('苹果'));
      expect(input).toHaveValue('苹果');
      expect(onSelectedChange).toHaveBeenCalledTimes(1);
      expect(onSelectedChange).toHaveBeenLastCalledWith('apple');

      fireEvent.click(input);
      expect(input).toHaveValue('');
      fireEvent.compositionStart(input, { target: { value: input.value } });
      expect(input).toHaveValue('');
      fireEvent.change(input, { target: { value: 'xiang' } });
      expect(input).toHaveValue('xiang');
      expect(document.querySelector(popupSelector)).toHaveTextContent('苹果');
      expect(document.querySelector(popupSelector)).toHaveTextContent('香蕉');
      expect(document.querySelector(popupSelector)).toHaveTextContent('橙子');
      fireEvent.compositionEnd(input, { target: { value: '香' } });
      expect(input).toHaveValue('香');
      expect(document.querySelector(popupSelector)).toHaveTextContent('香蕉');
      expect(document.querySelector(popupSelector)).not.toHaveTextContent('苹果');
      expect(document.querySelector(popupSelector)).not.toHaveTextContent('橙子');
      expect(onSelectedChange).toHaveBeenCalledTimes(1);
      fireEvent.mouseDown(document.body);
      expect(input).toHaveValue('苹果');
      expect(onSelectedChange).toHaveBeenCalledTimes(1);
    });

    test('remote search refreshes options', async () => {
      const user = userEvent.setup();
      render(<RemoteSearchSelect />);

      expect(document.querySelector(popupSelector)).toBeNull();
      fireEvent.click(document.querySelector('input'));

      fireEvent.change(document.querySelector('input'), {
        target: { value: '123' },
      });
      expect(document.querySelector('input')).toHaveValue('123');
      expect(document.querySelector(popupSelector)).toHaveStyle({
        display: 'block',
      });
      await user.keyboard('{Enter}');
      await mockTimeout(() => expect(document.querySelector(popupSelector)).toHaveTextContent('123_test1'), 100);
      await mockTimeout(() => expect(document.querySelector(popupSelector)).toHaveTextContent('123_test2'), 100);
      await mockTimeout(() => expect(document.querySelector(popupSelector)).toHaveTextContent('123_test3'), 100);

      fireEvent.change(document.querySelector('input'), {
        target: { value: '' },
      });
      expect(document.querySelector('input')).toHaveValue('');
      expect(document.querySelector(popupSelector)).toHaveStyle({
        display: 'block',
      });
      await user.keyboard('{Enter}');
      await mockTimeout(() => expect(document.querySelector(popupSelector)).toHaveTextContent('Apple'), 100);
      await mockTimeout(() => expect(document.querySelector(popupSelector)).toHaveTextContent('Orange'), 100);
      await mockTimeout(() => expect(document.querySelector(popupSelector)).toHaveTextContent('Banana'), 100);
    });

    test('remote search supports multiple selection', async () => {
      const { getByText, container } = render(<RemoteSearchSelect multiple />);

      expect(document.querySelector(popupSelector)).toBeNull();

      fireEvent.click(container.querySelector('input'));
      expect(document.querySelector(popupSelector)).not.toBeNull();

      fireEvent.change(container.querySelector('input'), {
        target: { value: '123' },
      });
      expect(container.querySelector('input').value).toBe('123');

      expect(document.querySelector(popupSelector)).toHaveTextContent('加载中');
      await mockTimeout(() => expect(document.querySelector(popupSelector)).toHaveTextContent('123_test1'));

      fireEvent.click(getByText('123_test1'));
      await mockTimeout(() => expect(document.querySelector(selectSelector)).toHaveTextContent('123_test1'));

      fireEvent.change(document.querySelector('input'), {
        target: { value: '' },
      });
      fireEvent.click(getByText('123_test2'));
      await mockTimeout(() => expect(document.querySelector(selectSelector)).toHaveTextContent('123_test1'));
      await mockTimeout(() => expect(document.querySelector(selectSelector)).toHaveTextContent('123_test2'));
    });

    test('collapsedItems tracks multiple selection', async () => {
      const minCollapsedNum = 1;
      const MultipleSelect = () => {
        const [value, setValue] = useState([]);
        const onChange = (nextValue) => {
          setValue(nextValue);
        };
        return (
          <Select
            options={options}
            multiple
            minCollapsedNum={1}
            onChange={onChange}
            value={value}
            collapsedItems={createCollapsedItems(minCollapsedNum, 'collapsed-items-popup')}
          />
        );
      };
      const { getByText, container } = render(<MultipleSelect />);

      const tags = container.querySelectorAll('.t-tag');
      expect(tags.length).toBe(0);

      expect(document.querySelectorAll(popupSelector).length).toBe(0);
      fireEvent.click(document.querySelector('.t-input'));
      fireEvent.click(getByText('Apple'));
      const tags0 = container.querySelectorAll('.t-tag');
      expect(tags0.length).toBe(0);

      fireEvent.click(getByText('Banana'));
      const tags1 = container.querySelectorAll('.t-tag');
      expect(tags1.length).toBe(1);
      expect(tags1[0]).toHaveTextContent('Banana');
      fireEvent.click(document.querySelector('.t-input'));
      expect(document.querySelectorAll(popupSelector).length).toBe(1);
      await mockTimeout(() => {
        expect(document.querySelector(popupSelector)).toHaveStyle({
          display: 'none',
        });
      });

      fireEvent.click(document.querySelector('.t-input'));
      await mockTimeout(() => {
        expect(document.querySelector(popupSelector)).toHaveStyle({
          display: 'block',
        });
      });
      fireEvent.click(getByText('Orange'));
      const tags2 = container.querySelectorAll('.t-tag');
      expect(tags2.length).toBe(2);
      expect(tags2[0]).toHaveTextContent('Banana');
      expect(tags2[1]).toHaveTextContent('More(1)');

      fireEvent.click(document.querySelector('.t-input'));
      await mockTimeout(() => {
        expect(document.querySelectorAll(popupSelector).length).toBe(1);
        expect(document.querySelector(popupSelector)).toHaveStyle({
          display: 'none',
        });
      });

      fireEvent.mouseEnter(tags2[1]);
      expect(document.querySelectorAll(popupSelector).length).toBe(2);
      const collapsedTags2 = document.querySelectorAll('.collapsed-items-popup .t-tag');
      expect(collapsedTags2.length).toBe(1);
      expect(collapsedTags2[0]).toHaveTextContent('Orange');

      fireEvent.click(document.querySelector('.t-input'));
      await mockTimeout(() => {
        expect(document.querySelector(popupSelector)).toHaveStyle({
          display: 'block',
        });
      });
      const selectOptions = document.querySelectorAll('.t-select-option');
      const orangeOption = Array.from(selectOptions).find((option) => option.textContent.includes('Orange'));
      fireEvent.click(orangeOption);
      const tags3 = container.querySelectorAll('.t-tag');
      expect(tags3.length).toBe(1);
      expect(tags3[0]).toHaveTextContent('Banana');

      fireEvent.click(document.querySelector('.t-input'));
      await mockTimeout(() => {
        expect(document.querySelectorAll(popupSelector).length).toBe(1);
        expect(document.querySelector(popupSelector)).toHaveStyle({
          display: 'none',
        });
      });
    });

    test.each([
      { source: 'options', destroyOnClose: false },
      { source: 'children', destroyOnClose: false },
      { source: 'options', destroyOnClose: true },
      { source: 'children', destroyOnClose: true },
    ])('filtered list persists during close animation', ({ source, destroyOnClose }) => {
      vi.useFakeTimers();
      const onChange = vi.fn();
      const onInputChange = vi.fn();
      const Demo = () => {
        const [value, setValue] = useState('');
        return (
          <Select
            value={value}
            onChange={(next) => {
              onChange(next);
              setValue(String(next));
            }}
            onInputChange={onInputChange}
            filterable
            popupProps={{ destroyOnClose }}
            options={source === 'options' ? filterableOptions : undefined}
          >
            {source === 'children'
              ? filterableOptions.map((option) => <Select.Option key={option.value} {...option} />)
              : undefined}
          </Select>
        );
      };
      const { getByRole, getByText, unmount } = render(<Demo />);
      try {
        const input = getByRole('textbox');
        fireEvent.click(input);
        act(() => vi.advanceTimersByTime(200));
        fireEvent.change(input, { target: { value: '一' } });
        const popup = document.querySelector('.t-popup');
        expect(popup).toHaveTextContent('选项一');
        expect(popup).not.toHaveTextContent('选项二');

        fireEvent.click(getByText('选项一'));
        expect(input).toHaveValue('选项一');
        expect(onChange).toHaveBeenLastCalledWith('1');
        expect(onInputChange).toHaveBeenLastCalledWith('', expect.objectContaining({ trigger: 'blur' }));
        expect(popup).toHaveStyle({ display: 'block' });
        expect(popup).not.toHaveTextContent('选项二');
        expect(popup).not.toHaveTextContent('选项三');

        act(() => vi.advanceTimersByTime(100));
        expect(popup).toHaveStyle({ display: 'block' });
        expect(popup).not.toHaveTextContent('选项二');
        act(() => vi.advanceTimersByTime(100));
        if (destroyOnClose) expect(document.querySelector('.t-popup')).toBeNull();
        else expect(popup).toHaveStyle({ display: 'none' });

        fireEvent.click(input);
        const reopenedPopup = document.querySelector('.t-popup');
        expect(reopenedPopup).toHaveTextContent('选项一');
        expect(reopenedPopup).toHaveTextContent('选项二');
        expect(reopenedPopup).toHaveTextContent('选项三');
        expect(onChange).toHaveBeenCalledTimes(1);
      } finally {
        unmount();
        vi.useRealTimers();
      }
    });

    test('reopen during close animation refreshes options', () => {
      vi.useFakeTimers();
      const onChange = vi.fn();
      const { getByRole, getByText, rerender, unmount } = render(
        <Select filterable options={filterableOptions} onChange={onChange} />,
      );
      try {
        const input = getByRole('textbox');
        fireEvent.click(input);
        act(() => vi.advanceTimersByTime(200));
        fireEvent.change(input, { target: { value: '一' } });
        fireEvent.click(getByText('选项一'));
        const popup = document.querySelector('.t-popup');
        expect(popup).not.toHaveTextContent('选项二');

        rerender(
          <Select filterable options={[...filterableOptions, { label: '选项四', value: '4' }]} onChange={onChange} />,
        );
        expect(popup).not.toHaveTextContent('选项四');
        fireEvent.click(input);
        expect(input).toHaveValue('');
        expect(popup).toHaveTextContent('选项二');
        expect(popup).toHaveTextContent('选项四');
        act(() => vi.advanceTimersByTime(200));
        expect(popup).toHaveStyle({ display: 'block' });
        expect(onChange).toHaveBeenCalledTimes(1);
      } finally {
        unmount();
        vi.useRealTimers();
      }
    });

    test('multiple filterable clearable clears the filter keyword', () => {
      const onChange = vi.fn();
      const onInputChange = vi.fn();
      const { getByRole } = render(
        <Select
          multiple
          filterable
          clearable
          defaultValue={['1']}
          options={filterableOptions}
          onChange={onChange}
          onInputChange={onInputChange}
        />,
      );
      const input = getByRole('textbox');
      fireEvent.click(input);
      fireEvent.change(input, { target: { value: '二' } });
      expect(input).toHaveValue('二');

      const popup = document.querySelector(popupSelector);
      expect(popup).toHaveTextContent('选项二');
      expect(popup).not.toHaveTextContent('选项一');
      expect(document.querySelector('.t-tag')).toHaveTextContent('选项一');

      fireEvent.mouseEnter(document.querySelector('.t-input'));
      fireEvent.click(document.querySelector('.t-tag-input__suffix-clear'));

      expect(input).toHaveValue('');
      expect(document.querySelector('.t-tag')).toBeNull();
      expect(popup).toHaveTextContent('选项一');
      expect(popup).toHaveTextContent('选项二');
      expect(popup).toHaveTextContent('选项三');
      expect(onChange).toHaveBeenCalledWith([], expect.objectContaining({ trigger: 'clear' }));
      expect(onInputChange).toHaveBeenCalledWith('', expect.objectContaining({ trigger: 'input' }));
    });

    test.each([false, true])('multiple filtering refreshes list after selection', (reserveKeyword) => {
      const { getByRole, getByText } = render(
        <Select multiple filterable options={filterableOptions} reserveKeyword={reserveKeyword} />,
      );
      const input = getByRole('textbox');
      fireEvent.click(input);
      fireEvent.change(input, { target: { value: '一' } });
      fireEvent.click(getByText('选项一'));
      const popup = document.querySelector('.t-popup');
      expect(popup).toHaveStyle({ display: 'block' });
      if (reserveKeyword) {
        expect(input).toHaveValue('一');
        expect(popup).not.toHaveTextContent('选项二');
      } else {
        expect(input).toHaveValue('');
        expect(popup).toHaveTextContent('选项二');
      }
    });

    test('controlled popupVisible refreshes filtered list', () => {
      const onPopupVisibleChange = vi.fn();
      const { getByRole, getByText } = render(
        <Select filterable options={filterableOptions} popupVisible onPopupVisibleChange={onPopupVisibleChange} />,
      );
      const input = getByRole('textbox');
      fireEvent.change(input, { target: { value: '一' } });
      fireEvent.click(getByText('选项一'));
      expect(onPopupVisibleChange).toHaveBeenLastCalledWith(false, expect.anything());
      expect(document.querySelector('.t-popup')).toHaveStyle({
        display: 'block',
      });
      expect(document.querySelector('.t-popup')).toHaveTextContent('选项二');
      fireEvent.change(input, { target: { value: '三' } });
      expect(document.querySelector('.t-popup')).toHaveTextContent('选项三');
      expect(document.querySelector('.t-popup')).not.toHaveTextContent('选项二');
    });

    test.each([false, true])('selects by nested keys.value with the keyboard when multiple is %s', async (multiple) => {
      const onChange = vi.fn();
      const user = userEvent.setup();
      const { getByRole } = render(
        <Select
          defaultPopupVisible
          multiple={multiple}
          keys={{ value: 'meta.id' }}
          options={[{ label: 'First', meta: { id: 0 } }]}
          onChange={onChange}
        />,
      );

      act(() => getByRole('textbox').focus());
      await user.keyboard('{ArrowDown}{Enter}');

      expect(onChange).toHaveBeenLastCalledWith(
        multiple ? [0] : 0,
        expect.objectContaining({
          trigger: 'check',
          selectedOptions: [expect.objectContaining({ value: 0 })],
        }),
      );
    });

    describe('disabled popup interaction', () => {
      const keyboardOptions = [
        { label: 'First', value: 'first' },
        { label: 'Disabled one', value: 'disabled-one', disabled: true },
        { label: 'Disabled two', value: 'disabled-two', disabled: true },
        { label: 'Last', value: 'last' },
      ];

      test.each([
        { field: 'disabled', options: keyboardOptions },
        {
          field: 'nested keys.disabled',
          keys: { disabled: 'meta.disabled' },
          options: keyboardOptions.map(({ disabled, ...option }) => ({ ...option, meta: { disabled } })),
        },
      ])(
        'skips consecutive options disabled by $field when navigating with the keyboard',
        async ({ keys, options }) => {
          const onChange = vi.fn();
          const user = userEvent.setup();
          const { getByRole } = render(
            <Select defaultPopupVisible keys={keys} options={options} onChange={onChange} />,
          );

          act(() => getByRole('textbox').focus());
          await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');
          expect(onChange).toHaveBeenLastCalledWith('last', expect.objectContaining({ trigger: 'check' }));
        },
      );

      test('ignores Enter when the active option becomes disabled', async () => {
        const onChange = vi.fn();
        const user = userEvent.setup();
        const option = { label: 'First', value: 'first' };
        const props = { defaultPopupVisible: true, keys: { disabled: 'meta.disabled' }, onChange };
        const { getByRole, rerender } = render(<Select {...props} options={[option]} />);

        act(() => getByRole('textbox').focus());
        await user.keyboard('{ArrowDown}');
        rerender(<Select {...props} options={[{ ...option, meta: { disabled: true } }]} />);
        await user.keyboard('{Enter}');

        expect(onChange).not.toHaveBeenCalled();
      });

      const selectableOptions = [
        { label: 'Apple', value: 'apple' },
        { label: 'Orange', value: 'orange' },
      ];
      const clickOption = (label: string) => {
        fireEvent.click([...document.querySelectorAll('.t-select-option')].find((item) => item.textContent === label));
      };

      test('dynamic disabled closes the open popup', async () => {
        const onChange = vi.fn();
        const props: SelectProps = {
          options: selectableOptions,
          defaultValue: 'apple',
          onChange,
        };
        const { getByRole, getByText, rerender } = render(<Select {...props} />);
        fireEvent.click(getByRole('textbox'));
        await waitFor(() => expect(getByText('Orange')).toBeVisible());

        rerender(<Select {...props} disabled />);
        await mockTimeout(() =>
          expect(document.querySelector(popupSelector)).toHaveStyle({
            display: 'none',
          }),
        );
        expect(onChange).not.toHaveBeenCalled();
      });

      test('controlled popupVisible still allows single selection while disabled', async () => {
        const onChange = vi.fn();
        const { getByText } = render(
          <Select options={selectableOptions} defaultValue="apple" disabled popupVisible onChange={onChange} />,
        );
        await waitFor(() => expect(getByText('Orange')).toBeVisible());

        clickOption('Orange');
        expect(onChange).toHaveBeenCalledWith('orange', expect.anything());
        expect(document.querySelector(popupSelector)).toHaveStyle({
          display: 'block',
        });
      });

      test('controlled popupVisible still allows check all while disabled', async () => {
        const onChange = vi.fn();
        const { getByText } = render(
          <Select
            multiple
            options={[{ label: 'All', value: 'all', checkAll: true }, ...selectableOptions]}
            defaultValue={['apple']}
            disabled
            popupVisible
            onChange={onChange}
          />,
        );
        await waitFor(() => expect(getByText('All')).toBeVisible());

        clickOption('All');
        expect(onChange).toHaveBeenCalledWith(['apple', 'orange'], expect.anything());
      });
    });
  });
});
