import React from 'react';
import { fireEvent, mockTimeout, render } from '@tdesign/internal-tests';

import { Notification, NotificationPlugin } from '../index';

describe('Notification', () => {
  describe('props', () => {
    it('title', () => {
      const titleText = '标题';
      const { container } = render(<Notification title={titleText} />);
      expect(container.querySelector('.t-notification__title')).toHaveTextContent(titleText);
    });

    it('content[TNode]', () => {
      const { getByTestId } = render(<Notification content={<div data-testid="content">内容</div>} />);
      expect(getByTestId('content')).toHaveTextContent('内容');
    });

    it('closeBtn[TNode]', () => {
      const { getByTestId } = render(<Notification closeBtn={<div data-testid="close">关闭</div>} />);
      expect(getByTestId('close')).toHaveTextContent('关闭');
    });

    it('footer[TNode]', () => {
      const { getByTestId } = render(<Notification footer={<div data-testid="footer">确定</div>} />);
      expect(getByTestId('footer')).toBeInTheDocument();
    });

    it('default - mount and unmount', () => {
      const wrapper = render(<Notification />);
      expect(() => wrapper.unmount()).not.toThrow();
    });
  });

  describe('instanceFunctions', () => {
    it('info, success, warning and error apply the corresponding themes', async () => {
      NotificationPlugin.closeAll();

      await NotificationPlugin.info({});
      await NotificationPlugin.success({});
      await NotificationPlugin.warning({});
      await NotificationPlugin.error({});

      await mockTimeout(() => expect(document.querySelectorAll('.t-notification .t-is-info').length).toBe(1), 100);
      await mockTimeout(() => expect(document.querySelectorAll('.t-notification .t-is-success').length).toBe(1), 100);
      await mockTimeout(() => expect(document.querySelectorAll('.t-notification .t-is-warning').length).toBe(1), 100);
      await mockTimeout(() => expect(document.querySelectorAll('.t-notification .t-is-error').length).toBe(1), 100);
    });

    it('duration closes the notification automatically', async () => {
      NotificationPlugin.closeAll();

      await NotificationPlugin.info({ duration: 1000 });

      await mockTimeout(() => expect(document.querySelectorAll('.t-notification').length).toBe(1), 100);

      await mockTimeout(() => expect(document.querySelectorAll('.t-notification').length).toBe(0), 1200);
    });

    it('closeBtn closes the notification when clicked', async () => {
      NotificationPlugin.closeAll();

      await NotificationPlugin.info({
        closeBtn: <span id="close_button">关闭</span>,
      });

      await mockTimeout(() => {
        fireEvent.click(document.querySelector('#close_button'));
        return expect(document.querySelectorAll('.t-notification').length).toBe(0);
      }, 300);
    });

    it('close dismisses a notification by instance or promise', async () => {
      NotificationPlugin.closeAll();

      const notification = await NotificationPlugin.info({});
      await mockTimeout(() => expect(document.querySelectorAll('.t-notification').length).toBe(1), 100);
      notification.close();
      await mockTimeout(() => expect(document.querySelectorAll('.t-notification').length).toBe(0), 100);

      const notificationPromise = NotificationPlugin.info({});

      await notificationPromise;

      await mockTimeout(() => expect(document.querySelectorAll('.t-notification').length).toBe(1), 100);
      await NotificationPlugin.close(notificationPromise);
      await mockTimeout(() => expect(document.querySelectorAll('.t-notification').length).toBe(0), 100);
    });

    it('placement creates a container at each specified position', async () => {
      NotificationPlugin.closeAll();

      await NotificationPlugin.info({ placement: 'top-left' });
      await NotificationPlugin.info({ placement: 'top-right' });
      await NotificationPlugin.info({ placement: 'bottom-left' });
      await NotificationPlugin.info({ placement: 'bottom-right' });

      await mockTimeout(() => expect(document.querySelectorAll('.t-notification__show--top-left').length).toBe(1), 100);
      await mockTimeout(
        () => expect(document.querySelectorAll('.t-notification__show--top-right').length).toBe(1),
        100,
      );
      await mockTimeout(
        () => expect(document.querySelectorAll('.t-notification__show--bottom-left').length).toBe(1),
        100,
      );
      await mockTimeout(
        () => expect(document.querySelectorAll('.t-notification__show--bottom-right').length).toBe(1),
        100,
      );
    });
  });
});
