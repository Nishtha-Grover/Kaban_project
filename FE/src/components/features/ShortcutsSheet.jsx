import { useUI } from '../../context/UIContext.jsx';
import { Kbd } from '../ui/Kbd.jsx';
import { Modal } from '../ui/Modal.jsx';

const SHORTCUTS = [
  { keys: ['N'], label: 'Quick Capture' },
  { keys: ['⌘', 'K'], label: 'Command Palette' },
  { keys: ['/'], label: 'Focus board search' },
  { keys: ['G', 'D'], label: 'Go to Dashboard' },
  { keys: ['G', 'B'], label: 'Go to Board' },
  { keys: ['G', 'G'], label: 'Go to Dependencies' },
  { keys: ['G', 'A'], label: 'Go to Activity' },
  { keys: ['G', 'S'], label: 'Go to Database Studio' },
  { keys: ['F'], label: 'Focus Sprint on top Up Next task' },
  { keys: ['U'], label: 'Undo last board action' },
  { keys: ['['], label: 'Toggle sidebar' },
  { keys: ['?'], label: 'Keyboard shortcuts sheet' },
  { keys: ['Esc'], label: 'Close top overlay' },
];

export function ShortcutsSheet() {
  const { shortcutsOpen, setShortcutsOpen } = useUI();

  return (
    <Modal
      open={shortcutsOpen}
      onClose={() => setShortcutsOpen(false)}
      eyebrow="KEYBOARD FIRST"
      title="Shortcuts"
      maxWidth="560px"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {SHORTCUTS.map((item) => (
          <div
            key={item.label}
            className="flex items-center justify-between gap-2 rounded-[14px] border-2 border-ink/15 bg-cream/70 px-3.5 py-2.5"
          >
            <span className="text-[13px] font-bold text-ink">{item.label}</span>
            <div className="flex shrink-0 items-center gap-1">
              {item.keys.map((k, idx) => (
                <Kbd key={`${k}-${idx}`}>{k}</Kbd>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}
