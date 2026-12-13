/**
 * AKARAI — Parameterized Multilingual Tenant Onboarding & Communication Templates
 *
 * Offline-first, zero external APIs, zero paid dependencies.
 * Preserves monetary amounts, dates, tenant names, unit codes, and property details verbatim.
 *
 * Verified bundled languages:
 *   en (English), zu (isiZulu), am (Amharic), ti (Tigrinya), xh (isiXhosa),
 *   sn (Shona), om (Afaan Oromoo), af (Afrikaans), st (Sesotho), tn (Setswana),
 *   so (Somali), ar (Arabic, RTL).
 *
 * Unverified / fallback languages (NEVER fabricated):
 *   hdy (Hadiyaa), ktb (Kembataa), ts (Xitsonga), ve (Tshivenda), other (Other).
 *   For these codes, the renderer cleanly returns English fallback text alongside
 *   `isVerifiedTranslation: false` and a clear `verificationNotice` so landlords
 *   never silently transmit unverified translations.
 */

import {
  getTenantLanguageDefinition,
  type TenantCommunicationLanguageCode,
  type TenantLanguageDefinition,
} from './tenantLanguages';

export type TenantCommTemplateType =
  | 'welcome_message'
  | 'rent_reminder'
  | 'arrears_follow_up'
  | 'payment_acknowledgement'
  | 'rental_statement'
  | 'maintenance_update'
  | 'renewal_notice'
  | 'property_announcement'
  | 'in_person_record'
  | 'general_message';

export interface TenantCommTemplateOption {
  id: TenantCommTemplateType;
  label: string;
  shortDesc: string;
}

export const TENANT_COMM_TEMPLATE_OPTIONS: readonly TenantCommTemplateOption[] = [
  { id: 'welcome_message', label: 'Welcome Message', shortDesc: 'New tenant greeting & move-in summary' },
  { id: 'rent_reminder', label: 'Rental Payment Reminder', shortDesc: 'Upcoming monthly rent reminder' },
  { id: 'arrears_follow_up', label: 'Overdue Payment Notice', shortDesc: 'Friendly overdue balance follow-up' },
  { id: 'payment_acknowledgement', label: 'Payment Confirmation', shortDesc: 'Receipt & remaining balance notice' },
  { id: 'rental_statement', label: 'Rental Statement', shortDesc: 'Account charges, payments & balance summary' },
  { id: 'maintenance_update', label: 'Maintenance Communication', shortDesc: 'Repair status or contractor visit notice' },
  { id: 'renewal_notice', label: 'Lease Renewal Reminder', shortDesc: 'Upcoming lease expiry & renewal check-in' },
  { id: 'property_announcement', label: 'Property Announcement', shortDesc: 'Building-wide notice or schedule update' },
  { id: 'general_message', label: 'Custom Message', shortDesc: 'General notice or custom message' },
  { id: 'in_person_record', label: 'In-Person / Printed Record', shortDesc: 'Log an offline verbal or printed notice' },
] as const;

export interface TenantCommTemplateParams {
  tenantName: string;
  unitNumber: string;
  propertyName: string;
  landlordName: string;
  amountFormatted: string;
  balanceFormatted: string;
  dueDateFormatted: string;
  reference: string;
  periodLabel: string;
  leaseEndDateFormatted?: string;
  depositFormatted?: string;
  maintenanceSummary?: string;
  announcementSummary?: string;
}

interface TemplatePair {
  subject: string;
  body: string;
}

type TemplatePack = Record<TenantCommTemplateType, TemplatePair>;

export interface OnboardingRentalStrings {
  step2Title: string;
  step2Subtitle: string;
  unitLabel: string;
  unitOptionalPlaceholder: string;
  monthlyRentLabel: string;
  depositLabel: string;
  paymentDueDateLabel: string;
  dueDayHint: string;
  leaseStartDateLabel: string;
  leaseEndDateLabel: string;
  leaseEndOptionalHint: string;
  outstandingBalanceLabel: string;
  outstandingBalanceHint: string;
  additionalChargesLabel: string;
  additionalChargesHint: string;
  generateFirstChargeLabel: string;
  step3Title: string;
  step3Subtitle: string;
  tenantPreviewHeading: string;
  reviewTenantLabel: string;
  reviewLanguageLabel: string;
  reviewUnitLabel: string;
  reviewMonthlyRentLabel: string;
  reviewDepositLabel: string;
  reviewDueDayLabel: string;
  reviewLeaseDatesLabel: string;
  reviewOutstandingLabel: string;
  reviewAdditionalLabel: string;
  noUnitAssignedLabel: string;
  openEndedLeaseLabel: string;
  dayOfMonthPrefix: string;
}

function interpolate(template: string, params: Record<string, string>): string {
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (_, key: string) => params[key] ?? '');
}

const EN_ONBOARDING: OnboardingRentalStrings = {
  step2Title: 'Rental Details',
  step2Subtitle: 'Confirm the unit and rental agreement terms with the tenant.',
  unitLabel: 'Assigned Unit',
  unitOptionalPlaceholder: 'Register tenant profile only (assign unit later)',
  monthlyRentLabel: 'Monthly Rent (ZAR)',
  depositLabel: 'Security Deposit (ZAR)',
  paymentDueDateLabel: 'Payment Due Day of Month',
  dueDayHint: 'Day 1–28 of each month',
  leaseStartDateLabel: 'Lease Commencement Date',
  leaseEndDateLabel: 'Lease Expiration Date (Optional)',
  leaseEndOptionalHint: 'Leave blank for month-to-month',
  outstandingBalanceLabel: 'Outstanding Balance (ZAR, Optional)',
  outstandingBalanceHint: 'Opening balance brought forward, if applicable',
  additionalChargesLabel: 'Additional Monthly Charges (ZAR, Optional)',
  additionalChargesHint: 'Water, refuse, or parking contribution, if applicable',
  generateFirstChargeLabel: 'Generate current month rent charge automatically',
  step3Title: 'Review & Confirm',
  step3Subtitle: 'Verify all tenant and rental agreement details before saving.',
  tenantPreviewHeading: 'Tenant-Facing Agreement Summary',
  reviewTenantLabel: 'Tenant',
  reviewLanguageLabel: 'Communication Language',
  reviewUnitLabel: 'Property & Unit',
  reviewMonthlyRentLabel: 'Monthly Rent',
  reviewDepositLabel: 'Deposit',
  reviewDueDayLabel: 'Payment Due Date',
  reviewLeaseDatesLabel: 'Lease Period',
  reviewOutstandingLabel: 'Outstanding Balance',
  reviewAdditionalLabel: 'Additional Charges',
  noUnitAssignedLabel: 'No unit assigned yet (profile only)',
  openEndedLeaseLabel: 'Month-to-month',
  dayOfMonthPrefix: 'Day',
};

