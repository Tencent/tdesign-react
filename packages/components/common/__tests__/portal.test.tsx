import React from 'react';
import { render } from '@tdesign/internal-tests';

import Portal from '../Portal';

describe('Portal', () => {
  describe('scenarios', () => {
    it('mounts children in the document and removes them on unmount', () => {
      const { unmount } = render(
        <Portal>
          <div id="portal">Hello World</div>
        </Portal>,
      );

      expect(document.querySelector('#portal')).toBeInTheDocument();
      unmount();
      expect(document.querySelector('#portal')).toBeNull();
    });
  });
});
