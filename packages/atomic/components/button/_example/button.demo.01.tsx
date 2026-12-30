import { Button, TButton } from '../../..';

export default function ButtonDemo01() {
  return (
    <div className="flex flex-wrap gap-4">
      <Button variant="base">填充按钮</Button>
      <Button variant="outline">描边按钮</Button>
      <Button variant="dashed">虚框按钮</Button>
      {/* 两种写法都可以 */}
      <TButton variant="text">文字按钮</TButton>
    </div>
  );
}
