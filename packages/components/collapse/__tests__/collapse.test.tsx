import React from 'react';
import { fireEvent, render, vi } from '@tdesign/internal-tests';

import { Collapse } from '..';

import type { CollapseValue } from '..';

const { Panel } = Collapse;

const panelContent = '这部分是每个折叠面板折叠或展开的内容';

describe('Collapse', () => {
  describe('props', () => {
    test('value[array<string>/array<number>/array<string | number>]', () => {
      const panelValues = [0, 3, '', '0', 'panel'];
      const values: CollapseValue[] = [[], [0], [3], [''], ['0'], ['panel'], [0, '0', 'panel']];

      values.forEach((value) => {
        const onChange = vi.fn();
        const { getByText, unmount } = render(
          <Collapse value={value} onChange={onChange}>
            {panelValues.map((panelValue, index) => (
              <Panel key={`${typeof panelValue}-${panelValue}`} header={`Panel ${index}`} value={panelValue}>
                {`Content ${index}`}
              </Panel>
            ))}
            <Panel header="Default panel">Default content</Panel>
          </Collapse>,
        );

        panelValues.forEach((panelValue, index) => {
          const body = getByText(`Content ${index}`).closest('.t-collapse-panel__body');
          if (value.includes(panelValue)) {
            expect(body).not.toHaveClass('t-collapse-panel__body--collapsed');
          } else {
            expect(body).toHaveClass('t-collapse-panel__body--collapsed');
          }
        });
        expect(getByText('Default content').closest('.t-collapse-panel__body')).toHaveClass(
          't-collapse-panel__body--collapsed',
        );

        const clickedValue = value[0] ?? panelValues[0];
        const nextValue = value.includes(clickedValue)
          ? value.filter((item) => item !== clickedValue)
          : [...value, clickedValue];
        fireEvent.click(getByText(`Panel ${panelValues.indexOf(clickedValue)}`));
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledWith(nextValue, expect.any(Object));

        unmount();
      });
    });
  });

  describe('events', () => {
    test('onChange', async () => {
      const onChange = vi.fn();
      const CollapseTest = () => (
        <Collapse defaultExpandAll defaultValue={['default']} onChange={onChange}>
          <Panel header="这是一个折叠标题" value="default">
            {panelContent}
          </Panel>
        </Collapse>
      );
      const { container } = render(<CollapseTest />);

      const element = container.querySelector('.t-collapse-panel__header');
      expect(element).not.toBeNull();

      fireEvent.click(element);
      expect(onChange).toHaveBeenCalled();
    });
  });

  describe('scenarios', () => {
    test('defaultExpandAll with defaultValue toggles panel visibility', async () => {
      const CollapseTest = () => (
        <Collapse defaultExpandAll defaultValue={['default']}>
          <Panel header="这是一个折叠标题" value="default">
            {panelContent}
          </Panel>
        </Collapse>
      );
      const { container } = render(<CollapseTest />);

      const element = container.querySelector('.t-collapse-panel__header');
      expect(element).not.toBeNull();

      fireEvent.click(element);
      expect(document.querySelector('.t-collapse-panel__body--collapsed')).toBeNull();

      fireEvent.click(element);
      expect(document.querySelector('.t-collapse-panel__body--collapsed')).not.toBeNull();
    });
  });
});
