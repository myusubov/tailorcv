import type { CSSProperties } from 'react';
import type { Route } from 'next';

import { PhoneAccount } from './account/phone-account';
import { GlassPanel } from './glass-panel';
import glass from './glass.module.css';
import { NAV_ITEMS } from './nav-items';
import { NavLink } from './nav-link';
import styles from './phone-bar.module.css';

type PhoneBarProps = {
  currentIndex: number;
  onOpen: (href: Route) => void;
};

/** Shows the navigation as a glass bar at the bottom of screens narrower than 1024px. */
export function PhoneBar({ currentIndex, onOpen }: PhoneBarProps) {
  return (
    <GlassPanel className={styles.bar}>
      <nav aria-label="Main" className={styles.items}>
        {currentIndex >= 0 && (
          <span
            aria-hidden="true"
            className={styles.drop}
            style={{ '--current': currentIndex } as CSSProperties}
          >
            {/* A new key remounts the shape, which replays its squash animation. */}
            <span
              key={currentIndex}
              className={`${glass.drop} ${styles.dropShape}`}
            />
          </span>
        )}

        {NAV_ITEMS.map((item, index) => (
          <NavLink
            key={item.href}
            item={item}
            isCurrent={index === currentIndex}
            onOpen={onOpen}
            className={styles.item}
            iconClassName={styles.icon}
          />
        ))}

        <PhoneAccount
          className={`${styles.item} ${styles.account}`}
          iconClassName={styles.icon}
        />
      </nav>
    </GlassPanel>
  );
}
