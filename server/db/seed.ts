import type { DatabaseSchema } from '../../shared/types.ts';

const NOW = '2026-12-01T09:00:00.000Z';

export function createInitialSeedData(): DatabaseSchema {
  const centralConfig: DatabaseSchema['centralConfig'] = {
    id: 'central_default',
    platformName: 'e-Ration India',
    platformSubtitle: 'National Digital Ration Management Platform',
    demonstrationDisclaimer:
      'Independent proposed digital ration management platform. Not an official government service.',
    defaultStateCode: 'TN',
    defaultLanguage: 'en',
    enabledLanguages: ['en', 'ta', 'hi', 'kn', 'mr', 'ml'],
    interoperabilityEnabled: true,
    requireIdentityVerificationBeforeOrder: true,
    allowPartialQuantityGlobal: true,
    zeroPaymentConfirmationEnabled: true,
    maxFamilySizeLimit: 15,
    billingCycleMode: 'monthly',
    supportHelpline: 'helpdesk@eration-demo.org',
    updatedAt: NOW,
  };

  const languageConfigs: DatabaseSchema['languageConfigs'] = [
    {
      code: 'en',
      name: 'English',
      nativeName: 'English',
      enabledGlobally: true,
      notes: 'Central baseline portal and PDF receipt language.',
      updatedAt: NOW,
    },
    {
      code: 'ta',
      name: 'Tamil',
      nativeName: 'தமிழ்',
      enabledGlobally: true,
      notes: 'Primary regional language for Tamil Nadu demonstration rules.',
      updatedAt: NOW,
    },
    {
      code: 'hi',
      name: 'Hindi',
      nativeName: 'हिन्दी',
      enabledGlobally: true,
      notes: 'National bilingual interface option.',
      updatedAt: NOW,
    },
    {
      code: 'kn',
      name: 'Kannada',
      nativeName: 'ಕನ್ನಡ',
      enabledGlobally: true,
      notes: 'Regional language option for Karnataka demonstration.',
      updatedAt: NOW,
    },
    {
      code: 'mr',
      name: 'Marathi',
      nativeName: 'मराठी',
      enabledGlobally: true,
      notes: 'Regional language option for Maharashtra demonstration.',
      updatedAt: NOW,
    },
    {
      code: 'ml',
      name: 'Malayalam',
      nativeName: 'മലയാളം',
      enabledGlobally: true,
      notes: 'Ready for Kerala and southern regional expansion.',
      updatedAt: NOW,
    },
  ];

  const states: DatabaseSchema['states'] = [
    {
      id: 'state_tn',
      code: 'TN',
      name: 'Tamil Nadu',
      localName: 'தமிழ்நாடு',
      departmentName: 'Tamil Nadu Civil Supplies & Consumer Protection (Demo)',
      distributionCycleLabel: 'Monthly Cycle · 1st to Last Calendar Day',
      portalNoticeBanner:
        'Tamil Nadu Pilot Ruleset: Free Parboiled Rice (PHH/AAY/NPHH) & subsidized essentials active across 5 sample districts.',
      portabilityAllowed: true,
      defaultLanguage: 'en',
      supportedLanguages: ['en', 'ta'],
      cardCategories: [
        {
          code: 'PHH',
          name: 'Priority Household (PHH)',
          description: 'Demonstration priority rice and essential commodity entitlement configuration.',
          active: true,
        },
        {
          code: 'AAY',
          name: 'Antyodaya Anna Yojana (AAY)',
          description: 'Demonstration highest-priority household fixed grain entitlement configuration.',
          active: true,
        },
        {
          code: 'NPHH',
          name: 'Non-Priority Household (NPHH)',
          description: 'Demonstration standard rice and sugar entitlement configuration.',
          active: true,
        },
      ],
      active: true,
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'state_mh',
      code: 'MH',
      name: 'Maharashtra',
      localName: 'महाराष्ट्र',
      departmentName: 'Maharashtra Food, Civil Supplies & Consumer Protection (Demo)',
      distributionCycleLabel: 'Monthly Quota · Saffron & Yellow Card Norms',
      portalNoticeBanner:
        'Maharashtra Sample Ruleset: Wheat-led and rice allocation with saffron/yellow card pricing.',
      portabilityAllowed: true,
      defaultLanguage: 'en',
      supportedLanguages: ['en', 'hi', 'mr'],
      cardCategories: [
        {
          code: 'PHH',
          name: 'Priority Household (Saffron Card)',
          description: 'Demonstration state-configured wheat, rice, and pulses entitlement.',
          active: true,
        },
        {
          code: 'AAY',
          name: 'Antyodaya Anna Yojana (Yellow Card)',
          description: 'Demonstration fixed 35 kg foodgrain bundle configuration.',
          active: true,
        },
      ],
      active: true,
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'state_ka',
      code: 'KA',
      name: 'Karnataka',
      localName: 'ಕರ್ನಾಟಕ',
      departmentName: 'Karnataka Food, Civil Supplies & Consumer Affairs (Demo)',
      distributionCycleLabel: 'Monthly Anna-Millet Allocation Cycle',
      portalNoticeBanner:
        'Karnataka Sample Ruleset: BPL & AAY grain, ragi millet, and toor dal distribution configuration.',
      portabilityAllowed: true,
      defaultLanguage: 'en',
      supportedLanguages: ['en', 'kn', 'hi'],
      cardCategories: [
        {
          code: 'BPL',
          name: 'Below Poverty Line (BPL Demo)',
          description: 'Demonstration rice, ragi millet, and toor dal entitlement configuration.',
          active: true,
        },
        {
          code: 'AAY',
          name: 'Antyodaya (AAY Demo)',
          description: 'Demonstration priority household grain allocation.',
          active: true,
        },
      ],
      active: true,
      createdAt: NOW,
      updatedAt: NOW,
    },
  ];

  const districts: DatabaseSchema['districts'] = [
    { id: 'dist_tn_chn', stateCode: 'TN', code: 'TN-CHN', name: 'Chennai', fairPriceShopsCount: 1420, active: true, createdAt: NOW, updatedAt: NOW },
    { id: 'dist_tn_cbe', stateCode: 'TN', code: 'TN-CBE', name: 'Coimbatore', fairPriceShopsCount: 1185, active: true, createdAt: NOW, updatedAt: NOW },
    { id: 'dist_tn_mdu', stateCode: 'TN', code: 'TN-MDU', name: 'Madurai', fairPriceShopsCount: 1090, active: true, createdAt: NOW, updatedAt: NOW },
    { id: 'dist_tn_try', stateCode: 'TN', code: 'TN-TRY', name: 'Tiruchirappalli', fairPriceShopsCount: 980, active: true, createdAt: NOW, updatedAt: NOW },
    { id: 'dist_tn_slm', stateCode: 'TN', code: 'TN-SLM', name: 'Salem', fairPriceShopsCount: 1120, active: true, createdAt: NOW, updatedAt: NOW },
    { id: 'dist_mh_pun', stateCode: 'MH', code: 'MH-PUN', name: 'Pune', fairPriceShopsCount: 1640, active: true, createdAt: NOW, updatedAt: NOW },
    { id: 'dist_mh_mum', stateCode: 'MH', code: 'MH-MUM', name: 'Mumbai Suburban', fairPriceShopsCount: 1920, active: true, createdAt: NOW, updatedAt: NOW },
    { id: 'dist_ka_blr', stateCode: 'KA', code: 'KA-BLR', name: 'Bengaluru Urban', fairPriceShopsCount: 1510, active: true, createdAt: NOW, updatedAt: NOW },
    { id: 'dist_ka_mys', stateCode: 'KA', code: 'KA-MYS', name: 'Mysuru', fairPriceShopsCount: 890, active: true, createdAt: NOW, updatedAt: NOW },
  ];

  const products: DatabaseSchema['products'] = [
    {
      id: 'prod_rice',
      sku: 'PDS-RICE-01',
      name: 'Parboiled Ration Rice',
      unit: 'kg',
      category: 'grain',
      imageUrl: '/src/assets/images/product_rice_1796190630603.jpg',
      description: 'Clean fortified parboiled staple rice configured for monthly demonstration distribution.',
      active: true,
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'prod_wheat',
      sku: 'PDS-WHT-02',
      name: 'Whole Wheat',
      unit: 'kg',
      category: 'grain',
      imageUrl: '/src/assets/images/product_wheat_1796190630648.jpg',
      description: 'Graded milling-quality whole wheat allocated under configurable state rules.',
      active: true,
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'prod_sugar',
      sku: 'PDS-SUG-03',
      name: 'Crystal Sugar',
      unit: 'kg',
      category: 'sweetener',
      imageUrl: '/src/assets/images/product_sugar_1796190631447.jpg',
      description: 'Refined white crystal sugar provided at demonstration subsidized pricing.',
      active: true,
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'prod_oil',
      sku: 'PDS-OIL-04',
      name: 'Refined Cooking Oil',
      unit: 'L',
      category: 'oil',
      imageUrl: '/src/assets/images/product_cooking_oil_1796190631669.jpg',
      description: 'Fortified cooking oil pouch/bottle configured for eligible household categories.',
      active: true,
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'prod_dal',
      sku: 'PDS-DAL-05',
      name: 'Toor Dal',
      unit: 'kg',
      category: 'pulses',
      imageUrl: '/src/assets/images/product_toor_dal_1796190631192.jpg',
      description: 'Split yellow pigeon peas (toor dal) for household protein nutrition support.',
      active: true,
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'prod_millet',
      sku: 'PDS-MIL-06',
      name: 'Finger Millet (Ragi)',
      unit: 'kg',
      category: 'grain',
      imageUrl: '/src/assets/images/product_ragi_millet_1796206217928.jpg',
      description: 'Nutritious whole finger millet (ragi) configurable for state nutrition and priority household schemes.',
      active: true,
      createdAt: NOW,
      updatedAt: NOW,
    },
  ];

  const entitlementRules: DatabaseSchema['entitlementRules'] = [
    // Tamil Nadu - PHH (Demonstration configuration)
    { id: 'rule_tn_phh_rice', stateCode: 'TN', cardCategoryCode: 'PHH', productId: 'prod_rice', monthlyQuotaPerCard: 5, perMemberBonus: 5, baseMarketPrice: 38, subsidyAmount: 38, beneficiaryPrice: 0, allowPartialQuantity: true, active: true, createdAt: NOW, updatedAt: NOW },
    { id: 'rule_tn_phh_wheat', stateCode: 'TN', cardCategoryCode: 'PHH', productId: 'prod_wheat', monthlyQuotaPerCard: 5, perMemberBonus: 0, baseMarketPrice: 32, subsidyAmount: 24.5, beneficiaryPrice: 7.5, allowPartialQuantity: true, active: true, createdAt: NOW, updatedAt: NOW },
    { id: 'rule_tn_phh_sugar', stateCode: 'TN', cardCategoryCode: 'PHH', productId: 'prod_sugar', monthlyQuotaPerCard: 2, perMemberBonus: 0, baseMarketPrice: 44, subsidyAmount: 30.5, beneficiaryPrice: 13.5, allowPartialQuantity: true, active: true, createdAt: NOW, updatedAt: NOW },
    { id: 'rule_tn_phh_oil', stateCode: 'TN', cardCategoryCode: 'PHH', productId: 'prod_oil', monthlyQuotaPerCard: 1, perMemberBonus: 0, baseMarketPrice: 115, subsidyAmount: 90, beneficiaryPrice: 25, allowPartialQuantity: false, active: true, createdAt: NOW, updatedAt: NOW },
    { id: 'rule_tn_phh_dal', stateCode: 'TN', cardCategoryCode: 'PHH', productId: 'prod_dal', monthlyQuotaPerCard: 1, perMemberBonus: 0, baseMarketPrice: 135, subsidyAmount: 105, beneficiaryPrice: 30, allowPartialQuantity: false, active: true, createdAt: NOW, updatedAt: NOW },

    // Tamil Nadu - AAY
    { id: 'rule_tn_aay_rice', stateCode: 'TN', cardCategoryCode: 'AAY', productId: 'prod_rice', monthlyQuotaPerCard: 35, perMemberBonus: 0, baseMarketPrice: 38, subsidyAmount: 38, beneficiaryPrice: 0, allowPartialQuantity: true, active: true, createdAt: NOW, updatedAt: NOW },
    { id: 'rule_tn_aay_sugar', stateCode: 'TN', cardCategoryCode: 'AAY', productId: 'prod_sugar', monthlyQuotaPerCard: 2, perMemberBonus: 0, baseMarketPrice: 44, subsidyAmount: 30.5, beneficiaryPrice: 13.5, allowPartialQuantity: true, active: true, createdAt: NOW, updatedAt: NOW },
    { id: 'rule_tn_aay_oil', stateCode: 'TN', cardCategoryCode: 'AAY', productId: 'prod_oil', monthlyQuotaPerCard: 1, perMemberBonus: 0, baseMarketPrice: 115, subsidyAmount: 90, beneficiaryPrice: 25, allowPartialQuantity: false, active: true, createdAt: NOW, updatedAt: NOW },
    { id: 'rule_tn_aay_dal', stateCode: 'TN', cardCategoryCode: 'AAY', productId: 'prod_dal', monthlyQuotaPerCard: 1, perMemberBonus: 0, baseMarketPrice: 135, subsidyAmount: 105, beneficiaryPrice: 30, allowPartialQuantity: false, active: true, createdAt: NOW, updatedAt: NOW },
    { id: 'rule_tn_aay_millet', stateCode: 'TN', cardCategoryCode: 'AAY', productId: 'prod_millet', monthlyQuotaPerCard: 2, perMemberBonus: 0, baseMarketPrice: 48, subsidyAmount: 48, beneficiaryPrice: 0, allowPartialQuantity: true, active: true, createdAt: NOW, updatedAt: NOW },

    // Tamil Nadu - NPHH
    { id: 'rule_tn_nphh_rice', stateCode: 'TN', cardCategoryCode: 'NPHH', productId: 'prod_rice', monthlyQuotaPerCard: 10, perMemberBonus: 0, baseMarketPrice: 38, subsidyAmount: 38, beneficiaryPrice: 0, allowPartialQuantity: true, active: true, createdAt: NOW, updatedAt: NOW },
    { id: 'rule_tn_nphh_sugar', stateCode: 'TN', cardCategoryCode: 'NPHH', productId: 'prod_sugar', monthlyQuotaPerCard: 2, perMemberBonus: 0, baseMarketPrice: 44, subsidyAmount: 19, beneficiaryPrice: 25, allowPartialQuantity: true, active: true, createdAt: NOW, updatedAt: NOW },

    // Maharashtra - PHH
    { id: 'rule_mh_phh_wheat', stateCode: 'MH', cardCategoryCode: 'PHH', productId: 'prod_wheat', monthlyQuotaPerCard: 3, perMemberBonus: 3, baseMarketPrice: 32, subsidyAmount: 30, beneficiaryPrice: 2, allowPartialQuantity: true, active: true, createdAt: NOW, updatedAt: NOW },
    { id: 'rule_mh_phh_rice', stateCode: 'MH', cardCategoryCode: 'PHH', productId: 'prod_rice', monthlyQuotaPerCard: 2, perMemberBonus: 2, baseMarketPrice: 38, subsidyAmount: 35, beneficiaryPrice: 3, allowPartialQuantity: true, active: true, createdAt: NOW, updatedAt: NOW },
    { id: 'rule_mh_phh_dal', stateCode: 'MH', cardCategoryCode: 'PHH', productId: 'prod_dal', monthlyQuotaPerCard: 1, perMemberBonus: 0, baseMarketPrice: 135, subsidyAmount: 100, beneficiaryPrice: 35, allowPartialQuantity: false, active: true, createdAt: NOW, updatedAt: NOW },

    // Maharashtra - AAY
    { id: 'rule_mh_aay_wheat', stateCode: 'MH', cardCategoryCode: 'AAY', productId: 'prod_wheat', monthlyQuotaPerCard: 20, perMemberBonus: 0, baseMarketPrice: 32, subsidyAmount: 30, beneficiaryPrice: 2, allowPartialQuantity: true, active: true, createdAt: NOW, updatedAt: NOW },
    { id: 'rule_mh_aay_rice', stateCode: 'MH', cardCategoryCode: 'AAY', productId: 'prod_rice', monthlyQuotaPerCard: 15, perMemberBonus: 0, baseMarketPrice: 38, subsidyAmount: 35, beneficiaryPrice: 3, allowPartialQuantity: true, active: true, createdAt: NOW, updatedAt: NOW },

    // Karnataka - BPL
    { id: 'rule_ka_bpl_rice', stateCode: 'KA', cardCategoryCode: 'BPL', productId: 'prod_rice', monthlyQuotaPerCard: 5, perMemberBonus: 5, baseMarketPrice: 38, subsidyAmount: 38, beneficiaryPrice: 0, allowPartialQuantity: true, active: true, createdAt: NOW, updatedAt: NOW },
    { id: 'rule_ka_bpl_dal', stateCode: 'KA', cardCategoryCode: 'BPL', productId: 'prod_dal', monthlyQuotaPerCard: 2, perMemberBonus: 0, baseMarketPrice: 135, subsidyAmount: 105, beneficiaryPrice: 30, allowPartialQuantity: true, active: true, createdAt: NOW, updatedAt: NOW },
    { id: 'rule_ka_bpl_millet', stateCode: 'KA', cardCategoryCode: 'BPL', productId: 'prod_millet', monthlyQuotaPerCard: 2, perMemberBonus: 0, baseMarketPrice: 48, subsidyAmount: 48, beneficiaryPrice: 0, allowPartialQuantity: true, active: true, createdAt: NOW, updatedAt: NOW },
    { id: 'rule_ka_aay_rice', stateCode: 'KA', cardCategoryCode: 'AAY', productId: 'prod_rice', monthlyQuotaPerCard: 35, perMemberBonus: 0, baseMarketPrice: 38, subsidyAmount: 38, beneficiaryPrice: 0, allowPartialQuantity: true, active: true, createdAt: NOW, updatedAt: NOW },
  ];

  const inventory: DatabaseSchema['inventory'] = [];
  for (const dist of districts) {
    for (const prod of products) {
      inventory.push({
        id: `inv_${dist.code}_${prod.id}`,
        stateCode: dist.stateCode,
        districtCode: dist.code,
        productId: prod.id,
        stockQuantity: prod.id === 'prod_rice' ? 4500 : prod.id === 'prod_wheat' ? 2800 : 1200,
        reorderLevel: 250,
        unit: prod.unit,
        updatedAt: NOW,
      });
    }
  }

  const rationCards: DatabaseSchema['rationCards'] = [
    {
      id: 'rc_tn_4821',
      cardRef: 'TN-PDS-2026-4821',
      maskedCardRef: 'XXXX-XXXX-4821',
      stateCode: 'TN',
      districtCode: 'TN-CHN',
      categoryCode: 'PHH',
      headOfFamily: 'Meenakshi Sundaram',
      familySize: 4,
      issuedYear: 2024,
      status: 'active',
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'rc_tn_7390',
      cardRef: 'TN-PDS-2026-7390',
      maskedCardRef: 'XXXX-XXXX-7390',
      stateCode: 'TN',
      districtCode: 'TN-CBE',
      categoryCode: 'AAY',
      headOfFamily: 'Karthikeyan Natarajan',
      familySize: 3,
      issuedYear: 2023,
      status: 'active',
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'rc_tn_1104',
      cardRef: 'TN-PDS-2026-1104',
      maskedCardRef: 'XXXX-XXXX-1104',
      stateCode: 'TN',
      districtCode: 'TN-MDU',
      categoryCode: 'NPHH',
      headOfFamily: 'Lakshmi Venkataraman',
      familySize: 2,
      issuedYear: 2025,
      status: 'active',
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'rc_mh_3092',
      cardRef: 'MH-PDS-2026-3092',
      maskedCardRef: 'XXXX-XXXX-3092',
      stateCode: 'MH',
      districtCode: 'MH-PUN',
      categoryCode: 'PHH',
      headOfFamily: 'Suresh Kulkarni',
      familySize: 4,
      issuedYear: 2024,
      status: 'active',
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'rc_ka_5541',
      cardRef: 'KA-PDS-2026-5541',
      maskedCardRef: 'XXXX-XXXX-5541',
      stateCode: 'KA',
      districtCode: 'KA-BLR',
      categoryCode: 'BPL',
      headOfFamily: 'Anitha Gowda',
      familySize: 3,
      issuedYear: 2024,
      status: 'active',
      createdAt: NOW,
      updatedAt: NOW,
    },
  ];

  const stateCatalogs: DatabaseSchema['stateCatalogs'] = [
    // Tamil Nadu State Catalogue (all 6 commodities configured with Tamil regional labels)
    { id: 'scat_tn_rice', stateCode: 'TN', productId: 'prod_rice', localProductName: 'புழுங்கல் அரிசி (Parboiled Rice)', localDescription: 'TN Civil Supplies fortified parboiled rice allocation.', defaultMarketPrice: 38, defaultSubsidyAmount: 38, availableInState: true, displayOrder: 1, updatedAt: NOW },
    { id: 'scat_tn_wheat', stateCode: 'TN', productId: 'prod_wheat', localProductName: 'கோதுமை (Whole Wheat)', localDescription: 'TN demonstration wheat quota per ration card.', defaultMarketPrice: 32, defaultSubsidyAmount: 24.5, availableInState: true, displayOrder: 2, updatedAt: NOW },
    { id: 'scat_tn_sugar', stateCode: 'TN', productId: 'prod_sugar', localProductName: 'சர்க்கரை (Crystal Sugar)', localDescription: 'TN subsidized crystal sugar entitlement.', defaultMarketPrice: 44, defaultSubsidyAmount: 30.5, availableInState: true, displayOrder: 3, updatedAt: NOW },
    { id: 'scat_tn_oil', stateCode: 'TN', productId: 'prod_oil', localProductName: 'சமையல் எண்ணெய் (Cooking Oil)', localDescription: 'TN fortified palmolein/refined cooking oil pouch.', defaultMarketPrice: 115, defaultSubsidyAmount: 90, availableInState: true, displayOrder: 4, updatedAt: NOW },
    { id: 'scat_tn_dal', stateCode: 'TN', productId: 'prod_dal', localProductName: 'துவரம் பருப்பு (Toor Dal)', localDescription: 'TN special PDS pulses support pack.', defaultMarketPrice: 135, defaultSubsidyAmount: 105, availableInState: true, displayOrder: 5, updatedAt: NOW },
    { id: 'scat_tn_millet', stateCode: 'TN', productId: 'prod_millet', localProductName: 'கேழ்வரகு (Finger Millet / Ragi)', localDescription: 'TN nutrition millet allocation (AAY default; expandable via admin).', defaultMarketPrice: 48, defaultSubsidyAmount: 48, availableInState: true, displayOrder: 6, updatedAt: NOW },

    // Maharashtra State Catalogue (wheat-led regional catalogue; oil & millet excluded by default to demonstrate state autonomy)
    { id: 'scat_mh_wheat', stateCode: 'MH', productId: 'prod_wheat', localProductName: 'गहू (Whole Wheat)', localDescription: 'Maharashtra primary foodgrain allocation under Saffron/Yellow card norms.', defaultMarketPrice: 32, defaultSubsidyAmount: 30, availableInState: true, displayOrder: 1, updatedAt: NOW },
    { id: 'scat_mh_rice', stateCode: 'MH', productId: 'prod_rice', localProductName: 'तांदूळ (Parboiled Rice)', localDescription: 'Maharashtra regional rice entitlement at ₹3/kg demo rate.', defaultMarketPrice: 38, defaultSubsidyAmount: 35, availableInState: true, displayOrder: 2, updatedAt: NOW },
    { id: 'scat_mh_dal', stateCode: 'MH', productId: 'prod_dal', localProductName: 'तूर डाळ (Toor Dal)', localDescription: 'Maharashtra priority pulses supplement.', defaultMarketPrice: 135, defaultSubsidyAmount: 100, availableInState: true, displayOrder: 3, updatedAt: NOW },
    { id: 'scat_mh_sugar', stateCode: 'MH', productId: 'prod_sugar', localProductName: 'साखर (Crystal Sugar)', localDescription: 'Maharashtra seasonal crystal sugar catalogue item.', defaultMarketPrice: 44, defaultSubsidyAmount: 24, availableInState: true, displayOrder: 4, updatedAt: NOW },
    { id: 'scat_mh_oil', stateCode: 'MH', productId: 'prod_oil', localProductName: 'Refined Cooking Oil', defaultMarketPrice: 115, defaultSubsidyAmount: 75, availableInState: false, displayOrder: 5, updatedAt: NOW },
    { id: 'scat_mh_millet', stateCode: 'MH', productId: 'prod_millet', localProductName: 'Finger Millet (Ragi)', defaultMarketPrice: 48, defaultSubsidyAmount: 38, availableInState: false, displayOrder: 6, updatedAt: NOW },

    // Karnataka State Catalogue (Anna-Millet focus: rice, ragi, toor dal, oil)
    { id: 'scat_ka_rice', stateCode: 'KA', productId: 'prod_rice', localProductName: 'ಅಕ್ಕಿ (Parboiled Rice)', localDescription: 'Karnataka BPL & AAY free grain distribution.', defaultMarketPrice: 38, defaultSubsidyAmount: 38, availableInState: true, displayOrder: 1, updatedAt: NOW },
    { id: 'scat_ka_millet', stateCode: 'KA', productId: 'prod_millet', localProductName: 'ರಾಗಿ (Finger Millet / Ragi)', localDescription: 'Karnataka flagship millet supplement.', defaultMarketPrice: 48, defaultSubsidyAmount: 48, availableInState: true, displayOrder: 2, updatedAt: NOW },
    { id: 'scat_ka_dal', stateCode: 'KA', productId: 'prod_dal', localProductName: 'ತೊಗರಿ ಬೇಳೆ (Toor Dal)', localDescription: 'Karnataka subsidized protein pulse allocation.', defaultMarketPrice: 135, defaultSubsidyAmount: 105, availableInState: true, displayOrder: 3, updatedAt: NOW },
    { id: 'scat_ka_oil', stateCode: 'KA', productId: 'prod_oil', localProductName: 'ಅಡುಗೆ ಎಣ್ಣೆ (Cooking Oil)', localDescription: 'Karnataka regional cooking oil allocation.', defaultMarketPrice: 115, defaultSubsidyAmount: 85, availableInState: true, displayOrder: 4, updatedAt: NOW },
    { id: 'scat_ka_wheat', stateCode: 'KA', productId: 'prod_wheat', localProductName: 'Whole Wheat', defaultMarketPrice: 32, defaultSubsidyAmount: 20, availableInState: false, displayOrder: 5, updatedAt: NOW },
    { id: 'scat_ka_sugar', stateCode: 'KA', productId: 'prod_sugar', localProductName: 'Crystal Sugar', defaultMarketPrice: 44, defaultSubsidyAmount: 22, availableInState: false, displayOrder: 6, updatedAt: NOW },
  ];

  const stateNotifications: DatabaseSchema['stateNotifications'] = [
    {
      id: 'notif_central_interop',
      stateCode: 'ALL',
      districtCode: 'ALL',
      cardCategoryCode: 'ALL',
      severity: 'info',
      title: 'Central Interoperability Standard Active',
      message:
        'Cross-state ration card masking, server-side quota enforcement, and QR-verifiable PDF receipts follow the central demonstration schema.',
      active: true,
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'notif_tn_monthly',
      stateCode: 'TN',
      districtCode: 'ALL',
      cardCategoryCode: 'ALL',
      severity: 'success',
      title: 'Tamil Nadu Monthly Demonstration Allocation Open',
      message:
        'Free Parboiled Rice and subsidized wheat, sugar, cooking oil, and toor dal are available under configured TN PHH/AAY/NPHH rules.',
      active: true,
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'notif_tn_chn_depot',
      stateCode: 'TN',
      districtCode: 'TN-CHN',
      cardCategoryCode: 'ALL',
      severity: 'info',
      title: 'Chennai District Sample Shop Timing Notice',
      message:
        'Chennai Fair Price Shop demonstration depots reflect 1,420 active outlets with instant zero-payment receipt confirmation.',
      active: true,
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'notif_mh_monthly',
      stateCode: 'MH',
      districtCode: 'ALL',
      cardCategoryCode: 'ALL',
      severity: 'info',
      title: 'Maharashtra Wheat & Rice Demonstration Cycle',
      message:
        'Saffron (PHH) and Yellow (AAY) card rules apply separate wheat-dominant pricing (₹2/kg wheat, ₹3/kg rice demo rates).',
      active: true,
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'notif_ka_millet',
      stateCode: 'KA',
      districtCode: 'ALL',
      cardCategoryCode: 'ALL',
      severity: 'success',
      title: 'Karnataka Anna-Millet Demonstration Allocation',
      message:
        'BPL households in Karnataka receive free rice and ragi millet alongside subsidized toor dal.',
      active: true,
      createdAt: NOW,
      updatedAt: NOW,
    },
  ];

  return {
    centralConfig,
    languageConfigs,
    users: [],
    beneficiaries: [],
    rationCards,
    states,
    districts,
    products,
    stateCatalogs,
    stateNotifications,
    entitlementRules,
    inventory,
    orders: [],
    transactions: [],
    paymentRecords: [],
    receipts: [],
    complaints: [],
    auditLogs: [
      {
        id: 'audit_seed_001',
        actorUserId: 'system',
        actorRole: 'system',
        action: 'INITIALIZE_MULTI_STATE_SEED',
        targetCollection: 'states',
        targetId: 'state_tn',
        summary: 'Initialized demonstration multi-state schema with Tamil Nadu (TN), Maharashtra (MH), and Karnataka (KA) rules.',
        ipAddress: '127.0.0.1',
        timestamp: NOW,
      },
    ],
  };
}