const ONBOARDING_DICTIONARIES: Partial<Record<TenantCommunicationLanguageCode, OnboardingRentalStrings>> = {
  en: EN_ONBOARDING,
  zu: {
    step2Title: 'Imininingwane Yokuqasha',
    step2Subtitle: 'Qinisekisa indlu kanye nemigomo yesivumelwano sokuqasha nomqashi.',
    unitLabel: 'Indlu / Iyunithi Ebelwe',
    unitOptionalPlaceholder: 'Bhalisa umqashi kuphela (indlu ingafakwa kamuva)',
    monthlyRentLabel: 'Irenti Yenyanga (ZAR)',
    depositLabel: 'Idiphozithi (ZAR)',
    paymentDueDateLabel: 'Usuku Lokukhokha Ngenyanga',
    dueDayHint: 'Usuku 1–28 lwenyanga ngayinye',
    leaseStartDateLabel: 'Usuku Lokuqala Kwesivumelwano',
    leaseEndDateLabel: 'Usuku Lokuphela Kwesivumelwano (Ongakhetha)',
    leaseEndOptionalHint: 'Shiya kungenalutho uma kuwunyanga nenyanga',
    outstandingBalanceLabel: 'Ibhalansi Esele (ZAR, Uma Ikhona)',
    outstandingBalanceHint: 'Isikweletu esedlule uma sikhona',
    additionalChargesLabel: 'Izindleko Ezengeziwe Zenyanga (ZAR, Uma Zikhona)',
    additionalChargesHint: 'Amanzi, udoti noma ukupaka uma kusebenza',
    generateFirstChargeLabel: 'Dala inkokhelo yerenti yale nyanga ngokuzenzakalelayo',
    step3Title: 'Buyekeza bese Uqinisekisa',
    step3Subtitle: 'Hlola yonke imininingwane yomqashi nesivumelwano ngaphambi kokulondoloza.',
    tenantPreviewHeading: 'Isifinyezo Sesivumelwano Somqashi',
    reviewTenantLabel: 'Umqashi',
    reviewLanguageLabel: 'Ulimi Lokuxhumana',
    reviewUnitLabel: 'Indawo kanye Neyunithi',
    reviewMonthlyRentLabel: 'Irenti Yenyanga',
    reviewDepositLabel: 'Idiphozithi',
    reviewDueDayLabel: 'Usuku Lokukhokha',
    reviewLeaseDatesLabel: 'Isikhathi Sesivumelwano',
    reviewOutstandingLabel: 'Ibhalansi Esele',
    reviewAdditionalLabel: 'Izindleko Ezengeziwe',
    noUnitAssignedLabel: 'Ayikho indlu ebelwe okwamanje',
    openEndedLeaseLabel: 'Nyanga nenyanga',
    dayOfMonthPrefix: 'Usuku',
  },
  xh: {
    step2Title: 'Iinkcukacha Zokurenta',
    step2Subtitle: 'Qinisekisa iyuniti kunye nemiqathango yesivumelwano sokuqesha nomqeshi.',
    unitLabel: 'Iyuniti Eyabelweyo',
    unitOptionalPlaceholder: 'Bhalisa umqeshi kuphela (iyuniti ingafakwa kamva)',
    monthlyRentLabel: 'Irenti Yenyanga (ZAR)',
    depositLabel: 'Idiphozithi (ZAR)',
    paymentDueDateLabel: 'Umhla Wokuhlawula Ngenyanga',
    dueDayHint: 'Umhla 1–28 wenyanga nganye',
    leaseStartDateLabel: 'Umhla Wokuqala Kwesivumelwano',
    leaseEndDateLabel: 'Umhla Wokuphela Kwesivumelwano (Ukhetho)',
    leaseEndOptionalHint: 'Shiya kungenanto ukuba yinyanga ngenyanga',
    outstandingBalanceLabel: 'Ibhalansi Esele (ZAR, Ukuba Ikhona)',
    outstandingBalanceHint: 'Imali esaseleyo ukuba ikhona',
    additionalChargesLabel: 'Iintlawulo Ezongezelelweyo Ngenyanga (ZAR)',
    additionalChargesHint: 'Amanzi, inkunkuma okanye indawo yokupaka',
    generateFirstChargeLabel: 'Yenza intlawulo yerenti yale nyanga ngokuzenzekelayo',
    step3Title: 'Hlola uze Uqinisekise',
    step3Subtitle: 'Qinisekisa zonke iinkcukacha zomqeshi nesivumelwano phambi kokugcina.',
    tenantPreviewHeading: 'Isishwankathelo Sesivumelwano Somqeshi',
    reviewTenantLabel: 'Umqeshi',
    reviewLanguageLabel: 'Ulwimi Lonxibelelwano',
    reviewUnitLabel: 'Ipropati neYuniti',
    reviewMonthlyRentLabel: 'Irenti Yenyanga',
    reviewDepositLabel: 'Idiphozithi',
    reviewDueDayLabel: 'Umhla Wokuhlawula',
    reviewLeaseDatesLabel: 'Ixesha Lesivumelwano',
    reviewOutstandingLabel: 'Ibhalansi Esele',
    reviewAdditionalLabel: 'Iintlawulo Ezongezelelweyo',
    noUnitAssignedLabel: 'Akukho yuniti yabelweyo okwangoku',
    openEndedLeaseLabel: 'Nyanga ngenyanga',
    dayOfMonthPrefix: 'Umhla',
  },
  af: {
    step2Title: 'Huurbesonderhede',
    step2Subtitle: 'Bevestig die eenheid en huurooreenkomsbepalings saam met die huurder.',
    unitLabel: 'Toegewese Eenheid',
    unitOptionalPlaceholder: 'Registreer slegs huurderprofiel (wys eenheid later toe)',
    monthlyRentLabel: 'Maandelikse Huur (ZAR)',
    depositLabel: 'Deposito (ZAR)',
    paymentDueDateLabel: 'Betaaldatum van die Maand',
    dueDayHint: 'Dag 1–28 van elke maand',
    leaseStartDateLabel: 'Aanvangsdatum van Huurkontrak',
    leaseEndDateLabel: 'Vervaldatum van Huurkontrak (Opsioneel)',
    leaseEndOptionalHint: 'Laat leeg vir maand-tot-maand',
    outstandingBalanceLabel: 'Uitstaande Balans (ZAR, Indien Van Toepassing)',
    outstandingBalanceHint: 'Vorige uitstaande balans, indien van toepassing',
    additionalChargesLabel: 'Bykomende Maandelikse Kostes (ZAR, Opsioneel)',
    additionalChargesHint: 'Water, vullisverwydering of parkering, indien van toepassing',
    generateFirstChargeLabel: 'Skep huidige maand se huurrekening outomaties',
    step3Title: 'Hersien & Bevestig',
    step3Subtitle: 'Gaan alle huurder- en huurooreenkomsbesonderhede na voordat u stoor.',
    tenantPreviewHeading: 'Huurder-opsomming van Huurooreenkoms',
    reviewTenantLabel: 'Huurder',
    reviewLanguageLabel: 'Kommunikasietaal',
    reviewUnitLabel: 'Eiendom & Eenheid',
    reviewMonthlyRentLabel: 'Maandelikse Huur',
    reviewDepositLabel: 'Deposito',
    reviewDueDayLabel: 'Betaaldatum',
    reviewLeaseDatesLabel: 'Huurtydperk',
    reviewOutstandingLabel: 'Uitstaande Balans',
    reviewAdditionalLabel: 'Bykomende Kostes',
    noUnitAssignedLabel: 'Nog geen eenheid toegewys nie',
    openEndedLeaseLabel: 'Maand-tot-maand',
    dayOfMonthPrefix: 'Dag',
  },
  am: {
    step2Title: 'የኪራይ ዝርዝሮች',
    step2Subtitle: 'የቤቱን ቁጥር እና የኪራይ ውል ዝርዝሮችን ከተከራዩ ጋር ያረጋግጡ።',
    unitLabel: 'የተመደበ ክፍል / ቤት',
    unitOptionalPlaceholder: 'የተከራይ መገለጫ ብቻ መዝግብ (ክፍል በኋላ መመደብ)',
    monthlyRentLabel: 'ወርሃዊ ኪራይ (ZAR)',
    depositLabel: 'ተቀማጭ ገንዘብ / ዲፖዚት (ZAR)',
    paymentDueDateLabel: 'የወር ክፍያ ቀን',
    dueDayHint: 'በየወሩ ከቀን 1–28',
    leaseStartDateLabel: 'የውል መጀመሪያ ቀን',
    leaseEndDateLabel: 'የውል ማብቂያ ቀን (አማራጭ)',
    leaseEndOptionalHint: 'ለወር-በወር ውል ባዶ ይተው',
    outstandingBalanceLabel: 'ቀሪ ዕዳ (ZAR፣ ካለ)',
    outstandingBalanceHint: 'ቀደም ሲል የነበረ ቀሪ ሂሳብ ካለ',
    additionalChargesLabel: 'ተጨማሪ ወርሃዊ ክፍያዎች (ZAR፣ ካለ)',
    additionalChargesHint: 'ውሃ፣ ቆሻሻ ወይም ፓርኪንግ ካለ',
    generateFirstChargeLabel: 'የዚህን ወር የኪራይ ክፍያ በራስ-ሰር አመንጭ',
    step3Title: 'ይገምግሙ እና ያረጋግጡ',
    step3Subtitle: 'ከማስቀመጥዎ በፊት የተከራዩን እና የኪራይ ውሉን ዝርዝር ያረጋግጡ።',
    tenantPreviewHeading: 'ለተከራይ የሚታይ የውል ማጠቃለያ',
    reviewTenantLabel: 'ተከራይ',
    reviewLanguageLabel: 'የመግባቢያ ቋንቋ',
    reviewUnitLabel: 'ንብረት እና ክፍል',
    reviewMonthlyRentLabel: 'ወርሃዊ ኪራይ',
    reviewDepositLabel: 'ተቀማጭ ገንዘብ',
    reviewDueDayLabel: 'የክፍያ ቀን',
    reviewLeaseDatesLabel: 'የውል ጊዜ',
    reviewOutstandingLabel: 'ቀሪ ዕዳ',
    reviewAdditionalLabel: 'ተጨማሪ ክፍያዎች',
    noUnitAssignedLabel: 'ገና ክፍል አልተመደበም',
    openEndedLeaseLabel: 'ወር-በወር',
    dayOfMonthPrefix: 'ቀን',
  },
  ti: {
    step2Title: 'ዝርዝር ክራይ',
    step2Subtitle: 'ዝርዝር ገዛን ስምምዕ ክራይን ምስ ተኻራዪ ኣረጋግጹ።',
    unitLabel: 'ዝተመደበ ክፍሊ / ገዛ',
    unitOptionalPlaceholder: 'ፕሮፋይል ተኻራዪ ጥራይ መዝግብ (ክፍሊ ደሓር ምምዳብ)',
    monthlyRentLabel: 'ወርሓዊ ክራይ (ZAR)',
    depositLabel: 'ተቐማጢ ገንዘብ / ዲፖዚት (ZAR)',
    paymentDueDateLabel: 'መዓልቲ ክፍሊት ወርሒ',
    dueDayHint: 'ኣብ ነፍሲ ወከፍ ወርሒ ካብ 1–28',
    leaseStartDateLabel: 'መጀመሪ ዕለት ውዕል',
    leaseEndDateLabel: 'መወዳእታ ዕለት ውዕል (ኣማራጺ)',
    leaseEndOptionalHint: 'ንወርሒ ብወርሒ ባዶ ግደፎ',
    outstandingBalanceLabel: 'ዝተረፈ ዕዳ (ZAR፣ እንተሃልዩ)',
    outstandingBalanceHint: 'ቅድሚ ሕጂ ዝነበረ ቀሪ ሕሳብ እንተሃልዩ',
    additionalChargesLabel: 'ተወሳኺ ወርሓዊ ክፍሊት (ZAR፣ እንተሃልዩ)',
    additionalChargesHint: 'ማይ፣ ጓሓፍ ወይ ፓርኪንግ እንተሃልዩ',
    generateFirstChargeLabel: 'ናይዚ ወርሒ ክፍሊት ክራይ ብርእሱ ኣውጽእ',
    step3Title: 'መርምርን ኣረጋግጽን',
    step3Subtitle: 'ቅድሚ ምዕቃብ ኩሉ ዝርዝር ተኻራዪን ስምምዕ ክራይን ኣረጋግጹ።',
    tenantPreviewHeading: 'ንተኻራዪ ዝቐርብ ጽማቕ ስምምዕ',
    reviewTenantLabel: 'ተኻራዪ',
    reviewLanguageLabel: 'ቋንቋ ርክብ',
    reviewUnitLabel: 'ንብረትን ክፍልን',
    reviewMonthlyRentLabel: 'ወርሓዊ ክራይ',
    reviewDepositLabel: 'ተቐማጢ ገንዘብ',
    reviewDueDayLabel: 'ዕለት ክፍሊት',
    reviewLeaseDatesLabel: 'ግዜ ውዕል',
    reviewOutstandingLabel: 'ዝተረፈ ዕዳ',
    reviewAdditionalLabel: 'ተወሳኺ ክፍሊት',
    noUnitAssignedLabel: 'ገና ክፍሊ ኣይተመደበን',
    openEndedLeaseLabel: 'ወርሒ ብወርሒ',
    dayOfMonthPrefix: 'መዓልቲ',
  },
  om: {
    step2Title: 'Bal’ina Kiraa',
    step2Subtitle: 'Kutaa fi haala waliigaltee kiraa kireeffataa waliin mirkaneessi.',
    unitLabel: 'Kutaa Ramadame',
    unitOptionalPlaceholder: 'Piroofaayilii kireeffataa qofa galmeessi (kutaa booda ramadi)',
    monthlyRentLabel: 'Kiraa Ji’aa (ZAR)',
    depositLabel: 'Maallaqa Qabsiisaa / Dipoozitii (ZAR)',
    paymentDueDateLabel: 'Guyyaa Kaffaltii Ji’aa',
    dueDayHint: 'Guyyaa 1–28 ji’a hundaa',
    leaseStartDateLabel: 'Guyyaa Jalqabaa Waliigaltee',
    leaseEndDateLabel: 'Guyyaa Xumuraa Waliigaltee (Filannoo)',
    leaseEndOptionalHint: 'Ji’aa ji’atti yoo ta’e duwwaa dhiisi',
    outstandingBalanceLabel: 'Haftee Kaffaltii (ZAR, Yoo Jiraate)',
    outstandingBalanceHint: 'Idaa kanaan dura hafe yoo jiraate',
    additionalChargesLabel: 'Kaffaltii Dabalataa Ji’aa (ZAR, Yoo Jiraate)',
    additionalChargesHint: 'Bishaan, qulqullina yookaan paarkiingii yoo jiraate',
    generateFirstChargeLabel: 'Kaffaltii kiraa ji’a kanaa ofumaan uumi',
    step3Title: 'Ilaaliitii Mirkaneessi',
    step3Subtitle: 'Otoo hin olkaa’in odeeffannoo kireeffataa fi waliigaltee mirkaneessi.',
    tenantPreviewHeading: 'Cuunfaa Waliigaltee Kireeffataa',
    reviewTenantLabel: 'Kireeffataa',
    reviewLanguageLabel: 'Afaan Quunnamtii',
    reviewUnitLabel: 'Qabeenyaa fi Kutaa',
    reviewMonthlyRentLabel: 'Kiraa Ji’aa',
    reviewDepositLabel: 'Maallaqa Qabsiisaa',
    reviewDueDayLabel: 'Guyyaa Kaffaltii',
    reviewLeaseDatesLabel: 'Yeroo Waliigaltee',
    reviewOutstandingLabel: 'Haftee Kaffaltii',
    reviewAdditionalLabel: 'Kaffaltii Dabalataa',
    noUnitAssignedLabel: 'Kutaan ammaaf hin ramadamne',
    openEndedLeaseLabel: 'Ji’aa ji’atti',
    dayOfMonthPrefix: 'Guyyaa',
  },
  sn: {
    step2Title: 'Ruzivo rweKuroja',
    step2Subtitle: 'Simbisai imba nemitemo yechibvumirano chekuroja nemuroji.',
    unitLabel: 'Imba / Yuniti Yakapiwa',
    unitOptionalPlaceholder: 'Nyoresa muroji chete (imba inogona kupiwa gare gare)',
    monthlyRentLabel: 'Rendi Yemwedzi (ZAR)',
    depositLabel: 'Dhipoziti (ZAR)',
    paymentDueDateLabel: 'Zuva Rekubhadhara Pamwedzi',
    dueDayHint: 'Zuva 1–28 remwedzi wega wega',
    leaseStartDateLabel: 'Zuva Rekutanga Kwechibvumirano',
    leaseEndDateLabel: 'Zuva Rekupera Kwechibvumirano (Sarudzo)',
    leaseEndOptionalHint: 'Siya isina chinhu kana kuri kwemwedzi nemwedzi',
    outstandingBalanceLabel: 'Mari Yasara (ZAR, Kana Iripo)',
    outstandingBalanceHint: 'Chikwereti chapfuura kana chiripo',
    additionalChargesLabel: 'Mimwe Miripo Yemwedzi (ZAR, Kana Iripo)',
    additionalChargesHint: 'Mvura, marara kana paki kana zvichishanda',
    generateFirstChargeLabel: 'Gadzira muripo werendi yemwedzi uno wega',
    step3Title: 'Ongorora uye Simbisa',
    step3Subtitle: 'Tarisa ruzivo rwese rwemuroji nechibvumirano usati wachengetedza.',
    tenantPreviewHeading: 'Pfupiso Yechibvumirano Yemuroji',
    reviewTenantLabel: 'Muroji',
    reviewLanguageLabel: 'Mutauro Wekutaurirana',
    reviewUnitLabel: 'Chivakwa neYuniti',
    reviewMonthlyRentLabel: 'Rendi Yemwedzi',
    reviewDepositLabel: 'Dhipoziti',
    reviewDueDayLabel: 'Zuva Rekubhadhara',
    reviewLeaseDatesLabel: 'Nguva Yechibvumirano',
    reviewOutstandingLabel: 'Mari Yasara',
    reviewAdditionalLabel: 'Mimwe Miripo',
    noUnitAssignedLabel: 'Hapana yuniti yakapiwa parizvino',
    openEndedLeaseLabel: 'Mwedzi nemwedzi',
    dayOfMonthPrefix: 'Zuva',
  },
  st: {
    step2Title: 'Lintlha tsa Khiriso',
    step2Subtitle: 'Netefatsa ntlo le dipehelo tsa tumellano ya khiriso le mohiri.',
    unitLabel: 'Ntlo / Yuniti e Abetsweng',
    unitOptionalPlaceholder: 'Ngodisa mohiri feela (ntlo e ka abuwa hamorao)',
    monthlyRentLabel: 'Rente ya Kgwedi (ZAR)',
    depositLabel: 'Depositi (ZAR)',
    paymentDueDateLabel: 'Letsatsi la Tefo la Kgwedi',
    dueDayHint: 'Letsatsi la 1–28 la kgwedi e nngwe le e nngwe',
    leaseStartDateLabel: 'Letsatsi la Qalo la Tumellano',
    leaseEndDateLabel: 'Letsatsi la Qetello la Tumellano (Boikgethelo)',
    leaseEndOptionalHint: 'Tlohela ho se na letho bakeng sa kgwedi le kgwedi',
    outstandingBalanceLabel: 'Sekoloto se Saletseng (ZAR, Haeba se Teng)',
    outstandingBalanceHint: 'Tjhelete e saletseng ya nakong e fetileng',
    additionalChargesLabel: 'Ditefiso tse Eketsehileng tsa Kgwedi (ZAR)',
    additionalChargesHint: 'Metsi, dithole kapa ho paka haeba ho sebetsa',
    generateFirstChargeLabel: 'Hlahisa tefiso ya rente ya kgwedi ena ka boiketsetso',
    step3Title: 'Hlahloba o be o Netefatse',
    step3Subtitle: 'Netefatsa lintlha tsohle tsa mohiri le tumellano pele o boloka.',
    tenantPreviewHeading: 'Kakaretso ya Tumellano ya Mohiri',
    reviewTenantLabel: 'Mohiri',
    reviewLanguageLabel: 'Puo ya Puisano',
    reviewUnitLabel: 'Thepa le Yuniti',
    reviewMonthlyRentLabel: 'Rente ya Kgwedi',
    reviewDepositLabel: 'Depositi',
    reviewDueDayLabel: 'Letsatsi la Tefo',
    reviewLeaseDatesLabel: 'Nako ya Tumellano',
    reviewOutstandingLabel: 'Sekoloto se Saletseng',
    reviewAdditionalLabel: 'Ditefiso tse Eketsehileng',
    noUnitAssignedLabel: 'Ha ho yuniti e abetsweng ha jwale',
    openEndedLeaseLabel: 'Kgwedi le kgwedi',
    dayOfMonthPrefix: 'Letsatsi',
  },
  tn: {
    step2Title: 'Dintlha tsa Khiriso',
    step2Subtitle: 'Netefatsa ntlo le dipeelo tsa tumalano ya khiriso le mohiri.',
    unitLabel: 'Ntlo / Yuniti e e Abilweng',
    unitOptionalPlaceholder: 'Kwadisa mohiri fela (ntlo e ka abiwa morago)',
    monthlyRentLabel: 'Rente ya Kgwedi (ZAR)',
    depositLabel: 'Dipositi (ZAR)',
    paymentDueDateLabel: 'Letsatsi la Tuelo la Kgwedi',
    dueDayHint: 'Letsatsi la 1–28 la kgwedi nngwe le nngwe',
    leaseStartDateLabel: 'Letsatsi la Tshimologo la Tumalano',
    leaseEndDateLabel: 'Letsatsi la Bokhutlo la Tumalano (Boikgethelo)',
    leaseEndOptionalHint: 'Tlogela go sena sepe fa e le kgwedi le kgwedi',
    outstandingBalanceLabel: 'Madi a a Saletseng (ZAR, Fa a le Teng)',
    outstandingBalanceHint: 'Sekoloto se se fetileng fa se le teng',
    additionalChargesLabel: 'Dituelo tse di Okeditsweng tsa Kgwedi (ZAR)',
    additionalChargesHint: 'Metsi, matlakala kgotsa go emisa koloi',
    generateFirstChargeLabel: 'Dira tuelo ya rente ya kgwedi eno ka boyone',
    step3Title: 'Sekaseka o bo o Netefatse',
    step3Subtitle: 'Netefatsa dintlha tsotlhe tsa mohiri le tumalano pele o boloka.',
    tenantPreviewHeading: 'Tshobokanyo ya Tumalano ya Mohiri',
    reviewTenantLabel: 'Mohiri',
    reviewLanguageLabel: 'Puo ya Puisano',
    reviewUnitLabel: 'Kago le Yuniti',
    reviewMonthlyRentLabel: 'Rente ya Kgwedi',
    reviewDepositLabel: 'Dipositi',
    reviewDueDayLabel: 'Letsatsi la Tuelo',
    reviewLeaseDatesLabel: 'Paka ya Tumalano',
    reviewOutstandingLabel: 'Madi a a Saletseng',
    reviewAdditionalLabel: 'Dituelo tse di Okeditsweng',
    noUnitAssignedLabel: 'Ga go na yuniti e e abilweng jaanong',
    openEndedLeaseLabel: 'Kgwedi le kgwedi',
    dayOfMonthPrefix: 'Letsatsi',
  },
  so: {
    step2Title: 'Faahfaahinta Kirada',
    step2Subtitle: 'La xaqiiji guriga iyo shuruudaha heshiiska kirada kiraystaha.',
    unitLabel: 'Qolka / Guriga la Siiyay',
    unitOptionalPlaceholder: 'Diiwaangeli kiraystaha oo keliya (guriga gadaal ka dooro)',
    monthlyRentLabel: 'Kirada Bisha (ZAR)',
    depositLabel: 'Damaanadda / Dhiboositiga (ZAR)',
    paymentDueDateLabel: 'Maalinta Bixinta Bisha',
    dueDayHint: 'Maalinta 1–28 ee bil kasta',
    leaseStartDateLabel: 'Taariikhda Bilaabashada Heshiiska',
    leaseEndDateLabel: 'Taariikhda Dhammaadka Heshiiska (Ikhtiyaari)',
    leaseEndOptionalHint: 'Banaan u daa haddii uu yahay bil-bil',
    outstandingBalanceLabel: 'Haraaga Baaqiga ah (ZAR, Haddii uu Jiro)',
    outstandingBalanceHint: 'Deynta hore haddii ay jirto',
    additionalChargesLabel: 'Kharashaadka Dheeraadka ah ee Bisha (ZAR)',
    additionalChargesHint: 'Biyo, qashin ama baarkin haddii ay khuseeyaan',
    generateFirstChargeLabel: 'Si toos ah u samee biilka kirada bishan',
    step3Title: 'Dib u Eeg oo Xaqiiji',
    step3Subtitle: 'Hubi dhammaan macluumaadka kiraystaha iyo heshiiska ka hor intaadan kaydin.',
    tenantPreviewHeading: 'Soo Koobidda Heshiiska Kiraystaha',
    reviewTenantLabel: 'Kiraystaha',
    reviewLanguageLabel: 'Luqadda Isgaarsiinta',
    reviewUnitLabel: 'Dhismaha & Qolka',
    reviewMonthlyRentLabel: 'Kirada Bisha',
    reviewDepositLabel: 'Damaanadda',
    reviewDueDayLabel: 'Maalinta Bixinta',
    reviewLeaseDatesLabel: 'Muddada Heshiiska',
    reviewOutstandingLabel: 'Haraaga Baaqiga ah',
    reviewAdditionalLabel: 'Kharashaadka Dheeraadka ah',
    noUnitAssignedLabel: 'Weli guri lama xirin',
    openEndedLeaseLabel: 'Bil-bil',
    dayOfMonthPrefix: 'Maalinta',
  },
  ar: {
    step2Title: 'تفاصيل الإيجار',
    step2Subtitle: 'تأكيد الوحدة وشروط عقد الإيجار مع المستأجر.',
    unitLabel: 'الوحدة المخصصة',
    unitOptionalPlaceholder: 'تسجيل ملف المستأجر فقط (تخصيص الوحدة لاحقاً)',
    monthlyRentLabel: 'الإيجار الشهري (ZAR)',
    depositLabel: 'مبلغ التأمين (ZAR)',
    paymentDueDateLabel: 'يوم استحقاق الدفع الشهري',
    dueDayHint: 'اليوم 1–28 من كل شهر',
    leaseStartDateLabel: 'تاريخ بدء عقد الإيجار',
    leaseEndDateLabel: 'تاريخ انتهاء عقد الإيجار (اختياري)',
    leaseEndOptionalHint: 'اتركه فارغاً للإيجار الشهري المفتوح',
    outstandingBalanceLabel: 'الرصيد المستحق السابق (ZAR، إن وجد)',
    outstandingBalanceHint: 'أي رصيد مرحّل من فترة سابقة',
    additionalChargesLabel: 'رسوم شهرية إضافية (ZAR، اختياري)',
    additionalChargesHint: 'المياه أو النظافة أو موقف السيارة إن وجدت',
    generateFirstChargeLabel: 'إنشاء فاتورة إيجار الشهر الحالي تلقائياً',
    step3Title: 'المراجعة والتأكيد',
    step3Subtitle: 'يرجى مراجعة بيانات المستأجر وعقد الإيجار قبل الحفظ.',
    tenantPreviewHeading: 'ملخص الاتفاقية للمستأجر',
    reviewTenantLabel: 'المستأجر',
    reviewLanguageLabel: 'لغة التواصل',
    reviewUnitLabel: 'العقار والوحدة',
    reviewMonthlyRentLabel: 'الإيجار الشهري',
    reviewDepositLabel: 'مبلغ التأمين',
    reviewDueDayLabel: 'تاريخ الاستحقاق',
    reviewLeaseDatesLabel: 'مدة العقد',
    reviewOutstandingLabel: 'الرصيد المستحق',
    reviewAdditionalLabel: 'رسوم إضافية',
    noUnitAssignedLabel: 'لم يتم تخصيص وحدة بعد',
    openEndedLeaseLabel: 'شهري مفتوح',
    dayOfMonthPrefix: 'يوم',
  },
};

