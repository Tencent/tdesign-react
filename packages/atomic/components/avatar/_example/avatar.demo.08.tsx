import { Avatar } from '../../..';

const svg =
  '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="80" viewBox="0 0 160 80"><defs><linearGradient id="s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1d4ed8"/><stop offset="0.55" stop-color="#7c3aed"/><stop offset="1" stop-color="#f97316"/></linearGradient></defs><rect width="160" height="80" fill="url(#s)"/><circle cx="28" cy="24" r="12" fill="#fde68a"/><path d="M0 80 L48 40 L84 68 L112 46 L160 80 Z" fill="#111827" opacity="0.72"/><path d="M96 26 q10 -12 20 0 q10 -10 18 2 q10 2 6 10 h-50 q-4 -8 6 -12 Z" fill="#ffffff" opacity="0.85"/></svg>';
const image = `data:image/svg+xml,${encodeURIComponent(svg)}`;

export default function AvatarDemo08() {
  return (
    <div className="flex items-center gap-10">
      <Avatar size="64px" image={image} />
      <Avatar size="64px" image={image} imageProps={{ fit: 'contain', position: 'left top' }} />
    </div>
  );
}
