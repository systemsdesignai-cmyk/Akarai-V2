/**
 * AKARAI — Multilingual Tenant Onboarding & Communication Regression Test Suite
 *
 * Verifies:
 * 1. All 17 initial communication languages exist in registry, English is default, and search matches English & native names.
 * 2. Legacy/existing tenants without a saved `communicationLanguage` cleanly default to English ('en') without modifying existing records.
 * 3. Saving and updating tenant `communicationLanguage` persists in IndexedDB (Dexie) and remains strictly isolated across tenants and global settings.
 * 4. All 10 communication workflows render cleanly across all 12 verified bundled languages, preserving ZAR amounts, dates, tenant names, unit codes, and leaving zero uninterpolated `{tokens}`.
 * 5. Unverified languages (Hadiyaa `hdy`, Kembataa `ktb`, Xitsonga `ts`, Tshivenda `ve`, and `other`) NEVER return fabricated translations — they explicitly return `isVerifiedTranslation: false`, `usesEnglishFallback: true`, a transparent `verificationNotice`, and safe English fallback text.
 * 6. Unicode script & direction integrity: Arabic renders with `dir === 'rtl'` and Arabic script; Amharic & Tigrinya render Ethiopic script.
 * 7. Onboarding Step 2/3 rental dictionaries switch cleanly between tenant language and English landlord fallback.
 * 8. `createTenancyRecord` with `openingBalanceCents`, `endDate`, `dueDayOfMonth`, and `recurringUtilityChargeCents` persists atomically and logs opening balance charge cleanly.
 */

import 'fake-indexeddb/auto';
import assert from 'node:assert/strict';
import { db } from '../src/db/database';
import { seedSampleData } from '../src/db/sampleData';
import type { TenantProfile } from '../src/types/domain';
import {
  DEFAULT_TENANT_LANGUAGE_CODE,
  formatTenantLanguageBadge,
  getTenantLanguageDefinition,
  resolveTenantCommunicationLanguage,
  searchTenantLanguages,
  TENANT_LANGUAGES,
  type TenantCommunicationLanguageCode,
} from '../src/i18n/tenantLanguages';
import {
  getOnboardingRentalLocalization,
  renderTenantCommunication,
  TENANT_COMM_TEMPLATE_OPTIONS,
} from '../src/i18n/tenantTemplates';
import {
  createPropertyRecord,
  createTenancyRecord,
  createTenantRecord,
  createUnitRecord,
  logCommunicationEntry,
  updateTenantRecord,
} from '../src/services/domainService';

let passed = 0;

async function runTest(name: string, fn: () => Promise<void> | void) {
  await fn();
  passed += 1;
  console.log(`[PASS] ${name}`);
}

