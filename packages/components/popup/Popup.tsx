import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { CSSTransition } from 'react-transition-group';
import classNames from 'classnames';
import { debounce, isFunction } from 'lodash-es';

import { canUseDocument } from '../_util/dom';
import { getCssVarsValue } from '../_util/style';
import Portal from '../common/Portal';
import useAnimation from '../hooks/useAnimation';
import useAttach from '../hooks/useAttach';
import useConfig from '../hooks/useConfig';
import useControlled from '../hooks/useControlled';
import useDefaultProps from '../hooks/useDefaultProps';
import useMutationObserver from '../hooks/useMutationObserver';
import usePopper from '../hooks/usePopper';
import useWindowSize from '../hooks/useWindowSize';
import { popupDefaultProps } from './defaultProps';
import useTrigger from './hooks/useTrigger';
import { getTransitionParams } from './utils/transition';

import type { Options, Placement } from '@popperjs/core';
import type { InnerPopperInstance } from '../hooks/usePopper';
import type { PopupInstanceFunctions, TdPopupProps } from './type';

/**
 * @internal
 */
export interface PopupProps extends TdPopupProps {
  // 是否触发展开收起动画，内部下拉式组件使用
  expandAnimation?: boolean;
  // 更新内容区域滚动条
  updateScrollTop?: (content: HTMLDivElement) => void;
  // 浮层定位参照元素，仅影响定位，触发事件仍绑定在 trigger 元素上；不传则使用 trigger 元素
  referenceElement?: HTMLElement | null;
}

export interface PopupRef extends PopupInstanceFunctions {
  /** @internal 获取 Popup DOM 元素 */
  getPopupElement: () => HTMLDivElement;
  /** @internal 获取 Portal DOM 元素 */
  getPortalElement: () => HTMLDivElement;
  /** @internal 获取内容区域 DOM 元素 */
  getPopupContentElement: () => HTMLDivElement;
  /** @internal 设置 Popup 显示隐藏 */
  setVisible: (visible: boolean) => void;
}

// 默认动画时长
const DEFAULT_TRANSITION_TIMEOUT = 180;

// 箭头相关常量
const ARROW_WIDTH = 8; // 对应 CSS 变量 @popup-arrow-width
const ARROW_HEIGHT = 8; // 对应 CSS 变量 @popup-arrow-height

