import React, { createContext, useContext, useState, useEffect, useRef, useCallback, ReactNode } from 'react';
import * as Notifications from 'expo-notifications';
import { useSites } from './SitesContext';
import { Form } from '../types';

interface NotificationTapData {
  formId: number;
  formTitle: string;
}

interface NotificationsContextType {
  isEnabled: boolean;
  lastCheck: string | null;
  checkInterval: number; // in seconds
  secondsUntilNextCheck: number;
  toggleNotifications: () => void;
  setCheckInterval: (seconds: number) => void;
  checkForUpdates: () => Promise<void>;
  setOnNewEntries: (callback: (() => void) | undefined) => void;
  setOnNotificationTap: (callback: ((data: NotificationTapData) => void) | undefined) => void;
}

const NotificationsContext = createContext<NotificationsContextType | undefined>(undefined);

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { api, activeSite } = useSites();
  const [isEnabled, setIsEnabled] = useState(true);
  const [lastCheck, setLastCheck] = useState<string | null>(null);
  const [checkInterval, setCheckIntervalState] = useState(10); // 10 seconds default
  const [secondsUntilNextCheck, setSecondsUntilNextCheck] = useState(10);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // Use refs to avoid stale closure issues with setInterval
  const apiRef = useRef(api);
  const activeSiteRef = useRef(activeSite);
  const checkIntervalRef = useRef(checkInterval);
  const previousUnreadRef = useRef<Record<number, number>>({});
  const isFirstCheckRef = useRef(true);
  const isCheckingRef = useRef(false); // Guard against concurrent checks
  const onNewEntriesRef = useRef<(() => void) | undefined>(undefined);
  const onNotificationTapRef = useRef<((data: NotificationTapData) => void) | undefined>(undefined);
  const formsRef = useRef<Form[]>([]);

  // Keep refs updated
  useEffect(() => {
    apiRef.current = api;
    activeSiteRef.current = activeSite;
  }, [api, activeSite]);

  useEffect(() => {
    checkIntervalRef.current = checkInterval;
  }, [checkInterval]);

  const setOnNewEntries = useCallback((callback: (() => void) | undefined) => {
    onNewEntriesRef.current = callback;
  }, []);

  const setOnNotificationTap = useCallback((callback: ((data: NotificationTapData) => void) | undefined) => {
    onNotificationTapRef.current = callback;
  }, []);

  useEffect(() => {
    requestPermissions();

    // Listen for notification taps
    const subscription = Notifications.addNotificationResponseReceivedListener(response => {
      const data = response.notification.request.content.data;
      if (data?.formId && onNotificationTapRef.current) {
        onNotificationTapRef.current({
          formId: data.formId as number,
          formTitle: data.formTitle as string,
        });
      }
    });

    return () => subscription.remove();
  }, []);

  useEffect(() => {
    // Reset state when API changes (site switch)
    isFirstCheckRef.current = true;
    previousUnreadRef.current = {};
  }, [api]);

  useEffect(() => {
    console.log(`[Notifications] Effect running - isEnabled: ${isEnabled}, api: ${!!api}, interval: ${checkInterval}`);
    if (isEnabled && api) {
      console.log('[Notifications] Starting auto-refresh...');
      startChecking();
    } else {
      console.log('[Notifications] Stopping auto-refresh (isEnabled:', isEnabled, ', api:', !!api, ')');
      stopChecking();
    }

    return () => stopChecking();
  }, [isEnabled, api, checkInterval]);

  const requestPermissions = async () => {
    console.log('[Notifications] Requesting permissions...');
    const { status } = await Notifications.requestPermissionsAsync();
    console.log('[Notifications] Permission status:', status);
    if (status !== 'granted') {
      console.log('[Notifications] Permissions denied, disabling notifications');
      setIsEnabled(false);
    }
  };

  const startChecking = useCallback(() => {
    // Clear any existing interval first
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
    }

    const currentInterval = checkIntervalRef.current;
    console.log(`[Notifications] Starting interval: ${currentInterval}s, api available: ${!!apiRef.current}`);

    // Do initial check
    checkForUpdates();

    let countdown = currentInterval;
    setSecondsUntilNextCheck(countdown);

    // Single interval that handles both countdown and check
    countdownRef.current = setInterval(() => {
      countdown--;
      setSecondsUntilNextCheck(countdown);

      if (countdown <= 0) {
        console.log('[Notifications] Interval triggered, checking for updates...');
        checkForUpdates();
        // Use ref to get current interval value (avoids stale closure)
        countdown = checkIntervalRef.current;
        setSecondsUntilNextCheck(countdown);
      }
    }, 1000);
  }, []);

  const stopChecking = () => {
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
    }
  };

  const checkForUpdates = async () => {
    const currentApi = apiRef.current;
    if (!currentApi) {
      console.log('[Notifications] No API available');
      return;
    }

    // Prevent concurrent checks
    if (isCheckingRef.current) {
      console.log('[Notifications] Already checking, skipping...');
      return;
    }

    isCheckingRef.current = true;
    console.log('[Notifications] Checking for updates...');

    try {
      const formsResponse = await currentApi.listForms({ status: 'publish' });
      formsRef.current = formsResponse.forms;
      let totalNewEntries = 0;
      const newUnreadCounts: Record<number, number> = {};
      let formWithNewEntries: Form | null = null;

      for (const form of formsResponse.forms) {
        const stats = await currentApi.getFormStats(form.id);
        newUnreadCounts[form.id] = stats.unread_entries;

        // Only count new entries if we have a baseline (not first check)
        if (!isFirstCheckRef.current) {
          const prevUnread = previousUnreadRef.current[form.id] || 0;
          if (stats.unread_entries > prevUnread) {
            totalNewEntries += stats.unread_entries - prevUnread;
            // Track the first form with new entries
            if (!formWithNewEntries) {
              formWithNewEntries = form;
            }
          }
        }
      }

      console.log('[Notifications] Check complete:', {
        isFirstCheck: isFirstCheckRef.current,
        totalNewEntries,
        previousUnread: previousUnreadRef.current,
        newUnread: newUnreadCounts,
      });

      // Send notification if:
      // 1. Not the first check (we need a baseline)
      // 2. There are actually new entries compared to last check
      if (!isFirstCheckRef.current && totalNewEntries > 0) {
        console.log('[Notifications] Sending notification for', totalNewEntries, 'new entries!');
        await Notifications.scheduleNotificationAsync({
          content: {
            title: formWithNewEntries ? `New Entry: ${formWithNewEntries.title}` : 'New Form Entries',
            body: `You have ${totalNewEntries} new ${totalNewEntries === 1 ? 'entry' : 'entries'}`,
            data: {
              site: activeSiteRef.current?.name,
              formId: formWithNewEntries?.id,
              formTitle: formWithNewEntries?.title,
            },
          },
          trigger: null,
        });

        // Trigger dashboard refresh callback
        if (onNewEntriesRef.current) {
          onNewEntriesRef.current();
        }
      }

      // Always update previous counts after check
      previousUnreadRef.current = newUnreadCounts;
      isFirstCheckRef.current = false;
      setLastCheck(new Date().toISOString());
    } catch (error) {
      console.error('[Notifications] Failed to check for updates:', error);
    } finally {
      isCheckingRef.current = false;
    }
  };

  const toggleNotifications = () => {
    setIsEnabled(!isEnabled);
  };

  const setCheckInterval = (seconds: number) => {
    setCheckIntervalState(seconds);
  };

  return (
    <NotificationsContext.Provider value={{
      isEnabled,
      lastCheck,
      checkInterval,
      secondsUntilNextCheck,
      toggleNotifications,
      setCheckInterval,
      checkForUpdates,
      setOnNewEntries,
      setOnNotificationTap,
    }}>
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationsContext);
  if (context === undefined) {
    throw new Error('useNotifications must be used within a NotificationsProvider');
  }
  return context;
}
