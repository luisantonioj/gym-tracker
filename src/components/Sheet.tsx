import { useEffect, type ReactNode } from 'react';
import { Icon } from './Icon';

/** Bottom sheet on phones, centered dialog on wide screens. */
export function Sheet({ title, onClose, children, actions }: { title: string; onClose: () => void; children: ReactNode; actions?: ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', k);
    document.body.classList.add('locked');
    return () => { removeEventListener('keydown', k); document.body.classList.remove('locked'); };
  }, [onClose]);
  return (
    <div className="scrim" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <header className="sheet-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><Icon n="x" /></button>
        </header>
        <div className="sheet-body">{children}</div>
        {actions && <footer className="sheet-foot">{actions}</footer>}
      </div>
    </div>
  );
}
