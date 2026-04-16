'use client';

import { usePostHogIdentify } from '@/components/posthog-provider';

export function PostHogIdentify({ userId, email }: { userId: string; email: string | undefined }) {
  usePostHogIdentify(userId, email);
  return null;
}