const EN_TEMPLATES: TemplatePack = {
  welcome_message: {
    subject: 'Welcome to {propertyName} — {unitNumber}',
    body: 'Hello {tenantName}, welcome to {propertyName} ({unitNumber}). Your monthly rent is {amountFormatted}, due on {dueDateFormatted}. Deposit recorded: {depositFormatted}. Reference: {reference}. — {landlordName}',
  },
  rent_reminder: {
    subject: '{periodLabel} Rent Reminder — {unitNumber}',
    body: 'Hello {tenantName}, this is a friendly reminder from {landlordName} regarding {unitNumber} at {propertyName}. Your rent for {periodLabel} ({amountFormatted}) is due on {dueDateFormatted}. Current balance due: {balanceFormatted}. Reference: {reference}.',
  },
  arrears_follow_up: {
    subject: 'Overdue Rent Notice — {unitNumber}',
    body: 'Hello {tenantName}, your rental account for {unitNumber} ({propertyName}) has an overdue balance of {balanceFormatted} (due {dueDateFormatted}). Please arrange payment using reference {reference} or contact {landlordName} to confirm a payment arrangement.',
  },
  payment_acknowledgement: {
    subject: 'Payment Confirmation — {unitNumber}',
    body: 'Thank you {tenantName}. {landlordName} has confirmed your payment of {amountFormatted} for {unitNumber} ({propertyName}). Updated balance: {balanceFormatted}. Reference: {reference}.',
  },
  rental_statement: {
    subject: '{periodLabel} Rental Statement — {unitNumber}',
    body: 'Rental Statement for {tenantName} ({unitNumber}, {propertyName}) — Period: {periodLabel}. Monthly rent: {amountFormatted}. Current balance due: {balanceFormatted}. Due date: {dueDateFormatted}. Reference: {reference}. — {landlordName}',
  },
  maintenance_update: {
    subject: 'Maintenance Update — {unitNumber}',
    body: 'Hello {tenantName}, update from {landlordName} regarding maintenance at {unitNumber} ({propertyName}): {maintenanceSummary}. Please reply with a convenient access time.',
  },
  renewal_notice: {
    subject: 'Lease Renewal Reminder — {unitNumber}',
    body: 'Hello {tenantName}, your lease for {unitNumber} ({propertyName}) is scheduled for renewal review on {leaseEndDateFormatted}. Monthly rent: {amountFormatted}. Please contact {landlordName} to confirm your renewal preference.',
  },
  property_announcement: {
    subject: 'Property Notice — {propertyName}',
    body: 'Notice for {tenantName} ({unitNumber}, {propertyName}): {announcementSummary}. Thank you for your cooperation. — {landlordName}',
  },
  in_person_record: {
    subject: 'In-Person Communication Record — {unitNumber}',
    body: 'In-person notice logged for {tenantName} ({unitNumber}, {propertyName}). Current balance: {balanceFormatted}. Reference: {reference}.',
  },
  general_message: {
    subject: 'Message from {landlordName} — {unitNumber}',
    body: 'Hello {tenantName}, message from {landlordName} regarding {unitNumber} ({propertyName}). Please get in touch at your earliest convenience. Reference: {reference}.',
  },
};

