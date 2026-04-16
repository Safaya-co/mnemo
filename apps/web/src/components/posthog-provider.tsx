'use client';

import posthog from 'posthog-js';
import { PostHogProvider as PHProvider, usePostHog } from 'posthog-js/react';
import { useEffect } from 'react';

const POSTHOG_KEY = process.env['NEXT_PUBLIC_POSTHOG_KEY'];
const POSTHOG_HOST = process.env['NEXT_PUBLIC_POSTHOG_HOST'];

if (typeof window !== 'undefined' && POSTHOG_KEY) {
  posthog.init(POSTHOG_KEY, {
    api_host: POSTHOG_HOST || 'https://eu.posthog.com',
    person_profiles: 'identified_only',
    capture_pageview: false, // handled manually via usePageView
    capture_pageleave: true,
  });
}

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  if (!POSTHOG_KEY) {
    return <>{children}</>;
  }
  return <PHProvider client={posthog}>{children}</PHProvider>;
}

export function PostHogPageView() {
  const ph = usePostHog();

  useEffect(() => {
    if (typeof window === 'undefined' || !ph) return;

    const url = window.location.href;
    ph.capture('$pageview', { $current_url: url });
  }, [ph]);

  return null;
}

export function usePostHogIdentify(userId: string | undefined, email: string | undefined) {
  const ph = usePostHog();

  useEffect(() => {
    if (!ph || !userId) return;
    ph.identify(userId, { email });
  }, [ph, userId, email]);
}
