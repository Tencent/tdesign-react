import { AddIcon } from 'tdesign-icons-react';
import { Button } from '../../..';

export default function ButtonDemo07() {
  return (
    <>
      <div className="flex flex-wrap gap-4">
        <Button icon={<AddIcon className="text-4" />} />
        <Button icon={<AddIcon className="text-4" />} variant="outline" />
        <Button icon={<AddIcon className="text-4" />} variant="dashed" />
        <Button icon={<AddIcon className="text-4" />} theme="primary" />
        <Button icon={<AddIcon className="text-4" />} theme="primary" variant="outline" />
        <Button icon={<AddIcon className="text-4" />} theme="primary" variant="outline" className="border-dashed" />
        <Button icon={<AddIcon className="text-4" />} theme="danger" />
        <Button icon={<AddIcon className="text-4" />} theme="danger" variant="outline" />
        <Button icon={<AddIcon className="text-4" />} theme="danger" variant="outline" className="border-dashed" />
        <Button icon={<AddIcon className="text-4" />} theme="success" />
        <Button icon={<AddIcon className="text-4" />} theme="success" variant="outline" />
        <Button icon={<AddIcon className="text-4" />} theme="success" variant="outline" className="border-dashed" />
      </div>

      <div className="flex flex-wrap gap-4">
        <Button size="small" theme="primary" variant="base">
          填充按钮
        </Button>
        <Button size="small" variant="outline">
          描边按钮
        </Button>
        <Button size="small" variant="dashed">
          虚框按钮
        </Button>
        <Button size="small" variant="text">
          文字按钮
        </Button>
      </div>

      <div className="flex flex-wrap gap-4">
        <Button theme="primary" size="medium" variant="base">
          填充按钮
        </Button>
        <Button size="medium" variant="outline">
          描边按钮
        </Button>
        <Button size="medium" variant="dashed">
          虚框按钮
        </Button>
        <Button size="medium" variant="text">
          文字按钮
        </Button>
      </div>

      <div className="flex flex-wrap gap-4">
        <Button theme="primary" size="large" variant="base">
          填充按钮
        </Button>
        <Button size="large" variant="outline">
          描边按钮
        </Button>
        <Button size="large" variant="dashed">
          虚框按钮
        </Button>
        <Button size="large" variant="text">
          文字按钮
        </Button>
      </div>
    </>
  );
}
