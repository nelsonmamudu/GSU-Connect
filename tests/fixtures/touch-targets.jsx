import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../../src/index.css';
import { Bell, Moon, Trash2 } from 'lucide-react';
import { GlassSegmented } from '../../src/components/ui/Glass';
import { Alert } from '../../src/components/ui/Alert';
import { Button } from '../../src/components/ui/Button';
import { Chip } from '../../src/components/ui/Chip';
import { StateBlock } from '../../src/components/ui/StateBlock';
import { ListGroup, ListRow, Toggle } from '../../src/components/ui/ListGroup';
import { SectionTitle } from '../../src/components/ui/SectionTitle';

/**
 * A fixture for the 44-point target guardrail.
 *
 * It renders the shared controls that the audit found undersized, at their real
 * shape, so a regression is caught by a browser test rather than by eye. The
 * point of the test is the *target*, not the glyph: a 16px icon inside a 44px
 * button is fine, and a 34px pill with 12px text is not.
 *
 * Every element here is a control a student can tap. If a new shared control is
 * added and it is too small, add it to this list.
 */
function Fixture() {
  const [seg, setSeg] = useState('for-you');
  const [chip, setChip] = useState('all');
  const [on, setOn] = useState(true);
  const [alertShown, setAlertShown] = useState(true);

  return (
    <div className="p-4 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm">Small</Button>
        <Button size="md" variant="secondary">Medium</Button>
        <Button size="lg">Primary</Button>
        <Chip active={chip === 'all'} count={12} onClick={() => setChip('all')}>All</Chip>
        <Chip active={chip === 'unread'} onClick={() => setChip('unread')}>Unread</Chip>
      </div>

      <SectionTitle action="See all" onAction={() => {}}>Today</SectionTitle>

      <ListGroup label="Notifications">
        <ListRow title="Push notifications" icon={Bell} tone="orange" trailing={<Toggle checked={on} onChange={setOn} label="Push notifications" />} />
        <ListRow title="Appearance" icon={Moon} tone="purple" value="System" chevron onClick={() => {}} />
        <ListRow title="Clear cache" icon={Trash2} tone="red" destructive onClick={() => {}} />
      </ListGroup>

      {alertShown && (
        <Alert variant="warn" onDismiss={() => setAlertShown(false)}>
          Class venue moved to LT 2.
        </Alert>
      )}

      <StateBlock
        title="Nothing here yet"
        body="Saved items show up here."
        actionLabel="Refresh"
        onAction={() => {}}
        className="py-4"
      />
      <GlassSegmented
        label="Feed scope"
        items={[
          { key: 'for-you', label: 'For you' },
          { key: 'following', label: 'Following' },
        ]}
        value={seg}
        onChange={setSeg}
      />

      <div role="tablist" aria-label="Filter conversations" className="flex items-center gap-1.5">
        {[
          { id: 'all', label: 'All' },
          { id: 'unread', label: 'Unread' },
          { id: 'classes', label: 'Classes' },
          { id: 'groups', label: 'Groups' },
          { id: 'direct', label: 'Direct' },
        ].map((c) => (
          <button
            key={c.id}
            role="tab"
            aria-selected={chip === c.id}
            type="button"
            onClick={() => setChip(c.id)}
            className={`gx-press inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold transition-colors ${
              chip === c.id ? 'chip-selected' : 'gx-chip text-ink-2'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div role="tablist" aria-label="Profile sections" className="flex gap-1 rounded-full border border-line bg-surface p-1">
        {['Posts', 'Moments', 'Achievements'].map((label) => (
          <button
            key={label}
            type="button"
            role="tab"
            aria-selected={false}
            className="min-h-[44px] flex-1 rounded-full px-2 text-[12px] font-semibold text-ink-soft"
          >
            {label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Search campus posts"
          className="gx-chip gx-press grid h-11 w-11 shrink-0 place-items-center text-ink-muted"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          className="gx-chip gx-press inline-flex min-h-[44px] shrink-0 items-center gap-1.5 px-3.5 text-[12px] font-semibold text-ink-soft"
        >
          Newest
        </button>
        <button
          type="button"
          className="gx-chip gx-press mt-2.5 inline-flex min-h-[44px] items-center gap-1.5 px-3.5 text-[12px] font-semibold text-ink-soft"
        >
          Edit name
        </button>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          className="gx-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold text-ink-soft"
        >
          Like
        </button>
        <button
          type="button"
          className="gx-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold text-ink-soft"
        >
          Comment
        </button>
        <button
          type="button"
          className="gx-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold text-ink-soft"
        >
          Share
        </button>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Switch to dark mode"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-ink-muted"
        >
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Dismiss class radar alert"
          className="h-11 w-11 rounded-lg flex items-center justify-center"
        >
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Close Create"
          className="gx-chip gx-press-sm grid h-11 w-11 shrink-0 place-items-center text-ink-2"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<Fixture />);