const Popup = forwardRef<PopupInstanceFunctions, PopupProps>((originalProps, ref) => {
  const props = useDefaultProps<PopupProps>(originalProps, popupDefaultProps);
  const {
    trigger,
    content,
    placement,
    attach,
    showArrow,
    destroyOnClose,
    overlayClassName,
    overlayInnerClassName,
    overlayStyle,
    overlayInnerStyle,
    triggerElement,
    children = triggerElement,
    disabled,
    popperOptions,
    zIndex,
    onScroll,
    onScrollToBottom,
    expandAnimation,
    delay,
    hideEmptyPopup,
    updateScrollTop,
    referenceElement,
  } = props;
  const { classPrefix } = useConfig();
  const popupAttach = useAttach('popup', attach);

  // 全局配置
  const { keepExpand, keepFade } = useAnimation();
  const { height: windowHeight, width: windowWidth } = useWindowSize();
  const [visible, onVisibleChange] = useControlled(props, 'visible', props.onVisibleChange);

  const [isOverlayHover, setIsOverlayHover] = useState(false);
  const [popupElement, setPopupElement] = useState<HTMLDivElement>(null);
  const [arrowStyle, setArrowStyle] = useState<React.CSSProperties>({});

  const popupRef = useRef<HTMLDivElement>(null); // popup dom 元素，css transition 需要用
  const portalRef = useRef(null); // portal dom 元素
  const contentRef = useRef<HTMLDivElement>(null); // 内容部分
  const popperRef = useRef<InnerPopperInstance>(null); // 保存 popper 实例

  // 处理切换 panel 为 null 和正常内容动态切换的情况
  useEffect(() => {
    if (!content && hideEmptyPopup) {
      requestAnimationFrame(() => setPopupElement(null));
    }
  }, [content, hideEmptyPopup]);

  // 判断展示浮层
  const showOverlay = useMemo(() => {
    if (hideEmptyPopup && !content) return false;
    return visible || popupElement;
  }, [hideEmptyPopup, content, visible, popupElement]);

  // 转化 placement
  const popperPlacement = useMemo(
    () => placement.replace(/-(left|top)$/, '-start').replace(/-(right|bottom)$/, '-end') as Placement,
    [placement],
  );

  const { triggerElementIsString, getTriggerElement, getTriggerNode, getPopupProps } = useTrigger({
    triggerElement,
    popupElement,
    content,
    disabled,
    trigger,
    visible,
    delay,
    onVisibleChange,
  });

  // TODO: 理论上类型是 Element（包括 SVGElement 等情况，但涉及修改的地方较多，暂时断言）
  const triggerEl = getTriggerElement() as HTMLElement;
  const referenceEl = referenceElement || triggerEl;

  const arrowModifierEnabled = useMemo(() => {
    const arrowModifier = (popperOptions as Options)?.modifiers?.find((m) => m.name === 'arrow');
    return arrowModifier && arrowModifier.enabled !== false;
  }, [popperOptions]);

  popperRef.current = usePopper(referenceEl, popupElement, {
    placement: popperPlacement,
    ...popperOptions,
  });
  const { styles, attributes } = popperRef.current;

  const triggerNode = isFunction(children) ? getTriggerNode(children({ visible })) : getTriggerNode(children);

  const updateTimeRef = useRef(null);
  // 监听定位参照节点或内容的变化动态更新 popup 定位
  useMutationObserver(referenceEl, () => {
    const isDisplayNone = getCssVarsValue('display', referenceEl) === 'none';
    if (visible && !isDisplayNone) {
      clearTimeout(updateTimeRef.current);
      updateTimeRef.current = setTimeout(() => popperRef.current?.update?.(), 0);
    }
  });
  useEffect(() => () => clearTimeout(updateTimeRef.current), []);

  const calculateArrowStyle = () => {
    if (!referenceEl || !popupElement || !showArrow) return {};

    const triggerRect = referenceEl.getBoundingClientRect();
    const popupRect = popupElement.getBoundingClientRect();

    const inRange = (value: number, min: number, max: number) => value >= min && value <= max;

    // 垂直方向
    if (placement.startsWith('top') || placement.startsWith('bottom')) {
      // 计算 trigger 中心点相对于弹出层左边缘的距离
      const offsetLeft = Math.abs(triggerRect.left + triggerRect.width / 2 - popupRect.left);
      const popupWidth = popupElement.offsetWidth || popupElement.clientWidth;

      // 保留 padding 的安全 offset
      const maxPopupOffsetLeft = popupWidth - ARROW_WIDTH / 2;
      const minPopupOffsetLeft = ARROW_WIDTH + ARROW_WIDTH / 2;

      // 偏移在元素范围内
      if (inRange(offsetLeft, 0, popupWidth)) {
        return {
          // 减去箭头中心点偏移，使箭头中心对齐 trigger 中心
          left: `${Math.max(minPopupOffsetLeft, Math.min(maxPopupOffsetLeft, offsetLeft)) - ARROW_WIDTH / 2}px`,
          // 覆盖可能的 margin
          marginLeft: 0,
        };
      }

      return {};
    }

    // 水平方向
    const offsetTop = triggerRect.top + triggerRect.height / 2 - popupRect.top;
    const popupHeight = popupElement.offsetHeight || popupElement.clientHeight;

    const maxPopupOffsetTop = popupHeight - ARROW_HEIGHT;
    const minPopupOffsetTop = ARROW_HEIGHT;

    if (inRange(offsetTop, 0, popupHeight)) {
      return {
        top: `${Math.max(minPopupOffsetTop, Math.min(maxPopupOffsetTop, offsetTop)) - ARROW_HEIGHT / 2}px`,
        marginTop: 0,
      };
    }

    return {};
  };

  const updateArrowPosition = () => {
    if (visible && popupElement && showArrow) {
      const newArrowStyle = calculateArrowStyle();
      setArrowStyle(newArrowStyle);
    }
  };

  // 窗口尺寸变化时调整位置
  useEffect(() => {
    if (visible) {
      requestAnimationFrame(() => {
        popperRef.current?.update?.();
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, content, windowHeight, windowWidth]);

  // 下拉展开、内容或定位参照变化时，调整箭头位置
  useEffect(() => {
    if (visible && popupElement && contentRef.current) {
      requestAnimationFrame(() => {
        updateArrowPosition();
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, content, popupElement, referenceEl]);

  // 下拉展开时，触发滚动回调
  useEffect(() => {
    if (visible && popupElement && contentRef.current) {
      requestAnimationFrame(() => {
        updateScrollTop?.(contentRef.current);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, popupElement]);


  // 监听 trigger 位置变化调整位置
  // 缺陷：无法监听鼠标滚动。
  const positionState = useRef({ x: 0, y: 0, width: 0, height: 0 });
  const frameIdRef = useRef<number | null>(null);

  useEffect(() => {
    const triggerEl = getRefDom(triggerRef);
    if (!visible || !triggerEl) {
      return;
    }

    const checkPosition = (once = false) => {
      const { x, y, width, height } = triggerEl.getBoundingClientRect();
      if (
        x !== positionState.current.x ||
        y !== positionState.current.y ||
        width !== positionState.current.width ||
        height !== positionState.current.height
      ) {
        popperRef.current?.update?.();
        positionState.current = { x, y, width, height };
      }

      if (!once) {
        // 持续请求下一帧
        frameIdRef.current = requestAnimationFrame(() => checkPosition(once));
      }
    };

    const startLoop = () => {
      if (frameIdRef.current === null) {
        checkPosition();
      }
    };

    const stopLoop = () => {
      if (frameIdRef.current !== null) {
        cancelAnimationFrame(frameIdRef.current);
        frameIdRef.current = null;
      }
    };


    window.addEventListener('pointerdown', startLoop);
    window.addEventListener('pointerup', stopLoop);

    return () => {
      stopLoop();
      window.removeEventListener('pointerdown', startLoop);
      window.removeEventListener('pointerup', stopLoop);
    };
  }, [visible]);


  // 对 React Flow 的特殊适配，可同时支持滚动、缩放等场景
  useEffect(() => {
    const triggerEl = getRefDom(triggerRef);
    if (!visible || !triggerEl) {
      return;
    }

    const viewportEl = triggerEl.closest('.react-flow__viewport');

    if (!viewportEl) {
      return;  // 未检测到 react-flow，不用管了。
    }
    
    const observer = new MutationObserver(() => {
      popperRef.current?.update?.();
    });

    observer.observe(viewportEl, {
      attributes: true,
      attributeFilter: ['style'], // 只关心 'style' 这一个属性，性能更好。
    });
    
    return () => {
      observer.disconnect();
    };
  }, [visible]);


  function handleExited() {
    setIsOverlayHover(false);
    if (!destroyOnClose && popupElement) popupElement.style.display = 'none';
    // 如果是 destroyOnClose 需要重置 popupElement 否则影响二次操作的判断
    else setPopupElement(null);
  }
  function handleEnter() {
    setIsOverlayHover(true);
    !destroyOnClose && popupElement && (popupElement.style.display = 'block');
  }
  function handleScroll(e: React.WheelEvent<HTMLDivElement>) {
    onScroll?.({ e });

    // 防止多次触发添加截流
    const debounceOnScrollBottom = debounce((e) => onScrollToBottom?.({ e }), 100);

    const { scrollTop, clientHeight, scrollHeight } = e.target as HTMLDivElement;
    // windows 下滚动会出现小数，所以这里取整
    if (clientHeight + Math.floor(scrollTop) === scrollHeight) {
      // touch bottom
      debounceOnScrollBottom(e);
    }
  }

  // 整理浮层样式
  function getOverlayStyle(overlayStyle: TdPopupProps['overlayStyle']) {
    if (triggerEl && popupRef.current && typeof overlayStyle === 'function') {
      return { ...overlayStyle(triggerEl, popupRef.current) };
    }
    return { ...overlayStyle };
  }

  const overlay = showOverlay && (
    <CSSTransition
      appear
      in={visible}
      timeout={DEFAULT_TRANSITION_TIMEOUT}
      nodeRef={portalRef}
      unmountOnExit={destroyOnClose}
      onEnter={handleEnter}
      onExited={handleExited}
    >
      <Portal
        ref={portalRef}
        triggerNode={triggerEl}
        attach={popupAttach}
        style={{ position: 'absolute', top: 0, left: 0, width: '100%' }}
      >
        <CSSTransition
          appear
          timeout={0}
          in={visible}
          nodeRef={popupRef}
          {...getTransitionParams({
            classPrefix,
            fadeAnimation: keepFade,
            expandAnimation: expandAnimation && keepExpand,
          })}
        >
          <div
            ref={(node) => {
              if (node) {
                popupRef.current = node;
                setPopupElement(node);
              }
            }}
            style={{
              ...styles.popper,
              zIndex,
              ...getOverlayStyle(overlayStyle),
            }}
            className={classNames(`${classPrefix}-popup`, overlayClassName)}
            {...attributes.popper}
            onClick={(e) => props.onOverlayClick?.({ e })}
            {...getPopupProps()}
          >
            <div
              ref={contentRef}
              className={classNames(
                `${classPrefix}-popup__content`,
                {
                  [`${classPrefix}-popup__content--arrow`]: showArrow,
                },
                overlayInnerClassName,
              )}
              style={getOverlayStyle(overlayInnerStyle)}
              onScroll={handleScroll}
            >
              {content}
              {showArrow && (
                <div
                  style={{ ...styles.arrow, ...arrowStyle }}
                  className={`${classPrefix}-popup__arrow`}
                  {...(arrowModifierEnabled && { 'data-popper-arrow': '' })}
                />
              )}
            </div>
          </div>
        </CSSTransition>
      </Portal>
    </CSSTransition>
  );

  // 处理 shadow root（web component）和 trigger 隐藏的情况
  function updatePopper() {
    const popper = popperRef.current;
    // 如果没有渲染弹层或不可见则不触发更新
    if (!canUseDocument || !popper || !visible) return;

    try {
      // web component 的元素可能在 shadow root 内，需要特殊处理
      const root = referenceEl?.getRootNode();
      if (root && root instanceof ShadowRoot) {
        // popper 的实例内部结构可能是 state.elements.reference
        // 尝试兼容不同实现，先赋值再更新
        if (popper.state) popper.state.elements.reference = referenceEl;
        popper.update();
      } else {
        // 检查元素是否在 DOM 树中或通过 CSS 样式被隐藏
        let parent = referenceEl as HTMLElement | null;
        while (parent && parent !== document.body) {
          parent = parent.parentElement;
        }

        const computedStyle = window.getComputedStyle(referenceEl);
        const isHidden =
          parent !== document.body ||
          computedStyle.display === 'none' ||
          computedStyle.visibility === 'hidden' ||
          computedStyle.opacity === '0';

        if (!isHidden) {
          if (popper.state) popper.state.elements.reference = referenceEl;
          popper.update();
        } else {
          // trigger 不在文档流内或被隐藏，则隐藏浮层
          onVisibleChange(false, { trigger: 'document' });
        }
      }
    } catch (e) {
      // 直接尝试更新
      popper.update();
    }
    // 更新箭头位置
    updateArrowPosition();
  }

  useImperativeHandle(ref, () => ({
    // 未公开
    getPopupElement: () => popupRef.current,
    // 未公开
    getPortalElement: () => portalRef.current,
    // 未公开
    getPopupContentElement: () => contentRef.current,
    // 未公开
    setVisible: (visible: boolean) => onVisibleChange(visible, { trigger: 'document' }),
    /** 获取 popper 实例 */
    getPopper: () => {
      const popper = popperRef.current;
      if (!popper) return null;
      // 返回不含内部 styles 和 attributes 的对象
      return {
        state: popper.state,
        update: popper.update,
        forceUpdate: popper.forceUpdate,
        destroy: popper.destroy,
        setOptions: popper.setOptions,
      };
    },
    /** 获取浮层元素 */
    getOverlay: () => portalRef.current,
    /** 获取浮层悬浮状态 */
    getOverlayState: () => ({ hover: isOverlayHover }),
    /** 更新浮层内容 */
    update: () => updatePopper(),
  }));

  return (
    <React.Fragment>
      {triggerElementIsString ? null : triggerNode}
      {overlay}
    </React.Fragment>
  );
});

Popup.displayName = 'Popup';

export default Popup;
