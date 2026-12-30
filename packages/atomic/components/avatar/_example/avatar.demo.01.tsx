import { UserIcon } from 'tdesign-icons-react';
import { Avatar } from '../../..';

const image = 'https://tdesign.gtimg.com/site/avatar.jpg';

export default function AvatarDemo01() {
  return (
    <div className="flex flex-wrap gap-10">
      <Avatar icon={<UserIcon className="text-5" />} />
      <Avatar image={image} />
      <Avatar>W</Avatar>
    </div>
  );
}
