export type CustomerLang = 'en' | 'si' | 'ta';

const STORAGE_KEY = 'warrantrack_customer_lang';

export const CUSTOMER_LANG_OPTIONS: { code: CustomerLang; shortLabel: string; nativeLabel: string }[] = [
  { code: 'en', shortLabel: 'EN', nativeLabel: 'English' },
  { code: 'si', shortLabel: 'සිං', nativeLabel: 'සිංහල' },
  { code: 'ta', shortLabel: 'தமிழ்', nativeLabel: 'தமிழ்' },
];

export function getStoredCustomerLang(): CustomerLang {
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    if (val === 'en' || val === 'si' || val === 'ta') return val;
  } catch {
    // Ignore storage errors
  }
  return 'en';
}

export function setStoredCustomerLang(lang: CustomerLang): void {
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Ignore storage errors
  }
}

export interface CustomerStrings {
  verify: {
    verifiedActive: string;
    expired: string;
    validHeading: string;
    expiredHeading: string;
    officialRecord: string;
    product: string;
    model: string;
    authorizedRetailer: string;
    startDate: string;
    expiryDate: string;
    coverageTerms: string;
    privacyNotice: string;
    verificationFailed: string;
    invalidTokenFallback: string;
    close: string;
    returnHome: string;
  };
  certificate: {
    platformTagline: string;
    title: string;
    subtitle: string;
    activeCoverage: string;
    expiringLabel: (days: number) => string;
    expired: string;
    registeredProduct: string;
    authorizedRetailer: string;
    invoiceReference: string;
    registeredPurchase: string;
    coveragePeriod: string;
    warrantyDuration: string;
    standardCoverage: string;
    policyTerms: string;
    defaultTerms: string;
    verifiedDigitalRecord: string;
    scanInstructions: string;
    downloadPdf: string;
    printCertificate: string;
  };
  whatsapp: {
    digitalReceipt: string;
    invoice: string;
    customer: string;
    walkIn: string;
    items: string;
    warranty: string;
    validUntil: string;
    grandTotal: string;
    payment: string;
    thankYou: string;
  };
}

