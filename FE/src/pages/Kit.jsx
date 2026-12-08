import { useState } from 'react';
import { Avatar } from '../components/ui/Avatar.jsx';
import { Button, IconButton } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { CategoryPill, Chip, PriorityPill, StatusBadge, TagChip } from '../components/ui/Chips.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { Drawer } from '../components/ui/Drawer.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { Flo } from '../components/ui/Flo.jsx';
import { FloatingShapes } from '../components/ui/FloatingShapes.jsx';
import { Input, PasswordInput, Select, Textarea } from '../components/ui/FormControls.jsx';
import {
  ActivityIcon,
  AlertIcon,
  ArrowRightIcon,
  BoardIcon,
  BoltIcon,
  CalendarIcon,
  CapIcon,
  CheckIcon,
  CommandIcon,
  DatabaseIcon,
  DownloadIcon,
  FlameIcon,
  GraphIcon,
  HomeIcon,
  KeyboardIcon,
  LockIcon,
  PaperclipIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  SparkleIcon,
  StarIcon,
  TargetIcon,
  TrashIcon,
  UndoIcon,
  UnlockIcon,
  UploadIcon,
} from '../components/ui/Icons.jsx';
import { Kbd } from '../components/ui/Kbd.jsx';
import { Logo } from '../components/ui/Logo.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { ProgressRing } from '../components/ui/ProgressRing.jsx';
import { BoardSkeleton, Skeleton } from '../components/ui/Skeleton.jsx';
import { TiltCard } from '../components/ui/TiltCard.jsx';
import { Tooltip } from '../components/ui/Tooltip.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useUI } from '../context/UIContext.jsx';

