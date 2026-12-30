import { UserIcon } from 'tdesign-icons-react';
import { Avatar, AvatarGroup, TAvatar } from '../../..';

const image = 'https://tdesign.gtimg.com/site/avatar.jpg';

export default function AvatarDemo05() {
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
        {/* 或者用命名空间版本 */}
        <TAvatar.Group size="large">
          <TAvatar.Root>
            <TAvatar.Image src={image} />
          </TAvatar.Root>
          <TAvatar.Root>W</TAvatar.Root>
          <TAvatar.Root>
            <UserIcon className="text-5" />
          </TAvatar.Root>
        </TAvatar.Group>
      </div>
    </div>
  );
}
