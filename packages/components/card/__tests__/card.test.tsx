import React from 'react';
import { render } from '@tdesign/internal-tests';

import Avatar from '../../avatar';
import Card from '../Card';

const cover = 'https://tdesign.gtimg.com/site/source/card-demo.png';
const avatar = 'https://tdesign.gtimg.com/site/avatar.jpg';

describe('Card', () => {
  describe('props', () => {
    it('title[TNode]', () => {
      const { container } = render(<Card title="标题"></Card>);
      expect(container.querySelector('.t-card__title')).toBeInTheDocument();
      expect(container.querySelector('.t-card__title').innerHTML).toBe('标题');
    });

    it('subtitle[TNode]', () => {
      const { container } = render(<Card subtitle="副标题"></Card>);
      expect(container.querySelector('.t-card__subtitle')).toBeInTheDocument();
      expect(container.querySelector('.t-card__subtitle').innerHTML).toBe('副标题');
    });

    it('description[TNode]', () => {
      const { container } = render(<Card description="这是一段描述"></Card>);
      expect(container.querySelector('.t-card__description')).toBeInTheDocument();
      expect(container.querySelector('.t-card__description').innerHTML).toBe('这是一段描述');
    });

    it('cover[string]', () => {
      const { container } = render(<Card cover={cover}></Card>);
      expect(container.querySelector('.t-card__cover')).toBeInTheDocument();
      expect(container.querySelector('img').getAttribute('src')).toBe(cover);
    });

    it('header[TNode]', () => {
      const { container } = render(<Card header></Card>);
      expect(container.querySelector('.t-card__header')).toBeInTheDocument();
    });

    it('loading[TNode]', () => {
      const { container } = render(<Card loading></Card>);
      expect(container.querySelector('.t-loading')).toBeInTheDocument();
    });

    it('loadingProps[object]', () => {
      const customProps = {
        text: 'TDesign努力加载中...',
      };
      const { container } = render(
        <Card
          title="自定义loadingProps Card"
          loading={true}
          bordered
          style={{ width: '400px' }}
          loadingProps={customProps}
        ></Card>,
      );
      expect(container.querySelector('.t-loading')).toBeInTheDocument();
      expect(container.querySelector('.t-loading__text').textContent).toBe('TDesign努力加载中...');
    });

    it('avatar[TNode]', () => {
      const { container } = render(<Card avatar={<Avatar image={avatar} />}></Card>);
      expect(container.querySelector('.t-avatar')).toBeInTheDocument();
      expect(container.querySelector('.t-card__avatar')).toBeInTheDocument();
    });

    it('footer[TNode]', () => {
      const { container } = render(<Card footer={<div>底部</div>}></Card>);
      expect(container.querySelector('.t-card__footer')).toBeInTheDocument();
      expect(container.querySelector('.t-card__footer').textContent).toBe('底部');
    });

    it('actions[TNode]', () => {
      const { container } = render(<Card actions={<div>操作</div>}></Card>);
      expect(container.querySelector('.t-card__actions')).toBeInTheDocument();
      expect(container.querySelector('.t-card__actions').textContent).toBe('操作');
    });

    it('headerClassName[string] and headerStyle[Styles]', () => {
      const { container } = render(
        <Card header headerClassName="test-header-class-name" headerStyle={{ height: '100px' }}></Card>,
      );
      const headerEle = container.querySelector('.t-card__header');
      expect(headerEle).toHaveClass('test-header-class-name');
      expect(window.getComputedStyle(headerEle).height).toBe(`100px`);
    });

    it('footerClassName[string] and footerStyle[Styles]', () => {
      const { container } = render(
        <Card
          footerClassName="test-footer-class-name"
          footerStyle={{ height: '100px' }}
          footer={<div>底部</div>}
        ></Card>,
      );
      const footerEle = container.querySelector('.t-card__footer');
      expect(footerEle).toHaveClass('test-footer-class-name');
      expect(window.getComputedStyle(footerEle).height).toBe(`100px`);
    });

    it('bodyClassName[string] and bodyStyle[Styles]', () => {
      const { container } = render(
        <Card bodyClassName="test-body-class-name" bodyStyle={{ height: '100px' }}>
          <div>body</div>
        </Card>,
      );
      const bodyEle = container.querySelector('.test-body-class-name');
      expect(bodyEle).not.toBeNull();
      expect(window.getComputedStyle(bodyEle).height).toBe(`100px`);
    });
  });
});
