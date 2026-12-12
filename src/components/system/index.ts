/**
 * The design system's chrome barrel.
 *
 * Every screen imports chrome from here, not from the implementation files, so
 * a later piece can restyle one component without touching call sites:
 *
 *   import { AppHeader, GlassTabBar, Card, Button } from '../system';
 *
 * The canonical implementations stay where they are (shell/ for the header and
 * the tab bar, ui/ for the controls) because they already carry the
 * interaction work: Android back, focus traps, haptics, reduced motion. This
 * barrel gives them one name and one place to import from.
 *
 * See docs/design/redesign-system.md.
 */

/* Shell chrome */
export { ScreenHeader as AppHeader } from '../shell/ScreenHeader';
export { TabBar as GlassTabBar, PRIMARY_TAB_ITEMS } from '../shell/TabBar';

/* Layout surfaces */
export { Card } from '../ui/Card';
export { ListGroup, ListRow, Toggle } from '../ui/ListGroup';
export { SectionTitle } from '../ui/SectionTitle';

/* Controls */
export { Button } from '../ui/Button';
export type { ButtonProps, ButtonSize, ButtonVariant } from '../ui/Button';
export { Input } from '../ui/Input';
export type { InputProps } from '../ui/Input';
export { Field } from '../ui/Field';
export { Chip, ChipRow } from '../ui/Chip';
export type { ChipProps, ChipRowProps } from '../ui/Chip';
export { GlassSegmented } from '../ui/Glass';
export { GlassSheet as Sheet } from '../ui/Glass';
export { Badge } from '../ui/Badge';
export type { BadgeProps, BadgeTone } from '../ui/Badge';
export { EmptyState } from '../ui/EmptyState';
export type { EmptyStateProps } from '../ui/EmptyState';

/* Painted bent glass for engines that cannot warp the real backdrop */
export { GlassBend } from './GlassBend';

/* Own icon set (piece 2 onward) */
export * from './icons';

/* New in redesign piece 1 */
export { SearchField } from './SearchField';
export type { SearchFieldProps } from './SearchField';
export { AvatarBadge } from './AvatarBadge';
export type { AvatarBadgeProps } from './AvatarBadge';
export { PersonRow } from './PersonRow';
export type { PersonRowProps } from './PersonRow';
export { ToastProvider, useToast, InlineToast } from './Toast';
export type { ToastTone, ToastMessage } from './Toast';
export { Modal } from './Modal';
export type { ModalProps } from './Modal';
export { springLand, springSheet, springMomentum, fade, motionFor, staggerDelay } from './motion';
export type { SpringPreset } from './motion';
