import { vi } from 'vitest';
import { act, createEvent, fireEvent } from '@testing-library/react';
import _userEvent from '@testing-library/user-event';

import { EVENTS_MAP } from './events';

export * from '@testing-library/react';
export * from 'vitest';

export const userEvent = _userEvent;

/**
 * React.useId() 的结果受前序用例影响，
 * 按当前快照中图标的出现顺序统一替换遮罩 ID 和引用。
 */
export function normalizeIconMaskIds(container: ParentNode) {
  const instanceIndexes = new Map<string, number>();
  const maskIdReplacements = new Map<string, string>();

  container.querySelectorAll('mask[id*="-instance-"][id*="-overlap-"]').forEach((mask) => {
    const matched = /^(t-icon-.+)-instance-([a-zA-Z0-9_]+)(-overlap-.+)$/.exec(mask.id);
    if (!matched) return;

    const [, icon, instanceId, suffix] = matched;
    const instanceKey = `${icon}-instance-${instanceId}`;
    if (!instanceIndexes.has(instanceKey)) {
      instanceIndexes.set(instanceKey, instanceIndexes.size);
    }

    const normalizedId = `${icon}-instance-snapshot${instanceIndexes.get(instanceKey)}${suffix}`;
    maskIdReplacements.set(mask.id, normalizedId);
    mask.id = normalizedId;
  });

  container.querySelectorAll('[mask]').forEach((element) => {
    const maskReference = /^url\(#(.+)\)$/.exec(element.getAttribute('mask') || '');
    const normalizedId = maskReference && maskIdReplacements.get(maskReference[1]);
    if (normalizedId) {
      element.setAttribute('mask', `url(#${normalizedId})`);
    }
  });
}

// 延迟判断
export function mockTimeout(callback, timeout = 300) {
  return new Promise((resolve) => {
    setTimeout(() => resolve(callback && callback()), timeout);
  });
}

export async function mockDelay(timeout) {
  if (!timeout) {
    await act(() => {
      //
    });
  } else {
    await act(async () => {
      await mockTimeout(() => {
        //
      }, timeout);
    });
  }
}

// input text
export function simulateInputChange(dom, text) {
  fireEvent.change(dom, { target: { value: text } });
}

// input enter
export function simulateInputEnter(dom) {
  fireEvent.keyDown(dom, { key: 'Enter', code: 'Enter', charCode: 13 });
}

export function simulateDocumentMouseEvent(dom = document, trigger = 'click') {
  const triggerName = EVENTS_MAP[trigger] || trigger;
  fireEvent[triggerName](dom);
}

export function simulateClipboardPaste(dom, text) {
  const paste = createEvent.paste(dom, {
    clipboardData: {
      getData: () => text,
    },
  });
  fireEvent(dom, paste);
}

// image event 可选值：load/error
export function simulateImageEvent(dom, event) {
  fireEvent(dom, createEvent(event, dom));
}

export function getFakeFileList(type = 'file', count = 1) {
  if (type === 'image') {
    return new Array(count).fill(null).map((_, index) => {
      const letters = new Array(index).fill('A').join('');
      return new File([`image bits${letters}`], `image-name${index || ''}.png`, {
        type: 'text/plain',
        lastModified: 1674355700444,
      });
    });
  }
  if (type === 'file') {
    return new Array(count).fill(null).map((_, index) => {
      const letters = new Array(index).fill('B').join('');
      return new File([`this is file text bits${letters}`], `file-name${index || ''}.txt`, {
        type: 'image/png',
        lastModified: 1674355700444,
      });
    });
  }
  return [];
}

/**
 * 模拟文件变化
 * @param {Document | Node | Element | Window} dom 发生变化的元素
 * @param {String} type 类型，可选值: file/image。
 * @param {Number} count 文件数量
 * @returns File[]
 */
export function simulateFileChange(dom, type = 'file', count = 1) {
  const fakeFileList = getFakeFileList(type, count);
  fireEvent.change(dom, {
    target: { files: fakeFileList },
  });
  return fakeFileList;
}

/**
 * 模拟拖拽上传文件
 * @param {Document | Node | Element | Window} dom 触发节点
 * @param {String} trigger 可选值：dragEnter/dragLeave/dragOver/drop
 * @param {String} type 可选值：file/image
 * @param {Number} count 数量
 * @returns File[]
 */
export function simulateDragFileChange(dom, trigger, type = 'file', count = 1) {
  const fakeFileList = getFakeFileList(type, count);
  fireEvent[trigger](dom, {
    dataTransfer: { files: fakeFileList },
  });
  return fakeFileList;
}

// document keydown
export function simulateKeydownEvent(dom, type) {
  let event;
  switch (type) {
    case 'ArrowDown':
      event = new KeyboardEvent('keydown', { key: 'ArrowDown', code: 'ArrowDown', charCode: 40 });
      break;
    case 'ArrowUp':
      event = new KeyboardEvent('keydown', { key: 'ArrowUp', code: 'ArrowUp', charCode: 38 });
      break;
    case 'ArrowLeft':
      event = new KeyboardEvent('keydown', { key: 'ArrowLeft', code: 'ArrowLeft', charCode: 37 });
      break;
    case 'ArrowRight':
      event = new KeyboardEvent('keydown', { key: 'ArrowRight', code: 'ArrowRight', charCode: 36 });
      break;
    case 'Escape':
      event = new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', charCode: 27 });
      break;
    case 'Enter':
      event = new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', charCode: 13 });
      break;
    default:
      console.warn('Event Type is Error');
      break;
  }
  dom.dispatchEvent(event);
}

/**
 * mock window 上的 IntersectionObserver 方法
 * @param mockData 可选，默认的一些配置数据，比如boundingClientRect、intersectionRect等值
 * @param mockFunc 可选，mock IntersectionObserver 中的一些方法，比如observe、unobserve等
 * @returns void
 */
export function mockIntersectionObserver(mockData, mockFunc) {
  const { boundingClientRect = {}, intersectionRect = {}, rootBounds = {}, thresholds = 0.5 } = mockData;
  const { observe, unobserve, disconnect } = mockFunc;

  const defaultValue = {
    bottom: 0,
    height: 0,
    left: 0,
    right: 0,
    top: 0,
    width: 0,
    x: 0,
    y: 0,
    toJSON: () => '',
  };
  const records = [
    {
      isIntersecting: true,
      boundingClientRect: { ...defaultValue, ...boundingClientRect },
      intersectionRatio: 0.5,
      intersectionRect: { ...defaultValue, ...intersectionRect },
      rootBounds: { ...defaultValue, ...rootBounds },
      target: document.createElement('div'),
      time: 0,
    },
  ];

  window.IntersectionObserver = vi.fn((callback, { root, rootMargin, scrollMargin }) => ({
    root,
    rootMargin,
    thresholds,
    scrollMargin,
    observe: observe
      ? (element) => {
          observe(element, callback);
        }
      : vi.fn(),
    unobserve: unobserve || vi.fn(),
    disconnect: disconnect || vi.fn(),
    takeRecords: () => records,
  }));
}

/**
 * mock window 上的 ResizeObserver 方法
 * @param mockData 可选，默认 contentRect
 * @param mockFunc 可选，mock observe/unobserve/disconnect
 * @returns 恢复原始 ResizeObserver 的函数
 */
export function mockResizeObserver(mockData: any = {}, mockFunc: any = {}) {
  const { contentRect = {} } = mockData;
  const { observe, unobserve, disconnect } = mockFunc;
  const OriginResizeObserver = window.ResizeObserver;

  const defaultContentRect = {
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    toJSON: () => '',
  };

  window.ResizeObserver = vi.fn((callback) => ({
    observe: observe
      ? (element) => {
          observe(element, callback, { ...defaultContentRect, ...contentRect });
        }
      : vi.fn(),
    unobserve: unobserve || vi.fn(),
    disconnect: disconnect || vi.fn(),
  }));

  return () => {
    window.ResizeObserver = OriginResizeObserver;
  };
}

/**
 * 批量模拟多个 DOM 元素的尺寸与位置信息
 * @param {Array<{
 *   selector: string
 *   width?: number | ((element: HTMLElement) => number)
 *   height?: number | ((element: HTMLElement) => number)
 *   clientWidth?: number | ((element: HTMLElement) => number)
 *   clientHeight?: number | ((element: HTMLElement) => number)
 *   scrollWidth?: number | ((element: HTMLElement) => number)
 *   scrollHeight?: number | ((element: HTMLElement) => number)
 *   left?: number | ((element: HTMLElement) => number)
 *   top?: number | ((element: HTMLElement) => number)
 * }>} elementSizes
 */
export function mockElementSizes(elementSizes = []) {
  const originalGetBoundingClientRect = Element.prototype.getBoundingClientRect;
  const originalOffsetWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth');
  const originalOffsetHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');
  const originalOffsetLeft = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetLeft');
  const originalOffsetTop = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetTop');
  const originalClientWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth');
  const originalClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientHeight');
  const originalScrollWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollWidth');
  const originalScrollHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollHeight');

  const isElementHidden = (element) => {
    if (element.hidden) return true;
    if (element.closest('[hidden]')) return true;
    const computedStyle = window.getComputedStyle(element);
    if (computedStyle.display === 'none' || computedStyle.visibility === 'hidden') return true;
    return false;
  };

  const findConfig = (element) =>
    elementSizes.find((config) => {
      if (config.selector) {
        return element.matches?.(config.selector);
      }
      return false;
    });

  const getConfigValue = (element, value, fallback) => {
    if (typeof value === 'function') return value(element);
    return value ?? fallback;
  };

  Element.prototype.getBoundingClientRect = vi.fn(function () {
    // 如果元素被隐藏，返回全零的 DOMRect
    if (isElementHidden(this)) {
      return {
        width: 0,
        height: 0,
        top: 0,
        left: 0,
        bottom: 0,
        right: 0,
        x: 0,
        y: 0,
      };
    }

    const config = findConfig(this);
    if (!config) {
      return originalGetBoundingClientRect.call(this);
    }

    const width = getConfigValue(this, config.width, 100);
    const height = getConfigValue(this, config.height, 40);
    const left = getConfigValue(this, config.left, 0);
    const top = getConfigValue(this, config.top, 0);
    return {
      width,
      height,
      top,
      left,
      bottom: top + height,
      right: left + width,
      x: left,
      y: top,
    };
  });

  Object.defineProperties(HTMLElement.prototype, {
    offsetWidth: {
      get() {
        if (isElementHidden(this)) return 0;

        const config = findConfig(this);
        return getConfigValue(this, config?.width, originalOffsetWidth?.get?.call(this) || 0);
      },
      configurable: true,
    },
    offsetHeight: {
      get() {
        if (isElementHidden(this)) return 0;

        const config = findConfig(this);
        return getConfigValue(this, config?.height, originalOffsetHeight?.get?.call(this) || 0);
      },
      configurable: true,
    },
    offsetLeft: {
      get() {
        if (isElementHidden(this)) return 0;
        const config = findConfig(this);
        return getConfigValue(this, config?.left, originalOffsetLeft?.get?.call(this) || 0);
      },
      configurable: true,
    },
    offsetTop: {
      get() {
        if (isElementHidden(this)) return 0;
        const config = findConfig(this);
        return getConfigValue(this, config?.top, originalOffsetTop?.get?.call(this) || 0);
      },
      configurable: true,
    },
    clientWidth: {
      get() {
        if (isElementHidden(this)) return 0;
        const config = findConfig(this);
        return getConfigValue(this, config?.clientWidth ?? config?.width, originalClientWidth?.get?.call(this) ?? 0);
      },
      configurable: true,
    },
    clientHeight: {
      get() {
        if (isElementHidden(this)) return 0;
        const config = findConfig(this);
        return getConfigValue(this, config?.clientHeight ?? config?.height, originalClientHeight?.get?.call(this) ?? 0);
      },
      configurable: true,
    },
    scrollWidth: {
      get() {
        if (isElementHidden(this)) return 0;
        const config = findConfig(this);
        return getConfigValue(
          this,
          config?.scrollWidth ?? config?.clientWidth ?? config?.width,
          originalScrollWidth?.get?.call(this) ?? 0,
        );
      },
      configurable: true,
    },
    scrollHeight: {
      get() {
        if (isElementHidden(this)) return 0;
        const config = findConfig(this);
        return getConfigValue(
          this,
          config?.scrollHeight ?? config?.clientHeight ?? config?.height,
          originalScrollHeight?.get?.call(this) ?? 0,
        );
      },
      configurable: true,
    },
  });

  const resetSizeProperty = (prop, descriptor) => {
    if (descriptor) {
      Object.defineProperty(HTMLElement.prototype, prop, descriptor);
      return;
    }
    delete HTMLElement.prototype[prop];
  };

  // 清理函数
  return () => {
    Element.prototype.getBoundingClientRect = originalGetBoundingClientRect;
    resetSizeProperty('offsetWidth', originalOffsetWidth);
    resetSizeProperty('offsetHeight', originalOffsetHeight);
    resetSizeProperty('offsetLeft', originalOffsetLeft);
    resetSizeProperty('offsetTop', originalOffsetTop);
    resetSizeProperty('clientWidth', originalClientWidth);
    resetSizeProperty('clientHeight', originalClientHeight);
    resetSizeProperty('scrollWidth', originalScrollWidth);
    resetSizeProperty('scrollHeight', originalScrollHeight);
  };
}
