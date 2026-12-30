import { Button } from '../../..';

export default function ButtonDemo09() {
  return (
    <>
      <div className="flex flex-wrap gap-4">
        <Button loading>加载</Button>
        <Button loading theme="primary">
          加载
        </Button>
        <Button loading theme="success">
          加载
        </Button>
        <Button loading theme="warning">
          加载
        </Button>
        <Button loading theme="danger">
          加载
        </Button>
      </div>
      <div className="flex flex-wrap gap-4">
        <Button loading variant="outline">
          加载
        </Button>
        <Button loading variant="outline" theme="primary">
          加载
        </Button>
        <Button loading variant="outline" theme="success">
          加载
        </Button>
        <Button loading variant="outline" theme="warning">
          加载
        </Button>
        <Button loading variant="outline" theme="danger">
          加载
        </Button>
      </div>
      <div className="flex flex-wrap gap-4">
        <Button loading variant="text">
          加载
        </Button>
        <Button loading variant="text" theme="primary">
          加载
        </Button>
        <Button loading variant="text" theme="success">
          加载
        </Button>
        <Button loading variant="text" theme="warning">
          加载
        </Button>
        <Button loading variant="text" theme="danger">
          加载
        </Button>
      </div>

      <div className="-mx-10 -my-3 space-y-6 bg-black px-10 py-3">
        <div className="flex flex-wrap gap-4">
          <Button loading variant="outline" ghost>
            幽灵按钮
          </Button>
          <Button loading variant="dashed" ghost>
            幽灵虚框按钮
          </Button>
          <Button loading variant="text" ghost>
            幽灵文字按钮
          </Button>
        </div>
      </div>
    </>
  );
}
