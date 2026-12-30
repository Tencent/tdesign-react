import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import classNames from 'classnames';
import { escapeRegExp, isFunction } from 'lodash-es';
import log from '@tdesign/common-js/log/index';

import { off, on } from '../_util/listener';
import useConfig from '../hooks/useConfig';
import { usePersistFn } from '../hooks/usePersistFn';
import { useLocaleReceiver } from '../locale/LocalReceiver';
import HighlightOption from './HighlightOption';

import type { MouseEvent } from 'react';
import type { CommonClassNameType } from '../hooks/useCommonClassName';
import type { AutoCompleteOptionObj, TdAutoCompleteProps } from './type';

export interface OptionsListProps {
  sizeClassNames: CommonClassNameType['sizeClassNames'];
  value: string;
  size: TdAutoCompleteProps['size'];
  options: TdAutoCompleteProps['options'];
  popupVisible: boolean;
  highlightKeyword: boolean;
  filterable: boolean;
  filter: TdAutoCompleteProps['filter'];
  empty: TdAutoCompleteProps['empty'];
  isComposingKey: (e: KeyboardEvent) => boolean;
  onSelect: (keyword: string, context: { e: MouseEvent<HTMLLIElement> | KeyboardEvent | any }) => void;
}

export interface OptionsListRef {
  addKeyboardListener: () => void;
  removeKeyboardListener: () => void;
}

const OptionsList = forwardRef<OptionsListRef, OptionsListProps>((props: OptionsListProps, ref) => {
  const { value, popupVisible, onSelect } = props;
  const { classPrefix } = useConfig();
  const [active, setActive] = useState('');
  const activeIndexRef = useRef(-1);

  const [global] = useLocaleReceiver('autoComplete');

  const classes = `${classPrefix}-select__list`;
  const optionClasses = [
    `${classPrefix}-select-option`,
    {
      [props.sizeClassNames[props.size]]: props.size,
    },
  ];

  const tOptions = useMemo(() => {
    let options = (props.options || []).map((item) => {
      let option: AutoCompleteOptionObj = {};
      if (typeof item === 'string') {
        option = { text: item, label: item };
      } else {
        if (item.text && typeof item.text !== 'string') {
          log.warn('AutoComplete', '`text` must be a string.');
        }
        if (!item.text) {
          if (typeof item.label === 'string') {
            option = { ...item, text: item.label };
          } else {
            log.warn('AutoComplete', 'one of `label` and `text` must be a existed string.');
          }
        } else {
          option = item;
        }
      }
      return option;
    });
    // 自定义过滤规则
    if (props.filter) {
      options = options.filter((option) => props.filter(value, option));
    } else if (props.filterable) {
      // 默认过滤规则
      const regExp = new RegExp(escapeRegExp(value), 'i');
      options = options.filter((item) => regExp.test(item.text));
    }

    return options;
    // eslint-disable-next-line
    }, [props.options, value, props.filterable]);

  const onOptionClick = (e: MouseEvent<HTMLLIElement>) => {
    let liNode = e.target as HTMLElement;
    while (liNode && liNode.tagName !== 'LI') {
      liNode = liNode.parentNode as HTMLElement;
    }
    const keyword = liNode.getAttribute('title');
    setActive(keyword);
    onSelect(keyword, { e });
  };

  // 键盘事件，上下选择
  const onKeyInnerPress = usePersistFn((e: KeyboardEvent) => {
    if (props.isComposingKey(e)) return;

    if (e.code === 'Enter' || e.key === 'Enter') {
      const currentIndex = activeIndexRef.current;

      if (currentIndex === -1) {
        return;
      }

      onSelect(tOptions[activeIndexRef.current].text, { e });
    } else {
      const index = activeIndexRef.current;
      let newIndex;
      if (e.code === 'ArrowUp' || e.key === 'ArrowUp') {
        newIndex = index - 1 < 0 ? tOptions.length - 1 : index - 1;
      } else if (e.code === 'ArrowDown' || e.key === 'ArrowDown') {
        newIndex = index + 1 >= tOptions.length ? 0 : index + 1;
      }
      setActive(tOptions[newIndex]?.text);
    }
  });

  const addKeyboardListener = () => {
    on(document, 'keydown', onKeyInnerPress);
  };

  const removeKeyboardListener = () => {
    off(document, 'keydown', onKeyInnerPress);
  };

  useImperativeHandle(ref, () => ({
    addKeyboardListener,
    removeKeyboardListener,
  }));

  useEffect(() => {
    if (popupVisible) {
      addKeyboardListener();
    } else {
      removeKeyboardListener();
    }
    return () => {
      removeKeyboardListener();
    };
    // eslint-disable-next-line
    }, [popupVisible]);

  useEffect(() => {
    if (!value) {
      setActive('');
    }
  }, [value]);

  useEffect(() => {
    activeIndexRef.current = tOptions.findIndex((item) => item.text === active);
  }, [active, tOptions]);

  if (!tOptions.length) {
    return <div className={`${classPrefix}-auto-complete__panel--empty`}>{props.empty || global.empty}</div>;
  }
  return (
    <ul className={classes}>
      {tOptions.map((item) => {
        const cls = [...optionClasses];
        if (item.text === active) {
          cls.push(`${classPrefix}-select-option--hover`);
        }
        const content = (isFunction(item.label) ? item.label() : item.label) || item.text;
        return (
          <li key={item.text} className={classNames(cls)} title={item.text} onClick={onOptionClick}>
            {typeof content === 'string' && props.highlightKeyword ? (
              <HighlightOption content={content} keyword={value} />
            ) : (
              content
            )}
          </li>
        );
      })}
    </ul>
  );
});

OptionsList.displayName = 'OptionsList';

export default OptionsList;
