import React from 'react';

import useConfig from '../../hooks/useConfig';
import { useLocaleReceiver } from '../../locale/LocalReceiver';

export default function useTotal(props) {
  const [locale, t] = useLocaleReceiver('pagination');

  const { classPrefix } = useConfig();
  const name = `${classPrefix}-pagination`;

  const { totalContent, pageSize, current, total } = props;

  let totalControl = null;

  if (totalContent === false) return { totalControl };

  // 渲染total相关逻辑
  const renderTotalContent = () => {
    if (typeof totalContent === 'boolean') {
      return totalContent ? t(locale.total, total) : null;
    }
    if (typeof totalContent === 'function') {
      const offset = (current - 1) * pageSize;
      if (offset >= total) return totalContent(total, [0, 0]);
      return totalContent(total, [offset + 1, Math.min(total, offset + pageSize)]);
    }
    return totalContent;
  };

  totalControl = <div className={`${name}__total`}>{renderTotalContent()}</div>;

  return { totalControl };
}
