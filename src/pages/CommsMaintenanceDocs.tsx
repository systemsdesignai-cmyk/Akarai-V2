import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Folder,
  Globe,
  Image as ImageIcon,
  MessageSquare,
  Plus,
  RotateCcw,
  Send,
  Trash2,
  Wrench,
} from 'lucide-react';
import type {
  Charge,
  CommunicationChannel,
  DepositLiability,
  Document,
  DocumentCategory,
  LedgerAdjustment,
  MaintenanceEvent,
  MaintenanceStatus,
  MaintenanceTicket,
  MessageLog,
  Payment,
  Property,
  Tenancy,
  TenantProfile,
  Unit,
} from '../types/domain';
import {
  addDocumentRecord,
  computeTenancyLedgerSummary,
  logCommunicationEntry,
  updateMaintenanceTicketStatus,
} from '../services/domainService';
import {
  buildWhatsAppUrl,
  currentPeriodKey,
  formatMonthPeriodLabel,
  formatSADate,
  formatSADateTime,
  formatZAR,
  MAINTENANCE_STATUS_LABELS,
  parseZARToCents,
} from '../utils/format';
import type { QuickAddTab } from '../components/QuickAddModal';
import { db } from '../db/database';
import { resolveAssetUrl } from '../utils/assetUrl';
import {
  DSButton,
  DSCard,
  DSFAB,
  DSFilterPills,
  DSPageHeader,
  DSStatusBadge,
  useLanguagePreference,
} from '../components/DesignSystem';
import {
  formatTenantLanguageBadge,
  resolveTenantCommunicationLanguage,
} from '../i18n/tenantLanguages';
import {
  renderTenantCommunication,
  TENANT_COMM_TEMPLATE_OPTIONS,
  type TenantCommTemplateType,
} from '../i18n/tenantTemplates';