const COMM_TEMPLATES: Partial<Record<TenantCommunicationLanguageCode, TemplatePack>> = {
  en: EN_TEMPLATES,
  zu: {
    welcome_message: {
      subject: 'Siyakwamukela e-{propertyName} — {unitNumber}',
      body: 'Sawubona {tenantName}, siyakwamukela e-{propertyName} ({unitNumber}). Irenti yakho yenyanga ngu-{amountFormatted}, ikhokhwa ngomhlaka-{dueDateFormatted}. Idiphozithi erekhodiwe: {depositFormatted}. Inkomba: {reference}. — {landlordName}',
    },
    rent_reminder: {
      subject: 'Isikhumbuzo Serenti ye-{periodLabel} — {unitNumber}',
      body: 'Sawubona {tenantName}, lesi yisikhumbuzo esivela ku-{landlordName} mayelana ne-{unitNumber} e-{propertyName}. Irenti yakho ye-{periodLabel} ({amountFormatted}) ifuneka ngomhlaka-{dueDateFormatted}. Ibhalansi esele: {balanceFormatted}. Inkomba: {reference}.',
    },
    arrears_follow_up: {
      subject: 'Isaziso Serenti Esedlulile — {unitNumber}',
      body: 'Sawubona {tenantName}, i-akhawunti yakho yerenti ye-{unitNumber} ({propertyName}) inebhalansi esedlule isikhathi engu-{balanceFormatted} (usuku lokukhokha: {dueDateFormatted}). Sicela ukhokhe usebenzisa inkomba {reference} noma uxhumane no-{landlordName}.',
    },
    payment_acknowledgement: {
      subject: 'Ukuqinisekiswa Kwenkokhelo — {unitNumber}',
      body: 'Siyabonga {tenantName}. U-{landlordName} uqinisekisile inkokhelo yakho engu-{amountFormatted} ye-{unitNumber} ({propertyName}). Ibhalansi esele manje: {balanceFormatted}. Inkomba: {reference}.',
    },
    rental_statement: {
      subject: 'Isitatimende Serenti ye-{periodLabel} — {unitNumber}',
      body: 'Isitatimende Serenti sika-{tenantName} ({unitNumber}, {propertyName}) — Isikhathi: {periodLabel}. Irenti yenyanga: {amountFormatted}. Ibhalansi esele: {balanceFormatted}. Usuku lokukhokha: {dueDateFormatted}. Inkomba: {reference}. — {landlordName}',
    },
    maintenance_update: {
      subject: 'Isaziso Sokulungiswa — {unitNumber}',
      body: 'Sawubona {tenantName}, ulwazi oluvela ku-{landlordName} mayelana nokulungiswa e-{unitNumber} ({propertyName}): {maintenanceSummary}. Sicela usazise isikhathi esikulungele.',
    },
    renewal_notice: {
      subject: 'Isikhumbuzo Sokuvuselela Isivumelwano — {unitNumber}',
      body: 'Sawubona {tenantName}, isivumelwano sakho sokuqasha se-{unitNumber} ({propertyName}) sizobuyekezwa ngomhlaka-{leaseEndDateFormatted}. Irenti yenyanga: {amountFormatted}. Sicela uxhumane no-{landlordName} ukuqinisekisa ukuvuselela.',
    },
    property_announcement: {
      subject: 'Isimemezelo Sendawo — {propertyName}',
      body: 'Isaziso ku-{tenantName} ({unitNumber}, {propertyName}): {announcementSummary}. Siyabonga ngokubambisana kwakho. — {landlordName}',
    },
    in_person_record: {
      subject: 'Irekhodi Lengxoxo Yobuso Nobuso — {unitNumber}',
      body: 'Kurekhodwe ingxoxo yobuso nobuso no-{tenantName} ({unitNumber}, {propertyName}). Ibhalansi yamanje: {balanceFormatted}. Inkomba: {reference}.',
    },
    general_message: {
      subject: 'Umlayezo ovela ku-{landlordName} — {unitNumber}',
      body: 'Sawubona {tenantName}, umlayezo ovela ku-{landlordName} mayelana ne-{unitNumber} ({propertyName}). Sicela uxhumane nathi uma uthola ithuba. Inkomba: {reference}.',
    },
  },
  xh: {
    welcome_message: {
      subject: 'Wamkelekile e-{propertyName} — {unitNumber}',
      body: 'Molo {tenantName}, wamkelekile e-{propertyName} ({unitNumber}). Irenti yakho yenyanga yi-{amountFormatted}, ihlawulwa ngomhla we-{dueDateFormatted}. Idiphozithi ebhalisiweyo: {depositFormatted}. Inombolo yereferensi: {reference}. — {landlordName}',
    },
    rent_reminder: {
      subject: 'Isikhumbuzo Serenti ye-{periodLabel} — {unitNumber}',
      body: 'Molo {tenantName}, esi sisikhumbuzo esivela ku-{landlordName} malunga ne-{unitNumber} e-{propertyName}. Irenti yakho ye-{periodLabel} ({amountFormatted}) ifuneka ngomhla we-{dueDateFormatted}. Ibhalansi eseleyo: {balanceFormatted}. Ireferensi: {reference}.',
    },
    arrears_follow_up: {
      subject: 'Isaziso Serenti Edlulileyo — {unitNumber}',
      body: 'Molo {tenantName}, iakhawunti yakho yerenti ye-{unitNumber} ({propertyName}) inebhalansi edlulileyo eyi-{balanceFormatted} (umhla: {dueDateFormatted}). Nceda uhlawule usebenzisa ireferensi {reference} okanye uqhagamshelane no-{landlordName}.',
    },
    payment_acknowledgement: {
      subject: 'Isiqinisekiso Sentlawulo — {unitNumber}',
      body: 'Enkosi {tenantName}. U-{landlordName} uyiqinisekisile intlawulo yakho eyi-{amountFormatted} ye-{unitNumber} ({propertyName}). Ibhalansi entsha: {balanceFormatted}. Ireferensi: {reference}.',
    },
    rental_statement: {
      subject: 'Ingxelo Yerenti ye-{periodLabel} — {unitNumber}',
      body: 'Ingxelo Yerenti ka-{tenantName} ({unitNumber}, {propertyName}) — Ixesha: {periodLabel}. Irenti yenyanga: {amountFormatted}. Ibhalansi eseleyo: {balanceFormatted}. Umhla wokuhlawula: {dueDateFormatted}. Ireferensi: {reference}. — {landlordName}',
    },
    maintenance_update: {
      subject: 'Isaziso Solungiso — {unitNumber}',
      body: 'Molo {tenantName}, ingxelo evela ku-{landlordName} malunga nolungiso e-{unitNumber} ({propertyName}): {maintenanceSummary}. Nceda uphendule ngexesha elikufaneleyo.',
    },
    renewal_notice: {
      subject: 'Isikhumbuzo Sohlaziyo Lwesivumelwano — {unitNumber}',
      body: 'Molo {tenantName}, isivumelwano sakho sokuqesha se-{unitNumber} ({propertyName}) silungiselelwe uhlaziyo ngomhla we-{leaseEndDateFormatted}. Irenti yenyanga: {amountFormatted}. Nceda uqhagamshelane no-{landlordName}.',
    },
    property_announcement: {
      subject: 'Isaziso Sepropati — {propertyName}',
      body: 'Isaziso ku-{tenantName} ({unitNumber}, {propertyName}): {announcementSummary}. Enkosi ngentsebenziswano yakho. — {landlordName}',
    },
    in_person_record: {
      subject: 'Ingxelo Yonxibelelwano Ngobuso — {unitNumber}',
      body: 'Kurekhodwe unxibelelwano ngobuso no-{tenantName} ({unitNumber}, {propertyName}). Ibhalansi yangoku: {balanceFormatted}. Ireferensi: {reference}.',
    },
    general_message: {
      subject: 'Umyalezo ovela ku-{landlordName} — {unitNumber}',
      body: 'Molo {tenantName}, umyalezo ovela ku-{landlordName} malunga ne-{unitNumber} ({propertyName}). Nceda uqhagamshelane nathi ngokukhawuleza. Ireferensi: {reference}.',
    },
  },
  af: {
    welcome_message: {
      subject: 'Welkom by {propertyName} — {unitNumber}',
      body: 'Goeiedag {tenantName}, welkom by {propertyName} ({unitNumber}). U maandelikse huur is {amountFormatted}, betaalbaar op {dueDateFormatted}. Deposito aangeteken: {depositFormatted}. Verwysing: {reference}. — {landlordName}',
    },
    rent_reminder: {
      subject: '{periodLabel} Huurherinnering — {unitNumber}',
      body: 'Goeiedag {tenantName}, dit is ’n vriendelike herinnering van {landlordName} rakende {unitNumber} by {propertyName}. U huur vir {periodLabel} ({amountFormatted}) is betaalbaar op {dueDateFormatted}. Huidige balans verskuldig: {balanceFormatted}. Verwysing: {reference}.',
    },
    arrears_follow_up: {
      subject: 'Agterstallige Huurkennisgewing — {unitNumber}',
      body: 'Goeiedag {tenantName}, u huurrekening vir {unitNumber} ({propertyName}) toon ’n agterstallige balans van {balanceFormatted} (vervaldatum {dueDateFormatted}). Reël asseblief betaling met verwysing {reference} of kontak {landlordName}.',
    },
    payment_acknowledgement: {
      subject: 'Betalingsbevestiging — {unitNumber}',
      body: 'Dankie {tenantName}. {landlordName} bevestig ontvangs van u betaling van {amountFormatted} vir {unitNumber} ({propertyName}). Opgedateerde balans: {balanceFormatted}. Verwysing: {reference}.',
    },
    rental_statement: {
      subject: '{periodLabel} Huurstaat — {unitNumber}',
      body: 'Huurstaat vir {tenantName} ({unitNumber}, {propertyName}) — Tydperk: {periodLabel}. Maandelikse huur: {amountFormatted}. Huidige balans verskuldig: {balanceFormatted}. Betaaldatum: {dueDateFormatted}. Verwysing: {reference}. — {landlordName}',
    },
    maintenance_update: {
      subject: 'Onderhoudskennisgewing — {unitNumber}',
      body: 'Goeiedag {tenantName}, opdatering van {landlordName} oor onderhoud by {unitNumber} ({propertyName}): {maintenanceSummary}. Laat weet asseblief wanneer toegang gerieflik is.',
    },
    renewal_notice: {
      subject: 'Huurhernuwing Herinnering — {unitNumber}',
      body: 'Goeiedag {tenantName}, u huurooreenkoms vir {unitNumber} ({propertyName}) kom vir hernuwing op {leaseEndDateFormatted}. Maandelikse huur: {amountFormatted}. Kontak asseblief vir {landlordName} om u hernuwing te bevestig.',
    },
    property_announcement: {
      subject: 'Eiendomskennisgewing — {propertyName}',
      body: 'Kennisgewing vir {tenantName} ({unitNumber}, {propertyName}): {announcementSummary}. Dankie vir u samewerking. — {landlordName}',
    },
    in_person_record: {
      subject: 'Persoonlike Kommunikasierekord — {unitNumber}',
      body: 'Persoonlike kennisgewing aangeteken vir {tenantName} ({unitNumber}, {propertyName}). Huidige balans: {balanceFormatted}. Verwysing: {reference}.',
    },
    general_message: {
      subject: 'Boodskap van {landlordName} — {unitNumber}',
      body: 'Goeiedag {tenantName}, boodskap van {landlordName} rakende {unitNumber} ({propertyName}). Kontak ons asseblief sodra dit u pas. Verwysing: {reference}.',
    },
  },
  am: {
    welcome_message: {
      subject: 'እንኳን ወደ {propertyName} ({unitNumber}) በደህና መጡ',
      body: 'ሰላም {tenantName}፣ እንኳን ወደ {propertyName} ({unitNumber}) በደህና መጡ። ወርሃዊ ኪራይዎ {amountFormatted} ሲሆን የክፍያ ቀኑ {dueDateFormatted} ነው። የተመዘገበ ተቀማጭ ገንዘብ፦ {depositFormatted}። ማጣቀሻ፦ {reference}። — {landlordName}',
    },
    rent_reminder: {
      subject: 'የ{periodLabel} የኪራይ ክፍያ ማስታወሻ — {unitNumber}',
      body: 'ሰላም {tenantName}፣ ከ{landlordName} ስለ {unitNumber} ({propertyName}) የኪራይ ማስታወሻ ነው። የ{periodLabel} ኪራይዎ ({amountFormatted}) እስከ {dueDateFormatted} መከፈል አለበት። አሁን ያለው ቀሪ ሂሳብ፦ {balanceFormatted}። ማጣቀሻ፦ {reference}።',
    },
    arrears_follow_up: {
      subject: 'ያለፈበት የኪራይ ክፍያ ማሳሰቢያ — {unitNumber}',
      body: 'ሰላም {tenantName}፣ የ{unitNumber} ({propertyName}) የኪራይ ሂሳብዎ ጊዜው ያለፈበት {balanceFormatted} ቀሪ አለው (የክፍያ ቀን፦ {dueDateFormatted})። እባክዎ በማጣቀሻ {reference} ይክፈሉ ወይም {landlordName}ን ያነጋግሩ።',
    },
    payment_acknowledgement: {
      subject: 'የክፍያ ማረጋገጫ — {unitNumber}',
      body: 'እናመሰግናለን {tenantName}። {landlordName} ለ{unitNumber} ({propertyName}) የከፈሉትን {amountFormatted} አረጋግጧል። ቀሪ ሂሳብ፦ {balanceFormatted}። ማጣቀሻ፦ {reference}።',
    },
    rental_statement: {
      subject: 'የ{periodLabel} የኪራይ ሂሳብ መግለጫ — {unitNumber}',
      body: 'የ{tenantName} ({unitNumber}፣ {propertyName}) የኪራይ ሂሳብ መግለጫ — ወቅት፦ {periodLabel}። ወርሃዊ ኪራይ፦ {amountFormatted}። ቀሪ ሂሳብ፦ {balanceFormatted}። የክፍያ ቀን፦ {dueDateFormatted}። ማጣቀሻ፦ {reference}። — {landlordName}',
    },
    maintenance_update: {
      subject: 'የጥገና መረጃ — {unitNumber}',
      body: 'ሰላም {tenantName}፣ ከ{landlordName} ስለ {unitNumber} ({propertyName}) ጥገና መረጃ፦ {maintenanceSummary}። እባክዎ የሚመችዎትን ሰዓት ያሳውቁን።',
    },
    renewal_notice: {
      subject: 'የኪራይ ውል እድሳት ማስታወሻ — {unitNumber}',
      body: 'ሰላም {tenantName}፣ የ{unitNumber} ({propertyName}) የኪራይ ውልዎ በ{leaseEndDateFormatted} ለእድሳት ይገመገማል። ወርሃዊ ኪራይ፦ {amountFormatted}። እባክዎ {landlordName}ን ያነጋግሩ።',
    },
    property_announcement: {
      subject: 'የህንፃ ማስታወቂያ — {propertyName}',
      body: 'ለ{tenantName} ({unitNumber}፣ {propertyName}) ማስታወቂያ፦ {announcementSummary}። ስለ ትብብርዎ እናመሰግናለን። — {landlordName}',
    },
    in_person_record: {
      subject: 'በአካል የተሰጠ ማስታወሻ መዝገብ — {unitNumber}',
      body: 'ከ{tenantName} ({unitNumber}፣ {propertyName}) ጋር በአካል የተደረገ ግንኙነት ተመዝግቧል። ቀሪ ሂሳብ፦ {balanceFormatted}። ማጣቀሻ፦ {reference}።',
    },
    general_message: {
      subject: 'ከ{landlordName} የተላከ መልዕክት — {unitNumber}',
      body: 'ሰላም {tenantName}፣ ከ{landlordName} ስለ {unitNumber} ({propertyName}) መልዕክት ነው። እባክዎ በሚመችዎት ጊዜ ያነጋግሩን። ማጣቀሻ፦ {reference}።',
    },
  },
  ti: {
    welcome_message: {
      subject: 'እንቋዕ ናብ {propertyName} ({unitNumber}) ብደሓን መጻእኩም',
      body: 'ሰላም {tenantName}፣ እንቋዕ ናብ {propertyName} ({unitNumber}) ብደሓን መጻእኩም። ወርሓዊ ክራይኩም {amountFormatted} ኮይኑ ዕለት ክፍሊት {dueDateFormatted} እዩ። ዝተመዝገበ ተቐማጢ ገንዘብ፦ {depositFormatted}። መወከሲ፦ {reference}። — {landlordName}',
    },
    rent_reminder: {
      subject: 'ናይ {periodLabel} መዘኻኸሪ ክራይ — {unitNumber}',
      body: 'ሰላም {tenantName}፣ እዚ ካብ {landlordName} ብዛዕባ {unitNumber} ({propertyName}) ዝተላእከ መዘኻኸሪ እዩ። ናይ {periodLabel} ክራይኩም ({amountFormatted}) ክሳብ {dueDateFormatted} ክኽፈል ኣለዎ። ዝተረፈ ሕሳብ፦ {balanceFormatted}። መወከሲ፦ {reference}።',
    },
    arrears_follow_up: {
      subject: 'ዝሓለፎ መጠንቀቕታ ክፍሊት ክራይ — {unitNumber}',
      body: 'ሰላም {tenantName}፣ ሕሳብ ክራይ {unitNumber} ({propertyName}) ዝሓለፎ ቀሪ {balanceFormatted} ኣለዎ (ዕለት ክፍሊት፦ {dueDateFormatted})። በጃኹም ብመወከሲ {reference} ክፈሉ ወይ ን{landlordName} ተወከሱ።',
    },
    payment_acknowledgement: {
      subject: 'መረጋገጺ ክፍሊት — {unitNumber}',
      body: 'የቐንየልና {tenantName}። {landlordName} ን{unitNumber} ({propertyName}) ዝኸፈልኩምዎ {amountFormatted} ኣረጋጊጹ ኣሎ። ዝተረፈ ሕሳብ፦ {balanceFormatted}። መወከሲ፦ {reference}።',
    },
    rental_statement: {
      subject: 'ናይ {periodLabel} ጸብጻብ ክራይ — {unitNumber}',
      body: 'ጸብጻብ ክራይ {tenantName} ({unitNumber}፣ {propertyName}) — እዋን፦ {periodLabel}። ወርሓዊ ክራይ፦ {amountFormatted}። ዝተረፈ ሕሳብ፦ {balanceFormatted}። ዕለት ክፍሊት፦ {dueDateFormatted}። መወከሲ፦ {reference}። — {landlordName}',
    },
    maintenance_update: {
      subject: 'ሓበሬታ ጽገና — {unitNumber}',
      body: 'ሰላም {tenantName}፣ ካብ {landlordName} ብዛዕባ ጽገና {unitNumber} ({propertyName})፦ {maintenanceSummary}። በጃኹም ዝጥዕመኩም ሰዓት ኣፍልጡና።',
    },
    renewal_notice: {
      subject: 'መዘኻኸሪ ምሕዳስ ውዕል ክራይ — {unitNumber}',
      body: 'ሰላም {tenantName}፣ ውዕል ክራይ {unitNumber} ({propertyName}) ኣብ {leaseEndDateFormatted} ንምሕዳስ ክርአ እዩ። ወርሓዊ ክራይ፦ {amountFormatted}። በጃኹም ን{landlordName} ተወከሱ።',
    },
    property_announcement: {
      subject: 'ምልክታ ህንጻ — {propertyName}',
      body: 'ምልክታ ን{tenantName} ({unitNumber}፣ {propertyName})፦ {announcementSummary}። ንምትሕብባርኩም የቐንየልና። — {landlordName}',
    },
    in_person_record: {
      subject: 'ብኣካል ዝተገብረ ርክብ — {unitNumber}',
      body: 'ምስ {tenantName} ({unitNumber}፣ {propertyName}) ብኣካል ዝተገብረ ምልክታ ተመዝጊቡ ኣሎ። ዝተረፈ ሕሳብ፦ {balanceFormatted}። መወከሲ፦ {reference}።',
    },
    general_message: {
      subject: 'መልእኽቲ ካብ {landlordName} — {unitNumber}',
      body: 'ሰላም {tenantName}፣ ካብ {landlordName} ብዛዕባ {unitNumber} ({propertyName}) ዝተላእከ መልእኽቲ እዩ። በጃኹም ኣብ ዝጥዕመኩም ግዜ ተወከሱና። መወከሲ፦ {reference}።',
    },
  },
  om: {
    welcome_message: {
      subject: 'Baga gara {propertyName} ({unitNumber}) nagaan dhuftan',
      body: 'Akkam {tenantName}, baga gara {propertyName} ({unitNumber}) nagaan dhuftan. Kiraan ji’aa keessan {amountFormatted} yoo ta’u guyyaan kaffaltii {dueDateFormatted} dha. Maallaqni qabsiisaa galmaa’e: {depositFormatted}. Lakkoofsa wabii: {reference}. — {landlordName}',
    },
    rent_reminder: {
      subject: 'Yaadachiisa Kaffaltii Kiraa {periodLabel} — {unitNumber}',
      body: 'Akkam {tenantName}, kun yaadachiisa {landlordName} irraa waa’ee {unitNumber} ({propertyName}) ti. Kiraan ji’a {periodLabel} ({amountFormatted}) guyyaa {dueDateFormatted} kaffalamuu qaba. Hafteen ammaa: {balanceFormatted}. Wabii: {reference}.',
    },
    arrears_follow_up: {
      subject: 'Beeksisa Kiraa Yeroon Darbe — {unitNumber}',
      body: 'Akkam {tenantName}, herregni kiraa {unitNumber} ({propertyName}) haftee yeroon darbe {balanceFormatted} qaba (guyyaa: {dueDateFormatted}). Maaloo lakkoofsa wabii {reference} fayyadamuun kaffalaa yookaan {landlordName} quunnamaa.',
    },
    payment_acknowledgement: {
      subject: 'Mirkaneessa Kaffaltii — {unitNumber}',
      body: 'Galatoomaa {tenantName}. {landlordName} kaffaltii keessan {amountFormatted} kan {unitNumber} ({propertyName}) mirkaneesseera. Hafteen ammaa: {balanceFormatted}. Wabii: {reference}.',
    },
    rental_statement: {
      subject: 'Ibsa Herrega Kiraa {periodLabel} — {unitNumber}',
      body: 'Ibsa Herrega Kiraa {tenantName} ({unitNumber}, {propertyName}) — Yeroo: {periodLabel}. Kiraa ji’aa: {amountFormatted}. Haftee kaffaltii: {balanceFormatted}. Guyyaa kaffaltii: {dueDateFormatted}. Wabii: {reference}. — {landlordName}',
    },
    maintenance_update: {
      subject: 'Odeeffannoo Suphaa — {unitNumber}',
      body: 'Akkam {tenantName}, odeeffannoo {landlordName} irraa waa’ee suphaa {unitNumber} ({propertyName}): {maintenanceSummary}. Maaloo yeroo isiniif mijatu nu beeksisaa.',
    },
    renewal_notice: {
      subject: 'Yaadachiisa Haaromsa Waliigaltee — {unitNumber}',
      body: 'Akkam {tenantName}, waliigalteen kiraa {unitNumber} ({propertyName}) guyyaa {leaseEndDateFormatted} haaromsaaf ni ilaallama. Kiraa ji’aa: {amountFormatted}. Maaloo {landlordName} quunnamaa.',
    },
    property_announcement: {
      subject: 'Beeksisa Qabeenyaa — {propertyName}',
      body: 'Beeksisa {tenantName} ({unitNumber}, {propertyName}): {announcementSummary}. Tumsa keessaniif galatoomaa. — {landlordName}',
    },
    in_person_record: {
      subject: 'Galmee Quunnamtii Qaamaan — {unitNumber}',
      body: 'Quunnamtiin qaamaan {tenantName} ({unitNumber}, {propertyName}) waliin taasifame galmaa’eera. Haftee ammaa: {balanceFormatted}. Wabii: {reference}.',
    },
    general_message: {
      subject: 'Ergaa {landlordName} irraa — {unitNumber}',
      body: 'Akkam {tenantName}, ergaa {landlordName} irraa waa’ee {unitNumber} ({propertyName}). Maaloo yeroo isiniif mijatutti nu quunnamaa. Wabii: {reference}.',
    },
  },
  sn: {
    welcome_message: {
      subject: 'Mauya ku{propertyName} — {unitNumber}',
      body: 'Mhoro {tenantName}, mauya ku{propertyName} ({unitNumber}). Rendi yenyu yemwedzi i{amountFormatted}, inobhadharwa musi wa{dueDateFormatted}. Dhipoziti yakanyorwa: {depositFormatted}. Refurenzi: {reference}. — {landlordName}',
    },
    rent_reminder: {
      subject: 'Chiyeuchidzo cheRendi ye{periodLabel} — {unitNumber}',
      body: 'Mhoro {tenantName}, ichi chiyeuchidzo kubva kuna {landlordName} maererano ne{unitNumber} pa{propertyName}. Rendi ye{periodLabel} ({amountFormatted}) inobhadharwa musi wa{dueDateFormatted}. Mari yasara: {balanceFormatted}. Refurenzi: {reference}.',
    },
    arrears_follow_up: {
      subject: 'Chiziviso cheRendi Yakapfuura Nguva — {unitNumber}',
      body: 'Mhoro {tenantName}, akaunti yenyu yerendi ye{unitNumber} ({propertyName}) ine mari yasara yakapfuura nguva ye{balanceFormatted} (zuva: {dueDateFormatted}). Ndapota bhadharai muchishandisa refurenzi {reference} kana kutaurirana na{landlordName}.',
    },
    payment_acknowledgement: {
      subject: 'Chisimbiso cheKubhadhara — {unitNumber}',
      body: 'Maita basa {tenantName}. {landlordName} asimbisa kubhadhara kwenyu kwe{amountFormatted} kwe{unitNumber} ({propertyName}). Mari yasara pari zvino: {balanceFormatted}. Refurenzi: {reference}.',
    },
    rental_statement: {
      subject: 'Chinyorwa cheRendi ye{periodLabel} — {unitNumber}',
      body: 'Chinyorwa cheRendi cha{tenantName} ({unitNumber}, {propertyName}) — Nguva: {periodLabel}. Rendi yemwedzi: {amountFormatted}. Mari yasara: {balanceFormatted}. Zuva rekubhadhara: {dueDateFormatted}. Refurenzi: {reference}. — {landlordName}',
    },
    maintenance_update: {
      subject: 'Chiziviso cheKugadziriswa — {unitNumber}',
      body: 'Mhoro {tenantName}, mashoko kubva kuna {landlordName} maererano nekugadziriswa pa{unitNumber} ({propertyName}): {maintenanceSummary}. Ndapota tizivisei nguva yamunowanikwa.',
    },
    renewal_notice: {
      subject: 'Chiyeuchidzo cheKumutsidzira Chibvumirano — {unitNumber}',
      body: 'Mhoro {tenantName}, chibvumirano chenyu che{unitNumber} ({propertyName}) chiri kuongororwa kumutsidzirwa musi wa{leaseEndDateFormatted}. Rendi yemwedzi: {amountFormatted}. Ndapota tauriranai na{landlordName}.',
    },
    property_announcement: {
      subject: 'Chiziviso cheChivakwa — {propertyName}',
      body: 'Chiziviso kuna {tenantName} ({unitNumber}, {propertyName}): {announcementSummary}. Tinotenda nekubatirana kwenyu. — {landlordName}',
    },
    in_person_record: {
      subject: 'Rekodhi yeKukurukurirana Pachedu — {unitNumber}',
      body: 'Kukurukurirana pachedu na{tenantName} ({unitNumber}, {propertyName}) kwakanyorwa. Mari yasara: {balanceFormatted}. Refurenzi: {reference}.',
    },
    general_message: {
      subject: 'Shoko kubva kuna {landlordName} — {unitNumber}',
      body: 'Mhoro {tenantName}, shoko kubva kuna {landlordName} maererano ne{unitNumber} ({propertyName}). Ndapota tibatei panokwanisika. Refurenzi: {reference}.',
    },
  },
  st: {
    welcome_message: {
      subject: 'O amohelehile ho {propertyName} — {unitNumber}',
      body: 'Dumela {tenantName}, o amohelehile ho {propertyName} ({unitNumber}). Rente ya hao ya kgwedi ke {amountFormatted}, e lefuwa ka la {dueDateFormatted}. Depositi e ngodisitsweng: {depositFormatted}. Referense: {reference}. — {landlordName}',
    },
    rent_reminder: {
      subject: 'Khopotso ya Rente ya {periodLabel} — {unitNumber}',
      body: 'Dumela {tenantName}, ena ke khopotso e tswang ho {landlordName} mabapi le {unitNumber} ho {propertyName}. Rente ya {periodLabel} ({amountFormatted}) e lokela ho lefuwa ka {dueDateFormatted}. Sekoloto se saletseng: {balanceFormatted}. Referense: {reference}.',
    },
    arrears_follow_up: {
      subject: 'Tsebiso ya Rente e Fetileng Nako — {unitNumber}',
      body: 'Dumela {tenantName}, akhaonto ya hao ya rente ya {unitNumber} ({propertyName}) e na le sekoloto se fetileng nako sa {balanceFormatted} (letsatsi: {dueDateFormatted}). Ka kopo lefa o sebedisa referense {reference} kapa ikopanye le {landlordName}.',
    },
    payment_acknowledgement: {
      subject: 'Netefatso ya Tefo — {unitNumber}',
      body: 'Re a leboha {tenantName}. {landlordName} o netefaditse tefo ya hao ya {amountFormatted} bakeng sa {unitNumber} ({propertyName}). Sekoloto se saletseng: {balanceFormatted}. Referense: {reference}.',
    },
    rental_statement: {
      subject: 'Setatemente sa Rente sa {periodLabel} — {unitNumber}',
      body: 'Setatemente sa Rente sa {tenantName} ({unitNumber}, {propertyName}) — Nako: {periodLabel}. Rente ya kgwedi: {amountFormatted}. Sekoloto se saletseng: {balanceFormatted}. Letsatsi la tefo: {dueDateFormatted}. Referense: {reference}. — {landlordName}',
    },
    maintenance_update: {
      subject: 'Tsebiso ya Tokiso — {unitNumber}',
      body: 'Dumela {tenantName}, tsebiso e tswang ho {landlordName} mabapi le tokiso ho {unitNumber} ({propertyName}): {maintenanceSummary}. Ka kopo re tsebise nako e loketseng.',
    },
    renewal_notice: {
      subject: 'Khopotso ya Ntjhafatso ya Tumellano — {unitNumber}',
      body: 'Dumela {tenantName}, tumellano ya hao ya {unitNumber} ({propertyName}) e tla hlahlojwa bakeng sa ntjhafatso ka {leaseEndDateFormatted}. Rente ya kgwedi: {amountFormatted}. Ka kopo ikopanye le {landlordName}.',
    },
    property_announcement: {
      subject: 'Tsebiso ya Thepa — {propertyName}',
      body: 'Tsebiso ho {tenantName} ({unitNumber}, {propertyName}): {announcementSummary}. Re leboha tshebedisano ya hao. — {landlordName}',
    },
    in_person_record: {
      subject: 'Rekoto ya Puisano ya Sefahleho — {unitNumber}',
      body: 'Puisano ya sefahleho le {tenantName} ({unitNumber}, {propertyName}) e ngodisitswe. Sekoloto sa jwale: {balanceFormatted}. Referense: {reference}.',
    },
    general_message: {
      subject: 'Molaetsa o tswang ho {landlordName} — {unitNumber}',
      body: 'Dumela {tenantName}, molaetsa o tswang ho {landlordName} mabapi le {unitNumber} ({propertyName}). Ka kopo ikopanye le rona ha o na le sebaka. Referense: {reference}.',
    },
  },
  tn: {
    welcome_message: {
      subject: 'O amogelesegile kwa {propertyName} — {unitNumber}',
      body: 'Dumela {tenantName}, o amogelesegile kwa {propertyName} ({unitNumber}). Rente ya gago ya kgwedi ke {amountFormatted}, e duelwa ka {dueDateFormatted}. Dipositi e e kwadisitsweng: {depositFormatted}. Referense: {reference}. — {landlordName}',
    },
    rent_reminder: {
      subject: 'Kgakololo ya Rente ya {periodLabel} — {unitNumber}',
      body: 'Dumela {tenantName}, eno ke kgakololo e e tswang kwa go {landlordName} ka ga {unitNumber} kwa {propertyName}. Rente ya {periodLabel} ({amountFormatted}) e tshwanetse go duelwa ka {dueDateFormatted}. Madi a a saletseng: {balanceFormatted}. Referense: {reference}.',
    },
    arrears_follow_up: {
      subject: 'Kitsiso ya Rente e e Fetileng Nako — {unitNumber}',
      body: 'Dumela {tenantName}, akhaonto ya gago ya rente ya {unitNumber} ({propertyName}) e na le madi a a fetileng nako a {balanceFormatted} (letsatsi: {dueDateFormatted}). Tsweetswee duela ka referense {reference} kgotsa ikgolaganye le {landlordName}.',
    },
    payment_acknowledgement: {
      subject: 'Netefatso ya Tuelo — {unitNumber}',
      body: 'Re a leboga {tenantName}. {landlordName} o netefaditse tuelo ya gago ya {amountFormatted} ya {unitNumber} ({propertyName}). Madi a a saletseng: {balanceFormatted}. Referense: {reference}.',
    },
    rental_statement: {
      subject: 'Setatemente sa Rente sa {periodLabel} — {unitNumber}',
      body: 'Setatemente sa Rente sa {tenantName} ({unitNumber}, {propertyName}) — Paka: {periodLabel}. Rente ya kgwedi: {amountFormatted}. Madi a a saletseng: {balanceFormatted}. Letsatsi la tuelo: {dueDateFormatted}. Referense: {reference}. — {landlordName}',
    },
    maintenance_update: {
      subject: 'Kitsiso ya Paakanyo — {unitNumber}',
      body: 'Dumela {tenantName}, tshedimosetso go tswa kwa go {landlordName} ka ga paakanyo kwa {unitNumber} ({propertyName}): {maintenanceSummary}. Tsweetswee re itsise nako e e go siametseng.',
    },
    renewal_notice: {
      subject: 'Kgakololo ya Ntshwafatso ya Tumalano — {unitNumber}',
      body: 'Dumela {tenantName}, tumalano ya gago ya {unitNumber} ({propertyName}) e tla sekasekwa go ntshwafadiwa ka {leaseEndDateFormatted}. Rente ya kgwedi: {amountFormatted}. Tsweetswee ikgolaganye le {landlordName}.',
    },
    property_announcement: {
      subject: 'Kitsiso ya Kago — {propertyName}',
      body: 'Kitsiso go {tenantName} ({unitNumber}, {propertyName}): {announcementSummary}. Re leboga tirisanommogo ya gago. — {landlordName}',
    },
    in_person_record: {
      subject: 'Rekoto ya Puisano ya Sefatlhego — {unitNumber}',
      body: 'Puisano ya sefatlhego le {tenantName} ({unitNumber}, {propertyName}) e kwadisitswe. Madi a a saletseng: {balanceFormatted}. Referense: {reference}.',
    },
    general_message: {
      subject: 'Molaetsa go tswa kwa go {landlordName} — {unitNumber}',
      body: 'Dumela {tenantName}, molaetsa go tswa kwa go {landlordName} ka ga {unitNumber} ({propertyName}). Tsweetswee ikgolaganye le rona ka bonako. Referense: {reference}.',
    },
  },
  so: {
    welcome_message: {
      subject: 'Ku soo dhawoow {propertyName} — {unitNumber}',
      body: 'Salaan {tenantName}, ku soo dhawoow {propertyName} ({unitNumber}). Kiradaada bisha waa {amountFormatted}, waxaana la bixiyaa {dueDateFormatted}. Damaanadda la diiwaangeliyay: {depositFormatted}. Tixraaca: {reference}. — {landlordName}',
    },
    rent_reminder: {
      subject: 'Xusuusinta Kirada {periodLabel} — {unitNumber}',
      body: 'Salaan {tenantName}, kani waa xusuusin ka socota {landlordName} oo ku saabsan {unitNumber} ({propertyName}). Kiradaada {periodLabel} ({amountFormatted}) waxaa la bixiyaa {dueDateFormatted}. Haraaga hadda: {balanceFormatted}. Tixraaca: {reference}.',
    },
    arrears_follow_up: {
      subject: 'Ogeysiis Kirada Dib u Dhacday — {unitNumber}',
      body: 'Salaan {tenantName}, koontadaada kirada ee {unitNumber} ({propertyName}) waxaa ku jira haraa dib u dhacay oo dhan {balanceFormatted} (taariikhda: {dueDateFormatted}). Fadlan bixi adigoo isticmaalaya tixraaca {reference} ama la xiriir {landlordName}.',
    },
    payment_acknowledgement: {
      subject: 'Xaqiijinta Lacag-bixinta — {unitNumber}',
      body: 'Mahadsanid {tenantName}. {landlordName} wuxuu xaqiijiyay lacag-bixintaada {amountFormatted} ee {unitNumber} ({propertyName}). Haraaga cusub: {balanceFormatted}. Tixraaca: {reference}.',
    },
    rental_statement: {
      subject: 'Bayaanka Kirada {periodLabel} — {unitNumber}',
      body: 'Bayaanka Kirada ee {tenantName} ({unitNumber}, {propertyName}) — Muddada: {periodLabel}. Kirada bisha: {amountFormatted}. Haraaga baaqiga ah: {balanceFormatted}. Taariikhda bixinta: {dueDateFormatted}. Tixraaca: {reference}. — {landlordName}',
    },
    maintenance_update: {
      subject: 'Warbixinta Dayactirka — {unitNumber}',
      body: 'Salaan {tenantName}, warbixin ka socota {landlordName} oo ku saabsan dayactirka {unitNumber} ({propertyName}): {maintenanceSummary}. Fadlan noo soo sheeg waqtiga kugu habboon.',
    },
    renewal_notice: {
      subject: 'Xusuusinta Cusboonaysiinta Heshiiska — {unitNumber}',
      body: 'Salaan {tenantName}, heshiiskaaga kirada ee {unitNumber} ({propertyName}) waxaa dib loo eegi doonaa {leaseEndDateFormatted}. Kirada bisha: {amountFormatted}. Fadlan la xiriir {landlordName} si aad u xaqiijiso cusboonaysiinta.',
    },
    property_announcement: {
      subject: 'Ogeysiiska Dhismaha — {propertyName}',
      body: 'Ogeysiis ku socda {tenantName} ({unitNumber}, {propertyName}): {announcementSummary}. Waad ku mahadsan tahay iskaashigaaga. — {landlordName}',
    },
    in_person_record: {
      subject: 'Diiwaanka Isgaarsiinta Fool-ka-Fool — {unitNumber}',
      body: 'Waxaa la diiwaangeliyay wada-hadal fool-ka-fool ah oo lala yeeshay {tenantName} ({unitNumber}, {propertyName}). Haraaga hadda: {balanceFormatted}. Tixraaca: {reference}.',
    },
    general_message: {
      subject: 'Farriin ka socota {landlordName} — {unitNumber}',
      body: 'Salaan {tenantName}, farriin ka socota {landlordName} oo ku saabsan {unitNumber} ({propertyName}). Fadlan nala soo xiriir waqtiga kugu habboon. Tixraaca: {reference}.',
    },
  },
  ar: {
    welcome_message: {
      subject: 'مرحباً بك في {propertyName} — {unitNumber}',
      body: 'مرحباً {tenantName}، أهلاً بك في {propertyName} ({unitNumber}). الإيجار الشهري هو {amountFormatted}، ويستحق في {dueDateFormatted}. مبلغ التأمين المسجل: {depositFormatted}. المرجع: {reference}. — {landlordName}',
    },
    rent_reminder: {
      subject: 'تذكير بإيجار {periodLabel} — {unitNumber}',
      body: 'مرحباً {tenantName}، هذا تذكير لطيف من {landlordName} بخصوص {unitNumber} في {propertyName}. إيجار شهر {periodLabel} ({amountFormatted}) مستحق في {dueDateFormatted}. الرصيد المستحق حالياً: {balanceFormatted}. المرجع: {reference}.',
    },
    arrears_follow_up: {
      subject: 'إشعار بتأخر دفع الإيجار — {unitNumber}',
      body: 'مرحباً {tenantName}، يوجد رصيد متأخر على حساب الإيجار للوحدة {unitNumber} ({propertyName}) بقيمة {balanceFormatted} (تاريخ الاستحقاق: {dueDateFormatted}). يرجى ترتيب الدفع باستخدام المرجع {reference} أو التواصل مع {landlordName}.',
    },
    payment_acknowledgement: {
      subject: 'تأكيد استلام الدفعة — {unitNumber}',
      body: 'شكراً لك {tenantName}. يؤكد {landlordName} استلام دفعتك بقيمة {amountFormatted} للوحدة {unitNumber} ({propertyName}). الرصيد المتبقي: {balanceFormatted}. المرجع: {reference}.',
    },
    rental_statement: {
      subject: 'كشف حساب الإيجار لشهر {periodLabel} — {unitNumber}',
      body: 'كشف حساب الإيجار للمستأجر {tenantName} ({unitNumber}، {propertyName}) — الفترة: {periodLabel}. الإيجار الشهري: {amountFormatted}. الرصيد المستحق حالياً: {balanceFormatted}. تاريخ الاستحقاق: {dueDateFormatted}. المرجع: {reference}. — {landlordName}',
    },
    maintenance_update: {
      subject: 'تحديث الصيانة — {unitNumber}',
      body: 'مرحباً {tenantName}، تحديث من {landlordName} بخصوص أعمال الصيانة في {unitNumber} ({propertyName}): {maintenanceSummary}. يرجى إبلاغنا بالوقت المناسب للدخول.',
    },
    renewal_notice: {
      subject: 'تذكير بتجديد عقد الإيجار — {unitNumber}',
      body: 'مرحباً {tenantName}، عقد الإيجار الخاص بالوحدة {unitNumber} ({propertyName}) مجدول لمراجعة التجديد بتاريخ {leaseEndDateFormatted}. الإيجار الشهري: {amountFormatted}. يرجى التواصل مع {landlordName} لتأكيد رغبتك في التجديد.',
    },
    property_announcement: {
      subject: 'إعلان العقار — {propertyName}',
      body: 'إشعار إلى {tenantName} ({unitNumber}، {propertyName}): {announcementSummary}. شكراً لتعاونكم. — {landlordName}',
    },
    in_person_record: {
      subject: 'سجل تواصل شخصي — {unitNumber}',
      body: 'تم تسجيل تواصل شخصي مع {tenantName} ({unitNumber}، {propertyName}). الرصيد الحالي: {balanceFormatted}. المرجع: {reference}.',
    },
    general_message: {
      subject: 'رسالة من {landlordName} — {unitNumber}',
      body: 'مرحباً {tenantName}، رسالة من {landlordName} بخصوص {unitNumber} ({propertyName}). يرجى التواصل معنا في أقرب وقت مناسب. المرجع: {reference}.',
    },
  },
};

