import React from 'react';
import { Sheet } from './Sheet';
import { RECITERS } from '../lib/reciters';
import { useSettings } from '../lib/store';
import { setReciter as setPlayerReciter } from '../lib/player';

export function ReciterSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
    const { reciterId, setReciterId } = useSettings();
    return (
        <Sheet open={open} onClose={onClose} title="اختيار القارئ">
            <div className="quran-chips q-reciter-chips" role="group" aria-label="اختيار القارئ">
                {RECITERS.map((item) => (
                    <button
                        key={item.id}
                        type="button"
                        className={`quran-chip${item.id === reciterId ? ' is-on' : ''}`}
                        onClick={() => {
                            setReciterId(item.id);
                            setPlayerReciter(item.id);
                            onClose();
                        }}
                    >
                        {item.name}
                    </button>
                ))}
            </div>
        </Sheet>
    );
}