export const CommunicationCenterScreen: React.FC<{
  tenants: TenantProfile[];
  tenancies: Tenancy[];
  units: Unit[];
  properties: Property[];
  charges: Charge[];
  payments: Payment[];
  adjustments: LedgerAdjustment[];
  deposits: DepositLiability[];
  messageLogs: MessageLog[];
  onNotify: (msg: string) => void;
}> = ({
  tenants,
  tenancies,
  units,
  properties,
  charges,
  payments,
  adjustments,
  deposits,
  messageLogs,
  onNotify,
}) => {
  const { t } = useLanguagePreference();
  const [searchParams] = useSearchParams();
  const initialTenantId = searchParams.get('tenantId') || tenants[0]?.id || '';
  const tabParam = searchParams.get('tab');

  const [activeTab, setActiveTab] = useState<'compose' | 'history'>(
    tabParam === 'history' ? 'history' : 'compose'
  );
  const [selectedTenantId, setSelectedTenantId] = useState(initialTenantId);

  useEffect(() => {
    if (tabParam === 'history') {
      setActiveTab('history');
    } else if (tabParam === 'compose') {
      setActiveTab('compose');
    }
  }, [tabParam]);

  const initialTemplateParam = searchParams.get('template') as TenantCommTemplateType | null;
  const [templateType, setTemplateType] = useState<TenantCommTemplateType>(
    initialTemplateParam || 'rent_reminder'
  );
  const [channel, setChannel] = useState<CommunicationChannel>('whatsapp');
  const [customSubjectOverride, setCustomSubjectOverride] = useState<string | null>(null);
  const [customBodyOverride, setCustomBodyOverride] = useState<string | null>(null);
  const [showEnglishTranslation, setShowEnglishTranslation] = useState(false);

  useEffect(() => {
    const tid = searchParams.get('tenantId');
    if (tid) {
      setSelectedTenantId(tid);
      setCustomSubjectOverride(null);
      setCustomBodyOverride(null);
    }
    const tpl = searchParams.get('template') as TenantCommTemplateType | null;
    if (tpl) {
      setTemplateType(tpl);
      setCustomSubjectOverride(null);
      setCustomBodyOverride(null);
    }
  }, [searchParams]);

  const selectedTenant = tenants.find((x) => x.id === selectedTenantId) || tenants[0];
  const tenancy =
    tenancies.find(
      (l) => l.primaryTenantId === selectedTenant?.id && l.status !== 'ended' && l.status !== 'terminated'
    ) || tenancies.find((l) => l.primaryTenantId === selectedTenant?.id);
  const unit = units.find((u) => u.id === tenancy?.unitId);
  const property = properties.find((p) => p.id === (tenancy?.propertyId || unit?.propertyId));
  const summary = tenancy
    ? computeTenancyLedgerSummary(tenancy.id, charges, payments, adjustments, deposits)
    : undefined;

  const tenantLangCode = resolveTenantCommunicationLanguage(selectedTenant);
  const tenantLangBadge = formatTenantLanguageBadge(
    tenantLangCode,
    selectedTenant?.communicationLanguageCustom
  );

  const dueDay = tenancy?.dueDayOfMonth || 1;
  const dueDateIso = `${currentPeriodKey()}-${String(dueDay).padStart(2, '0')}`;
  const amountForTemplateCents =
    summary && summary.netBalanceDueCents > 0
      ? summary.netBalanceDueCents
      : tenancy?.rentAmountCents || 0;

  const renderedComm = renderTenantCommunication(templateType, tenantLangCode, {
    tenantName: selectedTenant?.fullName || 'Tenant',
    unitNumber: unit?.unitNumber || 'your unit',
    propertyName: property?.name || 'the property',
    landlordName: 'Akarai Management',
    amountFormatted: formatZAR(amountForTemplateCents),
    balanceFormatted: formatZAR(Math.max(0, summary?.netBalanceDueCents || 0)),
    dueDateFormatted: formatSADate(dueDateIso),
    reference: tenancy?.tenancyReference || selectedTenant?.tenantCode || 'N/A',
    periodLabel: formatMonthPeriodLabel(currentPeriodKey()),
    leaseEndDateFormatted: tenancy?.endDate
      ? formatSADate(tenancy.endDate)
      : 'Upcoming Renewal Date',
    depositFormatted: formatZAR(summary?.depositHeldLiabilityCents || 0),
  });

  const activeSubject = customSubjectOverride ?? renderedComm.localizedSubject;
  const activeBody = customBodyOverride ?? renderedComm.localizedBody;
  const isEdited = customSubjectOverride !== null || customBodyOverride !== null;

  const whatsappDeepLink =
    buildWhatsAppUrl(
      selectedTenant?.primaryPhone || selectedTenant?.alternativePhone,
      activeBody
    ) || undefined;

  const handleLogMessage = async (status: MessageLog['deliveryStatus'], note: string) => {
    if (!selectedTenant) return;
    await logCommunicationEntry({
      tenantId: selectedTenant.id,
      tenancyId: tenancy?.id,
      propertyId: tenancy?.propertyId || properties[0]?.id,
      channel,
      templateType,
      languageCode: tenantLangCode,
      subject: activeSubject,
      body: activeBody,
      recipientContact:
        selectedTenant.primaryPhone || selectedTenant.alternativePhone || 'In-Person / Printed Slip',
      deliveryStatus: status,
      statusEvidenceNote: `${note} [${tenantLangBadge}]`,
    });
    onNotify(`${status} (${tenantLangBadge})`);
  };

  const handleCopyMessage = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(activeBody);
        onNotify('Message copied to clipboard');
      } else {
        onNotify('Select and copy the message text above');
      }
    } catch {
      onNotify('Select and copy the message text above');
    }
  };

  return (
    <div className="space-y-3.5 pb-6">
      <DSPageHeader
        title={t.commsMaintDocs.noticesTitle}
        subtitle={t.commsMaintDocs.noticesSubtitle}
        backTo="/"
        backLabel={t.common.home}
      />

      <div className="lg:hidden">
        <DSFilterPills
          activeId={activeTab}
          onChange={(id) => setActiveTab(id as 'compose' | 'history')}
          options={[
            { id: 'compose', label: t.commsMaintDocs.tabCompose },
            { id: 'history', label: `${t.commsMaintDocs.tabAuditLog} (${messageLogs.length})` },
          ]}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-start">
      <div className={`${activeTab === 'compose' ? 'block' : 'hidden'} lg:block lg:col-span-5`}>
        <DSCard className="p-4 sm:p-5 space-y-3.5">
          <div className="flex items-center gap-2.5">
            <div className="w-[34px] h-[34px] rounded-[10px] bg-[#E7F0FF] dark:bg-[#132247] text-[#0145F2] flex items-center justify-center shrink-0">
              <MessageSquare className="w-[18px] h-[18px] stroke-[2]" />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-[#111318] dark:text-[#FFFFFF]">
                {t.commsMaintDocs.prepareNoticeHeading}
              </h2>
              <p className="text-[12px] text-[#626A78] dark:text-[#98A1B2]">
                {t.commsMaintDocs.prepareNoticeSub}
              </p>
            </div>
          </div>

          <div className="space-y-3.5 text-[14px] md:text-[13.5px]">
            <div>
              <label className="block text-[13px] font-semibold text-[#626A78] dark:text-[#98A1B2] mb-1">
                {t.commsMaintDocs.selectTenantLabel}
              </label>
              <select
                value={selectedTenant?.id || ''}
                onChange={(e) => {
                  setSelectedTenantId(e.target.value);
                  setCustomSubjectOverride(null);
                  setCustomBodyOverride(null);
                  setShowEnglishTranslation(false);
                }}
                className="w-full min-h-[48px] px-3.5 py-2.5 rounded-[14px] border border-[#E6ECF3] dark:border-[#262B31] bg-[#F5F7FA] dark:bg-[#1C1F26] text-[#111318] dark:text-[#FFFFFF] font-medium focus:outline-none focus:border-[#0145F2]"
              >
                {tenants.map((tenant) => {
                  const langLabel = formatTenantLanguageBadge(
                    resolveTenantCommunicationLanguage(tenant),
                    tenant.communicationLanguageCustom
                  );
                  return (
                    <option key={tenant.id} value={tenant.id}>
                      {tenant.fullName} · {langLabel} ({tenant.hasSmartphone ? tenant.preferredChannel : t.commsMaintDocs.inPersonOnly})
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Automatic Tenant Preferred Language Status Bar */}
            {selectedTenant && (
              <div className="rounded-[14px] bg-[#F8FAFC] dark:bg-[#11161F] border border-[#E2E8F0] dark:border-[#2B333F] p-3 space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 text-[12px] font-bold text-[#0145F2] dark:text-[#68A2FF]">
                    <Globe className="w-3.5 h-3.5 shrink-0" />
                    <span>Tenant Language: {tenantLangBadge}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {tenantLangCode !== 'en' && !renderedComm.usesEnglishFallback && (
                      <button
                        type="button"
                        onClick={() => setShowEnglishTranslation((prev) => !prev)}
                        className="text-[11.5px] font-semibold text-[#111318] dark:text-[#E5E7EB] underline underline-offset-2"
                      >
                        {showEnglishTranslation ? 'Hide English' : 'View English translation'}
                      </button>
                    )}
                    <Link
                      to={`/tenants/${selectedTenant.id}`}
                      className="text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8] hover:text-[#0145F2]"
                    >
                      Change
                    </Link>
                  </div>
                </div>

                {renderedComm.verificationNotice && (
                  <div className="p-2 rounded-[10px] bg-[#FFFBEB] dark:bg-[#78350F]/20 border border-[#FDE68A] dark:border-[#92400E]/50 flex items-start gap-1.5 text-[11px] text-[#92400E] dark:text-[#FDE68A] leading-relaxed">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#D97706] dark:text-[#FBBF24]" />
                    <span>{renderedComm.verificationNotice}</span>
                  </div>
                )}

                {showEnglishTranslation && tenantLangCode !== 'en' && !renderedComm.usesEnglishFallback && (
                  <div className="p-2.5 rounded-[10px] bg-[#FFFFFF] dark:bg-[#1C1F26] border border-[#E6ECF3] dark:border-[#262B31] text-[12px] text-[#475569] dark:text-[#CBD5E1] space-y-1">
                    <div className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#64748B]">
                      English Translation Reference
                    </div>
                    <div className="font-semibold text-[#111318] dark:text-white">
                      {renderedComm.englishSubject}
                    </div>
                    <p className="leading-relaxed whitespace-pre-line">{renderedComm.englishBody}</p>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[12px] font-semibold text-[#626A78] dark:text-[#98A1B2] mb-1">
                  {t.commsMaintDocs.channelLabel}
                </label>
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value as CommunicationChannel)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-[14px] border border-[#E6ECF3] dark:border-[#262B31] bg-[#F5F7FA] dark:bg-[#1C1F26] text-[#111318] dark:text-[#FFFFFF] font-medium focus:outline-none focus:border-[#0145F2]"
                >
                  <option value="whatsapp">{t.quickActions.fields.channelWhatsapp}</option>
                  <option value="in_person">{t.quickActions.fields.channelInPerson}</option>
                  <option value="printed_notice">Printed Notice</option>
                  <option value="sms">{t.quickActions.fields.channelSms}</option>
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#626A78] dark:text-[#98A1B2] mb-1">
                  {t.commsMaintDocs.templateLabel}
                </label>
                <select
                  value={templateType}
                  onChange={(e) => {
                    setTemplateType(e.target.value as TenantCommTemplateType);
                    setCustomSubjectOverride(null);
                    setCustomBodyOverride(null);
                  }}
                  className="w-full min-h-[44px] px-3 py-2 rounded-[14px] border border-[#E6ECF3] dark:border-[#262B31] bg-[#F5F7FA] dark:bg-[#1C1F26] text-[#111318] dark:text-[#FFFFFF] font-medium focus:outline-none focus:border-[#0145F2]"
                >
                  {TENANT_COMM_TEMPLATE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="block text-[12px] font-semibold text-[#626A78] dark:text-[#98A1B2]">
                  {t.commsMaintDocs.subjectTitleLabel}
                </label>
                {isEdited && (
                  <button
                    type="button"
                    onClick={() => {
                      setCustomSubjectOverride(null);
                      setCustomBodyOverride(null);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0145F2] dark:text-[#68A2FF] hover:underline"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset to template</span>
                  </button>
                )}
              </div>
              <input
                type="text"
                dir={renderedComm.dir}
                value={activeSubject}
                onChange={(e) => setCustomSubjectOverride(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-[14px] border border-[#E6ECF3] dark:border-[#262B31] bg-[#F5F7FA] dark:bg-[#1C1F26] text-[#111318] dark:text-[#FFFFFF] font-medium focus:outline-none focus:border-[#0145F2]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-[#626A78] dark:text-[#98A1B2] mb-1">
                {t.commsMaintDocs.editableMessageLabel} ({tenantLangBadge})
              </label>
              <textarea
                rows={4}
                dir={renderedComm.dir}
                value={activeBody}
                onChange={(e) => setCustomBodyOverride(e.target.value)}
                className="w-full p-3.5 rounded-[14px] border border-[#E6ECF3] dark:border-[#262B31] bg-[#F5F7FA] dark:bg-[#1C1F26] text-[#111318] dark:text-[#FFFFFF] leading-relaxed focus:outline-none focus:border-[#0145F2]"
              />
            </div>

            {channel === 'sms' && (
              <div className="p-3 rounded-[14px] bg-[#FEF2D6] dark:bg-[#3A2B12] text-[#A96B00] dark:text-[#FFC24B] text-[12px]">
                <strong>{t.commsMaintDocs.smsUnconfiguredTitle}:</strong> {t.commsMaintDocs.smsUnconfiguredBody}
              </div>
            )}

            <div className="space-y-2.5 pt-1">
              {channel === 'whatsapp' && whatsappDeepLink && (
                <a
                  href={whatsappDeepLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    handleLogMessage(
                      'handed-off',
                      'Opened in external WhatsApp via wa.me deep link. Hand-off is not automatic proof of delivery.'
                    )
                  }
                  className="w-full min-h-[46px] px-5 py-2.5 rounded-full bg-[#0145F2] hover:bg-[#0039CC] text-[#FFFFFF] text-[14px] font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>{t.commsMaintDocs.openWhatsappBtn}</span>
                </a>
              )}

              <DSButton
                type="button"
                variant="outline"
                fullWidth
                icon={<Copy className="w-4 h-4 text-[#0145F2]" />}
                onClick={handleCopyMessage}
              >
                Copy Message Text
              </DSButton>

              <DSButton
                type="button"
                variant="secondary"
                fullWidth
                icon={<Send className="w-4 h-4 text-[#0145F2]" />}
                onClick={() =>
                  handleLogMessage(
                    channel === 'in_person' || channel === 'printed_notice'
                      ? 'logged-offline'
                      : 'drafted',
                    channel === 'in_person' || channel === 'printed_notice'
                      ? 'Manually recorded offline/in-person interaction by landlord.'
                      : 'Saved as drafted message in local IndexedDB.'
                  )
                }
              >
                {channel === 'in_person' || channel === 'printed_notice'
                  ? t.commsMaintDocs.recordInPersonBtn
                  : t.commsMaintDocs.saveDraftBtn}
              </DSButton>
            </div>
          </div>
        </DSCard>
      </div>

      {/* Audit Log Timeline */}
      <div
        className={`${
          activeTab === 'history' ? 'block' : 'hidden'
        } lg:block lg:col-span-7 space-y-2.5`}
      >
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-[16px] font-bold tracking-[-0.015em] text-[#111318] dark:text-[#FFFFFF]">
            {t.commsMaintDocs.recentNoticesLogsHeading}
          </h2>
          <span className="text-[12px] font-medium text-[#626A78] dark:text-[#98A1B2]">
            {messageLogs.length} {t.commsMaintDocs.entriesSuffix}
          </span>
        </div>

        <div className="space-y-2.5">
          {messageLogs.map((m) => {
            const tenant = tenants.find((x) => x.id === m.tenantId);
            const msgLangLabel = m.languageCode
              ? formatTenantLanguageBadge(m.languageCode, tenant?.communicationLanguageCustom)
              : undefined;
            const msgDir = m.languageCode === 'ar' ? 'rtl' : 'ltr';
            return (
              <DSCard key={m.id} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div
                      dir={msgDir}
                      className="text-[14.5px] font-bold text-[#111318] dark:text-[#FFFFFF]"
                    >
                      {m.subject}
                    </div>
                    <div className="text-[12px] text-[#626A78] dark:text-[#98A1B2]">
                      {tenant?.fullName || 'Tenant'} · {m.channel.replace('_', ' ')}
                      {msgLangLabel ? ` · ${msgLangLabel}` : ''}
                    </div>
                  </div>
                  <DSStatusBadge
                    variant={
                      m.deliveryStatus === 'handed-off' || m.deliveryStatus === 'logged-offline'
                        ? 'paid'
                        : 'draft'
                    }
                    label={m.deliveryStatus}
                  />
                </div>
                <p
                  dir={msgDir}
                  className="text-[13px] text-[#111318] dark:text-[#E4E7EC] leading-relaxed whitespace-pre-line"
                >
                  {m.body}
                </p>
                <div className="text-[11px] text-[#626A78] dark:text-[#8E96A4] pt-0.5">
                  {formatSADateTime(m.sentOrLoggedAt)} · {m.statusEvidenceNote}
                </div>
              </DSCard>
            );
          })}
        </div>
      </div>
      </div>
    </div>
  );
};

export const MaintenanceBoardScreen: React.FC<{
  maintenanceTickets: MaintenanceTicket[];
  properties: Property[];
  units: Unit[];
  onOpenQuickAdd: (tab: QuickAddTab) => void;
}> = ({ maintenanceTickets, properties, units, onOpenQuickAdd }) => {
  const { currentLanguage, t } = useLanguagePreference();
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const filtered =
    statusFilter === 'all'
      ? maintenanceTickets
      : maintenanceTickets.filter((m) => m.status === statusFilter);

  const openCount = maintenanceTickets.filter(
    (m) => m.status !== 'resolved' && m.status !== 'closed'
  ).length;
  const resolvedCount = maintenanceTickets.filter(
    (m) => m.status === 'resolved' || m.status === 'closed'
  ).length;

  return (
    <div className="space-y-3.5 pb-8">
      <DSPageHeader
        title={t.commsMaintDocs.maintTitle}
        subtitle={t.commsMaintDocs.maintSubtitle}
        backTo="/"
        backLabel={t.common.home}
        action={
          <button
            type="button"
            onClick={() => onOpenQuickAdd('maintenance')}
            className="min-h-[44px] px-4 py-1.5 rounded-full bg-[#0145F2] hover:bg-[#0039CC] text-[#FFFFFF] text-[13px] font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" />
            {t.commsMaintDocs.newTicketBtn}
          </button>
        }
      />

      <DSFilterPills
        activeId={statusFilter}
        onChange={setStatusFilter}
        options={[
          { id: 'all', label: t.common.all },
          { id: 'reported', label: t.domainLabels.maintenanceStatuses.reported || 'Reported' },
          { id: 'in-progress', label: t.domainLabels.maintenanceStatuses['in-progress'] || 'In Progress' },
          { id: 'awaiting-parts', label: t.domainLabels.maintenanceStatuses['awaiting-parts'] || 'Awaiting Parts' },
          { id: 'resolved', label: t.domainLabels.maintenanceStatuses.resolved || 'Resolved' },
        ]}
      />

      {/* 3-Column KPI Strip */}
      <div className="grid grid-cols-1 min-[360px]:grid-cols-3 gap-2.5 sm:gap-3">
        <DSCard className="p-3.5 flex flex-col items-center text-center">
          <Wrench className="w-[20px] h-[20px] text-[#0145F2] stroke-[2]" />
          <div className="text-[22px] font-bold tracking-[-0.02em] text-[#111318] dark:text-[#FFFFFF] mt-1">
            {maintenanceTickets.length}
          </div>
          <div className="text-[12.5px] font-medium text-[#626A78] dark:text-[#98A1B2]">
            {t.commsMaintDocs.totalRequestsLabel}
          </div>
        </DSCard>

        <DSCard className="p-3.5 flex flex-col items-center text-center">
          <Wrench className="w-[20px] h-[20px] text-[#D97706] stroke-[2]" />
          <div className="text-[22px] font-bold tracking-[-0.02em] text-[#111318] dark:text-[#FFFFFF] mt-1">
            {openCount}
          </div>
          <div className="text-[12.5px] font-medium text-[#626A78] dark:text-[#98A1B2]">
            {t.commsMaintDocs.openActiveLabel}
          </div>
        </DSCard>

        <DSCard className="p-3.5 flex flex-col items-center text-center">
          <Wrench className="w-[20px] h-[20px] text-[#0FA958] stroke-[2]" />
          <div className="text-[22px] font-bold tracking-[-0.02em] text-[#111318] dark:text-[#FFFFFF] mt-1">
            {resolvedCount}
          </div>
          <div className="text-[12.5px] font-medium text-[#626A78] dark:text-[#98A1B2]">
            {t.common.resolved}
          </div>
        </DSCard>
      </div>

      {/* Maintenance Tickets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {filtered.map((ticket) => {
          const prop = properties.find((p) => p.id === ticket.propertyId);
          const unit = units.find((u) => u.id === ticket.unitId);
          return (
            <Link
              key={ticket.id}
              to={`/maintenance/${ticket.id}`}
              className="block rounded-[18px] bg-[#FFFFFF] dark:bg-[#15181C] border border-[#E6ECF3] dark:border-[#262B31] shadow-[0_2px_10px_rgba(17,19,24,0.03)] dark:shadow-none overflow-hidden hover:border-[#0145F2]/40 transition-colors"
            >
              {ticket.photoUrls.length > 0 && (
                <div className="h-36 bg-[#E6ECF3] dark:bg-[#1C1F26] relative overflow-hidden">
                  <img
                    src={resolveAssetUrl(ticket.photoUrls[0])}
                    alt={ticket.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                    }}
                  />
                </div>
              )}

              <div className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[15px] font-bold text-[#111318] dark:text-[#FFFFFF] leading-snug">
                      {ticket.title}
                    </div>
                    <div className="text-[12.5px] text-[#626A78] dark:text-[#98A1B2] mt-0.5">
                      {unit ? `${unit.unitNumber}` : t.commsMaintDocs.commonAreaLabel} • {prop?.name || ''}
                    </div>
                  </div>
                  <DSStatusBadge
                    variant={
                      ticket.status === 'resolved' || ticket.status === 'closed'
                        ? 'paid'
                        : ticket.priority === 'urgent' || ticket.priority === 'high'
                          ? 'overdue'
                          : 'pending'
                    }
                    label={t.domainLabels.maintenanceStatuses[ticket.status] || MAINTENANCE_STATUS_LABELS[ticket.status] || ticket.status}
                  />
                </div>

                <p className="text-[13px] text-[#626A78] dark:text-[#98A1B2] line-clamp-2 leading-relaxed">
                  {ticket.description}
                </p>

                <div className="pt-1 flex items-center justify-between text-[12px] font-medium text-[#626A78] dark:text-[#98A1B2]">
                  <span>
                    {ticket.ticketNumber} · {t.commsMaintDocs.estPrefix} {formatZAR(ticket.estimatedCostCents)}
                  </span>
                  <span className="text-[#0145F2] font-semibold flex items-center gap-0.5">
                    {t.common.manage} <ChevronRight className="w-4 h-4" />
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      <DSFAB
        onClick={() => onOpenQuickAdd('menu')}
        ariaLabel={t.commsMaintDocs.newTicketBtn}
      />
    </div>
  );
};

export const MaintenanceTicketDetailScreen: React.FC<{
  maintenanceTickets: MaintenanceTicket[];
  maintenanceEvents: MaintenanceEvent[];
  properties: Property[];
  units: Unit[];
  onNotify: (msg: string) => void;
}> = ({ maintenanceTickets, maintenanceEvents, properties, units, onNotify }) => {
  const { t } = useLanguagePreference();
  const { ticketId } = useParams<{ ticketId: string }>();
  const ticket = maintenanceTickets.find((m) => m.id === ticketId) || maintenanceTickets[0];

  const [newStatus, setNewStatus] = useState<MaintenanceStatus>(ticket?.status || 'in-progress');
  const [contractor, setContractor] = useState(ticket?.assignedContractorName || '');
  const [actualCostRands, setActualCostRands] = useState(
    ticket ? (ticket.actualCostCents / 100).toFixed(2) : '0.00'
  );
  const [note, setNote] = useState('');
  const [recordExpense, setRecordExpense] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!ticket) {
    return <div className="p-6">{t.commsMaintDocs.ticketNotFound}</div>;
  }

  const prop = properties.find((p) => p.id === ticket.propertyId);
  const unit = units.find((u) => u.id === ticket.unitId);
  const events = maintenanceEvents.filter((e) => e.ticketId === ticket.id);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await updateMaintenanceTicketStatus({
        ticketId: ticket.id,
        newStatus,
        assignedContractorName: contractor,
        actualCostCents: parseZARToCents(actualCostRands),
        note: note || `Updated status to ${newStatus}`,
        completionNotes: note,
        recordAsExpense: recordExpense,
      });
      const statusLabel =
        t.domainLabels.maintenanceStatuses[newStatus] || MAINTENANCE_STATUS_LABELS[newStatus];
      onNotify(`${ticket.ticketNumber}: ${statusLabel}`);
      setNote('');
      setRecordExpense(false);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to update maintenance ticket');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-3.5 pb-6">
      <DSPageHeader
        title={ticket.title}
        subtitle={`${ticket.ticketNumber} · ${prop?.name || ''} ${unit ? `• ${unit.unitNumber}` : ''}`}
        backTo="/maintenance"
        backLabel={t.commsMaintDocs.maintTitle}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-start">
      <div className="lg:col-span-7 space-y-4">
      <DSCard className="p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[12px] font-medium text-[#626A78] dark:text-[#98A1B2]">
            {t.commsMaintDocs.reportedByPrefix} {formatSADate(ticket.reportedDate)} · {ticket.reporterName}
          </span>
          <DSStatusBadge
            variant={
              ticket.status === 'resolved' || ticket.status === 'closed'
                ? 'paid'
                : ticket.priority === 'urgent'
                  ? 'overdue'
                  : 'pending'
            }
            label={t.domainLabels.maintenanceStatuses[ticket.status] || MAINTENANCE_STATUS_LABELS[ticket.status]}
          />
        </div>

        <p className="text-[13.5px] text-[#111318] dark:text-[#E4E7EC] leading-relaxed">
          {ticket.description}
        </p>

        {ticket.photoUrls.length > 0 && (
          <div className="pt-2 space-y-2">
            <div className="text-[12px] font-bold text-[#111318] dark:text-[#FFFFFF]">
              {t.commsMaintDocs.inspectionPhotoHeading}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ticket.photoUrls.map((url, idx) => (
                <div
                  key={idx}
                  className="rounded-[14px] overflow-hidden border border-[#E6ECF3] dark:border-[#262B31] bg-[#F5F7FA] dark:bg-[#1C1F26] h-48 sm:h-56 relative"
                >
                  <img
                    src={resolveAssetUrl(url)}
                    alt={`Maintenance evidence ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </DSCard>

      {/* Audit Timeline */}
      <DSCard className="p-4 sm:p-5 space-y-2.5">
        <h2 className="text-[15px] font-bold text-[#111318] dark:text-[#FFFFFF]">
          {t.commsMaintDocs.statusTimelineHeading} ({events.length})
        </h2>
        <div className="divide-y divide-[#EDF1F7] dark:divide-[#242932] text-[12.5px]">
          {events.map((ev) => (
            <div key={ev.id} className="py-2.5 space-y-0.5">
              <div className="font-bold text-[#111318] dark:text-[#FFFFFF]">
                {t.domainLabels.maintenanceStatuses[ev.statusTo] || MAINTENANCE_STATUS_LABELS[ev.statusTo]} · {formatSADateTime(ev.eventTimestamp)}
              </div>
              <div className="text-[#626A78] dark:text-[#98A1B2]">{ev.note}</div>
              <div className="text-[11px] text-[#626A78] dark:text-[#8E96A4]">
                {t.commsMaintDocs.actorPrefix} {ev.actorName}
              </div>
            </div>
          ))}
        </div>
      </DSCard>
      </div>

      {/* Update Status & Cost Form */}
      <DSCard className="lg:col-span-5 p-4 sm:p-5 space-y-3.5">
        <h2 className="text-[15px] font-bold text-[#111318] dark:text-[#FFFFFF] flex items-center gap-2">
          <Wrench className="w-4 h-4 text-[#0145F2]" />
          {t.commsMaintDocs.updateTicketCostsHeading}
        </h2>
        <form onSubmit={handleUpdate} className="space-y-3 text-[13px]">
          <div>
            <label className="block text-[12px] font-semibold text-[#626A78] dark:text-[#98A1B2] mb-1">
              {t.common.status}
            </label>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value as MaintenanceStatus)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-[14px] border border-[#E6ECF3] dark:border-[#262B31] bg-[#F5F7FA] dark:bg-[#1C1F26] text-[#111318] dark:text-[#FFFFFF] font-medium"
            >
              <option value="reported">{t.domainLabels.maintenanceStatuses.reported}</option>
              <option value="acknowledged">{t.domainLabels.maintenanceStatuses.acknowledged}</option>
              <option value="in-progress">{t.domainLabels.maintenanceStatuses['in-progress']}</option>
              <option value="awaiting-parts">{t.domainLabels.maintenanceStatuses['awaiting-parts']}</option>
              <option value="resolved">{t.domainLabels.maintenanceStatuses.resolved}</option>
              <option value="closed">{t.domainLabels.maintenanceStatuses.closed}</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[12px] font-semibold text-[#626A78] dark:text-[#98A1B2] mb-1">
                {t.commsMaintDocs.contractorLabel}
              </label>
              <input
                type="text"
                value={contractor}
                onChange={(e) => setContractor(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-[14px] border border-[#E6ECF3] dark:border-[#262B31] bg-[#F5F7FA] dark:bg-[#1C1F26] text-[#111318] dark:text-[#FFFFFF] font-medium"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#626A78] dark:text-[#98A1B2] mb-1">
                {t.commsMaintDocs.actualCostZarLabel}
              </label>
              <input
                type="number"
                step="0.01"
                value={actualCostRands}
                onChange={(e) => setActualCostRands(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-[14px] border border-[#E6ECF3] dark:border-[#262B31] bg-[#F5F7FA] dark:bg-[#1C1F26] text-[#111318] dark:text-[#FFFFFF] font-bold"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#626A78] dark:text-[#98A1B2] mb-1">
              {t.commsMaintDocs.progressNoteLabel}
            </label>
            <textarea
              rows={3}
              placeholder={t.commsMaintDocs.progressNotePlaceholder}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full p-3 rounded-[14px] border border-[#E6ECF3] dark:border-[#262B31] bg-[#F5F7FA] dark:bg-[#1C1F26] text-[#111318] dark:text-[#FFFFFF]"
            />
          </div>

          <label className="flex items-center gap-2.5 pt-1 text-[12.5px] font-medium text-[#111318] dark:text-[#E4E7EC]">
            <input
              type="checkbox"
              checked={recordExpense}
              onChange={(e) => setRecordExpense(e.target.checked)}
              className="w-4 h-4 accent-[#0145F2]"
            />
            <span>{t.commsMaintDocs.logAsExpenseCheckbox}</span>
          </label>

          <DSButton type="submit" variant="primary" fullWidth disabled={submitting}>
            {submitting ? t.common.saving : t.commsMaintDocs.saveMaintUpdateBtn}
          </DSButton>
        </form>
      </DSCard>
      </div>
    </div>
  );
};

export const DocumentsScreen: React.FC<{
  documents: Document[];
  properties: Property[];
  tenants: TenantProfile[];
  onNotify: (msg: string) => void;
}> = ({ documents, properties, tenants, onNotify }) => {
  const { currentLanguage, t } = useLanguagePreference();
  const [showAddForm, setShowAddForm] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DocumentCategory>('lease_agreement');
  const [propId, setPropId] = useState(properties[0]?.id || '');
  const [tenantId, setTenantId] = useState('');
  const [accessScope, setAccessScope] = useState<Document['accessScope']>('shared_with_tenant');
  const [notes, setNotes] = useState('');
  const [attachedFile, setAttachedFile] = useState<{
    name: string;
    mimeType: string;
    sizeBytes: number;
    dataUrl: string;
  } | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const MAX_DOC_FILE_BYTES = 2 * 1024 * 1024; // 2 MB local IndexedDB safety cap

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    const file = e.target.files?.[0];
    if (!file) {
      setAttachedFile(null);
      return;
    }
    if (file.size > MAX_DOC_FILE_BYTES) {
      setFileError('File exceeds 2 MB local IndexedDB limit. Choose a smaller PDF or image.');
      setAttachedFile(null);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      setAttachedFile({
        name: file.name,
        mimeType: file.type || 'application/octet-stream',
        sizeBytes: file.size,
        dataUrl,
      });
      if (!title.trim()) {
        setTitle(file.name.replace(/\.[^/.]+$/, ''));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await addDocumentRecord({
      title,
      category,
      propertyId: propId || undefined,
      tenantId: tenantId || undefined,
      accessScope,
      mimeType: attachedFile?.mimeType || 'application/octet-stream',
      fileSizeBytes: attachedFile?.sizeBytes || 0,
      localDataUrl: attachedFile?.dataUrl,
      notes,
    });
    setTitle('');
    setNotes('');
    setAttachedFile(null);
    setFileError(null);
    setShowAddForm(false);
    onNotify(t.commsMaintDocs.saveDocBtn);
  };

  const handleDeleteDoc = async (docId: string) => {
    await db.documents.delete(docId);
    setConfirmDeleteId(null);
    onNotify(t.common.delete);
  };

  const filteredDocs =
    categoryFilter === 'all'
      ? documents
      : documents.filter((d) => d.category === categoryFilter);

  return (
    <div className="space-y-3.5 pb-6">
      <DSPageHeader
        title={t.commsMaintDocs.docsTitle}
        subtitle={t.commsMaintDocs.docsSubtitle}
        backTo="/"
        backLabel={t.common.home}
        action={
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="min-h-[44px] px-4 py-1.5 rounded-full bg-[#0145F2] hover:bg-[#0039CC] text-[#FFFFFF] text-[13px] font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" />
            {showAddForm ? t.common.close : t.commsMaintDocs.addDocBtn}
          </button>
        }
      />

      <DSFilterPills
        activeId={categoryFilter}
        onChange={setCategoryFilter}
        options={[
          { id: 'all', label: `${t.common.all} (${documents.length})` },
          { id: 'lease_agreement', label: t.commsMaintDocs.tabLeases },
          { id: 'inspection_report', label: t.commsMaintDocs.tabInspections },
          { id: 'receipt', label: t.commsMaintDocs.tabReceipts },
          { id: 'photograph', label: t.commsMaintDocs.tabPhotos },
        ]}
      />

      {showAddForm && (
        <DSCard className="p-4 sm:p-5 space-y-3 max-w-3xl">
          <div className="flex items-center gap-2.5">
            <div className="w-[34px] h-[34px] rounded-[10px] bg-[#E7F0FF] dark:bg-[#132247] text-[#0145F2] flex items-center justify-center">
              <Folder className="w-[18px] h-[18px]" />
            </div>
            <h2 className="text-[15px] font-bold text-[#111318] dark:text-[#FFFFFF]">
              {t.commsMaintDocs.registerDocHeading}
            </h2>
          </div>

          <form onSubmit={handleAddDoc} className="space-y-3 text-[13px]">
            <div>
              <label className="block text-[12px] font-semibold text-[#626A78] dark:text-[#98A1B2] mb-1">
                {t.commsMaintDocs.docTitleLabel}
              </label>
              <input
                type="text"
                required
                placeholder={t.commsMaintDocs.docTitlePlaceholder}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-[14px] border border-[#E6ECF3] dark:border-[#262B31] bg-[#F5F7FA] dark:bg-[#1C1F26] text-[#111318] dark:text-[#FFFFFF]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[12px] font-semibold text-[#626A78] dark:text-[#98A1B2] mb-1">
                  {t.common.category}
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as DocumentCategory)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-[14px] border border-[#E6ECF3] dark:border-[#262B31] bg-[#F5F7FA] dark:bg-[#1C1F26] text-[#111318] dark:text-[#FFFFFF]"
                >
                  <option value="lease_agreement">{t.commsMaintDocs.tabLeases}</option>
                  <option value="inspection_report">{t.commsMaintDocs.tabInspections}</option>
                  <option value="receipt">{t.commsMaintDocs.tabReceipts}</option>
                  <option value="photograph">{t.commsMaintDocs.tabPhotos}</option>
                  <option value="notice">{t.common.notice}</option>
                  <option value="expense_invoice">{t.common.expense}</option>
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#626A78] dark:text-[#98A1B2] mb-1">
                  {currentLanguage.uiStrings.propertiesTitle}
                </label>
                <select
                  value={propId}
                  onChange={(e) => setPropId(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-[14px] border border-[#E6ECF3] dark:border-[#262B31] bg-[#F5F7FA] dark:bg-[#1C1F26] text-[#111318] dark:text-[#FFFFFF]"
                >
                  {properties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[12px] font-semibold text-[#626A78] dark:text-[#98A1B2] mb-1">
                  {t.commsMaintDocs.linkedTenantLabel}
                </label>
                <select
                  value={tenantId}
                  onChange={(e) => setTenantId(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-[14px] border border-[#E6ECF3] dark:border-[#262B31] bg-[#F5F7FA] dark:bg-[#1C1F26] text-[#111318] dark:text-[#FFFFFF]"
                >
                  <option value="">{t.commsMaintDocs.generalPropertyOption}</option>
                  {tenants.map((tenant) => (
                    <option key={tenant.id} value={tenant.id}>
                      {tenant.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#626A78] dark:text-[#98A1B2] mb-1">
                  {t.commsMaintDocs.accessScopeLabel}
                </label>
                <select
                  value={accessScope}
                  onChange={(e) => setAccessScope(e.target.value as Document['accessScope'])}
                  className="w-full min-h-[42px] px-3 py-2 rounded-[14px] border border-[#E6ECF3] dark:border-[#262B31] bg-[#F5F7FA] dark:bg-[#1C1F26] text-[#111318] dark:text-[#FFFFFF]"
                >
                  <option value="shared_with_tenant">{t.commsMaintDocs.scopeSharedTenant}</option>
                  <option value="owner_and_manager">{t.commsMaintDocs.scopeOwnerManager}</option>
                  <option value="owner_only">{t.commsMaintDocs.scopeOwnerOnly}</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-[#626A78] dark:text-[#98A1B2] mb-1">
                Attach Local File (Optional · PDF / Image · Max 2 MB)
              </label>
              <input
                type="file"
                accept="application/pdf,image/*,.txt"
                onChange={handleFileSelect}
                className="block w-full text-[12px] text-[#626A78] dark:text-[#98A1B2] file:mr-3 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-[12px] file:font-semibold file:bg-[#0145F2] file:text-white"
              />
              {attachedFile && (
                <div className="text-[11px] text-[#0D944B] dark:text-[#2FE07D] mt-1 font-medium">
                  Attached locally: {attachedFile.name} ({Math.max(1, Math.round(attachedFile.sizeBytes / 1024))} KB)
                </div>
              )}
              {fileError && (
                <div role="alert" className="text-[11px] text-[#E82C33] dark:text-[#FF5A5F] mt-1">
                  {fileError}
                </div>
              )}
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-[#626A78] dark:text-[#98A1B2] mb-1">
                {t.common.notes}
              </label>
              <input
                type="text"
                placeholder={t.commsMaintDocs.retentionNotesPlaceholder}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-[14px] border border-[#E6ECF3] dark:border-[#262B31] bg-[#F5F7FA] dark:bg-[#1C1F26] text-[#111318] dark:text-[#FFFFFF]"
              />
            </div>

            <DSButton type="submit" variant="primary" fullWidth>
              {t.commsMaintDocs.saveDocBtn}
            </DSButton>
          </form>
        </DSCard>
      )}

      {/* Document Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {filteredDocs.map((doc) => {
          const prop = properties.find((p) => p.id === doc.propertyId);
          const tenant = tenants.find((x) => x.id === doc.tenantId);
          const hasLocalFile = Boolean(doc.localDataUrl);
          return (
            <DSCard key={doc.id} className="p-3.5 space-y-2 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-[38px] h-[38px] rounded-[12px] bg-[#E7F0FF] dark:bg-[#132247] text-[#0145F2] flex items-center justify-center shrink-0">
                    {doc.category === 'photograph' ? (
                      <ImageIcon className="w-[19px] h-[19px] stroke-[2]" />
                    ) : (
                      <FileText className="w-[19px] h-[19px] stroke-[2]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[14.5px] font-bold text-[#111318] dark:text-[#FFFFFF] truncate">
                      {doc.title}
                    </div>
                    <div className="text-[12px] text-[#626A78] dark:text-[#98A1B2] truncate mt-0.5">
                      {prop?.name || ''} {tenant ? `• ${tenant.fullName}` : ''} ·{' '}
                      {doc.category.replace(/_/g, ' ')}
                    </div>
                    <div className="text-[11px] text-[#626A78] dark:text-[#8E96A4] mt-0.5">
                      {hasLocalFile
                        ? `Local file (${Math.max(1, Math.round(doc.fileSizeBytes / 1024))} KB)`
                        : 'Metadata record (no local file attached)'}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {hasLocalFile && doc.localDataUrl && (
                    <a
                      href={doc.localDataUrl}
                      download={doc.title.replace(/[^a-zA-Z0-9._-]+/g, '_')}
                      className="w-[44px] h-[44px] flex items-center justify-center rounded-full text-[#0145F2] dark:text-[#68A2FF] hover:bg-[#E7F0FF] dark:hover:bg-[#132247] transition-colors"
                      title="Download local file"
                    >
                      <Download className="w-4 h-4" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmDeleteId((prev) => (prev === doc.id ? null : doc.id))
                    }
                    className="w-[44px] h-[44px] flex items-center justify-center rounded-full text-[#626A78] dark:text-[#8E96A4] hover:text-[#E82C33] dark:hover:text-[#FF5A5F] hover:bg-[#FFE8E8]/50 transition-colors shrink-0"
                    title={t.common.delete}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {confirmDeleteId === doc.id && (
                <div className="pt-2 border-t border-[#EDF1F7] dark:border-[#242932] flex items-center justify-between gap-2 text-[12px]">
                  <span className="text-[#E82C33] dark:text-[#FF5A5F] font-semibold">
                    Delete this document permanently?
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleDeleteDoc(doc.id)}
                      className="px-3 py-1 rounded-full bg-[#E82C33] text-white font-semibold"
                    >
                      {t.common.delete}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-3 py-1 rounded-full border border-[#E6ECF3] dark:border-[#262B31] font-semibold"
                    >
                      {t.common.cancel}
                    </button>
                  </div>
                </div>
              )}
            </DSCard>
          );
        })}
      </div>
    </div>
  );
};