export interface OnboardingLocalizationResult {
  strings: OnboardingRentalStrings;
  language: TenantLanguageDefinition;
  dir: 'ltr' | 'rtl';
  isVerifiedTranslation: boolean;
  usesEnglishFallback: boolean;
  verificationNotice?: string;
}

export function getOnboardingRentalLocalization(
  languageCode?: TenantCommunicationLanguageCode | string | null
): OnboardingLocalizationResult {
  const lang = getTenantLanguageDefinition(languageCode);
  const bundled = ONBOARDING_DICTIONARIES[lang.code];
  const isVerified = lang.translationStatus === 'verified' && Boolean(bundled);

  return {
    strings: isVerified && bundled ? bundled : EN_ONBOARDING,
    language: lang,
    dir: isVerified ? lang.dir : 'ltr',
    isVerifiedTranslation: isVerified,
    usesEnglishFallback: !isVerified && lang.code !== 'en',
    verificationNotice: !isVerified ? lang.verificationNote : undefined,
  };
}

export interface RenderedTenantCommunication {
  templateType: TenantCommTemplateType;
  language: TenantLanguageDefinition;
  localizedSubject: string;
  localizedBody: string;
  englishSubject: string;
  englishBody: string;
  dir: 'ltr' | 'rtl';
  isVerifiedTranslation: boolean;
  usesEnglishFallback: boolean;
  verificationNotice?: string;
}

