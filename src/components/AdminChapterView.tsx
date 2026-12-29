import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useToast } from './system/Toast';
import { useAndroidBack } from '../lib/backButton';
import {
  AD19_MOTION_CSS, ADMIN19_PARENT, ADMIN19_STILL_SCREENS, ADMIN19_TAB_SCREENS, ad19Route, type Admin19ScreenId,
} from '../lib/adminMotion';
import { type Api, type AdminChapterViewProps } from './admin19/base';
import {
  AdminAdReview, AdminAnonSecond, AdminAppealOpen, AdminApprovalDetail, AdminApprovals, AdminContent, AdminDashboard,
  AdminDeptOpen, AdminFileReview, AdminFlagConfirm, AdminFlags, AdminGrantAccess, AdminLibrary,
  AdminPartnerTabs, AdminPartners, AdminProofOpen, AdminRejectReasons, AdminReportOpen, AdminRoles, AdminScoped,
  AdminSignupFilter, AdminSignupRemind, AdminSignups, AdminUserActions, AdminUserDetail, AdminUsers, AdminWeb,
  StudioCompose,
} from './admin19/screensA';
import {
  AdminAnonReveal, AdminAppeals, AdminAudit, AdminDepartments, AdminAuditDetail, AdminCampaigns, AdminCommentOpen, AdminComments,
  AdminDataRequests, AdminGroupOpen, AdminGroups, AdminHealth, AdminInvites, AdminKeywords, AdminModeration,
  AdminSchools, AdminSecurity, AdminSupport, AdminTwostepSignin, LectQuestions, MgmtAttendance, MgmtBroadcast,
  MgmtChannel, MgmtChannelSent, MgmtInsights, ModHome, OfficeHome, SupportOpen,
} from './admin19/screensB';

export { ADMIN19_SCREEN_IDS, isAdmin19ScreenId, readAdmin19Door } from '../lib/adminMotion';
export type { Admin19ScreenId } from '../lib/adminMotion';

