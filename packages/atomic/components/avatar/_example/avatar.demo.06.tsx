import { UserIcon } from 'tdesign-icons-react';
import { Avatar, AvatarGroup } from '../../..';

const image = 'https://tdesign.gtimg.com/site/avatar.jpg';

export default function AvatarDemo06() {
  return (
    <div className="flex flex-col gap-10">
      <div className="flex gap-10">
        <AvatarGroup>
          <Avatar image={image} />
          <Avatar>W</Avatar>
          <Avatar icon={<UserIcon className="text-5" />} />
        </AvatarGroup>
      </div>

      <div className="flex gap-10">
        <AvatarGroup cascading="left-up">
          <Avatar image={image} />
          <Avatar>W</Avatar>
          <Avatar icon={<UserIcon className="text-5" />} />
        </AvatarGroup>
      </div>
    </div>
  );
}