export function renderTenantCommunication(
  templateType: TenantCommTemplateType,
  languageCode: TenantCommunicationLanguageCode | string | null | undefined,
  params: TenantCommTemplateParams
): RenderedTenantCommunication {
  const lang = getTenantLanguageDefinition(languageCode);
  const pack = COMM_TEMPLATES[lang.code];
  const isVerified = lang.translationStatus === 'verified' && Boolean(pack);

  const safeParams: Record<string, string> = {
    tenantName: params.tenantName || 'Tenant',
    unitNumber: params.unitNumber || 'your unit',
    propertyName: params.propertyName || 'the property',
    landlordName: params.landlordName || 'Akarai Management',
    amountFormatted: params.amountFormatted || 'R 0.00',
    balanceFormatted: params.balanceFormatted || 'R 0.00',
    dueDateFormatted: params.dueDateFormatted || 'the due date',
    reference: params.reference || 'N/A',
    periodLabel: params.periodLabel || 'Current Period',
    leaseEndDateFormatted: params.leaseEndDateFormatted || 'the upcoming renewal date',
    depositFormatted: params.depositFormatted || 'R 0.00',
    maintenanceSummary:
      params.maintenanceSummary || 'A maintenance update or scheduled inspection has been logged',
    announcementSummary:
      params.announcementSummary || 'Please note an important update regarding the property',
  };

  const enPair = EN_TEMPLATES[templateType] || EN_TEMPLATES.general_message;
  const targetPair =
    isVerified && pack ? pack[templateType] || pack.general_message : enPair;

  const englishSubject = interpolate(enPair.subject, safeParams);
  const englishBody = interpolate(enPair.body, safeParams);
  const localizedSubject = interpolate(targetPair.subject, safeParams);
  const localizedBody = interpolate(targetPair.body, safeParams);

  return {
    templateType,
    language: lang,
    localizedSubject,
    localizedBody,
    englishSubject,
    englishBody,
    dir: isVerified ? lang.dir : 'ltr',
    isVerifiedTranslation: isVerified,
    usesEnglishFallback: !isVerified && lang.code !== 'en',
    verificationNotice: !isVerified ? lang.verificationNote : undefined,
  };
}
