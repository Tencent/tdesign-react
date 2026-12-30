import { Avatar } from '../../..';

export default function AvatarDemo03() {
  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap gap-10">
        <Avatar size="small">W</Avatar>
        <Avatar size="medium">W</Avatar>
        <Avatar size="large">W</Avatar>
        <Avatar size="100px">W</Avatar>
      </div>

      <div className="flex flex-wrap gap-10">
        <Avatar size="small" shape="round">
          W
        </Avatar>
        <Avatar size="medium" shape="round">
          W
        </Avatar>
        <Avatar size="large" shape="round">
          W
        </Avatar>
        <Avatar size="100px" shape="round">
          W
        </Avatar>
      </div>
    </div>
  );
}