export const AdminChapterView: React.FC<AdminChapterViewProps> = ({
  screen,
  currentUser,
  onNavigate,
  onClose,
  roles,
  onOpenExternal,
}) => {
  const toast = useToast();
  const paneRef = useRef<HTMLDivElement | null>(null);
  const historyRef = useRef<Admin19ScreenId[]>([]);
  const dirRef = useRef<'push' | 'pop' | 'still'>('still');
  const [localScreen, setLocalScreen] = useState<Admin19ScreenId>(screen);

  useEffect(() => {
    if (screen !== localScreen) setLocalScreen(screen);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  useLayoutEffect(() => {
    const el = paneRef.current;
    if (!el) return;
    ad19Route(el, dirRef.current);
  }, [localScreen]);

  const go = (next: Admin19ScreenId) => {
    if (next === localScreen) return;
    historyRef.current.push(localScreen);
    dirRef.current = ADMIN19_STILL_SCREENS.has(next) || ADMIN19_STILL_SCREENS.has(localScreen) ? 'still' : 'push';
    setLocalScreen(next);
    onNavigate(next);
  };

  const back = () => {
    const prev = historyRef.current.pop();
    const target = prev ?? ADMIN19_PARENT[localScreen];
    if (!target) {
      onClose();
      return;
    }
    dirRef.current = ADMIN19_STILL_SCREENS.has(target) || ADMIN19_STILL_SCREENS.has(localScreen) ? 'still' : 'pop';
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

  const render = () => {
    switch (localScreen) {
      case 'admin-dashboard': return <AdminDashboard api={api} />;
      case 'admin-users': return <AdminUsers api={api} />;
      case 'admin-user-detail': return <AdminUserDetail api={api} />;
      case 'admin-user-actions': return <AdminUserActions api={api} />;
      case 'admin-grant-access': return <AdminGrantAccess api={api} />;
      case 'admin-scoped': return <AdminScoped api={api} />;
      case 'admin-dept-open': return <AdminDeptOpen api={api} />;
      case 'admin-roles': return <AdminRoles api={api} />;
      case 'admin-approvals': return <AdminApprovals api={api} />;
      case 'admin-signups': return <AdminSignups api={api} />;
      case 'admin-signup-filter': return <AdminSignupFilter api={api} />;
      case 'admin-signup-remind': return <AdminSignupRemind api={api} />;
      case 'admin-approval-detail': return <AdminApprovalDetail api={api} />;
      case 'admin-reject-reasons': return <AdminRejectReasons api={api} />;
      case 'admin-proof-open': return <AdminProofOpen api={api} />;
      case 'admin-report-open': return <AdminReportOpen api={api} />;
      case 'admin-anon-second': return <AdminAnonSecond api={api} />;
      case 'admin-appeal-open': return <AdminAppealOpen api={api} />;
      case 'admin-file-review': return <AdminFileReview api={api} />;
      case 'admin-flags': return <AdminFlags api={api} />;
      case 'admin-flag-confirm': return <AdminFlagConfirm api={api} />;
      case 'admin-partners': return <AdminPartners api={api} />;
      case 'admin-ad-review': return <AdminAdReview api={api} />;
      case 'admin-library': return <AdminLibrary api={api} />;
      case 'admin-content': return <AdminContent api={api} />;
      case 'studio-compose': return <StudioCompose api={api} />;
      case 'admin-partner-tabs': return <AdminPartnerTabs api={api} />;
      case 'admin-web': return <AdminWeb api={api} />;
      case 'support-open': return <SupportOpen api={api} />;
      case 'admin-anon-reveal': return <AdminAnonReveal api={api} />;
      case 'admin-appeals': return <AdminAppeals api={api} />;
      case 'admin-departments': return <AdminDepartments api={api} />;
      case 'admin-groups': return <AdminGroups api={api} />;
      case 'admin-group-open': return <AdminGroupOpen api={api} />;
      case 'admin-invites': return <AdminInvites api={api} />;
      case 'admin-support': return <AdminSupport api={api} />;
      case 'admin-health': return <AdminHealth api={api} />;
      case 'admin-security': return <AdminSecurity api={api} />;
      case 'admin-twostep-signin': return <AdminTwostepSignin api={api} />;
      case 'admin-moderation': return <AdminModeration api={api} />;
      case 'admin-comments': return <AdminComments api={api} />;
      case 'admin-comment-open': return <AdminCommentOpen api={api} />;
      case 'admin-audit': return <AdminAudit api={api} />;
      case 'admin-audit-detail': return <AdminAuditDetail api={api} />;
      case 'admin-data-requests': return <AdminDataRequests api={api} />;
      case 'admin-keywords': return <AdminKeywords api={api} />;
      case 'admin-campaigns': return <AdminCampaigns api={api} />;
      case 'admin-schools': return <AdminSchools api={api} />;
      case 'mgmt-insights': return <MgmtInsights api={api} />;
      case 'mgmt-attendance': return <MgmtAttendance api={api} />;
      case 'mgmt-channel': return <MgmtChannel api={api} />;
      case 'mgmt-channel-sent': return <MgmtChannelSent api={api} />;
      case 'mgmt-broadcast': return <MgmtBroadcast api={api} />;
      case 'mod-home': return <ModHome api={api} />;
      case 'lect-questions': return <LectQuestions api={api} />;
      case 'office-home': return <OfficeHome api={api} />;
      default: return null;
    }
  };

  const tabScreen = ADMIN19_TAB_SCREENS.has(localScreen);
  return (
    <div className="ad-root" data-admin19-screen={localScreen} data-admin19-tab={tabScreen ? 'true' : 'false'}>
      <style dangerouslySetInnerHTML={{ __html: AD19_MOTION_CSS }} />
      <div
        ref={paneRef}
        className={`ad-pane${ADMIN19_STILL_SCREENS.has(localScreen) ? ' ad-still-enter' : ''}`}
        data-admin19-pane={localScreen}
      >
        {render()}
      </div>
    </div>
  );
};
