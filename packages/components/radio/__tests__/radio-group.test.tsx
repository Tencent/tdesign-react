import React, { useEffect, useState } from 'react';
import { act, fireEvent, mockElementSizes, mockIntersectionObserver, render, vi } from '@tdesign/internal-tests';

import Radio, { RadioGroup } from '..';

function getRadioGroupDefaultMount(props: Record<string, any> = {}, events: Record<string, any> = {}) {
  const options = [
    { label: 'Radio1', value: 1 },
    { label: 'Radio2', value: '2', allowUncheck: true },
    { label: <span className="custom-node">Radio3</span>, value: 3 },
    { label: 'Radio4', value: 4, disabled: true },
  ];
  return render(<RadioGroup options={options} {...props} {...events} />);
}

function getRadioGroupKidsMount(props: Record<string, any> = {}, events: Record<string, any> = {}) {
  return render(
    <RadioGroup {...props} {...events}>
      <Radio value={1}>Radio1</Radio>
      <Radio value="2" allowUncheck>
        Radio2
      </Radio>
      <Radio value="3">Radio3</Radio>
      <Radio value="4" disabled>
        Radio4
      </Radio>
    </RadioGroup>,
  );
}

describe('RadioGroup', () => {
  describe('props', () => {
    const variantClassNameList = ['t-radio-group__outline', 't-radio-group--primary-filled', 't-radio-group--filled'];

    it('allowUncheck', () => {
      const onChangeFn = vi.fn();
      const { container: optionsContainer } = getRadioGroupDefaultMount(
        { value: 1, allowUncheck: true },
        { onChange: onChangeFn },
      );
      fireEvent.click(optionsContainer.querySelector('.t-radio'));
      expect(onChangeFn).toHaveBeenCalled();
      expect(onChangeFn.mock.calls[0][0]).toBe(undefined);
      expect(onChangeFn.mock.calls[0][1].e.type).toBe('click');

      onChangeFn.mockClear();
      const { container: kidsContainer } = getRadioGroupKidsMount(
        { value: 1, allowUncheck: true },
        { onChange: onChangeFn },
      );
      fireEvent.click(kidsContainer.querySelector('.t-radio'));
      expect(onChangeFn).toHaveBeenCalled();
      expect(onChangeFn.mock.calls[0][0]).toBe(undefined);
      expect(onChangeFn.mock.calls[0][1].e.type).toBe('click');
    });

    it('disabled', () => {
      const { container } = getRadioGroupDefaultMount({ disabled: true });
      expect(container.querySelectorAll('.t-radio.t-is-disabled').length).toBe(4);
    });

    it('disabled and children', () => {
      const { container } = getRadioGroupKidsMount({ disabled: true });
      expect(container.querySelectorAll('.t-radio.t-is-disabled').length).toBe(4);
    });

    it('name', () => {
      const { container: optionsContainer } = getRadioGroupDefaultMount({
        name: 'custom-radio-name',
      });
      expect(optionsContainer.querySelectorAll('input[name="custom-radio-name"]')).toHaveLength(4);

      const { container: kidsContainer } = getRadioGroupKidsMount({
        name: 'custom-radio-name',
      });
      expect(kidsContainer.querySelectorAll('input[name="custom-radio-name"]')).toHaveLength(4);
    });

    it('defaultValue[string] and children', () => {
      const { container } = render(
        <Radio.Group defaultValue="gz">
          <Radio value="gz">广州</Radio>
          <Radio value="sz" disabled>
            深圳
          </Radio>
        </Radio.Group>,
      );
      expect(container.firstChild.firstChild).toHaveClass('t-is-checked');
    });

    it('theme[button]', () => {
      const { container } = render(
        <Radio.Group
          variant="primary-filled"
          theme="button"
          defaultValue="北京"
          options={[{ value: '上海', label: '上海' }, { value: '广州', label: '广州', disabled: true }, '北京', 1]}
        />,
      );
      expect(container.firstChild.firstChild).toHaveClass('t-radio-button');
    });

    describe('options', () => {
      it('renders labels and disabled options', () => {
        const { container } = getRadioGroupDefaultMount();
        expect(container.querySelectorAll('.t-radio').length).toBe(4);
        expect(container.querySelector('.custom-node')).toBeTruthy();
        expect(container.querySelectorAll('.t-radio.t-is-disabled').length).toBe(1);
      });

      it('options[array<RadioOption>]', () => {
        const { container } = render(
          <Radio.Group
            defaultValue="北京"
            options={[{ value: '上海', label: '上海' }, { value: '广州', label: '广州', disabled: true }, '北京', 1]}
          ></Radio.Group>,
        );
        fireEvent.click(container.firstChild.lastChild);
        expect(container.firstChild.lastChild).toHaveClass('t-is-checked');
      });
    });

    describe('variant', () => {
      it('variant[primary-filled] and options[array<RadioOption>]', () => {
        const { container } = render(
          <Radio.Group
            variant="primary-filled"
            defaultValue="北京"
            options={[{ value: '上海', label: '上海' }, { value: '广州', label: '广州', disabled: true }, '北京', 1]}
          />,
        );
        expect(container.firstChild.firstChild).toHaveClass('t-radio');
      });

      it('variant[primary-filled] - default radio theme', () => {
        const { container } = render(
          <Radio.Group
            variant="primary-filled"
            defaultValue="北京"
            options={[{ value: '上海', label: '上海' }, { value: '广州', label: '广州', disabled: true }, '北京', 1]}
          />,
        );
        expect(container.firstChild.firstChild).toHaveClass('t-radio');
      });

      (['outline', 'primary-filled', 'default-filled'] as const).forEach((item, index) => {
        it(`variant[${item}]`, () => {
          const { container } = render(<RadioGroup variant={item}></RadioGroup>);
          expect(container.firstChild).toHaveClass(variantClassNameList[index]);
        });
      });
    });

    describe('value', () => {
      it('value[string] - matching option input', () => {
        const { container } = getRadioGroupDefaultMount({ value: '2' });
        const domWrapper = container.querySelector('.t-radio.t-is-checked input') as HTMLInputElement;
        expect(domWrapper.value).toBe('2');
      });

      it('value[string] - matching child input', () => {
        const { container } = getRadioGroupKidsMount({ value: '2' });
        const domWrapper = container.querySelector('.t-radio.t-is-checked input') as HTMLInputElement;
        expect(domWrapper.value).toBe('2');
      });

      it('value[string] - children', () => {
        const { container } = render(
          <Radio.Group value="gz">
            <Radio value="gz">广州</Radio>
            <Radio value="sz" disabled>
              深圳
            </Radio>
          </Radio.Group>,
        );
        expect(container.firstChild.firstChild).toHaveClass('t-is-checked');
      });

      it('value[string] and options[array<string>]', () => {
        const { container } = render(<Radio.Group options={['北京', '广州']} value="北京"></Radio.Group>);
        expect(container.firstChild.firstChild).toHaveClass('t-is-checked');
      });

      it('value[number]', () => {
        const { container } = render(<Radio.Group options={[1, 2]} value={1}></Radio.Group>);
        expect(container.firstChild.firstChild).toHaveClass('t-is-checked');
      });
    });
  });

  describe('events', () => {
    describe('onChange', () => {
      it('pointer selection respects disabled options and groups', () => {
        const fn = vi.fn();
        const { container } = render(
          <Radio.Group defaultValue="sz" onChange={fn}>
            <Radio value="gz">广州</Radio>
            <Radio value="sz" disabled>
              深圳
            </Radio>
          </Radio.Group>,
        );
        fireEvent.click(container.firstChild.firstChild);
        expect(fn).toHaveBeenCalledTimes(1);

        const disabledOptionsFn = vi.fn();
        const { container: optionsContainer } = getRadioGroupDefaultMount(
          { disabled: true },
          { onChange: disabledOptionsFn },
        );
        fireEvent.click(optionsContainer.querySelector('.t-radio'));
        expect(disabledOptionsFn).not.toHaveBeenCalled();

        const disabledKidsFn = vi.fn();
        const { container: kidsContainer } = getRadioGroupKidsMount({ disabled: true }, { onChange: disabledKidsFn });
        fireEvent.click(kidsContainer.querySelector('.t-radio'));
        expect(disabledKidsFn).not.toHaveBeenCalled();
      });

      it.each(["O'Reilly", false, '42', 42])('keyboard selection preserves %j', (value) => {
        const onChange = vi.fn();
        const { getByText } = render(<Radio.Group options={[{ label: 'Choice', value }]} onChange={onChange} />);
        fireEvent.keyDown(getByText('Choice').closest('label'), {
          key: 'Enter',
        });
        expect(onChange).toHaveBeenLastCalledWith(value, expect.any(Object));
      });
    });
  });

  describe('scenarios', () => {
    describe('variant[primary-filled] and theme[button] background block', () => {
      const MOCK_SIZES = [
        { selector: '.t-radio-group', width: 300, height: 40, left: 0, top: 0 },
        {
          selector: '.t-radio-button:nth-child(1)',
          width: 60,
          height: 32,
          left: 4,
          top: 4,
        },
        {
          selector: '.t-radio-button:nth-child(2)',
          width: 60,
          height: 32,
          left: 68,
          top: 4,
        },
        {
          selector: '.t-radio-button:nth-child(3)',
          width: 60,
          height: 32,
          left: 132,
          top: 4,
        },
      ];

      // 根据选项索引获取对应按钮的尺寸数据
      const getButtonSize = (optionIndex: number) => {
        const buttonSelector = `.t-radio-button:nth-child(${optionIndex + 1})`;
        return MOCK_SIZES.find((size) => size.selector === buttonSelector);
      };

      const mockRadioGroupSizes = () => mockElementSizes(MOCK_SIZES);

      it('value and options remove the background block after clearing selection', async () => {
        const cleanup = mockRadioGroupSizes();

        const TestComponent = () => {
          const [value, setValue] = React.useState<string>('1');
          return (
            <>
              <Radio.Group variant="primary-filled" theme="button" value={value} options={['0', '1', '2']} />
              <button data-testid="clear-btn" onClick={() => setValue('')}>
                Clear
              </button>
            </>
          );
        };

        const { container, getByTestId } = render(<TestComponent />);

        const bgBlock = container.querySelector('.t-radio-group__bg-block') as HTMLElement;
        expect(bgBlock).toBeInTheDocument();

        const expectedSize = getButtonSize(1);
        expect(bgBlock.style.left).toBe(`${expectedSize.left}px`);
        expect(bgBlock.style.top).toBe(`${expectedSize.top}px`);
        expect(bgBlock.style.width).toBe(`${expectedSize.width}px`);
        expect(bgBlock.style.height).toBe(`${expectedSize.height}px`);

        await act(async () => {
          fireEvent.click(getByTestId('clear-btn'));
        });

        expect(container.querySelector('.t-radio-group__bg-block')).not.toBeInTheDocument();

        cleanup();
      });

      it('value and dynamic options position the background block after loading', async () => {
        const cleanup = mockRadioGroupSizes();

        const TestComponent = () => {
          const [value, setValue] = useState<string>('1');
          const [options, setOptions] = useState<string[]>(['0']);

          useEffect(() => {
            const timer = setTimeout(() => {
              setOptions(['0', '1', '2']);
            }, 100);
            return () => clearTimeout(timer);
          }, []);

          return (
            <Radio.Group<string>
              variant="primary-filled"
              theme="button"
              value={value}
              options={options}
              onChange={(val) => setValue(val)}
            />
          );
        };

        const { container } = render(<TestComponent />);

        expect(container.querySelector('.t-radio-group__bg-block')).not.toBeInTheDocument();

        await act(async () => {
          // eslint-disable-next-line no-promise-executor-return
          await new Promise((resolve) => setTimeout(resolve, 150));
        });

        const bgBlock = container.querySelector('.t-radio-group__bg-block') as HTMLElement;
        expect(bgBlock).toBeInTheDocument();

        const expectedSize = getButtonSize(1);
        expect(bgBlock.style.left).toBe(`${expectedSize.left}px`);
        expect(bgBlock.style.top).toBe(`${expectedSize.top}px`);
        expect(bgBlock.style.width).toBe(`${expectedSize.width}px`);
        expect(bgBlock.style.height).toBe(`${expectedSize.height}px`);

        cleanup();
      });

      it('value and options position the background block after hidden content becomes visible', async () => {
        const cleanup = mockRadioGroupSizes();

        let observerCallback: Function | null = null;
        mockIntersectionObserver(
          {},
          {
            observe: (element: Element, callback: Function) => {
              observerCallback = callback;
              if (!element.closest('[hidden]')) {
                callback([{ isIntersecting: true, target: element }]);
              }
            },
          },
        );

        const TestComponent = () => {
          const [activeNav, setActiveNav] = useState('nav1');
          const [value, setValue] = useState('1');

          const navList = [
            {
              id: 'nav1',
              component: <div>First Nav Content</div>,
            },
            {
              id: 'nav2',
              component: (
                <Radio.Group
                  variant="primary-filled"
                  theme="button"
                  value={value}
                  options={['0', '1', '2']}
                  onChange={(val) => setValue(val)}
                />
              ),
            },
          ];

          return (
            <>
              {navList.map((nav) => (
                <div key={nav.id}>
                  <button data-testid={`nav-${nav.id}`} onClick={() => setActiveNav(nav.id)}>
                    {nav.id}
                  </button>
                  <div data-testid={`content-${nav.id}`} hidden={nav.id !== activeNav}>
                    {nav.component}
                  </div>
                </div>
              ))}
            </>
          );
        };

        const { container, getByTestId } = render(<TestComponent />);

        await act(async () => {
          fireEvent.click(getByTestId('nav-nav2'));
        });

        if (observerCallback) {
          await act(async () => {
            const radioGroup = container.querySelector('.t-radio-group');
            observerCallback([{ isIntersecting: true, target: radioGroup }]);
          });
        }

        await act(async () => {
          // eslint-disable-next-line no-promise-executor-return
          await new Promise((resolve) => setTimeout(resolve, 100));
        });

        const bgBlock = container.querySelector('.t-radio-group__bg-block') as HTMLElement;
        expect(bgBlock).toBeInTheDocument();

        const expectedSize = getButtonSize(1);
        expect(bgBlock.style.left).toBe(`${expectedSize.left}px`);
        expect(bgBlock.style.top).toBe(`${expectedSize.top}px`);
        expect(bgBlock.style.width).toBe(`${expectedSize.width}px`);
        expect(bgBlock.style.height).toBe(`${expectedSize.height}px`);

        cleanup();
      });
    });
  });
});
