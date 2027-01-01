import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import { ActionProvider, DataProvider, useActions } from '../contexts';
import { tdesignRegistry } from '../registry';
import { JsonRenderActivityRenderer } from '../renderer/JsonRenderActivityRenderer';

const content = {
  root: 'save',
  elements: { save: { type: 'Button', props: { label: 'Save', action: 'save' }, children: [] } },
};

describe('ActionProvider', () => {
  it('runs the latest actionHandlers after they change', async () => {
    const first = vi.fn();
    const second = vi.fn();
    const ui = (save: () => void) => (
      <JsonRenderActivityRenderer
        activityType="json-render"
        messageId="1"
        content={content as any}
        registry={tdesignRegistry}
        actionHandlers={{ save }}
      />
    );

    const { rerender } = render(ui(first));
    rerender(ui(second));
    fireEvent.click(screen.getByText('Save'));

    await waitFor(() => expect(second).toHaveBeenCalledTimes(1));
    expect(first).not.toHaveBeenCalled();
  });

  it('keeps a handler added with registerHandler when the props change', async () => {
    const registered = vi.fn();
    const Child = () => {
      const { execute, registerHandler } = useActions();
      return (
        <>
          <button onClick={() => registerHandler('save', registered)}>register</button>
          <button onClick={() => execute({ action: 'save' })}>save</button>
        </>
      );
    };
    const ui = () => (
      <DataProvider>
        <ActionProvider handlers={{ save: vi.fn() }}>
          <Child />
        </ActionProvider>
      </DataProvider>
    );

    const { rerender } = render(ui());
    fireEvent.click(screen.getByText('register'));
    rerender(ui());
    fireEvent.click(screen.getByText('save'));

    await waitFor(() => expect(registered).toHaveBeenCalledTimes(1));
  });
});
