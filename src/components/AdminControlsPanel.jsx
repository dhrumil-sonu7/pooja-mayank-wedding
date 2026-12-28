import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Link2,
  LogOut,
  MessageCircle,
  RotateCcw,
  Search,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { guestsData } from '../data/guests';
import { ADMIN_CODES } from '../data/adminConfig';

const DATE_GROUP_OPTIONS = [
  { id: 'all', label: 'All Guests' },
  { id: '13,14,15,17', label: '13, 14, 15, 17' },
  { id: '13,14,15', label: '13, 14, 15' },
  { id: '14,15', label: '14 & 15' },
  { id: '15', label: 'Only 15' },
  { id: 'admin', label: 'Admin' },
];

const PREVIEW_GROUPS = [
  { id: '13,14,15,17', label: 'All 4 Dates', sub: '13, 14, 15 & 17 Feb', dates: [13, 14, 15, 17] },
  { id: '13,14,15', label: '3 Dates', sub: '13, 14 & 15 Feb', dates: [13, 14, 15] },
  { id: '14,15', label: '2 Dates', sub: '14 & 15 Feb', dates: [14, 15] },
  { id: '15', label: 'Single Date', sub: 'Only 15 Feb', dates: [15] },
];

function getBaseInviteUrl() {
  if (typeof window === 'undefined') return '';
  return `${window.location.origin}${window.location.pathname}`;
}

