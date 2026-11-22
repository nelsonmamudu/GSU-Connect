import React from 'react';
import { MomentsStrip } from './MomentsStrip';

interface CampusViewProps {
  currentUserId: string;
  feed: React.ReactNode;
}

/**
 * Campus is the student side of the app: stories and the feed.
 *
 * Stories used to sit behind a segment control next to the feed, which meant
 * the newest thing on campus was one tap away from the place people actually
 * land. They now open the screen as a rail — the pattern every social app
 * uses — and the feed runs straight on underneath.
 */
export const CampusView: React.FC<CampusViewProps> = ({ currentUserId, feed }) => {
  return (
    <div className="space-y-4">
      <MomentsStrip currentUserId={currentUserId} />
      <div className="space-y-3">{feed}</div>
    </div>
  );
};
