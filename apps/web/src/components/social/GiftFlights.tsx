import * as m from 'framer-motion/m';
import { useState } from 'react';
import { useMap } from 'react-leaflet';
import { GIFT_FLIGHT_MS } from '../../context/SocialProvider';
import { useSocketEvent } from '../../hooks/useSocket';
import type { Coordinates } from '../../types/person';
import type { GiftId } from '../../types/social';
import { toLatLng } from '../map/map-view';
import { GIFTS } from './social-items';

interface Flight {
  key: number;
  item: GiftId;
  from: { x: number; y: number };
  to: { x: number; y: number };
}

interface GiftFlightsProps {
  /** Where someone is on this map, if they can be seen. */
  findSpot: (userId: string) => Coordinates | null;
}

/** Gifts on their way across the map, from the sender to the recipient. */
export function GiftFlights({ findSpot }: GiftFlightsProps) {
  const map = useMap();
  const [flights, setFlights] = useState<Flight[]>([]);

  useSocketEvent('interaction:new', ({ from, to, kind, item }) => {
    const target = findSpot(to);
    if (kind !== 'gift' || !target) return;
    const getPoint = (spot: Coordinates) => map.latLngToContainerPoint(toLatLng(spot));
    const start = findSpot(from.id);
    const end = getPoint(target);
    const flight = {
      key: performance.now(),
      item,
      // A sender who is not on the map lets the gift fall from the sky.
      from: start ? getPoint(start) : { x: end.x - 80, y: -60 },
      to: { x: end.x, y: end.y - 50 },
    };
    setFlights((all) => [...all, flight]);
  });

  return (
    <div
      className="pointer-events-none absolute inset-0 z-[650] overflow-hidden"
      aria-hidden="true"
    >
      {flights.map(({ key, item, from, to }) => (
        <m.img
          key={key}
          src={GIFTS[item].src}
          alt=""
          className="absolute -top-7 -left-7 size-14 drop-shadow-xl"
          initial={{ x: from.x, y: from.y, scale: 0.3, rotate: -30 }}
          animate={{
            x: to.x,
            y: [from.y, Math.min(from.y, to.y) - 90, to.y],
            scale: 1,
            rotate: 0,
          }}
          transition={{ duration: GIFT_FLIGHT_MS / 1000, ease: 'easeInOut' }}
          onAnimationComplete={() => setFlights((all) => all.filter((other) => other.key !== key))}
        />
      ))}
    </div>
  );
}
