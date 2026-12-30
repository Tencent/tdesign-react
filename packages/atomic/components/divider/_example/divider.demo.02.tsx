import { Divider } from '../../..';

export default function DividerDemo02() {
  return (
    <>
      <div className="flex items-center">
        <span>正直</span>
        <Divider layout="vertical" />
        <span>进取</span>
        <Divider layout="vertical" />
        <span>协作</span>
        <Divider layout="vertical" dashed />
        <span>创造</span>
      </div>
    </>
  );
}
