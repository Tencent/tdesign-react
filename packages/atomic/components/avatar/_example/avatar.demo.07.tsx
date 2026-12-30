import { EllipsisIcon, UserIcon } from 'tdesign-icons-react';
import { Avatar, AvatarGroup } from '../../..';

const image = 'https://tdesign.gtimg.com/site/avatar.jpg';

export default function AvatarDemo07() {
  return (
    <div className="flex flex-col gap-10">
      <div className="flex gap-10">
        <AvatarGroup size="large" max={2}>
          <Avatar image={image} />
          <Avatar content="Avatar" />
          <Avatar content={<UserIcon className="text-5" />} />
        </AvatarGroup>
      </div>

      <div className="flex gap-10">
        <AvatarGroup size="large" max={2}>
          <Avatar image={image} />
          <Avatar content="Avatar" />
          {Array.from({ length: 100 }).map((_, i) => (
            // eslint-disable-next-line react/no-array-index-key
            <Avatar key={i} content={<UserIcon className="text-5" />} />
          ))}
        </AvatarGroup>
      </div>

      <div className="flex gap-10">
        <AvatarGroup size="large" max={2} collapseAvatar={<EllipsisIcon />}>
          <Avatar image={image} />
          <Avatar content="Avatar" />
          <Avatar icon={<UserIcon className="text-5" />} />
        </AvatarGroup>
      </div>

      <div className="flex gap-10">
        <AvatarGroup size="large" max={2} collapseAvatar="more">
          <Avatar image={image} />
          <Avatar content="Avatar" />
          <Avatar icon={<UserIcon className="text-5" />} />
        </AvatarGroup>
      </div>
    </div>
  );
}
