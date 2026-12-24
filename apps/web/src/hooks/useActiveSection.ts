import { useEffect, useState } from 'react';

/** Returns the id of the last listed section to have reached the middle of the viewport. */
export function useActiveSection(ids: readonly string[]): string | undefined {
  const [activeId, setActiveId] = useState(ids[0]);

  useEffect(() => {
    const reached = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (isIntersecting) reached.add(target.id);
          else reached.delete(target.id);
        }
        setActiveId(ids.findLast((id) => reached.has(id)) ?? ids[0]);
      },
      // The observed area runs from far above the page to the middle of the
      // viewport, so sections that were scrolled past still count.
      { rootMargin: '100000px 0px -50% 0px' },
    );

    for (const id of ids) {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, [ids]);

  return activeId;
}
