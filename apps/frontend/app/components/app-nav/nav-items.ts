import { ROUTES } from '@/lib/config/constants';

import { ProjectsIcon } from './icons/projects-icon';
import { ResumesIcon } from './icons/resumes-icon';
import { SettingsIcon } from './icons/settings-icon';

export const NAV_ITEMS = [
  { label: 'Resumes', href: ROUTES.RESUMES, Icon: ResumesIcon },
  { label: 'Projects', href: ROUTES.PROJECTS, Icon: ProjectsIcon },
  { label: 'Settings', href: ROUTES.SETTINGS, Icon: SettingsIcon },
];

export type NavItem = (typeof NAV_ITEMS)[number];
