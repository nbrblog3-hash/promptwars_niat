import {
  CreditCard,
  Fingerprint,
  Globe2,
  Landmark,
  Mail,
  Phone,
  type LucideIcon,
} from 'lucide-react';
import type { EntityType } from '../engine/types';
import type { BadgeTone } from './spatial/SpatialBadge';

export interface EntityMeta {
  label: string;
  short: string;
  icon: LucideIcon;
  badgeTone: BadgeTone;
  iconBg: string;
  iconText: string;
  bar: string;
  token: string;
}

export const ENTITY_META: Record<EntityType, EntityMeta> = {
  email: {
    label: 'Email',
    short: 'EMAIL',
    icon: Mail,
    badgeTone: 'blue',
    iconBg: 'bg-blue-500/12 dark:bg-blue-500/15',
    iconText: 'text-sky-600 dark:text-sky-300',
    bar: 'bg-sky-500 dark:bg-sky-400',
    token: 'token-email',
  },
  phone: {
    label: 'Phone',
    short: 'PHONE',
    icon: Phone,
    badgeTone: 'indigo',
    iconBg: 'bg-indigo-500/12 dark:bg-indigo-500/15',
    iconText: 'text-indigo-600 dark:text-indigo-300',
    bar: 'bg-indigo-500 dark:bg-indigo-400',
    token: 'token-phone',
  },
  ip: {
    label: 'IP address',
    short: 'IP',
    icon: Globe2,
    badgeTone: 'teal',
    iconBg: 'bg-teal-500/12 dark:bg-teal-500/15',
    iconText: 'text-teal-600 dark:text-teal-300',
    bar: 'bg-teal-500 dark:bg-teal-400',
    token: 'token-ip',
  },
  pan: {
    label: 'PAN',
    short: 'PAN',
    icon: Landmark,
    badgeTone: 'amber',
    iconBg: 'bg-amber-500/12 dark:bg-amber-500/15',
    iconText: 'text-amber-600 dark:text-amber-300',
    bar: 'bg-amber-500 dark:bg-amber-400',
    token: 'token-pan',
  },
  aadhaar: {
    label: 'Aadhaar',
    short: 'AADHAAR',
    icon: Fingerprint,
    badgeTone: 'violet',
    iconBg: 'bg-violet-500/12 dark:bg-violet-500/15',
    iconText: 'text-violet-600 dark:text-violet-300',
    bar: 'bg-violet-500 dark:bg-violet-400',
    token: 'token-aadhaar',
  },
  card: {
    label: 'Card',
    short: 'CARD',
    icon: CreditCard,
    badgeTone: 'rose',
    iconBg: 'bg-rose-500/12 dark:bg-rose-500/15',
    iconText: 'text-rose-600 dark:text-rose-300',
    bar: 'bg-rose-500 dark:bg-rose-400',
    token: 'token-card',
  },
};
