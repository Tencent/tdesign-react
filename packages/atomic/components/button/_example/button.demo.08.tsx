import { CalendarIcon } from 'tdesign-icons-react';
import { Button } from '../../..';

export default function ButtonDemo08() {
  return (
    <>
      <div className="flex flex-wrap gap-4">
        <Button theme="primary">填充按钮</Button>
        <Button theme="primary" icon={<CalendarIcon />} />
        <Button theme="primary" shape="round">
          填充按钮
        </Button>
        <Button theme="primary" shape="circle" icon={<CalendarIcon />} />
      </div>

      <div className="flex flex-wrap gap-4">
        <Button variant="outline">描边按钮</Button>
        <Button icon={<CalendarIcon />} variant="outline" />
        <Button shape="round" variant="outline">
          描边按钮
        </Button>
        <Button shape="circle" variant="outline" icon={<CalendarIcon />} />
      </div>

      <div className="flex flex-wrap gap-4">
        <Button variant="dashed">虚框按钮</Button>
        <Button icon={<CalendarIcon />} variant="dashed" />
        <Button shape="round" variant="dashed">
          虚框按钮
        </Button>
        <Button variant="dashed" shape="circle" icon={<CalendarIcon />} />
      </div>

      <div className="flex flex-wrap gap-4">
        <Button variant="text">文字按钮</Button>
        <Button icon={<CalendarIcon />} variant="text" />
        <Button shape="round" variant="text">
          文字按钮
        </Button>
        <Button shape="circle" variant="text" icon={<CalendarIcon />} />
      </div>
    </>
  );
}
