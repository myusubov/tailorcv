import { ToggleButton, ToggleButtonGroup } from '@heroui/react';
import { Icon } from '@iconify/react';
import { useTheme } from 'next-themes';

const THEMES = [
  { id: 'light', label: 'Light', icon: 'lucide:sun' },
  { id: 'dark', label: 'Dark', icon: 'lucide:moon' },
  { id: 'system', label: 'System', icon: 'lucide:monitor' },
];

/** Lets the user choose the light, dark or system theme. */
export function ThemePicker() {
  const { theme = 'system', setTheme } = useTheme();

  return (
    <ToggleButtonGroup
      aria-label="Theme"
      fullWidth
      disallowEmptySelection
      selectionMode="single"
      selectedKeys={[theme]}
      onSelectionChange={(keys) => {
        const [nextTheme] = keys;
        setTheme(String(nextTheme));
      }}
    >
      {THEMES.map(({ id, label, icon }) => (
        <ToggleButton
          key={id}
          id={id}
          className="gap-1.5 px-1.5 text-[0.8125rem]"
        >
          <Icon icon={icon} />
          {label}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