export default function Kit() {
  const { toast } = useToast();
  const { burst } = useUI();
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [ringValue, setRingValue] = useState(68);
  const [inputVal, setInputVal] = useState('');
  const [areaVal, setAreaVal] = useState('A multiline auto-growing note.');

  return (
    <main className="mx-auto max-w-[1200px] space-y-8 px-6 py-12">
      <div className="relative overflow-hidden rounded-[28px] border-2 border-ink bg-sun p-8 shadow-pop-lg">
        <FloatingShapes
          items={[
            { type: 'star', color: '#FFFFFF', top: '12px', right: '48px' },
            { type: 'ring', color: '#6D4AFF', bottom: '12px', right: '140px' },
          ]}
        />
        <p className="t-micro text-ink">DEV ONLY · DESIGN SYSTEM KIT</p>
        <h1 className="t-display-lg mt-2 text-ink">Sunday Pop Component Kit</h1>
        <p className="t-lead mt-2 max-w-[680px] text-ink">
          Every token, icon, mascot mood, button variant, sticker card, and overlay state in one place.
        </p>
      </div>

      {/* Brand & Mascot */}
      <Card>
        <h2 className="t-h2">Logo & Flo Mascot Moods</h2>
        <div className="mt-6 flex flex-wrap items-center gap-8">
          <Logo size={44} />
          {['idle', 'happy', 'party', 'worried', 'sleepy', 'curious'].map((mood) => (
            <div key={mood} className="flex flex-col items-center gap-2">
              <Flo size={96} mood={mood} follow={mood === 'idle'} />
              <span className="t-micro text-ink-3">{mood}</span>
            </div>
          ))}
        </div>
      </Card>

      {/* Buttons */}
      <Card>
        <h2 className="t-h2">Buttons & Icon Buttons</h2>
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <Button variant="primary" icon={<PlusIcon size={18} />} rotateLeadingPlus>
            Primary
          </Button>
          <Button variant="secondary" trailingIcon={<ArrowRightIcon size={18} />}>
            Secondary
          </Button>
          <Button variant="accent">Accent</Button>
          <Button variant="success" icon={<CheckIcon size={18} />}>
            Success
          </Button>
          <Button variant="danger" icon={<TrashIcon size={18} />}>
            Danger
          </Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="primary" loading>
            Loading
          </Button>
          <Button variant="secondary" disabled>
            Disabled
          </Button>
          <Tooltip text="Tooltip on icon button">
            <IconButton label="Search">
              <SearchIcon size={20} />
            </IconButton>
          </Tooltip>
          <IconButton label="Small action" size="sm" variant="primary">
            <PencilIcon size={16} />
          </IconButton>
        </div>
      </Card>

      {/* Inputs */}
      <Card>
        <h2 className="t-h2">Inputs, Select & Textarea</h2>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <Input
            label="Default Input"
            help="Helper text sits cleanly underneath."
            placeholder="Type something…"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
          />
          <Input
            label="Error State"
            error="Enter your username."
            defaultValue="invalid value"
          />
          <PasswordInput label="Password" placeholder="Enter password" />
          <Select label="Priority">
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </Select>
          <Textarea
            className="md:col-span-2"
            label="Auto-growing Textarea"
            value={areaVal}
            onChange={(e) => setAreaVal(e.target.value)}
          />
        </div>
      </Card>

      {/* Chips, Badges, Avatars, ProgressRing, TiltCard */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <h2 className="t-h2">Pills, Chips, Avatars & Kbd</h2>
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <PriorityPill priority="low" />
            <PriorityPill priority="medium" />
            <PriorityPill priority="high" />
            <PriorityPill priority="urgent" />
            <CategoryPill category="DSA" />
            <StatusBadge status="todo" />
            <StatusBadge status="inprogress" />
            <StatusBadge status="done" />
            <StatusBadge locked />
            <Chip tone="sun">Unlocked!</Chip>
            <TagChip tag="arrays" />
            <TagChip tag="lab-3" onRemove={() => {}} />
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            {['alice', 'bob', 'vaishnavi', 'dev', 'flo', 'zara'].map((u) => (
              <Avatar key={u} username={u} />
            ))}
            <Kbd>⌘K</Kbd>
            <Kbd>G</Kbd>
            <Kbd>D</Kbd>
          </div>
        </Card>

        <TiltCard>
          <Card className="h-full bg-grape-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="t-micro text-ink-2">TILT CARD + PROGRESS RING</p>
                <h2 className="t-h2 mt-1">Interactive 3D Glare</h2>
                <div className="mt-4 flex gap-2">
                  <Button size="sm" variant="secondary" onClick={() => setRingValue(25)}>
                    25%
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => setRingValue(82)}>
                    82%
                  </Button>
                  <Button size="sm" variant="accent" onClick={() => setRingValue(100)}>
                    100%
                  </Button>
                </div>
              </div>
              <ProgressRing size={132} stroke={14} value={ringValue} color="var(--color-mint)" />
            </div>
          </Card>
        </TiltCard>
      </div>

      {/* Overlays, Toasts, Confetti */}
      <Card>
        <h2 className="t-h2">Overlays, Toasts & Confetti</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button variant="primary" onClick={() => setModalOpen(true)}>
            Open Modal
          </Button>
          <Button variant="secondary" onClick={() => setDrawerOpen(true)}>
            Open Drawer
          </Button>
          <Button variant="danger" onClick={() => setConfirmOpen(true)}>
            Open ConfirmDialog
          </Button>
          <Button
            variant="success"
            onClick={() =>
              toast({
                type: 'success',
                title: 'Moved “Design system” to Done.',
                message: '2 tasks unlocked 🔓',
                action: { label: 'Undo', onClick: () => {} },
              })
            }
          >
            Success Toast
          </Button>
          <Button
            variant="danger"
            onClick={() =>
              toast({
                type: 'error',
                title: 'Connection error',
                message: 'Could not reach the server.',
              })
            }
          >
            Error Toast
          </Button>
          <Button
            variant="accent"
            onClick={(e) => burst({ x: e.clientX, y: e.clientY, count: 32 })}
          >
            Burst Confetti 🎉
          </Button>
        </div>
      </Card>

      {/* Icons preview */}
      <Card>
        <h2 className="t-h2">Hand-Authored Icons</h2>
        <div className="mt-4 flex flex-wrap gap-4 text-ink">
          {[
            HomeIcon, BoardIcon, GraphIcon, ActivityIcon, DatabaseIcon, PlusIcon, SearchIcon,
            LockIcon, UnlockIcon, CheckIcon, PencilIcon, TrashIcon, PaperclipIcon, TargetIcon,
            FlameIcon, CalendarIcon, UndoIcon, CapIcon, BoltIcon, StarIcon, SparkleIcon,
            CommandIcon, UploadIcon, DownloadIcon, KeyboardIcon, AlertIcon,
          ].map((Ic, i) => (
            <span key={i} className="inline-flex h-10 w-10 items-center justify-center rounded-xl border-2 border-ink bg-cream">
              <Ic size={20} />
            </span>
          ))}
        </div>
      </Card>

      {/* Empty state & skeletons */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <EmptyState
            mood="sleepy"
            title="Your finished work will appear here."
            description="Drag a card to Done or mark it complete to start building momentum."
            action={<Button size="sm">Create task</Button>}
          />
        </Card>
        <Card className="space-y-4">
          <h2 className="t-h3">Skeletons</h2>
          <Skeleton className="h-12 w-full" />
          <BoardSkeleton />
        </Card>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Sample Sticker Modal"
        eyebrow="DESIGN SYSTEM"
        floMood="happy"
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={() => setModalOpen(false)}>
              Looks great
            </Button>
          </>
        }
      >
        <p className="t-body text-ink-2">
          Focus is trapped inside this modal, Esc closes it, and on narrow screens it transitions into a bottom sheet.
        </p>
      </Modal>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Files · Sample Task"
        eyebrow="ATTACHMENTS"
        icon={<PaperclipIcon size={18} />}
      >
        <p className="t-body text-ink-2">Right-aligned 440px drawer with focus trap.</p>
      </Drawer>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete “Sample task”?"
        message="It will be removed from your database. You can undo until your next change."
        confirmLabel="Delete task"
        onConfirm={() => setConfirmOpen(false)}
        onCancel={() => setConfirmOpen(false)}
      />
    </main>
  );
}
