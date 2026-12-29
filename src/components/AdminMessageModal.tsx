import { useEffect, useState } from 'react';
import { Check, Clock, Send, ShieldCheck, Trash2, X } from 'lucide-react';
import { Dictionary } from '../i18n';
import { AdminMessage, Lang } from '../types';

export interface LearnerOption {
  uid: string;
  displayName: string;
}

interface AdminMessageModalProps {
  open: boolean;
  t: Dictionary;
  lang: Lang;
  learners: LearnerOption[];
  initialRecipientUid: string;
  sentMessages: AdminMessage[];
  sending: boolean;
  onClose: () => void;
  onSend: (recipient: LearnerOption, message: string) => Promise<void>;
  onDeleteMessage: (messageId: string) => Promise<void>;
}

const PRESETS: Record<Lang, string[]> = {
  ar: [
    'يلا ذاكر دلوقتي! افتح مؤقت التركيز وابدأ جلسة ولو 25 دقيقة.',
    'بقالك فترة ما ذاكرتش — ابدأ جلسة مذاكرة دلوقتي وحافظ على مستواك!',
    'عاش! كمّل بنفس الحماس النهاردة وقفل هدفك اليومي.',
  ],
  en: [
    'Time to study! Open the focus timer and start a 25-minute session now.',
    'We noticed you have not logged a session yet—start focusing now!',
    'Great momentum! Keep studying to hit your daily target.',
  ],
};

export function AdminMessageModal({
  open,
  t,
  lang,
  learners,
  initialRecipientUid,
  sentMessages,
  sending,
  onClose,
  onSend,
  onDeleteMessage,
}: AdminMessageModalProps) {
  const [selectedUid, setSelectedUid] = useState(initialRecipientUid);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initialRecipientUid && learners.some((l) => l.uid === initialRecipientUid)) {
      setSelectedUid(initialRecipientUid);
    } else if (learners.length > 0 && !learners.some((l) => l.uid === selectedUid)) {
      setSelectedUid(learners[0].uid);
    }
  }, [open, initialRecipientUid, learners, selectedUid]);

  if (!open) return null;

  const activeRecipient =
    learners.find((l) => l.uid === selectedUid) || learners[0] || null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRecipient || !message.trim() || sending) return;
    await onSend(activeRecipient, message.trim());
    setMessage('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-msg-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-amber-500/40 bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 shadow-2xl p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-xs font-semibold text-amber-700 dark:text-amber-300">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{t.adminOnlyBadge}</span>
            </div>
            <h2 id="admin-msg-title" className="text-lg font-bold">
              {t.adminModalTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.adminPrivateNote}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.cancelBtn}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="admin-recipient-select"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              {t.adminRecipientSelectLabel}
            </label>
            <select
              id="admin-recipient-select"
              value={activeRecipient?.uid ?? ''}
              onChange={(e) => setSelectedUid(e.target.value)}
              className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              {learners.map((learner) => (
                <option key={learner.uid} value={learner.uid}>
                  {learner.displayName}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t.adminQuickPresetsLabel}
            </div>
            <div className="flex flex-wrap gap-2">
              {PRESETS[lang].map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setMessage(preset)}
                  className="text-left text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:border-amber-500/60 hover:bg-amber-500/10 transition-colors cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <textarea
              required
              rows={3}
              maxLength={400}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={t.adminMessagePlaceholder}
              className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500 resize-none"
            />
            <div className="text-[11px] font-mono tabular-nums text-slate-400 text-right">
              {message.length}/400
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {t.cancelBtn}
            </button>
            <button
              type="submit"
              disabled={sending || !activeRecipient || !message.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{t.adminSendBtn}</span>
            </button>
          </div>
        </form>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {t.adminSentHistoryTitle}
          </h3>
          {sentMessages.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.adminNoSentMessages}
            </p>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {sentMessages.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-3 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      <span className="text-slate-900 dark:text-slate-100 truncate">
                        → {item.recipientName}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                          item.read
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {item.read ? (
                          <Check className="w-3 h-3" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                        <span>{item.read ? t.adminReadBadge : t.adminUnreadBadge}</span>
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 break-words">
                      {item.message}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onDeleteMessage(item.id)}
                    aria-label={t.deleteBtn}
                    className="p-1.5 rounded text-slate-400 hover:text-rose-500 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
