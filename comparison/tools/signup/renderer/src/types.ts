import type { ReactNode } from "react";

export interface FlowDef {
  id: string;
  num: string;
  title: string;
  blurb: string;
  color: string;
  bench: string; // what top apps we studied for this flow
}

export interface ScreenDef {
  id: string;
  flow: string;
  title: string;
  desc: string;
  /** every tap / gesture on this screen and where it leads */
  notes?: string[];
  /** state tag e.g. Default, Loading, Error */
  state?: string;
  /** the build team's list items (A1, H10 …) this screen closes */
  ref?: string;
  /** insert this screen right after the screen with this id (new screens only) */
  after?: string;
  /** frame to draw the screen in (default iPhone) */
  platform?: "android";
  /** always dark regardless of global theme (camera, viewers) */
  dark?: boolean;
  render: () => ReactNode;
}
