import React from 'react';
import { FileText, Plus, Search, Send, X } from 'lucide-react';
import {
  type AppUser,
  type CalendarEvent,
  canViewMemberIdNumber,
  type ChatThread,
  formatCompactLevelLabel,
  formatFileSize,
  getFileTypeBadge,
} from '../../types';
import { GlassSheet } from '../ui/Glass';
import { RoleBadge } from '../RoleBadge';
import { UserAvatar } from '../UserAvatar';

export interface ImageDraftState {
  blob: Blob;
  previewUrl: string;
  fileName: string;
  fileSizeBytes: number;
}

export interface DocDraftState {
  file: File;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
}

export interface ChatAttachmentModalsProps {
  activeChat: ChatThread | null;
  attachmentError: string | null;
  contactsLoading?: boolean;
  contactsError?: string | null;
  onRetryContacts?: () => void;
  contactSearchPending: boolean;
  contactSearchFailed: boolean;
  onRetryContactSearch: () => void;
  currentUser: AppUser;
  pollModalOpen: boolean;
  onClosePollModal: () => void;
  pollQuestion: string;
  onPollQuestionChange: (v: string) => void;
  pollOptions: string[];
  onPollOptionsChange: React.Dispatch<React.SetStateAction<string[]>>;
  pollFormError: string | null;
  sendingPoll: boolean;
  onCreatePollSubmit: (e: React.FormEvent) => void;
  imageDraft: ImageDraftState | null;
  onClearImageDraft: () => void;
  viewOncePhoto: boolean;
  onToggleViewOncePhoto: () => void;
  mediaCaption: string;
  onMediaCaptionChange: (v: string) => void;
  sendingMedia: boolean;
  onSendImageDraft: (e: React.FormEvent) => void;
  docDraft: DocDraftState | null;
  onClearDocDraft: () => void;
  onSendDocDraft: (e: React.FormEvent) => void;
  eventModalOpen: boolean;
  onCloseEventModal: () => void;
  upcomingCalendarEvents: CalendarEvent[];
  onSendCalendarPresetEvent: (ev: CalendarEvent) => void;
  eventFormError: string | null;
  eventTitle: string;
  onEventTitleChange: (v: string) => void;
  eventDate: string;
  onEventDateChange: (v: string) => void;
  eventTime: string;
  onEventTimeChange: (v: string) => void;
  eventVenue: string;
  onEventVenueChange: (v: string) => void;
  eventNotes: string;
  onEventNotesChange: (v: string) => void;
  sendingEvent: boolean;
  onSendCustomEvent: (e: React.FormEvent) => void;
  contactModalOpen: boolean;
  onCloseContactModal: () => void;
  contactSearch: string;
  onContactSearchChange: (v: string) => void;
  filteredContactCandidates: AppUser[];
  sendingContact: boolean;
  onShareContact: (person: AppUser) => void;
}

