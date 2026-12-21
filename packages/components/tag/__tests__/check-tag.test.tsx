import React from 'react';
import { render } from '@tdesign/internal-tests';

import { CheckTag } from '..';

describe('CheckTag', () => {
  describe('props', () => {
    it('content[TNode] and children[TNode]', () => {
      const node = <span className="custom-node">TNode</span>;
      const contentWrapper = render(<CheckTag content={node} />);
      const childrenWrapper = render(<CheckTag>{node}</CheckTag>);

      expect(contentWrapper.container.querySelector('.custom-node')).toBeTruthy();
      expect(childrenWrapper.container.querySelector('.custom-node')).toBeTruthy();
    });
  });
});
