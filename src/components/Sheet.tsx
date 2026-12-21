import React from 'react';

export function Sheet({
    open,
    onClose,
    title,
    children,
}: {
    open: boolean;
    onClose: () => void;
    title: string;
    children: React.ReactNode;
}) {
    if (!open) return null;
    return (
        <div className="q-sheet-backdrop" onClick={onClose} role="presentation">
            <div className="q-sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(event) => event.stopPropagation()}>
                <div className="q-sheet-grip" aria-hidden="true" />
                <div className="q-sheet-head">
                    <span className="q-sheet-title">{title}</span>
                    <button type="button" className="q-sheet-close" onClick={onClose} aria-label="إغلاق">
                        ✕
                    </button>
                </div>
                <div className="q-sheet-body">{children}</div>
            </div>
        </div>
    );
}