export default function AdminControlsPanel({
  adminUser,
  previewGuest,
  onSelectPreview,
  onResetPreview,
  onLogout,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState('all');
  const [copiedKey, setCopiedKey] = useState('');

  const allGuests = useMemo(() => {
    return Object.entries(guestsData).map(([code, entry]) => {
      const dates = Array.isArray(entry.allowedDates) ? entry.allowedDates : [13, 14, 15, 17];
      const groupKey = ADMIN_CODES.includes(code) ? 'admin' : dates.join(',');
      return {
        code,
        names: entry.names || (entry.isGeneral ? 'General / Admin' : code),
        greeting: entry.greeting || '',
        isGeneral: Boolean(entry.isGeneral),
        isAdminAccount: ADMIN_CODES.includes(code),
        allowedDates: dates,
        groupKey,
      };
    });
  }, []);

  const stats = useMemo(() => {
    const counts = { total: 0, '13,14,15,17': 0, '13,14,15': 0, '14,15': 0, '15': 0, admin: 0 };
    for (const g of allGuests) {
      counts.total += 1;
      counts[g.groupKey] = (counts[g.groupKey] || 0) + 1;
    }
    return counts;
  }, [allGuests]);

  const filteredGuests = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allGuests.filter((g) => {
      if (groupFilter !== 'all' && g.groupKey !== groupFilter) return false;
      if (!q) return true;
      return (
        g.code.includes(q) ||
        g.names.toLowerCase().includes(q) ||
        g.allowedDates.join(',').includes(q)
      );
    });
  }, [allGuests, query, groupFilter]);

  const flashCopied = (key) => {
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? '' : prev));
    }, 1800);
  };

  const handleCopy = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      flashCopied(key);
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
      flashCopied(key);
    }
  };

  const handleExportCsv = () => {
    const base = getBaseInviteUrl();
    const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [
      ['Code', 'Guest Name', 'Invited Dates', 'Type', 'Invite Link'].join(','),
      ...allGuests.map((g) =>
        [
          escape(g.code),
          escape(g.names),
          escape(g.allowedDates.join(' / ')),
          escape(g.isAdminAccount ? 'Admin' : 'Guest'),
          escape(`${base}?code=${encodeURIComponent(g.code)}`),
        ].join(','),
      ),
    ];
    const blob = new Blob([rows.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'pooja-mayank-wedding-guests.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const activePreviewLabel = previewGuest
    ? previewGuest.names
      ? `${previewGuest.names} (${previewGuest.allowedDates.join(', ')})`
      : `Preview: ${previewGuest.allowedDates.join(', ')} Feb`
    : '';

  return (
    <>
      {/* Subtle Top Preview Indicator when Admin is previewing a restricted view */}
      <AnimatePresence>
        {previewGuest && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className="fixed top-3 left-1/2 -translate-x-1/2 z-[95] flex items-center gap-2 rounded-full border border-[#E8C97A]/80 bg-[#32060F]/95 px-3.5 py-1.5 text-[11px] font-semibold text-[#FAF4E8] shadow-[0_10px_28px_rgba(0,0,0,0.4)] max-w-[calc(100vw-2rem)]"
          >
            <Eye className="h-3.5 w-3.5 shrink-0 text-[#F4D88A]" />
            <span className="truncate">{activePreviewLabel}</span>
            <button
              type="button"
              onClick={onResetPreview}
              className="cursor-pointer shrink-0 rounded-full bg-[#F4D88A] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#32060F] hover:brightness-110"
            >
              Exit
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Discreet Floating Admin Button (sits cleanly above MusicToggle) */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open Admin Controls"
        title={`Admin Controls (${adminUser?.code || 'admin'})`}
        className="fixed bottom-16 right-4 z-[90] flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#E8C97A]/80 bg-gradient-to-br from-[#4A0D18] via-[#6B1325] to-[#2B060D] text-[#F4D88A] shadow-[0_10px_26px_rgba(46,7,15,0.45)] transition hover:scale-105 hover:brightness-110"
      >
        <Shield className="h-5 w-5" />
      </button>

      {/* Admin Controls Modal Drawer */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs p-0 sm:p-4"
            onClick={() => setOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Admin Controls"
              initial={{ y: 40, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 40, opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[88dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[26px] sm:rounded-[26px] border border-[#C89B3C]/70 bg-[#FAF2E2] text-[#2B1116] shadow-[0_28px_80px_rgba(0,0,0,0.5)]"
            >
              {/* Header */}
              <div className="flex items-center justify-between gap-3 border-b border-[#C89B3C]/40 bg-gradient-to-r from-[#4A0D18] via-[#661224] to-[#4A0D18] px-5 py-4 text-[#FAF4E8]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E8C97A]/60 bg-black/25 text-[#F4D88A]">
                    <Shield className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-serif-royal text-lg font-bold leading-tight">
                      Host Admin Controls
                    </h2>
                    <p className="text-[11px] uppercase tracking-[0.14em] text-[#F4D88A]/90">
                      Signed in as {adminUser?.code} · {stats.total} codes
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close Admin Controls"
                  className="cursor-pointer rounded-full border border-[#E8C97A]/40 bg-white/10 p-1.5 text-[#FAF4E8] hover:bg-white/20"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Scrollable Content */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
                {/* Quick Actions */}
                <div className="flex flex-wrap gap-2">
                  <a
                    href={`${getBaseInviteUrl()}?host=blessings`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#C89B3C] bg-[#5C1020] px-3.5 py-2 text-xs font-semibold text-[#FAF4E8] hover:brightness-110"
                  >
                    <ExternalLink className="h-3.5 w-3.5 text-[#F4D88A]" />
                    <span>Open Blessings Vault</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="cursor-pointer inline-flex items-center gap-1.5 rounded-full border border-[#C89B3C]/70 bg-[#FFFDF8] px-3.5 py-2 text-xs font-semibold text-[#4A0D18] hover:bg-white"
                  >
                    <Download className="h-3.5 w-3.5 text-[#9E7322]" />
                    <span>Export CSV</span>
                  </button>
                  {previewGuest && (
                    <button
                      type="button"
                      onClick={() => {
                        onResetPreview();
                        setOpen(false);
                      }}
                      className="cursor-pointer inline-flex items-center gap-1.5 rounded-full border border-emerald-700/40 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reset Preview</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onLogout();
                    }}
                    className="cursor-pointer ml-auto inline-flex items-center gap-1.5 rounded-full border border-[#7A162A]/40 bg-[#FFFDF8] px-3.5 py-2 text-xs font-semibold text-[#7A162A] hover:bg-rose-50"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Lock & Exit</span>
                  </button>
                </div>

                {/* Live Date-Group Preview */}
                <div>
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7A162A]">
                    Preview Website By Date Group
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {PREVIEW_GROUPS.map((grp) => {
                      const active =
                        previewGuest &&
                        !previewGuest.isCustomGuest &&
                        previewGuest.allowedDates.join(',') === grp.id;
                      return (
                        <button
                          key={grp.id}
                          type="button"
                          onClick={() => {
                            onSelectPreview({
                              code: adminUser?.code || 'preview',
                              names: '',
                              greeting: 'Warmest welcome to you!',
                              isGeneral: true,
                              allowedDates: grp.dates,
                              isCustomGuest: false,
                            });
                            setOpen(false);
                          }}
                          className={`cursor-pointer rounded-xl border px-3 py-2.5 text-left transition ${
                            active
                              ? 'border-[#7A162A] bg-[#5C1020] text-[#FAF4E8]'
                              : 'border-[#C89B3C]/55 bg-[#FFFDF8] text-[#4A0D18] hover:border-[#7A162A]'
                          }`}
                        >
                          <div className="text-xs font-bold">{grp.label}</div>
                          <div
                            className={`text-[10.5px] ${
                              active ? 'text-[#F4D88A]' : 'text-[#694348]'
                            }`}
                          >
                            {grp.sub} · {stats[grp.id] || 0}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Guest Directory Search & Filter */}
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7A162A]">
                      <Users className="h-3.5 w-3.5" />
                      <span>Guest Codes ({filteredGuests.length})</span>
                    </p>
                  </div>

                  <div className="relative mb-2.5">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9E7322]" />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search by name, code, or date..."
                      className="w-full rounded-xl border border-[#C89B3C]/65 bg-[#FFFDF8] py-2 pl-9 pr-3 text-sm text-[#2B1116] placeholder:text-[#9E7E7A] focus:border-[#7A162A] focus:outline-none focus:ring-2 focus:ring-[#C89B3C]/40"
                    />
                  </div>

                  <div className="mb-3 flex flex-wrap gap-1.5">
                    {DATE_GROUP_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setGroupFilter(opt.id)}
                        className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                          groupFilter === opt.id
                            ? 'border-[#5C1020] bg-[#5C1020] text-[#FAF4E8]'
                            : 'border-[#C89B3C]/50 bg-[#FFFDF8] text-[#5C1020] hover:border-[#7A162A]'
                        }`}
                      >
                        {opt.label}
                        {opt.id !== 'all' ? ` (${stats[opt.id] || 0})` : ` (${stats.total})`}
                      </button>
                    ))}
                  </div>

                  <div className="max-h-[300px] space-y-1.5 overflow-y-auto pr-1">
                    {filteredGuests.map((g) => {
                      const inviteUrl = `${getBaseInviteUrl()}?code=${encodeURIComponent(g.code)}`;
                      const waText = encodeURIComponent(
                        `Namaste ${g.names}! You are warmly invited to Pooja & Mayank's wedding celebrations. Open your personalized invitation here:\n${inviteUrl}\n\nYour personal code: ${g.code}`,
                      );
                      return (
                        <div
                          key={g.code}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-[#C89B3C]/45 bg-[#FFFDF8] px-3 py-2"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-semibold text-sm text-[#3D0813] truncate">
                                {g.names}
                              </span>
                              <code className="rounded bg-[#5C1020]/10 px-1.5 py-0.5 text-[11px] font-semibold text-[#5C1020]">
                                {g.code}
                              </code>
                              <span className="rounded-full bg-[#C89B3C]/18 px-2 py-0.5 text-[10px] font-semibold text-[#784A04]">
                                {g.isAdminAccount ? 'Admin' : g.allowedDates.join(', ')}
                              </span>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleCopy(g.code, `code-${g.code}`)}
                              title="Copy code"
                              className="cursor-pointer inline-flex items-center gap-1 rounded-lg border border-[#C89B3C]/50 bg-[#FAF2E2] px-2 py-1 text-[10.5px] font-semibold text-[#4A0D18] hover:bg-white"
                            >
                              {copiedKey === `code-${g.code}` ? (
                                <Check className="h-3 w-3 text-emerald-700" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                              <span>Code</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopy(inviteUrl, `link-${g.code}`)}
                              title="Copy invite link"
                              className="cursor-pointer inline-flex items-center gap-1 rounded-lg border border-[#C89B3C]/50 bg-[#FAF2E2] px-2 py-1 text-[10.5px] font-semibold text-[#4A0D18] hover:bg-white"
                            >
                              {copiedKey === `link-${g.code}` ? (
                                <Check className="h-3 w-3 text-emerald-700" />
                              ) : (
                                <Link2 className="h-3 w-3" />
                              )}
                              <span>Link</span>
                            </button>
                            {!g.isAdminAccount && (
                              <a
                                href={`https://wa.me/?text=${waText}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Share on WhatsApp"
                                className="inline-flex items-center gap-1 rounded-lg border border-emerald-700/35 bg-emerald-50 px-2 py-1 text-[10.5px] font-semibold text-emerald-800 hover:bg-emerald-100"
                              >
                                <MessageCircle className="h-3 w-3" />
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                onSelectPreview({
                                  ...g,
                                  isCustomGuest: true,
                                });
                                setOpen(false);
                              }}
                              title="Preview as this guest"
                              className="cursor-pointer inline-flex items-center gap-1 rounded-lg border border-[#5C1020]/40 bg-[#5C1020] px-2 py-1 text-[10.5px] font-semibold text-[#FAF4E8] hover:brightness-110"
                            >
                              <Eye className="h-3 w-3 text-[#F4D88A]" />
                              <span>View</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                    {filteredGuests.length === 0 && (
                      <p className="py-6 text-center text-xs text-[#694348]">
                        No matching guest codes found.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