export const ChatAttachmentModals: React.FC<ChatAttachmentModalsProps> = ({
  activeChat,
  attachmentError,
  contactsLoading = false,
  contactsError,
  onRetryContacts,
  contactSearchPending,
  contactSearchFailed,
  onRetryContactSearch,
  currentUser,
  pollModalOpen,
  onClosePollModal,
  pollQuestion,
  onPollQuestionChange,
  pollOptions,
  onPollOptionsChange,
  pollFormError,
  sendingPoll,
  onCreatePollSubmit,
  imageDraft,
  onClearImageDraft,
  viewOncePhoto,
  onToggleViewOncePhoto,
  mediaCaption,
  onMediaCaptionChange,
  sendingMedia,
  onSendImageDraft,
  docDraft,
  onClearDocDraft,
  onSendDocDraft,
  eventModalOpen,
  onCloseEventModal,
  upcomingCalendarEvents,
  onSendCalendarPresetEvent,
  eventFormError,
  eventTitle,
  onEventTitleChange,
  eventDate,
  onEventDateChange,
  eventTime,
  onEventTimeChange,
  eventVenue,
  onEventVenueChange,
  eventNotes,
  onEventNotesChange,
  sendingEvent,
  onSendCustomEvent,
  contactModalOpen,
  onCloseContactModal,
  contactSearch,
  onContactSearchChange,
  filteredContactCandidates,
  sendingContact,
  onShareContact,
}) => {
  return (
    <>
      {pollModalOpen && activeChat && activeChat.type !== 'dm' && (
        <GlassSheet
          open
          onClose={onClosePollModal}
          title="Create Group Poll"
          size="tall"
        >
          <div className="space-y-3">
            {pollFormError && (
              <div
                role="alert"
                className="rounded-xl border border-danger-line bg-danger-bg p-3 text-xs text-danger dark:border-danger/70 dark:bg-danger-bg/50"
              >
                {pollFormError}
              </div>
            )}

            <form onSubmit={onCreatePollSubmit} className="space-y-3.5">
              <fieldset disabled={sendingPoll} className="min-w-0 space-y-3">
                <div>
                  <label
                    htmlFor="pollQuestionInput"
                    className="mb-1 block text-xs font-semibold text-ink-soft"
                  >
                    Question
                  </label>
                  <input
                    id="pollQuestionInput"
                    type="text"
                    required
                    maxLength={200}
                    value={pollQuestion}
                    onChange={(e) => onPollQuestionChange(e.target.value)}
                    placeholder="e.g., Preferred time for CHM 201 revision?"
                    className="glass-field min-h-[44px] min-w-0 w-full rounded-xl border border-line px-3.5 text-sm text-ink focus:border-brand focus:outline-none"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-ink-soft">
                      Options (2–6)
                    </label>
                    {pollOptions.length < 6 && (
                      <button
                        type="button"
                        onClick={() =>
                          onPollOptionsChange((prev) => [...prev, ''])
                        }
                        className="-my-2 inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-full px-2 text-xs font-semibold text-brand hover:underline"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add option</span>
                      </button>
                    )}
                  </div>

                  {pollOptions.map((opt, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={100}
                        required={idx < 2}
                        value={opt}
                        onChange={(e) => {
                          const val = e.target.value;
                          onPollOptionsChange((prev) =>
                            prev.map((item, i) => (i === idx ? val : item))
                          );
                        }}
                        aria-label={`Option ${idx + 1}`}
                        placeholder={`Option ${idx + 1}`}
                        className="glass-field min-h-[44px] min-w-0 flex-1 rounded-xl border border-line px-3.5 text-sm text-ink focus:border-brand focus:outline-none"
                      />
                      {pollOptions.length > 2 && (
                        <button
                          type="button"
                          onClick={() =>
                            onPollOptionsChange((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          aria-label={`Remove option ${idx + 1}`}
                          className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-coral-ink hover:bg-coral-soft"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={onClosePollModal}
                    className="min-h-[44px] flex-1 cursor-pointer rounded-xl border border-line text-sm font-semibold text-ink-soft hover:bg-sunken"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={sendingPoll}
                    className="min-h-[44px] flex-1 cursor-pointer rounded-xl bg-brand text-sm font-semibold text-on-brand hover:bg-brand-strong disabled:opacity-60"
                  >
                    {sendingPoll ? 'Posting...' : 'Post Poll'}
                  </button>
                </div>
              </fieldset>
            </form>
          </div>
        </GlassSheet>
      )}

      {imageDraft && activeChat && (
        <GlassSheet
          open
          onClose={onClearImageDraft}
          title="Send Photo"
          size="tall"
        >
          <div className="space-y-3">
            {attachmentError && (
              <p
                role="alert"
                className="rounded-xl bg-danger-bg p-3 text-[13px] text-danger"
              >
                {attachmentError}
              </p>
            )}
            <div className="flex max-h-72 items-center justify-center overflow-hidden rounded-2xl bg-black">
              <img
                src={imageDraft.previewUrl}
                alt={imageDraft.fileName}
                className="max-h-72 w-auto object-contain"
              />
            </div>

            <p className="truncate font-mono text-xs text-ink-muted">
              {imageDraft.fileName} · {formatFileSize(imageDraft.fileSizeBytes)}
            </p>

            <form onSubmit={onSendImageDraft} className="space-y-3">
              <fieldset disabled={sendingMedia} className="min-w-0 space-y-3">
                {viewOncePhoto ? (
                  <div className="flex items-center gap-2 rounded-xl border border-success-line bg-brand-subtle px-3.5 py-2.5 text-xs text-brand dark:border-success-line/70 dark:bg-brand-subtle/50">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-brand text-[12px] font-bold">
                      1
                    </span>
                    <span>
                      View Once enabled — intended for one opening. Recipients
                      may still capture a copy.
                    </span>
                  </div>
                ) : (
                  <input
                    type="text"
                    maxLength={500}
                    value={mediaCaption}
                    onChange={(e) => onMediaCaptionChange(e.target.value)}
                    aria-label="Photo caption"
                    placeholder="Add a caption (optional)..."
                    className="glass-field min-h-[44px] min-w-0 w-full rounded-xl border border-line px-3.5 text-sm text-ink focus:border-brand focus:outline-none"
                  />
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClearImageDraft}
                    className="min-h-[44px] cursor-pointer rounded-xl border border-line px-4 text-sm font-semibold text-ink-soft hover:bg-sunken"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={onToggleViewOncePhoto}
                    aria-pressed={viewOncePhoto}
                    aria-label="Toggle View Once photo"
                    title={
                      viewOncePhoto ? 'View Once enabled' : 'Send as View Once'
                    }
                    className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border-2 border-dashed px-3 text-xs font-bold transition-colors ${
                      viewOncePhoto
                        ? 'border-brand bg-brand text-on-brand'
                        : 'border-line bg-sunken text-ink-soft hover:border-brand'
                    }`}
                  >
                    <span>1</span>
                    <span className="hidden sm:inline">Once</span>
                  </button>
                  <button
                    type="submit"
                    disabled={sendingMedia}
                    className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-brand text-sm font-semibold text-on-brand hover:bg-brand-strong disabled:opacity-60"
                  >
                    <Send className="h-4 w-4" />
                    <span>
                      {sendingMedia
                        ? 'Sending...'
                        : viewOncePhoto
                        ? 'Send Once'
                        : 'Send Photo'}
                    </span>
                  </button>
                </div>
              </fieldset>
            </form>
          </div>
        </GlassSheet>
      )}

      {docDraft && activeChat && (
        <GlassSheet
          open
          onClose={onClearDocDraft}
          title="Send Document"
          size="tall"
        >
          <div className="space-y-3">
            {attachmentError && (
              <p
                role="alert"
                className="rounded-xl bg-danger-bg p-3 text-[13px] text-danger"
              >
                {attachmentError}
              </p>
            )}
            <div className="flex items-center gap-3 rounded-2xl border border-line bg-sunken p-3.5">
              <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-sky-soft font-mono text-[12px] font-bold text-sky-ink">
                <FileText className="mb-0.5 h-4 w-4" />
                <span>
                  {getFileTypeBadge(docDraft.fileName, docDraft.mimeType)}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="break-words text-sm font-semibold text-ink">
                  {docDraft.fileName}
                </p>
                <p className="mt-0.5 font-mono text-xs text-ink-muted">
                  {getFileTypeBadge(docDraft.fileName, docDraft.mimeType)} ·{' '}
                  {formatFileSize(docDraft.fileSizeBytes)}
                </p>
              </div>
            </div>

            <form onSubmit={onSendDocDraft} className="space-y-3">
              <fieldset disabled={sendingMedia} className="min-w-0 space-y-3">
                <input
                  type="text"
                  maxLength={500}
                  value={mediaCaption}
                  onChange={(e) => onMediaCaptionChange(e.target.value)}
                  aria-label="Document note"
                  placeholder="Add a note about this file (optional)..."
                  className="glass-field min-h-[44px] min-w-0 w-full rounded-xl border border-line px-3.5 text-sm text-ink focus:border-brand focus:outline-none"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={onClearDocDraft}
                    className="min-h-[44px] flex-1 cursor-pointer rounded-xl border border-line text-sm font-semibold text-ink-soft hover:bg-sunken"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={sendingMedia}
                    className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-brand text-sm font-semibold text-on-brand hover:bg-brand-strong disabled:opacity-60"
                  >
                    <Send className="h-4 w-4" />
                    <span>{sendingMedia ? 'Sending...' : 'Send File'}</span>
                  </button>
                </div>
              </fieldset>
            </form>
          </div>
        </GlassSheet>
      )}

      {eventModalOpen && activeChat && (
        <GlassSheet
          open
          onClose={onCloseEventModal}
          title="Share Campus Event"
          size="tall"
        >
          <div className="space-y-3">
            {upcomingCalendarEvents.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-ink-body dark:text-ink-soft">
                  Quick-share upcoming campus timetable
                </p>
                <div className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
                  {upcomingCalendarEvents.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      disabled={sendingEvent}
                      onClick={() => onSendCalendarPresetEvent(ev)}
                      className="w-full cursor-pointer rounded-xl border border-line bg-sunken px-3 py-2 text-left transition-colors hover:border-warn disabled:opacity-50"
                    >
                      <p className="truncate text-xs font-bold text-ink">
                        {ev.title}
                      </p>
                      <p className="mt-0.5 truncate text-[12px] text-ink-muted">
                        {ev.date} · {ev.startTime} · {ev.venue}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {eventFormError && (
              <div
                role="alert"
                className="rounded-xl border border-danger-line bg-danger-bg p-3 text-xs text-danger dark:border-danger/70 dark:bg-danger-bg/50"
              >
                {eventFormError}
              </div>
            )}

            <form onSubmit={onSendCustomEvent} className="space-y-3">
              <fieldset disabled={sendingEvent} className="min-w-0 space-y-3">
                <p className="text-xs font-semibold text-ink-body dark:text-ink-soft">
                  Or compose an event reminder
                </p>
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={eventTitle}
                  onChange={(e) => onEventTitleChange(e.target.value)}
                  aria-label="Event title"
                  placeholder="Event title (e.g., CHM 201 Tutorial)"
                  className="glass-field min-h-[44px] min-w-0 w-full rounded-xl border border-line px-3.5 text-sm text-ink focus:border-brand focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    aria-label="Event date"
                    required
                    value={eventDate}
                    onChange={(e) => onEventDateChange(e.target.value)}
                    className="glass-field min-h-[44px] min-w-0 w-full rounded-xl border border-line px-3 text-sm text-ink focus:border-brand focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    maxLength={30}
                    value={eventTime}
                    onChange={(e) => onEventTimeChange(e.target.value)}
                    aria-label="Event time"
                    placeholder="Time (e.g., 10:00 AM)"
                    className="glass-field min-h-[44px] min-w-0 w-full rounded-xl border border-line px-3 text-sm text-ink focus:border-brand focus:outline-none"
                  />
                </div>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={eventVenue}
                  onChange={(e) => onEventVenueChange(e.target.value)}
                  aria-label="Event venue"
                  placeholder="Venue (e.g., SLT Hall B, Tudun Wada)"
                  className="glass-field min-h-[44px] min-w-0 w-full rounded-xl border border-line px-3.5 text-sm text-ink focus:border-brand focus:outline-none"
                />
                <textarea
                  rows={2}
                  maxLength={300}
                  value={eventNotes}
                  onChange={(e) => onEventNotesChange(e.target.value)}
                  aria-label="Event notes"
                  placeholder="Optional reminder notes..."
                  className="glass-field w-full rounded-xl border border-line p-3 text-sm text-ink focus:border-brand focus:outline-none"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={onCloseEventModal}
                    className="min-h-[44px] flex-1 cursor-pointer rounded-xl border border-line text-sm font-semibold text-ink-soft hover:bg-sunken"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={sendingEvent}
                    className="min-h-[44px] flex-1 cursor-pointer rounded-xl bg-brand text-sm font-semibold text-on-brand hover:bg-brand-strong disabled:opacity-60"
                  >
                    {sendingEvent ? 'Sharing...' : 'Share Event'}
                  </button>
                </div>
              </fieldset>
            </form>
          </div>
        </GlassSheet>
      )}

      {contactModalOpen && activeChat && (
        <GlassSheet
          open
          onClose={onCloseContactModal}
          title="Share GSU Contact"
          size="tall"
        >
          <div className="space-y-3">
            {attachmentError && (
              <p
                role="alert"
                className="rounded-xl bg-danger-bg p-3 text-[13px] text-danger"
              >
                {attachmentError}
              </p>
            )}
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                type="search"
                aria-label="Search GSU contacts"
                disabled={sendingContact}
                value={contactSearch}
                onChange={(e) => onContactSearchChange(e.target.value)}
                placeholder="Search verified student or staff..."
                className="min-h-[44px] min-w-0 w-full rounded-xl border border-line bg-sunken pl-10 pr-3 text-sm text-ink focus:border-brand focus:outline-none"
              />
            </div>

            {contactsLoading && (
              <p role="status" className="text-[13px] text-ink-2">
                Loading approved contacts…
              </p>
            )}
            {contactsError && (
              <div role="alert" className="text-[13px] text-danger">
                Contacts could not be refreshed. Loaded matches are still shown.
                {onRetryContacts && (
                  <button
                    type="button"
                    onClick={onRetryContacts}
                    className="min-h-[44px] rounded-full px-3 font-semibold underline"
                  >
                    Retry contacts
                  </button>
                )}
              </div>
            )}
            {sendingContact && (
              <p role="status" className="text-[13px] text-ink-2">
                Sharing contact…
              </p>
            )}
            {contactSearchPending && (
              <p role="status" className="text-[13px] text-ink-2">
                Searching approved contacts…
              </p>
            )}
            {contactSearchFailed && (
              <div role="alert" className="text-[13px] text-danger">
                Contact search is unavailable. Loaded matches are still shown.
                <button
                  type="button"
                  onClick={onRetryContactSearch}
                  className="min-h-[44px] rounded-full px-3 font-semibold underline"
                >
                  Retry search
                </button>
              </div>
            )}
            <div className="space-y-1.5">
              {filteredContactCandidates.length === 0 &&
              !contactsLoading &&
              !contactsError &&
              !contactSearchPending &&
              !contactSearchFailed ? (
                <p className="py-8 text-center text-xs text-ink-muted">
                  No matching verified contacts found.
                </p>
              ) : (
                filteredContactCandidates.map((person) => (
                  <button
                    key={person.uid}
                    type="button"
                    disabled={sendingContact}
                    onClick={() => onShareContact(person)}
                    className="flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-line/80 bg-sunken px-3 py-2.5 text-left transition-colors hover:border-info disabled:opacity-50 dark:border-line"
                  >
                    <UserAvatar
                      name={person.fullName}
                      photoURL={person.photoURL}
                      avatarId={person.avatarId}
                      size="md"
                      roundedClass="rounded-full"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-sm font-semibold text-ink">
                          {person.fullName}
                        </span>
                        <RoleBadge role={person.role} />
                      </div>
                      <p className="truncate text-xs text-ink-muted">
                        {person.department} ·{' '}
                        {formatCompactLevelLabel(
                          person.level,
                          person.is_alumni
                        )}
                        {canViewMemberIdNumber(currentUser, person.uid) &&
                          person.idNumber && (
                            <>
                              {' · '}
                              <span className="font-mono">
                                {person.idNumber}
                              </span>
                            </>
                          )}
                      </p>
                    </div>
                    <Send className="h-4 w-4 shrink-0 text-brand" />
                  </button>
                ))
              )}
            </div>
          </div>
        </GlassSheet>
      )}
    </>
  );
};
