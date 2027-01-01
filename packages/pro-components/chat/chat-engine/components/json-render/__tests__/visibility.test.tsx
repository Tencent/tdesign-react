import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';

import { useDataBinding } from '../contexts';
import { JsonRenderActivityRenderer } from '../renderer/JsonRenderActivityRenderer';

import type { ComponentRegistry } from '../types';

describe('visible condition', () => {
  it('shows and hides an element when the data it depends on changes', () => {
    let setPlan: (value: string) => void;
    const renderText = vi.fn();
    const registry: ComponentRegistry = {
      Box: ({ children }) => <div>{children}</div>,
      Plan: () => {
        [, setPlan] = useDataBinding<string>('/plan');
        return null;
      },
      Text: ({ element }) => {
        renderText();
        return <span>{element.props.text as string}</span>;
      },
    };
    const content = {
      root: 'box',
      elements: {
        box: { type: 'Box', props: {}, children: ['plan', 'seats'] },
        plan: { type: 'Plan', props: {}, children: [] },
        seats: {
          type: 'Text',
          props: { text: 'Seats' },
          children: [],
          visible: { $state: '/plan', eq: 'team' },
        },
      },
      data: { plan: 'free' },
    };

    render(
      <JsonRenderActivityRenderer
        activityType="json-render"
        messageId="1"
        content={content as any}
        registry={registry}
      />,
    );
    expect(screen.queryByText('Seats')).toBeNull();

    act(() => setPlan('team'));
    expect(screen.queryByText('Seats')).not.toBeNull();
    expect(renderText).toHaveBeenCalledTimes(1);

    act(() => setPlan('pro'));
    expect(screen.queryByText('Seats')).toBeNull();
  });
});
