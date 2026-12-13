import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Check, ChevronDown, Globe, Search, X } from 'lucide-react';
import {
  formatTenantLanguageBadge,
  getTenantLanguageDefinition,
  searchTenantLanguages,
  type TenantCommunicationLanguageCode,
} from '../i18n/tenantLanguages';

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
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedDef = useMemo(() => getTenantLanguageDefinition(value), [value]);
  const filteredLanguages = useMemo(() => searchTenantLanguages(searchQuery), [searchQuery]);

  useEffect(() => {
    if (!open) return;
    const handleOutsideClick = (event: MouseEvent) => {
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
  }, [open]);

  useEffect(() => {
    if (open) {
      setTimeout(() => searchInputRef.current?.focus(), 20);
    } else {
      setSearchQuery('');
    }
  }, [open]);

  const handleSelect = (code: TenantCommunicationLanguageCode) => {
    onChange(code, code === 'other' ? customValue : undefined);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative space-y-1.5">
      {label && (
        <label
          htmlFor={id}
          className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B] dark:text-[#94A3B8] block"
        >
          {label}
        </label>
      )}
      {supportingText && !compact && (
        <p className="text-[12px] text-[#64748B] dark:text-[#94A3B8] leading-snug">
          {supportingText}
        </p>
      )}

      <button
        id={id}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-[14px] border text-left flex items-center justify-between gap-2 transition-colors ${
          open
            ? 'border-[#0145F2] ring-2 ring-[#0145F2]/15 bg-[#FFFFFF] dark:bg-[#0B0F1A]'
            : 'border-[#E2E8F0] dark:border-[#334155] bg-[#FFFFFF] dark:bg-[#0B0F1A] hover:border-[#94A3B8]'
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          <Globe className="w-4 h-4 text-[#0145F2] shrink-0" />
          <span className="text-[14px] font-medium text-[#000000] dark:text-[#F8FAFC] truncate">
            {formatTenantLanguageBadge(value, customValue)}
          </span>
          {selectedDef.dir === 'rtl' && (
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#EDF1F5] dark:bg-[#1E293B] text-[#475569] dark:text-[#CBD5E1] shrink-0">
              RTL
            </span>
          )}
          {selectedDef.translationStatus === 'unverified_native_review' && (
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#FEF3C7] dark:bg-[#78350F]/40 text-[#92400E] dark:text-[#FCD34D] shrink-0">
              Review req.
            </span>
          )}
          {selectedDef.translationStatus === 'english_fallback_only' && (
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#EDF1F5] dark:bg-[#1E293B] text-[#475569] dark:text-[#CBD5E1] shrink-0">
              English fallback
            </span>
          )}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[#64748B] shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={label}
          className="absolute z-50 left-0 right-0 mt-1.5 bg-[#FFFFFF] dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#334155] rounded-[16px] shadow-[0_14px_32px_rgba(15,23,42,0.16)] overflow-hidden"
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
                className="w-full min-h-[40px] pl-9 pr-8 py-2 rounded-[10px] bg-[#F8FAFC] dark:bg-[#0B0F1A] border border-[#E2E8F0] dark:border-[#334155] text-[13px] text-[#000000] dark:text-[#F8FAFC] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0145F2]"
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

          <div className="max-h-[248px] overflow-y-auto py-1">
            {filteredLanguages.length === 0 ? (
              <div className="px-4 py-4 text-center text-[13px] text-[#64748B]">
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
                    className={`w-full min-h-[44px] px-3.5 py-2.5 text-left flex items-center justify-between gap-2 transition-colors ${
                      isSelected
                        ? 'bg-[#0145F2]/8 dark:bg-[#0145F2]/20 text-[#0145F2] dark:text-[#93C5FD]'
                        : 'text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-medium truncate flex items-center gap-2">
                        <span>{lang.displayLabel}</span>
                        {lang.dir === 'rtl' && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#EDF1F5] dark:bg-[#1E293B] text-[#475569] dark:text-[#CBD5E1]">
                            RTL
                          </span>
                        )}
                      </div>
                      {lang.translationStatus === 'unverified_native_review' && (
                        <div className="text-[11px] text-[#B45309] dark:text-[#FBBF24]">
                          English fallback until native-speaker review is verified
                        </div>
                      )}
                      {lang.translationStatus === 'english_fallback_only' && (
                        <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                          Custom language label — uses editable English fallback
                        </div>
                      )}
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-[#0145F2] shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      {value === 'other' && (
        <div className="pt-1">
          <input
            type="text"
            value={customValue}
            onChange={(e) => onChange('other', e.target.value)}
            placeholder="Specify tenant's language (e.g. Portuguese, Chichewa, French)"
            className="w-full min-h-[44px] px-3.5 py-2.5 rounded-[14px] border border-[#E2E8F0] dark:border-[#334155] bg-[#FFFFFF] dark:bg-[#0B0F1A] text-[13.5px] text-[#000000] dark:text-[#F8FAFC] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0145F2]"
          />
        </div>
      )}

      {selectedDef.verificationNote && !compact && (
        <div className="p-2.5 rounded-[12px] bg-[#FFFBEB] dark:bg-[#78350F]/20 border border-[#FDE68A] dark:border-[#92400E]/50 flex items-start gap-2 text-[11.5px] text-[#92400E] dark:text-[#FDE68A] leading-relaxed">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#D97706] dark:text-[#FBBF24]" />
          <span>{selectedDef.verificationNote}</span>
        </div>
      )}
    </div>
  );
};
