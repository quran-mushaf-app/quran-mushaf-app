import React from 'react';

type State = { error: Error | null };

/**
 * حاجز أخطاء: أي خطأ في الرسم بيعرض شاشة اعتذار بسيطة بدل شاشة بيضاء أو قفل،
 * والمستخدم يقدر يكمّل من غير ما يقفل التطبيق.
 */
export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
    state: State = { error: null };

    static getDerivedStateFromError(error: Error): State {
        return { error };
    }

    componentDidCatch(error: Error) {
        // بنسجّل للمطور في الكونسول؛ التطبيق بيكمّل.
        console.error('quran: render error', error);
    }

    render() {
        if (!this.state.error) return this.props.children;
        return (
            <div className="q-crash" dir="rtl">
                <div className="q-crash-box">
                    <h1>حصل خطأ غير متوقع</h1>
                    <p>التطبيق لسه شغال. جرّب ترجع للصفحة الأخيرة، ولو الخطأ اتكرر اقفل التطبيق وافتحه تاني.</p>
                    <div className="q-crash-actions">
                        <button type="button" onClick={() => this.setState({ error: null })}>
                            إعادة المحاولة
                        </button>
                        <button type="button" onClick={() => window.location.reload()}>
                            إعادة تحميل التطبيق
                        </button>
                    </div>
                </div>
            </div>
        );
    }
}
