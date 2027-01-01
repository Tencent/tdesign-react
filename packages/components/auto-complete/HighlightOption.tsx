import React, { useMemo } from 'react';
import { escapeRegExp } from 'lodash-es';

import useConfig from '../hooks/useConfig';

export interface TdHighlightOptionProps {
  /** 联想词 */
  content: string;
  /** 搜索词 */
  keyword: string;
}

const HighlightOption: React.FC<TdHighlightOptionProps> = (props) => {
  const { classPrefix } = useConfig();
  const { content, keyword } = props;

  const words = useMemo<string[]>(() => {
    if (!content) return [];
    if (typeof content !== 'string' || !keyword) return [content];
    // 捕获组会保留匹配到的原文，奇数下标即为需要高亮的部分
    return content.split(new RegExp(`(${escapeRegExp(keyword)})`, 'i'));
  }, [content, keyword]);

  return (
    <div className={`${classPrefix}-select-option__highlight-item`}>
      {words.map((word, index) =>
        index % 2 ? (
          <b className={`${classPrefix}-is-highlight`} key={index}>
            {word}
          </b>
        ) : (
          word
        ),
      )}
    </div>
  );
};

HighlightOption.displayName = 'HighlightOption';

export default HighlightOption;