export const CUSTOMER_TRANSLATIONS: Record<CustomerLang, CustomerStrings> = {
  en: {
    verify: {
      verifiedActive: 'Verified Active',
      expired: 'Expired',
      validHeading: 'Valid Warranty Verified',
      expiredHeading: 'Warranty Expired',
      officialRecord: 'Official digital record from WarranTrack Platform',
      product: 'Product',
      model: 'Model',
      authorizedRetailer: 'Authorized Retailer',
      startDate: 'Start Date',
      expiryDate: 'Expiry Date (Inclusive)',
      coverageTerms: 'Coverage Terms',
      privacyNotice:
        'Privacy Protection: Customer contact details and internal IDs are withheld in accordance with privacy requirements.',
      verificationFailed: 'Verification Failed',
      invalidTokenFallback: 'Invalid or unrecognized warranty verification token.',
      close: 'Close',
      returnHome: 'Return to Home',
    },
    certificate: {
      platformTagline: 'WarranTrack Digital Warranty Platform',
      title: 'Digital Warranty Certificate',
      subtitle: 'Official tamper-evident proof of warranty coverage',
      activeCoverage: 'Active Coverage',
      expiringLabel: (days) => `Expiring (${days}d)`,
      expired: 'Expired',
      registeredProduct: 'Registered Product',
      authorizedRetailer: 'Authorized Retailer',
      invoiceReference: 'Invoice Reference',
      registeredPurchase: 'Registered Purchase',
      coveragePeriod: 'Coverage Period (Inclusive)',
      warrantyDuration: 'Warranty Duration',
      standardCoverage: 'Standard Coverage',
      policyTerms: 'Coverage Policy Terms',
      defaultTerms: 'Standard manufacturer and retailer warranty terms apply.',
      verifiedDigitalRecord: 'Officially Verified Digital Record',
      scanInstructions: 'Scan the QR code with any smartphone camera to confirm live warranty status.',
      downloadPdf: 'Download PDF',
      printCertificate: 'Print Certificate',
    },
    whatsapp: {
      digitalReceipt: 'Digital Receipt',
      invoice: 'Invoice',
      customer: 'Customer',
      walkIn: 'Walk-in Customer',
      items: 'Items',
      warranty: 'Warranty',
      validUntil: 'Valid until',
      grandTotal: 'Grand Total',
      payment: 'Payment',
      thankYou: 'Thank you for shopping with us! Powered by WarranTrack.',
    },
  },
  si: {
    verify: {
      verifiedActive: 'සක්‍රීය වගකීම තහවුරු විය',
      expired: 'කල් ඉකුත් වී ඇත',
      validHeading: 'වලංගු ඩිජිටල් වගකීම් සහතිකය',
      expiredHeading: 'වගකීම් කාලය අවසන්',
      officialRecord: 'WarranTrack ඩිජිටල් වගකීම් පද්ධතියේ නිල වාර්තාවකි',
      product: 'භාණ්ඩය',
      model: 'මාදිලිය',
      authorizedRetailer: 'බලයලත් අලෙවි නියෝජිත',
      startDate: 'ආරම්භක දිනය',
      expiryDate: 'අවසන් වන දිනය (ඇතුළත්ව)',
      coverageTerms: 'වගකීම් කොන්දේසි',
      privacyNotice:
        'පෞද්ගලිකත්ව ආරක්ෂාව: පාරිභෝගික දුරකථන අංක සහ පෞද්ගලික තොරතුරු ආරක්ෂිතව සඟවා ඇත.',
      verificationFailed: 'තහවුරු කිරීම අසාර්ථකයි',
      invalidTokenFallback: 'වලංගු නොවන හෝ හඳුනාගත නොහැකි වගකීම් කේතයකි.',
      close: 'වසන්න',
      returnHome: 'මුල් පිටුවට',
    },
    certificate: {
      platformTagline: 'WarranTrack ඩිජිටල් වගකීම් පද්ධතිය',
      title: 'ඩිජිටල් වගකීම් සහතිකය',
      subtitle: 'වගකීම් ආවරණය පිළිබඳ නිල ඩිජිටල් සාක්ෂියකි',
      activeCoverage: 'සක්‍රීය වගකීම',
      expiringLabel: (days) => `දින ${days}කින් අවසන්`,
      expired: 'කල් ඉකුත් විය',
      registeredProduct: 'ලියාපදිංචි භාණ්ඩය',
      authorizedRetailer: 'බලයලත් වෙළඳසැල',
      invoiceReference: 'බිල්පත් අංකය',
      registeredPurchase: 'ලියාපදිංචි මිලදී ගැනීම',
      coveragePeriod: 'වගකීම් කාලසීමාව (ඇතුළත්ව)',
      warrantyDuration: 'වගකීම් කාලය',
      standardCoverage: 'සම්මත වගකීම',
      policyTerms: 'වගකීම් කොන්දේසි',
      defaultTerms: 'සම්මත නිෂ්පාදක සහ අලෙවිකරු වගකීම් කොන්දේසි අදාළ වේ.',
      verifiedDigitalRecord: 'නිල වශයෙන් තහවුරු කළ ඩිජිටල් වාර්තාව',
      scanInstructions: 'සජීවී වගකීම් තත්ත්වය පරීක්ෂා කිරීමට ඕනෑම දුරකථන කැමරාවකින් QR කේතය ස්කෑන් කරන්න.',
      downloadPdf: 'PDF බාගන්න',
      printCertificate: 'සහතිකය මුද්‍රණය',
    },
    whatsapp: {
      digitalReceipt: 'ඩිජිටල් බිල්පත',
      invoice: 'බිල්පත් අංකය',
      customer: 'පාරිභෝගිකයා',
      walkIn: 'පාරිභෝගිකයා',
      items: 'භාණ්ඩ',
      warranty: 'වගකීම',
      validUntil: 'වලංගු දිනය',
      grandTotal: 'මුළු මුදල',
      payment: 'ගෙවීම් ක්‍රමය',
      thankYou: 'අපෙන් මිලදී ගත් ඔබට ස්තූතියි! WarranTrack මගින් බලගැන්වේ.',
    },
  },
  ta: {
    verify: {
      verifiedActive: 'செயலில் உள்ள உத்தரவாதம்',
      expired: 'காலாவதியானது',
      validHeading: 'செல்லுபடியாகும் டிஜிட்டல் உத்தரவாதம்',
      expiredHeading: 'உத்தரவாதம் காலாவதியானது',
      officialRecord: 'WarranTrack டிஜிட்டல் உத்தரவாத தளத்தின் அதிகாரப்பூர்வ பதிவு',
      product: 'பொருள்',
      model: 'மாதிரி',
      authorizedRetailer: 'அங்கீகரிக்கப்பட்ட விற்பனையாளர்',
      startDate: 'தொடக்க தேதி',
      expiryDate: 'முடிவு தேதி (உட்பட)',
      coverageTerms: 'உத்தரவாத நிபந்தனைகள்',
      privacyNotice:
        'தனியுரிமைப் பாதுகாப்பு: வாடிக்கையாளரின் தனிப்பட்ட தொடர்பு விவரங்கள் பாதுகாப்பாக மறைக்கப்பட்டுள்ளன.',
      verificationFailed: 'சரிபார்ப்பு தோல்வியடைந்தது',
      invalidTokenFallback: 'தவறான அல்லது அடையாளம் காண முடியாத உத்தரவாத குறியீடு.',
      close: 'மூடு',
      returnHome: 'முகப்புக்குச் செல்',
    },
    certificate: {
      platformTagline: 'WarranTrack டிஜிட்டல் உத்தரவாத தளம்',
      title: 'டிஜிட்டல் உத்தரவாத சான்றிதழ்',
      subtitle: 'அதிகாரப்பூர்வ பாதுகாப்பான உத்தரவாத ஆதாரம்',
      activeCoverage: 'செயலில் உள்ளது',
      expiringLabel: (days) => `${days} நாட்களில் முடியும்`,
      expired: 'காலாவதியானது',
      registeredProduct: 'பதிவு செய்யப்பட்ட பொருள்',
      authorizedRetailer: 'அங்கீகரிக்கப்பட்ட கடை',
      invoiceReference: 'ரசீது எண்',
      registeredPurchase: 'பதிவு செய்யப்பட்ட கொள்முதல்',
      coveragePeriod: 'உத்தரவாத காலம் (உட்பட)',
      warrantyDuration: 'கால அளவு',
      standardCoverage: 'நிலையான உத்தரவாதம்',
      policyTerms: 'உத்தரவாத நிபந்தனைகள்',
      defaultTerms: 'நிலையான உற்பத்தியாளர் மற்றும் விற்பனையாளர் உத்தரவாத நிபந்தனைகள் பொருந்தும்.',
      verifiedDigitalRecord: 'அதிகாரப்பூர்வமாக சரிபார்க்கப்பட்ட டிஜிட்டல் பதிவு',
      scanInstructions: 'உத்தரவாத நிலையை உடனுக்குடன் சரிபார்க்க உங்கள் தொலைபேசி கேமராவில் QR குறியீட்டை ஸ்கேன் செய்யவும்.',
      downloadPdf: 'PDF பதிவிறக்கு',
      printCertificate: 'சான்றிதழை அச்சிடு',
    },
    whatsapp: {
      digitalReceipt: 'டிஜிட்டல் ரசீது',
      invoice: 'ரசீது எண்',
      customer: 'வாடிக்கையாளர்',
      walkIn: 'வாடிக்கையாளர்',
      items: 'பொருட்கள்',
      warranty: 'உத்தரவாதம்',
      validUntil: 'செல்லுபடியாகும் தேதி',
      grandTotal: 'மொத்த தொகை',
      payment: 'கட்டண முறை',
      thankYou: 'எங்களிடம் வாங்கியதற்கு நன்றி! WarranTrack மூலம் இயக்கப்படுகிறது.',
    },
  },
};
