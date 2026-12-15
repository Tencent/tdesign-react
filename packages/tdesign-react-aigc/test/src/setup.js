import '@testing-library/jest-dom';

// jsdom 未实现 ResizeObserver，补齐最小实现
if (typeof global.ResizeObserver === 'undefined') {
  global.ResizeObserver = class ResizeObserver {
    constructor(callback) {
      this.callback = callback;
    }

    observe() {
      return;
    }

    unobserve() {
      return;
    }

    disconnect() {
      return;
    }
  };
}

// jsdom 未实现 Constructable Stylesheets，补齐最小实现以兼容 @tdesign/web-components (omi)
if (typeof CSSStyleSheet !== 'undefined' && !CSSStyleSheet.prototype.replaceSync) {
  CSSStyleSheet.prototype.replaceSync = function replaceSync() {
    return;
  };
  CSSStyleSheet.prototype.replace = function replace() {
    return Promise.resolve(this);
  };
}

if (typeof document !== 'undefined' && !('adoptedStyleSheets' in document)) {
  Object.defineProperty(document, 'adoptedStyleSheets', {
    value: [],
    writable: true,
    configurable: true,
  });
}

if (typeof ShadowRoot !== 'undefined' && !('adoptedStyleSheets' in ShadowRoot.prototype)) {
  Object.defineProperty(ShadowRoot.prototype, 'adoptedStyleSheets', {
    value: [],
    writable: true,
    configurable: true,
  });
}
