import React from 'react';
import { fireEvent, render, vi } from '@tdesign/internal-tests';

import List from '../List';

const { ListItem, ListItemMeta } = List;

describe('List', () => {
  const data = [
    { id: 1, content: '列表内容列表内容列表内容' },
    { id: 2, content: '列表内容列表内容列表内容' },
    { id: 3, content: '列表内容列表内容列表内容' },
    { id: 4, content: '列表内容列表内容列表内容' },
  ];

  describe('props', () => {
    test('asyncLoading[loading]', () => {
      const { container } = render(<List asyncLoading="loading" />);

      expect(container.querySelector('.t-loading')).not.toBeNull();
      expect(container.querySelector('.t-loading')).toBeInTheDocument();
    });

    test('header[string] and footer[string]', () => {
      const header = 'header content';
      const footer = 'footer content';
      const { queryByText } = render(<List header={header} footer={footer} />);

      expect(queryByText(header)).toBeInTheDocument();
      expect(queryByText(footer)).toBeInTheDocument();
    });
  });

  describe('events', () => {
    test('onScroll', () => {
      const fn = vi.fn();
      const { container } = render(
        <List
          style={{
            height: '10px',
            overflow: 'auto',
          }}
          onScroll={fn}
        >
          {data.map((val) => (
            <ListItem key={val.id}>{val.content}</ListItem>
          ))}
        </List>,
      );
      fireEvent.scroll(container.firstChild);
      expect(fn).toHaveBeenCalled();
    });

    test('onLoadMore', () => {
      const clickFn = vi.fn();
      const { container, queryByText } = render(
        <List
          asyncLoading="load-more"
          onLoadMore={() => {
            clickFn();
          }}
        >
          {data.map((val) => (
            <ListItem key={val.id}>{val.content}</ListItem>
          ))}
        </List>,
      );
      expect(container.querySelector('.t-list__load--load-more')).toBeInTheDocument();
      expect(queryByText('点击加载更多')).toBeInTheDocument();
      fireEvent.click(queryByText('点击加载更多'));
      expect(clickFn).toHaveBeenCalledTimes(1);
    });
  });

  describe('scenarios', () => {
    test('virtual scroll derives visibleData synchronously on first render frame when items change', () => {
      let firstFrameText = '';
      let capture = false;

      function Wrapper({ prefix }: { prefix: string }) {
        const ref = React.useRef<HTMLDivElement>(null);
        React.useLayoutEffect(() => {
          if (!capture || !ref.current) return;
          capture = false;
          firstFrameText = ref.current.textContent || '';
        });
        return (
          <div ref={ref}>
            <List
              style={{ height: 300 }}
              scroll={{
                type: 'virtual',
                rowHeight: 40,
                bufferSize: 10,
                threshold: 20,
              }}
            >
              {Array.from({ length: 120 }, (_, i) => (
                <ListItem key={`${prefix}-${i}`}>{`${prefix}-${i}`}</ListItem>
              ))}
            </List>
          </div>
        );
      }

      const { container, rerender } = render(<Wrapper prefix="ModeA" />);
      expect(container.textContent).toContain('ModeA-0');

      capture = true;
      rerender(<Wrapper prefix="ModeB" />);

      expect(firstFrameText).toContain('ModeB-0');
      expect(firstFrameText).not.toContain('ModeA-0');
    });
  });
});

describe('ListItem', () => {
  describe('props', () => {
    test('content and children', () => {
      const contextText = 'content render';
      const { container } = render(<ListItem content={<div id="content_id">{contextText}</div>} />);

      const { container: childContainer } = render(
        <ListItem>
          <div id="child_test">{contextText}</div>
        </ListItem>,
      );

      expect(container.querySelector('#content_id')).not.toBeNull();
      expect(container.querySelector('#content_id')).toBeInTheDocument();
      expect(childContainer.querySelector('#child_test')).not.toBeNull();
      expect(childContainer.querySelector('#child_test')).toBeInTheDocument();
    });

    test('action[TNode]', () => {
      const { queryByText } = render(<ListItem action={<span>操作1</span>} />);

      expect(queryByText('操作1')).not.toBeNull();
      expect(queryByText('操作1')).toBeInTheDocument();
    });
  });
});

describe('ListItemMeta', () => {
  describe('props', () => {
    const imgSrc = 'https://tdesign.gtimg.com/site/images/list-icon.png';
    const description = 'Test Description';
    test('image[string]', () => {
      const { container } = render(<ListItemMeta image={imgSrc} />);

      expect(container.querySelector('img')).not.toBeNull();
      expect(container.querySelector('img')).toBeInTheDocument();
    });

    test('description[string]', () => {
      const { queryByText } = render(<ListItemMeta description={description} />);

      expect(queryByText(description)).not.toBeNull();
      expect(queryByText(description)).toBeInTheDocument();
    });

    test('image[TNode]', () => {
      const Img = () => <img id="img_test" src={imgSrc} alt="test img" />;
      const { container } = render(<ListItemMeta image={<Img />} />);

      expect(container.querySelector('#img_test')).not.toBeNull();
      expect(container.querySelector('#img_test')).toBeInTheDocument();
    });

    test('description[TNode]', () => {
      const Description = () => <div id="description_test">{description}</div>;
      const { container } = render(<ListItemMeta description={<Description />} />);

      expect(container.querySelector('#description_test')).not.toBeNull();
      expect(container.querySelector('#description_test')).toBeInTheDocument();
    });
  });
});
