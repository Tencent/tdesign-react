import React from 'react';
import { createPortal } from 'react-dom';
import { act, fireEvent, render, screen, vi, waitFor } from '@tdesign/internal-tests';

import Input from '../../input';
import Form from '../index';

import type { FormInstanceFunctions, FormProps, FormProviderProps } from '../index';

const { FormItem, Provider } = Form;
type SubmitHandler = NonNullable<FormProviderProps['onFormSubmit']>;

function SubmitForm({ name, children, ...props }: FormProps) {
  return (
    <Form {...props} name={name}>
      {children}
      <button type="submit">Submit {name}</button>
    </Form>
  );
}

describe('Form.Provider', () => {
  test('notifies the provider only after the form passes validation', async () => {
    const onSubmit = vi.fn();
    const onFormSubmit = vi.fn();
    render(
      <Provider onFormSubmit={onFormSubmit}>
        <SubmitForm name="checkout" onSubmit={onSubmit}>
          <FormItem name="email" rules={[{ required: true, message: 'Enter an email address' }]}>
            <Input placeholder="Email" />
          </FormItem>
        </SubmitForm>
      </Provider>,
    );
    const submit = screen.getByRole('button', { name: 'Submit checkout' });
    fireEvent.click(submit);
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onFormSubmit).not.toHaveBeenCalled();

    fireEvent.change(screen.getByPlaceholderText('Email'), {
      target: { value: 'alex@example.com' },
    });
    fireEvent.click(submit);
    await waitFor(() =>
      expect(onFormSubmit).toHaveBeenCalledWith('checkout', { email: 'alex@example.com' }, expect.anything()),
    );
  });

  test('uses the form name for coordination and the DOM id for external buttons', async () => {
    const onSearch = vi.fn();
    const onFormSubmit = vi.fn<SubmitHandler>();
    render(
      <Provider onFormSubmit={onFormSubmit}>
        <Form id="search-form" onSubmit={onSearch} />
        <Form id="order-form" name="order" />
        <button type="submit" form="search-form">
          Search
        </button>
        <button type="submit" form="order-form">
          Place order
        </button>
      </Provider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => expect(onSearch).toHaveBeenCalledTimes(1));
    expect(onFormSubmit).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Place order' }));
    await waitFor(() => expect(onFormSubmit).toHaveBeenCalledTimes(1));
    const [name, , { forms }] = onFormSubmit.mock.calls[0];
    expect(name).toBe('order');
    expect(Object.keys(forms)).toEqual(['order']);
  });

  test('reports programmatic submissions', async () => {
    const form = React.createRef<FormInstanceFunctions>();
    const onFormSubmit = vi.fn();
    render(
      <Provider onFormSubmit={onFormSubmit}>
        <Form ref={form} name="settings" initialData={{ theme: 'dark' }}>
          <FormItem name="theme">
            <Input />
          </FormItem>
        </Form>
      </Provider>,
    );
    await act(async () => form.current.submit());
    expect(onFormSubmit).toHaveBeenCalledWith('settings', { theme: 'dark' }, expect.anything());
  });

  test('notifies the page before the root, with forms scoped to each provider', async () => {
    const root = vi.fn<SubmitHandler>();
    const profilePage = vi.fn<SubmitHandler>();
    const billingPage = vi.fn<SubmitHandler>();
    render(
      <Provider onFormSubmit={root}>
        <SubmitForm name="search" />
        <Provider onFormSubmit={profilePage}>
          <SubmitForm name="profile" />
        </Provider>
        <Provider onFormSubmit={billingPage}>
          <SubmitForm name="billing" />
        </Provider>
      </Provider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Submit profile' }));
    await waitFor(() => expect(root).toHaveBeenCalledTimes(1));
    expect(profilePage).toHaveBeenCalledTimes(1);
    expect(billingPage).not.toHaveBeenCalled();
    expect(profilePage.mock.invocationCallOrder[0]).toBeLessThan(root.mock.invocationCallOrder[0]);
    expect(Object.keys(profilePage.mock.calls[0][2].forms)).toEqual(['profile']);
    expect(Object.keys(root.mock.calls[0][2].forms).sort()).toEqual(['billing', 'profile', 'search']);
  });

  test('updates the root form list when a page form is renamed or removed', async () => {
    const onFormSubmit = vi.fn<SubmitHandler>();
    const tree = (name?: string) => (
      <Provider onFormSubmit={onFormSubmit}>
        <SubmitForm name="summary" />
        {name && (
          <Provider>
            <SubmitForm name={name} />
          </Provider>
        )}
      </Provider>
    );
    const { rerender } = render(tree('profile'));
    async function submitSummary() {
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Submit summary' }));
      });
      return Object.keys(onFormSubmit.mock.lastCall[2].forms).sort();
    }

    expect(await submitSummary()).toEqual(['profile', 'summary']);
    rerender(tree('shipping'));
    expect(await submitSummary()).toEqual(['shipping', 'summary']);
    rerender(tree());
    expect(await submitSummary()).toEqual(['summary']);
  });

  test('reports a dialog form submitted through a portal', async () => {
    const onFormSubmit = vi.fn();
    const onOrderSubmit = vi.fn();
    render(
      <Provider onFormSubmit={onFormSubmit}>
        <SubmitForm name="order" onSubmit={onOrderSubmit}>
          {createPortal(<SubmitForm name="address" />, document.body)}
        </SubmitForm>
      </Provider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Submit address' }));
    await waitFor(() => expect(onFormSubmit).toHaveBeenCalledWith('address', {}, expect.anything()));
    expect(onOrderSubmit).not.toHaveBeenCalled();
  });
});
