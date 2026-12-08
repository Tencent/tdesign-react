import React from 'react';
import { fireEvent, render, vi } from '@test/utils';

import { Collapse } from '..';

const { Panel } = Collapse;

const panelContent = '这部分是每个折叠面板折叠或展开的内容';

describe('Collapse', () => {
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
    test('uses zero as an explicit panel value', () => {
      const onChange = vi.fn();
      const { getByText } = render(
        <Collapse value={[0]} onChange={onChange}>
          <Panel header="Zero panel" value={0}>
            Zero content
          </Panel>
          <Panel header="Default panel">Default content</Panel>
        </Collapse>,
      );
      expect(getByText('Zero content').closest('.t-collapse-panel__body')).not.toHaveClass(
        't-collapse-panel__body--collapsed',
      );
      fireEvent.click(getByText('Zero panel'));
      expect(onChange).toHaveBeenLastCalledWith([], expect.any(Object));
    });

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
