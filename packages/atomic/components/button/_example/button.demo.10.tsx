import { Button } from '../../..';

export default function ButtonDemo10() {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Button asChild>
        <div>div</div>
      </Button>
      <Button asChild>
        <a>a</a>
      </Button>
      <Button asChild>
        <a href="#">a:href</a>
      </Button>
    </div>
  );
}
