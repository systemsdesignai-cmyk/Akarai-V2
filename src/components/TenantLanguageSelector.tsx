import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Check, ChevronDown, Globe, Search, X } from 'lucide-react';
import {
  formatTenantLanguageBadge,
  getTenantLanguageDefinition,
  searchTenantLanguages,
  type TenantCommunicationLanguageCode,
} from '../i18n/tenantLanguages';
import { useViewportAndKeyboard } from '../hooks/useViewportAndKeyboard';
import { useViewMode } from '../hooks/useViewMode';

interface TenantLanguageSelectorProps {
  value: TenantCommunicationLanguageCode;
  customValue?: string;
  onChange: (code: TenantCommunicationLanguageCode, customName?: string) => void;
  label?: string;
  supportingText?: string;
  compact?: boolean;
  id?: string;
}

export const TenantLanguageSelector: React.FC<TenantLanguageSelectorProps> = ({
  value,
  customValue = '',
  onChange,
  label = 'Communication Language',
  supportingText = 'Choose the language your tenant prefers to communicate in.',
  compact = false,
  id,
}) => {
  const viewport = useViewportAndKeyboard(false);
  const { isPhoneView } = useViewMode();
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [openUpward, setOpenUpward] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const isMobileSheet = isPhoneView || viewport.isMobile;
  const selectedDef = useMemo(() => getTenantLanguageDefinition(value), [value]);
  const filteredLanguages = useMemo(() => searchTenantLanguages(searchQuery), [searchQuery]);

  // Compute smart upward/downward placement on desktop/tablet popovers
  useEffect(() => {
    if (!open || isMobileSheet) return;
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) {
      const spaceBelow = window.innerHeight - rect.bottom;
      setOpenUpward(spaceBelow < 320 && rect.top > 320);
    }
  }, [open, isMobileSheet]);

  useEffect(() => {
    if (!open) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (isMobileSheet) return;
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, isMobileSheet]);

  useEffect(() => {
    if (open) {
      // Only auto-focus search on desktop/tablet physical keyboards; on mobile, let users
      // view the language list immediately without an unwanted keyboard covering the options.
      if (!isMobileSheet) {
        window.setTimeout(() => searchInputRef.current?.focus(), 20);
      }
    } else {
      setSearchQuery('');
    }
  }, [open, isMobileSheet]);

  const handleSelect = (code: TenantCommunicationLanguageCode) => {
    onChange(code, code === 'other' ? customValue : undefined);
    setOpen(false);
  };

  const renderLanguageOptions = () =>
    filteredLanguages.length === 0 ? (
      <div className="px-4 py-6 text-center text-[14px] text-[#64748B] dark:text-[#94A3B8]">
        No matching language found. Select &ldquo;Other&rdquo; to enter a custom language.
      </div>
    ) : (
      filteredLanguages.map((lang) => {
        const isSelected = lang.code === value;
        return (
          <button
            key={lang.code}
            type="button"
            role="option"
            aria-selected={isSelected}
            onClick={() => handleSelect(lang.code)}
            className={`w-full min-h-[52px] sm:min-h-[46px] px-4 py-2.5 text-left flex items-center justify-between gap-2.5 transition-colors ${
              isSelected
                ? 'bg-[#0145F2]/10 dark:bg-[#0145F2]/25 text-[#0145F2] dark:text-[#93C5FD]'
                : 'text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]'
            }`}
          >
            <div className="min-w-0">
              <div className="text-[15px] sm:text-[14px] font-semibold truncate flex items-center gap-2">
                <span>{lang.displayLabel}</span>
                {lang.dir === 'rtl' && (
                  <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-[#EDF1F5] dark:bg-[#1E293B] text-[#475569] dark:text-[#CBD5E1]">
                    RTL
                  </span>
                )}
              </div>
              {lang.translationStatus === 'unverified_native_review' && (
                <div className="text-[12px] text-[#B45309] dark:text-[#FBBF24] mt-0.5">
                  English fallback until native-speaker review is verified
                </div>
              )}
              {lang.translationStatus === 'english_fallback_only' && (
                <div className="text-[12px] text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                  Custom language label — uses editable English fallback
                </div>
              )}
            </div>
            {isSelected && <Check className="w-5 h-5 text-[#0145F2] dark:text-[#68A2FF] shrink-0" />}
          </button>
        );
      })
    );

  const mobileSheetPortal =
    open && isMobileSheet && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="fixed inset-0 z-[55] flex items-end justify-center bg-black/55 backdrop-blur-[1px]"
            onClick={() => setOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={label}
              style={{
                marginBottom: 'var(--akarai-keyboard-height, 0px)',
                maxHeight:
                  'calc(var(--akarai-vvh, 100dvh) - var(--akarai-keyboard-height, 0px) - 24px)',
              }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[480px] rounded-t-[24px] bg-[#FFFFFF] dark:bg-[#131720] border-t border-x border-[#E2E8F0] dark:border-[#2A3242] shadow-[0_-12px_36px_rgba(15,23,42,0.28)] flex flex-col overflow-hidden akarai-sheet-enter pb-safe"
            >
              {/* Drag Handle */}
              <div className="w-[42px] h-[4px] rounded-full bg-[#CBD5E1] dark:bg-[#475569] mx-auto mt-3 mb-1 shrink-0" />

              {/* Sheet Header */}
              <div className="px-4 py-2.5 border-b border-[#EDF1F5] dark:border-[#1E293B] flex items-center justify-between gap-2 shrink-0">
                <div className="min-w-0">
                  <div className="text-[16px] font-bold text-[#111318] dark:text-[#FFFFFF] truncate">
                    {label}
                  </div>
                  {supportingText && (
                    <div className="text-[12.5px] text-[#64748B] dark:text-[#94A3B8] truncate">
                      {supportingText}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close language selector"
                  className="min-h-[44px] min-w-[44px] px-3 rounded-full text-[14px] font-semibold text-[#0145F2] dark:text-[#68A2FF] flex items-center justify-center shrink-0"
                >
                  Done
                </button>
              </div>

              {/* Search Input */}
              <div className="p-3 border-b border-[#EDF1F5] dark:border-[#1E293B] shrink-0">
                <div className="relative flex items-center">
                  <Search className="w-4 h-4 text-[#64748B] dark:text-[#94A3B8] absolute left-3.5 pointer-events-none" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search English or native name..."
                    className="w-full min-h-[46px] pl-10 pr-10 py-2 rounded-[14px] bg-[#F8FAFC] dark:bg-[#0B0F1A] border border-[#E2E8F0] dark:border-[#334155] text-[16px] text-[#000000] dark:text-[#F8FAFC] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0145F2]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear language search"
                      className="absolute right-1.5 w-9 h-9 flex items-center justify-center text-[#64748B] hover:text-[#111318] dark:hover:text-white"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Independently Scrollable Language List */}
              <div
                role="listbox"
                aria-label={label}
                className="flex-1 min-h-0 akarai-scroll-y divide-y divide-[#F1F5F9] dark:divide-[#1E293B]/70"
              >
                {renderLanguageOptions()}
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div ref={containerRef} className="relative space-y-1.5">
      {label && (
        <label
          htmlFor={id}
          className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[#475569] dark:text-[#94A3B8] block"
        >
          {label}
        </label>
      )}
      {supportingText && !compact && (
        <p className="text-[13px] text-[#64748B] dark:text-[#94A3B8] leading-snug">
          {supportingText}
        </p>
      )}

      <button
        ref={triggerRef}
        id={id}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`w-full min-h-[48px] sm:min-h-[44px] px-3.5 py-2.5 rounded-[14px] border text-left flex items-center justify-between gap-2 transition-colors ${
          open
            ? 'border-[#0145F2] ring-2 ring-[#0145F2]/15 bg-[#FFFFFF] dark:bg-[#0B0F1A]'
            : 'border-[#E2E8F0] dark:border-[#334155] bg-[#FFFFFF] dark:bg-[#0B0F1A] hover:border-[#94A3B8]'
        }`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <Globe className="w-[18px] h-[18px] text-[#0145F2] shrink-0" />
          <span className="text-[15px] sm:text-[14px] font-medium text-[#000000] dark:text-[#F8FAFC] truncate">
            {formatTenantLanguageBadge(value, customValue)}
          </span>
          {selectedDef.dir === 'rtl' && (
            <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-[#EDF1F5] dark:bg-[#1E293B] text-[#475569] dark:text-[#CBD5E1] shrink-0">
              RTL
            </span>
          )}
          {selectedDef.translationStatus === 'unverified_native_review' && (
            <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-[#FEF3C7] dark:bg-[#78350F]/40 text-[#92400E] dark:text-[#FCD34D] shrink-0">
              Review req.
            </span>
          )}
          {selectedDef.translationStatus === 'english_fallback_only' && (
            <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-[#EDF1F5] dark:bg-[#1E293B] text-[#475569] dark:text-[#CBD5E1] shrink-0">
              English fallback
            </span>
          )}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[#64748B] shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {/* Mobile Bottom Sheet Portal (<768px) */}
      {mobileSheetPortal}

      {/* Desktop / Tablet Viewport-Aware Popover Dropdown (>=768px) */}
      {open && !isMobileSheet && (
        <div
          role="listbox"
          aria-label={label}
          className={`absolute z-50 left-0 right-0 ${
            openUpward ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
          } bg-[#FFFFFF] dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#334155] rounded-[16px] shadow-[0_14px_32px_rgba(15,23,42,0.18)] overflow-hidden`}
        >
          <div className="p-2.5 border-b border-[#EDF1F5] dark:border-[#1E293B]">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search English or native name..."
                className="w-full min-h-[40px] pl-9 pr-8 py-2 rounded-[10px] bg-[#F8FAFC] dark:bg-[#0B0F1A] border border-[#E2E8F0] dark:border-[#334155] text-[14px] text-[#000000] dark:text-[#F8FAFC] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0145F2]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear language search"
                  className="absolute right-2 p-1 text-[#94A3B8] hover:text-[#475569]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="max-h-[260px] akarai-scroll-y py-1">{renderLanguageOptions()}</div>
        </div>
      )}

      {value === 'other' && (
        <div className="pt-1">
          <input
            type="text"
            value={customValue}
            onChange={(e) => onChange('other', e.target.value)}
            placeholder="Specify tenant's language (e.g. Portuguese, Chichewa, French)"
            className="w-full min-h-[48px] sm:min-h-[44px] px-3.5 py-2.5 rounded-[14px] border border-[#E2E8F0] dark:border-[#334155] bg-[#FFFFFF] dark:bg-[#0B0F1A] text-[16px] md:text-[14px] text-[#000000] dark:text-[#F8FAFC] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0145F2]"
          />
        </div>
      )}

      {selectedDef.verificationNote && !compact && (
        <div className="p-3 rounded-[12px] bg-[#FFFBEB] dark:bg-[#78350F]/20 border border-[#FDE68A] dark:border-[#92400E]/50 flex items-start gap-2 text-[12.5px] text-[#92400E] dark:text-[#FDE68A] leading-relaxed">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#D97706] dark:text-[#FBBF24]" />
          <span>{selectedDef.verificationNote}</span>
        </div>
      )}
    </div>
  );
};
