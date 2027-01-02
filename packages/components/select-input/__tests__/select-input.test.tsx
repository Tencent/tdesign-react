import React from 'react';
import {
  act,
  fireEvent,
  mockDelay,
  mockElementSizes,
  mockResizeObserver,
  render,
  vi,
  waitFor,
} from '@tdesign/internal-tests';

import { SelectInput } from '..';

import type { TdSelectInputProps } from '../type';

const OPTIONS = [
  { label: 'tdesign-vue', value: 1 },
  { label: 'tdesign-react', value: 2 },
  { label: 'tdesign-miniprogram', value: 3 },
  { label: 'tdesign-angular', value: '4' },
  { label: 'tdesign-mobile-vue', value: '5' },
  { label: 'tdesign-mobile-react', value: '6' },
];

function Panel() {
  return (
    <ul className="t-select-input__panel">
      {OPTIONS.map((item) => (
        <li key={item.value}>
          <img src="https://tdesign.gtimg.com/demo/demo-image-1.png" />
          {item.label}
        </li>
      ))}
    </ul>
  );
}

const multipleValue = [
  { label: 'tdesign-vue', value: 1 },
  { label: 'tdesign-react', value: 2 },
  { label: 'tdesign-miniprogram', value: 3 },
  { label: 'tdesign-mobile-vue', value: 4 },
  { label: 'tdesign-react-vue', value: 5 },
];

function getSelectInputMultipleMount(props?: Partial<TdSelectInputProps>, events?: Record<string, any>) {
  return render(
    <SelectInput value={multipleValue} multiple={true} panel={<Panel />} {...props} {...events}></SelectInput>,
  );
}

