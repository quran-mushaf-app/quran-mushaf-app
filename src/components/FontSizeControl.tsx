import React from 'react';
import { useSettings } from '../lib/store';

const LABELS = ['صغير', 'متوسط', 'كبير', 'أكبر'];

export function FontSizeControl() {
    const { fontStep, setFontStep } = useSettings();
    return (
        <div className="quran-fontsize" role="group" aria-label="حجم خط المصحف">
            <span className="quran-label">حجم الخط</span>
            <div className="quran-chips">
                {LABELS.map((label, index) => (
                    <button
                        key={label}
                        type="button"
                        className={`quran-chip${index === fontStep ? ' is-on' : ''}`}
                        aria-pressed={index === fontStep}
                        onClick={() => setFontStep(index)}
                    >
                        {label}
                    </button>
                ))}
            </div>
        </div>
    );
}
