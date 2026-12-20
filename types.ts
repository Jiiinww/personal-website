import type { IconDefinition } from '@fortawesome/fontawesome-common-types';

export interface Project {
  id: string;
  number: string;
  title: string;
  description: string;
}

export interface SocialLink {
  id: string;
  icon: IconDefinition | null; // a Font Awesome icon (drawn by components/FaIcon); null for one drawn by hand
  href: string;
  label: string;
}

export interface Point {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export interface ContactButtonProps {
  onClick: () => void;
  isActive: boolean;
}

export interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export interface ContactFormData {
  name: string;
  email: string;
  message: string;
}