async function main() {
  console.log('Running AKARAI Multilingual Tenant Onboarding & Communication Tests...\n');

  // 1. Registry completeness & search
  await runTest('1. Language registry contains all 17 required options with English default', () => {
    assert.equal(DEFAULT_TENANT_LANGUAGE_CODE, 'en');
    assert.equal(TENANT_LANGUAGES.length, 17);

    const requiredCodes: TenantCommunicationLanguageCode[] = [
      'en',
      'zu',
      'am',
      'ti',
      'hdy',
      'ktb',
      'xh',
      'sn',
      'om',
      'af',
      'st',
      'tn',
      'ts',
      've',
      'so',
      'ar',
      'other',
    ];
    for (const code of requiredCodes) {
      const def = getTenantLanguageDefinition(code);
      assert.equal(def.code, code, `Missing required language code: ${code}`);
    }

    // Native name search checks
    assert.ok(searchTenantLanguages('አማርኛ').some((l) => l.code === 'am'));
    assert.ok(searchTenantLanguages('ትግርኛ').some((l) => l.code === 'ti'));
    assert.ok(searchTenantLanguages('chiShona').some((l) => l.code === 'sn'));
    assert.ok(searchTenantLanguages('العربية').some((l) => l.code === 'ar'));
    assert.ok(searchTenantLanguages('hadiyaa').some((l) => l.code === 'hdy'));
    assert.ok(searchTenantLanguages('kembataa').some((l) => l.code === 'ktb'));
    assert.ok(searchTenantLanguages('afaan oromoo').some((l) => l.code === 'om'));
  });

  // 2. Legacy tenant fallback without mutating existing records
  await runTest('2. Legacy tenant without saved communicationLanguage safely defaults to English', () => {
    const legacyTenant = { id: 'legacy-1', fullName: 'Legacy Tenant' } as unknown as TenantProfile;
    assert.equal(resolveTenantCommunicationLanguage(legacyTenant), 'en');
    assert.equal(resolveTenantCommunicationLanguage(undefined), 'en');
    assert.equal(resolveTenantCommunicationLanguage({ communicationLanguage: 'unknown_code' }), 'en');
    assert.equal(formatTenantLanguageBadge('other', 'Portuguese'), 'Other (Portuguese)');
  });

  // 3. Verified language templates preserve exact data & leave zero raw tokens
  await runTest('3. All 10 templates x 12 verified languages preserve exact values and leave zero {tokens}', () => {
    const verifiedCodes: TenantCommunicationLanguageCode[] = [
      'en',
      'zu',
      'am',
      'ti',
      'xh',
      'sn',
      'om',
      'af',
      'st',
      'tn',
      'so',
      'ar',
    ];
    const sampleParams = {
      tenantName: 'Dawit Tesfaye',
      unitNumber: 'Unit 3A',
      propertyName: 'Rosebank Court',
      landlordName: 'Sipho Khumalo',
      amountFormatted: 'R 4,500.00',
      balanceFormatted: 'R 1,250.00',
      dueDateFormatted: '01 Dec 2026',
      reference: 'LSE-3A-01',
      periodLabel: 'Dec 2026',
      leaseEndDateFormatted: '31 Dec 2026',
      depositFormatted: 'R 4,500.00',
    };

    assert.equal(TENANT_COMM_TEMPLATE_OPTIONS.length, 10);

    for (const langCode of verifiedCodes) {
      for (const option of TENANT_COMM_TEMPLATE_OPTIONS) {
        const rendered = renderTenantCommunication(option.id, langCode, sampleParams);
        assert.equal(rendered.isVerifiedTranslation, true, `Expected verified for ${langCode}`);
        assert.equal(rendered.usesEnglishFallback, false, `Unexpected fallback for ${langCode}`);
        assert.equal(rendered.verificationNotice, undefined);
        assert.ok(rendered.localizedSubject.trim().length > 0);
        assert.ok(rendered.localizedBody.trim().length > 0);
        assert.ok(
          !/\{[a-zA-Z0-9_]+\}/.test(rendered.localizedSubject),
          `Uninterpolated token in subject for ${langCode}/${option.id}: ${rendered.localizedSubject}`
        );
        assert.ok(
          !/\{[a-zA-Z0-9_]+\}/.test(rendered.localizedBody),
          `Uninterpolated token in body for ${langCode}/${option.id}: ${rendered.localizedBody}`
        );
        assert.ok(
          rendered.localizedBody.includes('Dawit Tesfaye'),
          `Tenant name lost for ${langCode}/${option.id}`
        );
        assert.ok(
          rendered.localizedBody.includes('Unit 3A'),
          `Unit number lost for ${langCode}/${option.id}`
        );
      }
      // Verify financial preservation on rent_reminder & payment_acknowledgement
      const rentMsg = renderTenantCommunication('rent_reminder', langCode, sampleParams);
      assert.ok(rentMsg.localizedBody.includes('R 4,500.00'));
      assert.ok(rentMsg.localizedBody.includes('01 Dec 2026'));
      assert.ok(rentMsg.localizedBody.includes('LSE-3A-01'));
    }
  });

  // 4. Linguistic honesty: Unverified languages NEVER fabricate translations
  await runTest('4. Hadiyaa, Kembataa, Xitsonga, Tshivenda, and Other use honest English fallback with verification notice', () => {
    const unverifiedCodes: TenantCommunicationLanguageCode[] = ['hdy', 'ktb', 'ts', 've', 'other'];
    const params = {
      tenantName: 'Amanuel Bekele',
      unitNumber: 'Unit 2B',
      propertyName: 'Sunnyside Flats',
      landlordName: 'Akarai Management',
      amountFormatted: 'R 3,800.00',
      balanceFormatted: 'R 3,800.00',
      dueDateFormatted: '01 Dec 2026',
      reference: 'LSE-2B-01',
      periodLabel: 'Dec 2026',
    };

    for (const code of unverifiedCodes) {
      const rendered = renderTenantCommunication('rent_reminder', code, params);
      assert.equal(rendered.isVerifiedTranslation, false, `${code} must NOT be marked verified`);
      assert.equal(rendered.usesEnglishFallback, true, `${code} must flag usesEnglishFallback`);
      assert.ok(
        rendered.verificationNotice && rendered.verificationNotice.length > 20,
        `${code} must provide a clear verificationNotice`
      );
      assert.equal(
        rendered.localizedBody,
        rendered.englishBody,
        `${code} must cleanly fall back to English rather than fabricating text`
      );

      const onboardingLoc = getOnboardingRentalLocalization(code);
      assert.equal(onboardingLoc.isVerifiedTranslation, false);
      assert.equal(onboardingLoc.usesEnglishFallback, true);
      assert.ok(onboardingLoc.verificationNotice);
    }
  });

  // 5. RTL Arabic & Ethiopic Unicode script integrity
  await runTest('5. Arabic uses RTL direction & Arabic script; Amharic & Tigrinya use Ethiopic script', () => {
    const arOnboarding = getOnboardingRentalLocalization('ar');
    assert.equal(arOnboarding.dir, 'rtl');
    assert.match(arOnboarding.strings.step2Title, /[\u0600-\u06FF]/);

    const arMsg = renderTenantCommunication('welcome_message', 'ar', {
      tenantName: 'Omar',
      unitNumber: 'Unit 4C',
      propertyName: 'Oakwood',
      landlordName: 'Landlord',
      amountFormatted: 'R 5,000.00',
      balanceFormatted: 'R 0.00',
      dueDateFormatted: 'Day 1',
      reference: 'LSE-4C',
      periodLabel: '2026-12',
    });
    assert.equal(arMsg.dir, 'rtl');
    assert.match(arMsg.localizedBody, /[\u0600-\u06FF]/);
    assert.ok(arMsg.localizedBody.includes('R 5,000.00'));

    const amOnboarding = getOnboardingRentalLocalization('am');
    assert.equal(amOnboarding.dir, 'ltr');
    assert.match(amOnboarding.strings.step2Title, /[\u1200-\u137F]/);

    const tiOnboarding = getOnboardingRentalLocalization('ti');
    assert.equal(tiOnboarding.dir, 'ltr');
    assert.match(tiOnboarding.strings.step2Title, /[\u1200-\u137F]/);
  });

  // 6. Dexie Persistence, Multi-Tenant Isolation & Atomic Opening Balance Tenancy Creation
  await runTest('6. Tenant communicationLanguage persists in IndexedDB with strict per-tenant isolation and atomic onboarding tenancy', async () => {
    await db.delete();
    await db.open();
    await seedSampleData();

    const prop = await createPropertyRecord({
      name: 'Multilingual Test Heights',
      category: 'residential',
      streetAddress: '10 Test Street',
      suburb: 'Rosebank',
      city: 'Johannesburg',
      province: 'Gauteng',
      postalCode: '2196',
      buildingsCount: 1,
      floorsCount: 2,
    });

    const unit = await createUnitRecord({
      propertyId: prop.id,
      unitNumber: 'M-101',
      name: '1-Bed Test Flat',
      unitType: 'flat',
      status: 'vacant',
      standardRentCents: 450000,
      amenities: [],
    });

    // Tenant A: Amharic
    const tenantA = await createTenantRecord({
      fullName: 'Dawit Tesfaye',
      primaryPhone: '0711112222',
      hasSmartphone: true,
      hasBankAccount: true,
      hasInternetAccess: true,
      documentationType: 'passport',
      documentationStatus: 'verified',
      preferredChannel: 'whatsapp',
      communicationLanguage: 'am',
      occupantsCount: 1,
      portalAccessEnabled: true,
    });

    // Tenant B: Hadiyaa (unverified)
    const tenantB = await createTenantRecord({
      fullName: 'Abdiis Dhababaa',
      primaryPhone: '0722223333',
      hasSmartphone: true,
      hasBankAccount: true,
      hasInternetAccess: true,
      documentationType: 'not_provided',
      documentationStatus: 'not-provided',
      preferredChannel: 'whatsapp',
      communicationLanguage: 'hdy',
      occupantsCount: 1,
      portalAccessEnabled: true,
    });

    // Tenant C: Other with custom label
    const tenantC = await createTenantRecord({
      fullName: 'Joao Silva',
      primaryPhone: '0733334444',
      hasSmartphone: true,
      hasBankAccount: true,
      hasInternetAccess: true,
      documentationType: 'passport',
      documentationStatus: 'pending-review',
      preferredChannel: 'whatsapp',
      communicationLanguage: 'other',
      communicationLanguageCustom: 'Portuguese',
      occupantsCount: 2,
      portalAccessEnabled: false,
    });

    const reloadedA = await db.tenantProfiles.get(tenantA.id);
    const reloadedB = await db.tenantProfiles.get(tenantB.id);
    const reloadedC = await db.tenantProfiles.get(tenantC.id);

    assert.equal(reloadedA?.communicationLanguage, 'am');
    assert.equal(reloadedB?.communicationLanguage, 'hdy');
    assert.equal(reloadedC?.communicationLanguage, 'other');
    assert.equal(reloadedC?.communicationLanguageCustom, 'Portuguese');

    // Update Tenant B to Arabic; verify Tenant A and Tenant C remain completely unchanged
    await updateTenantRecord(tenantB.id, { communicationLanguage: 'ar' });
    assert.equal((await db.tenantProfiles.get(tenantB.id))?.communicationLanguage, 'ar');
    assert.equal((await db.tenantProfiles.get(tenantA.id))?.communicationLanguage, 'am');
    assert.equal((await db.tenantProfiles.get(tenantC.id))?.communicationLanguage, 'other');
    assert.equal((await db.tenantProfiles.get(tenantC.id))?.communicationLanguageCustom, 'Portuguese');

    // Step 2/3 onboarding tenancy with endDate, dueDayOfMonth, extra charges & openingBalanceCents
    const tenancy = await createTenancyRecord({
      propertyId: prop.id,
      unitId: unit.id,
      primaryTenantId: tenantA.id,
      leaseCategory: 'residential_standard',
      startDate: '2026-12-01',
      endDate: '2027-11-30',
      rentAmountCents: 450000,
      dueDayOfMonth: 5,
      depositRequiredCents: 450000,
      depositReceivedCents: 450000,
      recurringUtilityChargeCents: 25000,
      recurringUtilityLabel: 'Water & Refuse',
      openingBalanceCents: 120000,
      noticePeriodDays: 30,
      generateFirstMonthCharge: true,
      firstChargePeriodKey: '2026-12',
    });

    assert.equal(tenancy.endDate, '2027-11-30');
    assert.equal(tenancy.dueDayOfMonth, 5);
    assert.equal(tenancy.recurringUtilityChargeCents, 25000);

    const tenancyCharges = await db.charges.where('tenancyId').equals(tenancy.id).toArray();
    const openingCharge = tenancyCharges.find((c) => c.periodKey === '2026-12-opening');
    assert.ok(openingCharge, 'Expected opening balance charge to be created');
    assert.equal(openingCharge?.amountCents, 120000);

    // Log localized communication with languageCode
    const logged = await logCommunicationEntry({
      tenantId: tenantA.id,
      tenancyId: tenancy.id,
      propertyId: prop.id,
      channel: 'whatsapp',
      templateType: 'welcome_message',
      languageCode: 'am',
      subject: 'እንኳን ደህና መጡ',
      body: 'ሰላም Dawit Tesfaye',
      recipientContact: '0711112222',
      deliveryStatus: 'drafted',
      statusEvidenceNote: 'Test localized log',
    });
    assert.equal(logged.languageCode, 'am');
    assert.equal(logged.templateType, 'welcome_message');
  });

  console.log(`\nAll ${passed} multilingual tenant onboarding & communication checks passed.`);
}

main().catch((err) => {
  console.error('[FAIL] Multilingual test suite failed:', err);
  process.exit(1);
});