describe('SelectInput', () => {
  describe('props', () => {
    test('allowInput', () => {
      const { container } = render(<SelectInput allowInput={true}></SelectInput>);
      const domWrapper = container.querySelector('.t-input');
      expect(domWrapper.classList.contains('t-is-readonly')).toBeFalsy();
    });

    test('borderless', () => {
      // borderless default value is false
      const { container: container1 } = render(<SelectInput></SelectInput>);
      expect(container1.querySelector(`.${'t-select-input--borderless'}`)).toBeFalsy();
      // borderless = true
      const { container: container2 } = render(<SelectInput borderless={true}></SelectInput>);
      expect(container2.firstChild).toHaveClass('t-select-input--borderless');
      // borderless = false
      const { container: container3 } = render(<SelectInput borderless={false}></SelectInput>);
      expect(container3.querySelector(`.${'t-select-input--borderless'}`)).toBeFalsy();
    });

    test('clearable', async () => {
      const { container: emptyContainer } = render(<SelectInput clearable={true}></SelectInput>);
      fireEvent.mouseEnter(emptyContainer.querySelector('.t-input'));
      await mockDelay();
      expect(emptyContainer.querySelector('.t-input__suffix-clear')).toBeFalsy();

      const { container: singleContainer } = render(
        <SelectInput value={'tdesign'} clearable={true} allowInput></SelectInput>,
      );
      fireEvent.mouseEnter(singleContainer.querySelector('.t-input'));
      await mockDelay();
      expect(singleContainer.querySelector('.t-input__suffix-clear')).toBeTruthy();

      const { container: multipleContainer } = render(
        <SelectInput value={['tdesign']} multiple={true} clearable={true}></SelectInput>,
      );
      fireEvent.mouseEnter(multipleContainer.querySelector('.t-input'));
      await mockDelay();
      expect(multipleContainer.querySelector('.t-tag-input__suffix-clear')).toBeTruthy();
    });

    test('disabled', () => {
      // disabled default value is
      const wrapper1 = render(<SelectInput></SelectInput>);
      const container1 = wrapper1.container.querySelector('.t-input');
      expect(container1.querySelector(`.${'t-is-disabled'}`)).toBeFalsy();
      // disabled = true
      const wrapper2 = render(<SelectInput disabled={true}></SelectInput>);
      const container2 = wrapper2.container.querySelector('.t-input');
      expect(container2).toHaveClass('t-is-disabled');
      // disabled = false
      const wrapper3 = render(<SelectInput disabled={false}></SelectInput>);
      const container3 = wrapper3.container.querySelector('.t-input');
      expect(container3.querySelector(`.${'t-is-disabled'}`)).toBeFalsy();
    });

    test('loading', () => {
      const { container } = render(<SelectInput loading={true}></SelectInput>);
      expect(container.querySelector('.t-loading')).toBeTruthy();
    });

    test('multiple', () => {
      // multiple default value is false
      const { container } = render(<SelectInput></SelectInput>);
      expect(container.querySelector('.t-tag-input')).toBeFalsy();
      // multiple = false
      const { container: container1 } = render(<SelectInput multiple={false}></SelectInput>);
      expect(container1.querySelector('.t-tag-input')).toBeFalsy();
      // multiple = true
      const { container: container2 } = render(<SelectInput multiple={true}></SelectInput>);
      expect(container2.querySelector('.t-tag-input')).toBeTruthy();
    });

    test('placeholder', () => {
      const wrapper = render(<SelectInput placeholder={'This is SelectInput placeholder'}></SelectInput>);
      const container = wrapper.container.querySelector('input');
      expect(container.getAttribute('placeholder')).toBe('This is SelectInput placeholder');
    });

    const statusClassNameList = [{ 't-is-default': false }, 't-is-success', 't-is-warning', 't-is-error'];
    (['default', 'success', 'warning', 'error'] as TdSelectInputProps['status'][]).forEach((item, index) => {
      test(`status[${item}]`, () => {
        const wrapper = render(<SelectInput status={item}></SelectInput>);
        const container = wrapper.container.querySelector('.t-input');
        if (typeof statusClassNameList[index] === 'string') {
          expect(container).toHaveClass(statusClassNameList[index]);
        } else if (typeof statusClassNameList[index] === 'object') {
          const classNameKey = Object.keys(statusClassNameList[index])[0];
          expect(container.querySelector(`.${classNameKey}`)).toBeFalsy();
        }
      });
    });

    test('tips[string]', () => {
      const { container } = render(<SelectInput tips="this is a tip"></SelectInput>);
      expect(container.querySelectorAll('.t-input__tips').length).toBe(1);
    });

    test('collapsedItems[TNode]', () => {
      const { container } = getSelectInputMultipleMount({
        collapsedItems: <span className="custom-node">TNode</span>,
        minCollapsedNum: 3,
      });
      expect(container.querySelector('.custom-node')).toBeTruthy();
    });

    test('collapsedItems[function]', () => {
      const fn = vi.fn();
      getSelectInputMultipleMount({ collapsedItems: fn, minCollapsedNum: 3 });
      expect(fn).toHaveBeenCalled();
      expect(fn.mock.calls[0][0].count).toBe(2);
    });

    test('label[TNode]', () => {
      const { container } = render(<SelectInput label={<span className="custom-node">TNode</span>}></SelectInput>);
      expect(container.querySelector('.custom-node')).toBeTruthy();
    });

    test('label[string]', () => {
      const text = 'test-label';
      const { getByText } = render(<SelectInput label={text} />);
      expect(getByText(text)).toBeTruthy();
    });

    test('panel', () => {
      const { container } = render(<SelectInput panel={<span className="custom-node">TNode</span>}></SelectInput>);
      fireEvent.click(container.querySelector('.t-input'));
      const customNodeDom = document.querySelector('.custom-node');
      expect(customNodeDom).toBeTruthy();
    });

    test('suffix', () => {
      const { container } = render(<SelectInput suffix={<span className="custom-node">TNode</span>}></SelectInput>);
      expect(container.querySelector('.custom-node')).toBeTruthy();
    });

    test('suffixIcon', () => {
      const { container } = render(<SelectInput suffixIcon={<span className="custom-node">TNode</span>}></SelectInput>);
      expect(container.querySelector('.custom-node')).toBeTruthy();
    });

    test('tag[TNode]', () => {
      const { container } = render(
        <SelectInput
          tag={<span className="custom-node">TNode</span>}
          multiple={true}
          value={['tdesign-vue']}
        ></SelectInput>,
      );
      expect(container.querySelector('.custom-node')).toBeTruthy();
    });

    test('tag[function]', () => {
      const fn = vi.fn();
      render(<SelectInput tag={fn} multiple={true} value={['tdesign-vue']}></SelectInput>);
      expect(fn).toHaveBeenCalled();
      expect(fn.mock.calls[0][0].value).toBe('tdesign-vue');
    });

    test('prefixIcon', async () => {
      const text = 'test-prefixIcon';
      const { getByText } = await render(<SelectInput prefixIcon={<span>{text}</span>} />);
      expect(getByText(text)).toBeTruthy();
    });

    test('readonly by default', () => {
      const { container } = render(<SelectInput />);
      expect(container.querySelector('input')).toHaveAttribute('readonly');
    });
  });

  describe('scenarios', () => {
    test('matches the trigger or panel width while resizing and reopening with a scrollbar', async () => {
      let triggerWidth = 120;
      let notifyResize: () => void;
      const scrollbarWidth = 17;
      const getContentWidth = (popup: HTMLElement) => {
        const content = popup.firstElementChild as HTMLElement;
        const panel = content.firstElementChild as HTMLElement;
        return parseFloat(content.style.width || panel.style.width);
      };
      const restoreObserver = mockResizeObserver(
        {},
        {
          observe: (element, callback) => {
            if (element.matches('.t-input__wrap')) notifyResize = () => callback([{ target: element }]);
          },
        },
      );
      const restoreSizes = mockElementSizes([
        { selector: '.t-input__wrap', width: () => triggerWidth },
        {
          selector: '.t-popup',
          width: (popup: HTMLElement) => getContentWidth(popup) + scrollbarWidth,
          scrollWidth: getContentWidth,
        },
      ]);
      const selectInput = (popupVisible: boolean, panelWidth: number) => (
        <SelectInput
          popupVisible={popupVisible}
          panel={<div style={{ width: panelWidth }} />}
          popupProps={{ overlayStyle: { overflowY: 'scroll' } }}
        />
      );

      try {
        const { rerender } = render(selectInput(true, 260));
        const content = document.querySelector('.t-popup__content');
        const expectWidth = (width: number) => waitFor(() => expect(content).toHaveStyle({ width: `${width}px` }));
        await expectWidth(260);

        triggerWidth = 360;
        act(() => notifyResize());
        await expectWidth(343);

        triggerWidth = 120;
        act(() => notifyResize());
        await expectWidth(260);

        rerender(selectInput(false, 180));
        await waitFor(() => expect(content.parentElement).toHaveStyle({ display: 'none' }));
        rerender(selectInput(true, 180));
        await expectWidth(180);
      } finally {
        restoreSizes();
        restoreObserver();
      }
    });
  });
});
