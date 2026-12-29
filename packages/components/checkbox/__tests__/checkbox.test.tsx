import React from 'react';
import { fireEvent, render, vi } from '@tdesign/internal-tests';

import Checkbox from '../Checkbox';

describe('Checkbox', () => {
  describe('props', () => {
    it('defaultChecked[boolean]', () => {
      const { container } = render(<Checkbox defaultChecked={true}></Checkbox>);
      expect(container.firstChild).toHaveClass('t-checkbox', 't-is-checked');
    });

    it('indeterminate[boolean]', () => {
      const { container } = render(<Checkbox indeterminate={true}></Checkbox>);
      expect(container.firstChild).toHaveClass('t-is-indeterminate');
    });

    it('label[TNode]', () => {
      const { queryByText } = render(<Checkbox label="选中项"></Checkbox>);
      expect(queryByText('选中项')).toBeInTheDocument();
    });

    it('checked[boolean] and children[TNode]', () => {
      const { container, queryByText } = render(<Checkbox checked={true}>选中项</Checkbox>);
      expect(container.firstChild).toHaveClass('t-checkbox', 't-is-checked');
      expect(queryByText('选中项')).toBeInTheDocument();
    });

    it('disabled[boolean]', () => {
      const { container } = render(<Checkbox disabled={true}></Checkbox>);
      expect(container.firstChild).toHaveClass('t-is-disabled');
    });
  });

  describe('events', () => {
    it('onChange', () => {
      const fn = vi.fn();
      const { container } = render(<Checkbox disabled={true} onChange={fn}></Checkbox>);
      fireEvent.click(container.firstChild);
      expect(fn).toHaveBeenCalledTimes(0);
    });
  });
});
