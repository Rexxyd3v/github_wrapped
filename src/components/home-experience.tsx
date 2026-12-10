'use client';

import type { ReactNode } from 'react';
import { Dashboard } from './dashboard';
import { useSession } from './session';

export function HomeExperience({ children }: { children: ReactNode }) {
  const { user } = useSession();
  return user ? <Dashboard overview /> : children;
}
