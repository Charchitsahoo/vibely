import * as m from 'framer-motion/m';
import { type Expression, gifts, reactions } from '../../data/expressions';
import type { PreviewFriend } from '../../data/preview-map';
import type { Emote } from '../../types/avatar';
import { cn } from '../../utils/cn';
import { Character } from '../avatar/Character';
import type { Delivery } from './PreviewDelivery';

interface PreviewProfileCardProps {
  friend: PreviewFriend;
  emote: Emote;
  onSend: (kind: Delivery['kind'], item: Expression) => void;
}

export function PreviewProfileCard({ friend, emote, onSend }: PreviewProfileCardProps) {
  return (
    <section
      aria-label={`${friend.name}'s profile`}
      className="w-full overflow-hidden rounded-tile border border-white/12 bg-surface/90 shadow-float backdrop-blur-xl lg:flex lg:h-full lg:w-[21rem] lg:flex-col"
    >
      <div className="flex items-end lg:contents">
        <div
          className="relative flex h-36 w-30 shrink-0 items-end justify-center overflow-hidden transition-colors duration-500 lg:h-auto lg:w-auto lg:grow"
          style={{ backgroundColor: friend.backdrop }}
        >
          <span className="absolute inset-x-0 bottom-0 h-[24%] bg-night/12" />
          <m.div
            key={friend.id}
            className="relative mb-2 w-22 lg:mb-5 lg:w-44"
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 18 }}
          >
            <Character look={friend.look} emote={emote} className="w-full" />
          </m.div>
        </div>
        <div className="p-4 lg:px-6 lg:pt-5 lg:pb-0">
          <p className="flex items-center gap-2 font-display text-2xl font-bold tracking-[-0.02em]">
            {friend.name}
            <span
              className={cn('size-2.5 rounded-full', friend.online ? 'bg-online' : 'bg-ink-mute')}
            />
          </p>
          <p className="mt-0.5 text-[0.9375rem] font-medium">{friend.status}</p>
          <p className="mt-1.5 hidden text-[0.9375rem] text-ink-soft sm:block">{friend.bio}</p>
        </div>
      </div>

      <div className="grid gap-3 p-4 lg:p-6 lg:pt-4">
        <ExpressionRow
          label={`Send ${friend.name} a reaction`}
          items={Object.values(reactions)}
          onPick={(item) => onSend('reaction', item)}
        />
        <ExpressionRow
          label={`Send ${friend.name} a gift`}
          items={Object.values(gifts)}
          onPick={(item) => onSend('gift', item)}
        />
      </div>
    </section>
  );
}

interface ExpressionRowProps {
  label: string;
  items: readonly Expression[];
  onPick: (item: Expression) => void;
}

function ExpressionRow({ label, items, onPick }: ExpressionRowProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex justify-between rounded-2xl bg-white/6 px-2 py-1.5"
    >
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          aria-label={item.label}
          title={item.label}
          onClick={() => onPick(item)}
          className="grid aspect-square min-w-0 max-w-11 flex-1 place-items-center rounded-xl transition duration-300 ease-bounce hover:-translate-y-1 hover:scale-110 hover:bg-white/10 active:scale-90"
        >
          <img src={item.src} alt="" className="w-8 max-w-[82%]" />
        </button>
      ))}
    </div>
  );
}
