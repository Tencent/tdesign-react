import { AddIcon, CloudDownloadIcon, CloudUploadIcon, DiscountIcon, SearchIcon } from 'tdesign-icons-react';
import { Button } from '../../..';

export default function ButtonDemo02() {
  return (
    <div className="flex flex-wrap gap-4">
      <Button theme="primary">
        <AddIcon className="text-4" />
        新建
      </Button>
      <Button variant="outline">
        <CloudUploadIcon className="text-4" />
        上传文件
      </Button>
      <Button theme="primary" className="rounded-full" icon={<DiscountIcon />}></Button>
      <Button theme="primary" className="rounded-full" icon={<CloudDownloadIcon />} />
      <Button variant="outline" icon={<SearchIcon className="text-4" />}>
        搜索
      </Button>
    </div>
  );
}
