import type { ReactNode } from 'react';
import { useRef, useState } from 'react';
import { AddIcon, DiscountIcon } from 'tdesign-icons-react';
import { Tag } from '../../..';

interface TagItem {
  name: string;
  type: 'default';
  showClose: boolean;
  maxWidth?: number;
  icon?: ReactNode;
  disabled?: boolean;
}

export default function TagDemo03() {
  const [inputVisible, setInputVisible] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const [tags, setTags] = useState<TagItem[]>([
    {
      name: '可删除标签可删除标签',
      type: 'default',
      showClose: true,
      maxWidth: 100,
    },
    {
      name: '可删除标签可删除标签',
      type: 'default',
      icon: <DiscountIcon />,
      showClose: true,
      maxWidth: 100,
    },
    {
      name: '可删除标签',
      type: 'default',
      showClose: true,
      disabled: true,
    },
  ]);

  const handleClose = (index: number) => {
    setTags(tags.filter((_, i) => i !== index));
  };

  const handleInputEnter = () => {
    const val = inputValue.trim();
    if (val && !tags.some((item) => item.name === val)) {
      setTags([...tags, { name: val, type: 'default', showClose: true, maxWidth: 100 }]);
    }
    setInputVisible(false);
    setInputValue('');
  };

  const handleClickAdd = () => {
    setInputVisible(true);
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <Tag theme="primary" closable>
          标签一
        </Tag>
        <Tag theme="success" closable>
          标签二
        </Tag>
        <Tag theme="warning" closable>
          标签三
        </Tag>
        <Tag theme="danger" closable>
          标签四
        </Tag>
      </div>
      <div className="flex flex-wrap gap-2">
        <Tag theme="primary" variant="light" closable>
          标签一
        </Tag>
        <Tag theme="success" variant="light" closable>
          标签二
        </Tag>
        <Tag theme="warning" variant="light" closable>
          标签三
        </Tag>
        <Tag theme="danger" variant="light" closable>
          标签四
        </Tag>
      </div>
      <div className="flex flex-wrap gap-2">
        <Tag variant="outline" theme="primary" closable>
          标签一
        </Tag>
        <Tag variant="outline" theme="success" closable>
          标签二
        </Tag>
        <Tag variant="outline" theme="warning" closable>
          标签三
        </Tag>
        <Tag variant="outline" theme="danger" closable>
          标签四
        </Tag>
      </div>
      <div className="flex flex-wrap gap-2">
        {tags.map((tag, index) => (
          <Tag
            key={index}
            theme={tag.type}
            closable={tag.showClose}
            icon={tag.icon}
            disabled={tag.disabled}
            maxWidth={tag.maxWidth}
            onClose={() => handleClose(index)}
          >
            {tag.name}
          </Tag>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {!inputVisible ? (
          <Tag onClick={handleClickAdd} renderIcon={(props) => <AddIcon {...props} />}>
            添加标签
          </Tag>
        ) : (
          <input
            ref={inputRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            className="h-6 w-24 rounded border border-gray-300 px-2 text-sm outline-none focus:border-blue-500"
            onBlur={handleInputEnter}
            onKeyUp={(e) => e.key === 'Enter' && handleInputEnter()}
          />
        )}
      </div>
    </div>
  );
}
