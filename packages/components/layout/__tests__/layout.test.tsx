import React from 'react';
import { render } from '@tdesign/internal-tests';

import Layout from '../index';

const { Header, Content, Footer, Aside } = Layout;

describe('Layout', () => {
  describe('props', () => {
    it('direction[horizontal]', () => {
      const { container } = render(<Layout direction="horizontal" />);
      const layoutElement = container.querySelector('.t-layout');
      expect(layoutElement).not.toBeNull();
      const horizontal = container.querySelector('.t-layout__direction-horizontal');
      expect(horizontal).not.toBeNull();
    });

    it('children - updates the layout when a sidebar is added', () => {
      const { container, rerender } = render(
        <Layout>
          <Header>header</Header>
          <Content>body</Content>
          <Footer>footer</Footer>
        </Layout>,
      );
      expect(container.firstChild).not.toHaveClass('t-layout--with-sider');
      expect(container.querySelector('header')).toHaveTextContent('header');
      expect(container.querySelector('main')).toHaveTextContent('body');
      expect(container.querySelector('footer')).toHaveTextContent('footer');

      rerender(
        <Layout>
          <Aside>sidebar</Aside>
          <Content>body</Content>
        </Layout>,
      );
      expect(container.firstChild).toHaveClass('t-layout--with-sider');
      expect(container.querySelector('aside')).toHaveTextContent('sidebar');
    });
  });
});
