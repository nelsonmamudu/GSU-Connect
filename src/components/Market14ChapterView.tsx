import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useToast } from './system/Toast';
import { useAndroidBack } from '../lib/backButton';
import {
  MarketHome,
  MarketSearch,
  MarketCategory,
  MarketNothing,
  MarketLoading,
  MarketListing,
  SellerPage,
  MarketReportItem,
  MarketSaved,
  MarketSell,
  MarketWaiting,
  MarketLive,
  MarketRefused,
  MarketMine,
  MarketEdit,
  MarketSoldSheet,
  MarketRemoveConfirm,
  MarketBoost,
  MarketCant18,
  MarketCantUnverified,
  RidesHome,
  RidesWhere,
  RidesNobody,
  RidesAccepted,
  RidesArrived,
  RidesPay,
  RidesOffer,
  RidesPublished,
  RidesInbox,
  RidesRequest,
  RidesRequested,
  RidesTracking,
  RidesChat,
  RidesSplit,
  RidesSafety,
  RidesLeave,
  RidesRate,
  RidesEmpty,
  EventsHome,
  EventDetail,
  EventGoing,
  EventTicket,
  TicketPay,
  TicketPayFailed,
  TicketRefund,
  TicketsMine,
  TicketUsed,
  EventCancelled,
  EventOwner,
  EventGuests,
  EventScan,
  EventEdit,
  EventCancelConfirm,
  EventCreate,
} from './Market14Screens';

import {
  MK14_MOTION_CSS, MARKET14_PARENT, MARKET14_STATIC_SCREENS, mk14Route, type Market14ScreenId,
} from '../lib/marketMotion';
import { type Api, type MarketChapterViewProps } from './Market14Base';

export { MARKET14_SCREEN_IDS, isMarket14ScreenId, readMarket14Door } from '../lib/marketDoor';
export type { Market14ScreenId } from '../lib/marketDoor';

const SCREENS: Record<Market14ScreenId, React.FC<{ api: Api }>> = {
  'market-home': MarketHome,
  'market-search': MarketSearch,
  'market-category': MarketCategory,
  'market-nothing': MarketNothing,
  'market-loading': MarketLoading,
  'market-listing': MarketListing,
  'seller-page': SellerPage,
  'market-report-item': MarketReportItem,
  'market-saved': MarketSaved,
  'market-sell': MarketSell,
  'market-waiting': MarketWaiting,
  'market-live': MarketLive,
  'market-refused': MarketRefused,
  'market-mine': MarketMine,
  'market-edit': MarketEdit,
  'market-sold-sheet': MarketSoldSheet,
  'market-remove-confirm': MarketRemoveConfirm,
  'market-boost': MarketBoost,
  'market-cant-18': MarketCant18,
  'market-cant-unverified': MarketCantUnverified,
  'rides-home': RidesHome,
  'rides-where': RidesWhere,
  'rides-nobody': RidesNobody,
  'rides-accepted': RidesAccepted,
  'rides-arrived': RidesArrived,
  'rides-pay': RidesPay,
  'rides-offer': RidesOffer,
  'rides-published': RidesPublished,
  'rides-inbox': RidesInbox,
  'rides-request': RidesRequest,
  'rides-requested': RidesRequested,
  'rides-tracking': RidesTracking,
  'rides-chat': RidesChat,
  'rides-split': RidesSplit,
  'rides-safety': RidesSafety,
  'rides-leave': RidesLeave,
  'rides-rate': RidesRate,
  'rides-empty': RidesEmpty,
  'events-home': EventsHome,
  'event-detail': EventDetail,
  'event-going': EventGoing,
  'event-ticket': EventTicket,
  'ticket-pay': TicketPay,
  'ticket-pay-failed': TicketPayFailed,
  'ticket-refund': TicketRefund,
  'tickets-mine': TicketsMine,
  'ticket-used': TicketUsed,
  'event-cancelled': EventCancelled,
  'event-owner': EventOwner,
  'event-guests': EventGuests,
  'event-scan': EventScan,
  'event-edit': EventEdit,
  'event-cancel-confirm': EventCancelConfirm,
  'event-create': EventCreate,
};

/** Chapter 16 · Notifications & Widgets, opened through `?market14=<id>`. */
export const Market14ChapterView: React.FC<MarketChapterViewProps> = ({
  screen,
  currentUser,
  onNavigate,
  onClose,
  roles,
  onOpenExternal,
}) => {
  const toast = useToast();
  const paneRef = useRef<HTMLDivElement | null>(null);
  const historyRef = useRef<Market14ScreenId[]>([]);
  const dirRef = useRef<'push' | 'pop' | 'still'>('still');
  const [localScreen, setLocalScreen] = useState<Market14ScreenId>(screen);

  useEffect(() => {
    if (screen !== localScreen) setLocalScreen(screen);
    // eslim14-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  useLayoutEffect(() => {
    const el = paneRef.current;
    if (!el) return;
    if (MARKET14_STATIC_SCREENS.has(localScreen)) return;
    mk14Route(el, dirRef.current);
  }, [localScreen]);

  const go = (next: Market14ScreenId) => {
    if (next === localScreen) return;
    historyRef.current.push(localScreen);
    dirRef.current = MARKET14_STATIC_SCREENS.has(next) || MARKET14_STATIC_SCREENS.has(localScreen) ? 'still' : 'push';
    setLocalScreen(next);
    onNavigate(next);
  };

  const back = () => {
    const prev = historyRef.current.pop();
    const target = prev ?? MARKET14_PARENT[localScreen];
    if (!target) {
      onClose();
      return;
    }
    dirRef.current = MARKET14_STATIC_SCREENS.has(target) || MARKET14_STATIC_SCREENS.has(localScreen) ? 'still' : 'pop';
    setLocalScreen(target);
    onNavigate(target);
  };

  useAndroidBack(true, () => {
    back();
    return true;
  });

  const api: Api = {
    go,
    back,
    act: (msg: string) => toast.show(msg, 'success'),
    external: (id: string, title: string) => {
      if (onOpenExternal?.(id)) return;
      toast.show(`${title} opens with its own chapter`, 'info');
    },
    user: currentUser,
    roles,
  };

  const C = SCREENS[localScreen];
  const isStatic = MARKET14_STATIC_SCREENS.has(localScreen);
  return (
    <div className="m14-root" data-market14-screen={localScreen}>
      <style dangerouslySetInnerHTML={{ __html: MK14_MOTION_CSS }} />
      <div
        ref={paneRef}
        className={`m14-pane${isStatic ? ' m14-static-enter' : ''}`}
        data-market14-pane={localScreen}
      >
        {C ? <C api={api} /> : null}
      </div>
    </div>
  );
};
