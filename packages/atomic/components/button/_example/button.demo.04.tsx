import { Button } from '../../..';

export default function ButtonDemo04() {
  return (
    <div className="flex flex-wrap gap-4">
      <Button block theme="primary">
        填充按钮
      </Button>
      <Button block variant="outline">
        描边按钮
      </Button>
      <Button block variant="dashed">
        虚框按钮
      </Button>
      <Button block variant="text">
        文字按钮
      </Button>
    </div>
  );
}
