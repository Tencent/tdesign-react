import React from 'react';
import { HeartIcon } from 'tdesign-icons-react';
import { Avatar, Image, Masonry } from 'tdesign-mobile-react';

const IMAGE = 'https://tdesign.gtimg.com/mobile/demos/swiper1.png';
const AVATAR = 'https://tdesign.gtimg.com/mobile/demos/avatar1.png';
const DESC = '这是一段冗长的文字描述。'.repeat(5);

const STATUS_LIST = [
  { label: '默认状态', desc: true, footer: true },
  { label: '纯图片状态', desc: false, footer: false },
  { label: '带标题状态', desc: false, footer: true },
  { label: '带提示文案状态', desc: true, footer: false },
];

export default function StatusMasonry() {
  return (
    <div className="masonry-demo-status">
      {STATUS_LIST.map(({ label, desc, footer }) => (
        <React.Fragment key={label}>
          <p className="masonry-demo-status__label">{label}</p>
          <Masonry gap={8}>
            <div key={label} className="masonry-demo-card">
              <Image className="masonry-demo-card__image" src={IMAGE} fit="cover" style={{ aspectRatio: '4 / 3' }} />
              {(desc || footer) && (
                <div className="masonry-demo-card__content">
                  {desc && <p className="masonry-demo-card__desc">{DESC}</p>}
                  {footer && (
                    <div className="masonry-demo-card__footer">
                      <div className="masonry-demo-card__user">
                        <Avatar size="16px" image={AVATAR} />
                        <span className="masonry-demo-card__name">SZ家 周边深圳</span>
                      </div>
                      <div className="masonry-demo-card__like">
                        <HeartIcon size="16px" />
                        <span>6</span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </Masonry>
        </React.Fragment>
      ))}
    </div>
  );
}
