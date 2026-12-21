import { CustomerLang } from './customerI18n';

export interface SiteStrings {
  nav: {
    capabilities: string;
    howItWorks: string;
    pricing: string;
    reviews: string;
    forRetailers: string;
    signIn: string;
    getStarted: string;
    createCustomerAccount: string;
    goToDashboard: string;
    roleAdmin: string;
    roleRetailer: string;
    roleCustomer: string;
    customerLinks: {
      dashboard: string;
      warranties: string;
      findPurchases: string;
      submitClaim: string;
      claims: string;
      notifications: string;
      profile: string;
    };
  };
  landing: {
    heroEyebrow: string;
    heroLine1: string;
    heroLine2Prefix: string;
    heroHighlight: string;
    heroDescription: string;
    createCustomerCta: string;
    registerRetailerCta: string;
    goToDashboardCta: string;
    stats: {
      qrValue: string;
      qrLabel: string;
      paperValue: string;
      paperLabel: string;
      claimValue: string;
      claimLabel: string;
      vaultValue: string;
      vaultLabel: string;
    };
    capabilitiesEyebrow: string;
    capabilitiesHeading: string;
    capabilitiesSub: string;
    howEyebrow: string;
    howHeading: string;
    howSub: string;
    pricingEyebrow: string;
    pricingHeading: string;
    pricingSub: string;
    mostPopular: string;
    managePlan: string;
    payHereBarTitle: string;
    reviewsEyebrow: string;
    reviewsHeading: string;
    reviewsSub: string;
    writeReview: string;
    editReview: string;
    signInToReview: string;
    ctaEyebrow: string;
    ctaHeading: string;
    ctaSub: string;
    ctaPrimaryGuest: string;
    ctaPrimaryUser: string;
    ctaSecondary: string;
  };
  auth: {
    loginTitle: string;
    loginSubtitle: string;
    emailLabel: string;
    passwordLabel: string;
    forgotPassword: string;
    signInButton: string;
    signingIn: string;
    noAccount: string;
    registerCustomerLink: string;
    areYouRetailer: string;
    registerRetailerLink: string;
    registerCustomerTitle: string;
    registerCustomerSubtitle: string;
    registerRetailerTitle: string;
    registerRetailerSubtitle: string;
    alreadyHaveAccount: string;
    signInLink: string;
  };
  customer: {
    dashboardTitle: string;
    dashboardSubtitle: string;
    activeWarranties: string;
    expiringSoon: string;
    openClaims: string;
    unreadAlerts: string;
    viewAllWarranties: string;
    findPurchasesBtn: string;
    submitClaimBtn: string;
    warrantiesTitle: string;
    warrantiesSubtitle: string;
    searchWarrantiesPlaceholder: string;
    viewCertificate: string;
    submitClaim: string;
    expiredClosed: string;
    claimsTitle: string;
    claimsSubtitle: string;
    newClaimBtn: string;
    submitClaimTitle: string;
    submitClaimSubtitle: string;
  };
}

export const SITE_TRANSLATIONS: Record<CustomerLang, SiteStrings> = {
  en: {
    nav: {
      capabilities: 'Capabilities',
      howItWorks: 'How It Works',
      pricing: 'Pricing',
      reviews: 'Reviews',
      forRetailers: 'For Retailers',
      signIn: 'Sign In',
      getStarted: 'Get Started',
      createCustomerAccount: 'Create Customer Account',
      goToDashboard: 'Go to Dashboard',
      roleAdmin: 'Administrator',
      roleRetailer: 'Retailer',
      roleCustomer: 'Customer',
      customerLinks: {
        dashboard: 'My Dashboard',
        warranties: 'Digital Warranties',
        findPurchases: 'Find & Link Purchases',
        submitClaim: 'Submit Claim',
        claims: 'My Claims & Tracking',
        notifications: 'Notifications',
        profile: 'My Profile',
      },
    },
    landing: {
      heroEyebrow: "Sri Lanka's Digital Warranty Ledger",
      heroLine1: 'Every warranty,',
      heroLine2Prefix: 'protected',
      heroHighlight: 'for good.',
      heroDescription:
        'Say goodbye to faded paper receipts and fragile warranty cards. WarranTrack centralizes purchases across participating retailers into one tamper-evident vault with instant QR verification and real-time claim tracking.',
      createCustomerCta: 'Create Customer Account',
      registerRetailerCta: 'Register as Retailer',
      goToDashboardCta: 'Go to Dashboard',
      stats: {
        qrValue: '100%',
        qrLabel: 'Tamper-Proof QR Tokens',
        paperValue: '0 Sheets',
        paperLabel: 'Paper Receipt Waste',
        claimValue: '< 2 min',
        claimLabel: 'Claim Submissions',
        vaultValue: '1 Vault',
        vaultLabel: 'All Participating Retailers',
      },
      capabilitiesEyebrow: 'Curated Capabilities',
      capabilitiesHeading: 'Explore the Ecosystem',
      capabilitiesSub: 'Harmonizing retailers, buyers, and service centers into a single digital ledger.',
      howEyebrow: 'Three Simple Steps',
      howHeading: 'From checkout counter to lifetime coverage.',
      howSub: 'Built for real retail workflows—zero manual scanning of faded thermal paper required.',
      pricingEyebrow: 'Transparent LKR Pricing for Retailers',
      pricingHeading: 'Simple Plans Built for Sri Lankan Shops',
      pricingSub:
        'Customers always use WarranTrack for free. Retailers start free and scale with local LKR billing via PayHere.',
      mostPopular: 'Most Popular',
      managePlan: 'Manage Plan',
      payHereBarTitle: 'Secured LKR Billing via PayHere',
      reviewsEyebrow: 'Verified Community',
      reviewsHeading: 'Trusted by Buyers & Merchants',
      reviewsSub: 'Hear how businesses and everyday consumers experience frictionless after-sales protection.',
      writeReview: 'Write a Review',
      editReview: 'Edit Your Review',
      signInToReview: 'Sign in to Rate & Review',
      ctaEyebrow: 'Ready to upgrade your warranties?',
      ctaHeading: 'Join the Next Generation of After-Sales Protection.',
      ctaSub:
        'Create an account in 60 seconds to link your first product or register as a partner retailer to issue digital warranty certificates.',
      ctaPrimaryGuest: 'Start Free Today',
      ctaPrimaryUser: 'Open Dashboard',
      ctaSecondary: 'Become a Partner Retailer',
    },
    auth: {
      loginTitle: 'Welcome Back',
      loginSubtitle: 'Sign in to manage your digital warranties, POS bills, and claims.',
      emailLabel: 'Email Address',
      passwordLabel: 'Password',
      forgotPassword: 'Forgot password?',
      signInButton: 'Sign In',
      signingIn: 'Signing in...',
      noAccount: "Don't have an account?",
      registerCustomerLink: 'Create Customer Account',
      areYouRetailer: 'Own a shop?',
      registerRetailerLink: 'Register as Retailer',
      registerCustomerTitle: 'Create Customer Account',
      registerCustomerSubtitle: 'Store all your digital warranties and track claims in one vault.',
      registerRetailerTitle: 'Register Your Business',
      registerRetailerSubtitle: 'Issue digital QR warranties and manage POS invoices effortlessly.',
      alreadyHaveAccount: 'Already have an account?',
      signInLink: 'Sign In',
    },
    customer: {
      dashboardTitle: 'My Warranty Dashboard',
      dashboardSubtitle: 'Track active product warranties, expiry reminders, and claim progress.',
      activeWarranties: 'Active Warranties',
      expiringSoon: 'Expiring Soon',
      openClaims: 'Open Claims',
      unreadAlerts: 'Unread Alerts',
      viewAllWarranties: 'View All Warranties',
      findPurchasesBtn: 'Find & Link Purchases',
      submitClaimBtn: 'Submit New Claim',
      warrantiesTitle: 'My Digital Warranties',
      warrantiesSubtitle: 'Access verified QR warranty certificates and submit service claims anytime.',
      searchWarrantiesPlaceholder: 'Search by product, brand, retailer, or S/N...',
      viewCertificate: 'View Certificate',
      submitClaim: 'Submit Claim',
      expiredClosed: 'Expired • claims closed',
      claimsTitle: 'My Warranty Claims',
      claimsSubtitle: 'Track live review, repair progress, and resolution updates for your claims.',
      newClaimBtn: 'Submit New Claim',
      submitClaimTitle: 'Submit a Warranty Claim',
      submitClaimSubtitle: 'Select an active warranty and describe the issue for quick retailer review.',
    },
  },
  si: {
    nav: {
      capabilities: 'විශේෂාංග',
      howItWorks: 'ක්‍රියාත්මක වන ආකාරය',
      pricing: 'මිල ගණන්',
      reviews: 'අදහස්',
      forRetailers: 'වෙළඳසැල් සඳහා',
      signIn: 'පිවිසෙන්න',
      getStarted: 'ආරම්භ කරන්න',
      createCustomerAccount: 'පාරිභෝගික ගිණුමක් සාදන්න',
      goToDashboard: 'ඩෑෂ්බෝඩ් වෙත',
      roleAdmin: 'පරිපාලක',
      roleRetailer: 'වෙළඳසැල',
      roleCustomer: 'පාරිභෝගික',
      customerLinks: {
        dashboard: 'මගේ ඩෑෂ්බෝඩ්',
        warranties: 'ඩිජිටල් වගකීම්',
        findPurchases: 'මිලදී ගැනීම් සම්බන්ධ කරන්න',
        submitClaim: 'වගකීම් ඉල්ලීමක් යවන්න',
        claims: 'මගේ ඉල්ලීම්',
        notifications: 'දැනුම්දීම්',
        profile: 'මගේ ගිණුම',
      },
    },
    landing: {
      heroEyebrow: 'ශ්‍රී ලංකාවේ ඩිජිටල් වගකීම් පද්ධතිය',
      heroLine1: 'ඔබේ සෑම වගකීමක්ම,',
      heroLine2Prefix: 'සදහටම',
      heroHighlight: 'සුරක්ෂිතයි.',
      heroDescription:
        'මැකී යන කඩදාසි බිල්පත් සහ නැතිවන වගකීම් කාඩ්පත්වලට සමුදෙන්න. WarranTrack මගින් ඔබේ සියලුම භාණ්ඩ වගකීම්, QR තහවුරු කිරීම සහ අලුත්වැඩියා ඉල්ලීම් එකම ඩිජිටල් ගිණුමක සුරක්ෂිත කරයි.',
      createCustomerCta: 'පාරිභෝගික ගිණුමක් සාදන්න',
      registerRetailerCta: 'වෙළඳසැලක් ලියාපදිංචි කරන්න',
      goToDashboardCta: 'ඩෑෂ්බෝඩ් වෙත යන්න',
      stats: {
        qrValue: '100%',
        qrLabel: 'ආරක්ෂිත QR කේත',
        paperValue: '0 කඩදාසි',
        paperLabel: 'බිල්පත් නාස්තියක් නැත',
        claimValue: 'මිනිත්තු 2 ට අඩු',
        claimLabel: 'වගකීම් ඉල්ලීම් යැවීම',
        vaultValue: '1 ගිණුමක්',
        vaultLabel: 'සියලුම අනුබද්ධ වෙළඳසැල් සඳහා',
      },
      capabilitiesEyebrow: 'ප්‍රධාන හැකියාවන්',
      capabilitiesHeading: 'WarranTrack පද්ධතිය ගවේෂණය කරන්න',
      capabilitiesSub: 'වෙළඳසැල්, පාරිභෝගිකයන් සහ සේවා මධ්‍යස්ථාන එකම ඩිජිටල් ජාලයකින් සම්බන්ධ කරයි.',
      howEyebrow: 'සරල පියවර තුනක්',
      howHeading: 'බිල්පත නිකුත් කළ මොහොතේ සිට සම්පූර්ණ වගකීම් ආවරණය.',
      howSub: 'සැබෑ ශ්‍රී ලාංකික වෙළඳසැල් සඳහා නිර්මාණය කර ඇත—කඩදාසි බිල්පත් ස්කෑන් කිරීම අවශ්‍ය නැත.',
      pricingEyebrow: 'වෙළඳසැල් සඳහා විනිවිද පෙනෙන LKR මිල ගණන්',
      pricingHeading: 'ශ්‍රී ලාංකික වෙළඳසැල් සඳහා සරල පැකේජ',
      pricingSub:
        'පාරිභෝගිකයන්ට WarranTrack සැමදා නොමිලේ. වෙළඳසැල්වලට නොමිලේ ආරම්භ කර PayHere හරහා පහසුවෙන් වැඩිදියුණු කළ හැක.',
      mostPopular: 'වඩාත් ජනප්‍රිය',
      managePlan: 'පැකේජය කළමනාකරණය',
      payHereBarTitle: 'PayHere හරහා ආරක්ෂිත LKR ගෙවීම්',
      reviewsEyebrow: 'තහවුරු කළ ප්‍රජාව',
      reviewsHeading: 'පාරිභෝගිකයන් සහ ව්‍යාපාරිකයන්ගේ විශ්වාසය',
      reviewsSub: 'WarranTrack භාවිතා කරන පාරිභෝගිකයන් සහ වෙළඳසැල් හිමියන්ගේ අත්දැකීම්.',
      writeReview: 'අදහසක් ලියන්න',
      editReview: 'ඔබේ අදහස සංස්කරණය කරන්න',
      signInToReview: 'අදහස් පළ කිරීමට පිවිසෙන්න',
      ctaEyebrow: 'ඔබේ වගකීම් ඩිජිටල් කරන්න සූදානම්ද?',
      ctaHeading: 'නව පරපුරේ ඩිජිටල් වගකීම් ආරක්ෂාවට එක්වන්න.',
      ctaSub:
        'තත්පර 60 කින් නොමිලේ ගිණුමක් සාදා ඔබේ පළමු භාණ්ඩය සම්බන්ධ කරන්න හෝ වෙළඳසැලක් ලෙස ලියාපදිංචි වන්න.',
      ctaPrimaryGuest: 'අදම නොමිලේ ආරම්භ කරන්න',
      ctaPrimaryUser: 'ඩෑෂ්බෝඩ් විවෘත කරන්න',
      ctaSecondary: 'වෙළඳසැලක් ලෙස එක්වන්න',
    },
    auth: {
      loginTitle: 'නැවත සාදරයෙන් පිළිගනිමු',
      loginSubtitle: 'ඔබේ ඩිජිටල් වගකීම්, POS බිල්පත් සහ ඉල්ලීම් කළමනාකරණයට පිවිසෙන්න.',
      emailLabel: 'විද්‍යුත් තැපෑල (Email)',
      passwordLabel: 'මුරපදය (Password)',
      forgotPassword: 'මුරපදය අමතකද?',
      signInButton: 'පිවිසෙන්න',
      signingIn: 'පිවිසෙමින් පවතී...',
      noAccount: 'ගිණුමක් නැද්ද?',
      registerCustomerLink: 'පාරිභෝගික ගිණුමක් සාදන්න',
      areYouRetailer: 'වෙළඳසැලක් හිමිද?',
      registerRetailerLink: 'වෙළඳසැල ලියාපදිංචි කරන්න',
      registerCustomerTitle: 'පාරිභෝගික ගිණුමක් සාදන්න',
      registerCustomerSubtitle: 'ඔබේ සියලුම ඩිජිටල් වගකීම් සහ ඉල්ලීම් එකම තැනක සුරක්ෂිත කරන්න.',
      registerRetailerTitle: 'ඔබේ වෙළඳසැල ලියාපදිංචි කරන්න',
      registerRetailerSubtitle: 'QR ඩිජිටල් වගකීම් සහ POS බිල්පත් පහසුවෙන් නිකුත් කරන්න.',
      alreadyHaveAccount: 'දැනටමත් ගිණුමක් තිබේද?',
      signInLink: 'පිවිසෙන්න',
    },
    customer: {
      dashboardTitle: 'මගේ වගකීම් ඩෑෂ්බෝඩ්',
      dashboardSubtitle: 'සක්‍රීය වගකීම්, කල් ඉකුත්වීමේ දැනුම්දීම් සහ ඉල්ලීම් තත්ත්වය පරීක්ෂා කරන්න.',
      activeWarranties: 'සක්‍රීය වගකීම්',
      expiringSoon: 'ඉක්මනින් අවසන් වන',
      openClaims: 'විවෘත ඉල්ලීම්',
      unreadAlerts: 'නොකියවූ දැනුම්දීම්',
      viewAllWarranties: 'සියලුම වගකීම් බලන්න',
      findPurchasesBtn: 'මිලදී ගැනීම් සම්බන්ධ කරන්න',
      submitClaimBtn: 'නව ඉල්ලීමක් යවන්න',
      warrantiesTitle: 'මගේ ඩිජිටල් වගකීම්',
      warrantiesSubtitle: 'තහවුරු කළ QR වගකීම් සහතික බලන්න සහ ඕනෑම වෙලාවක ඉල්ලීම් යවන්න.',
      searchWarrantiesPlaceholder: 'භාණ්ඩය, වෙළඳසැල හෝ S/N අංකය සොයන්න...',
      viewCertificate: 'සහතිකය බලන්න',
      submitClaim: 'ඉල්ලීමක් යවන්න',
      expiredClosed: 'කල් ඉකුත් විය • ඉල්ලීම් වසා ඇත',
      claimsTitle: 'මගේ වගකීම් ඉල්ලීම්',
      claimsSubtitle: 'ඔබේ වගකීම් ඉල්ලීම් සහ අලුත්වැඩියා ප්‍රගතිය සජීවීව පරීක්ෂා කරන්න.',
      newClaimBtn: 'නව ඉල්ලීමක් යවන්න',
      submitClaimTitle: 'වගකීම් ඉල්ලීමක් යොමු කරන්න',
      submitClaimSubtitle: 'සක්‍රීය වගකීමක් තෝරා ගැටළුව විස්තර කරන්න.',
    },
  },
  ta: {
    nav: {
      capabilities: 'சிறப்பம்சங்கள்',
      howItWorks: 'செயல்படும் விதம்',
      pricing: 'விலைப்பட்டியல்',
      reviews: 'மதிப்புரைகள்',
      forRetailers: 'கடைகளுக்கு',
      signIn: 'உள்நுழைக',
      getStarted: 'தொடங்குங்கள்',
      createCustomerAccount: 'வாடிக்கையாளர் கணக்கு உருவாக்கு',
      goToDashboard: 'டாஷ்போர்டுக்குச் செல்',
      roleAdmin: 'நிர்வாகி',
      roleRetailer: 'விற்பனையாளர்',
      roleCustomer: 'வாடிக்கையாளர்',
      customerLinks: {
        dashboard: 'எனது டாஷ்போர்டு',
        warranties: 'டிஜிட்டல் உத்தரவாதங்கள்',
        findPurchases: 'கொள்முதல்களை இணைக்க',
        submitClaim: 'கோரிக்கை சமர்ப்பிக்க',
        claims: 'எனது கோரிக்கைகள்',
        notifications: 'அறிவிப்புகள்',
        profile: 'எனது சுயவிவரம்',
      },
    },
    landing: {
      heroEyebrow: 'இலங்கையின் டிஜிட்டல் உத்தரவாத தளம்',
      heroLine1: 'உங்கள் ஒவ்வொரு உத்தரவாதமும்,',
      heroLine2Prefix: 'என்றென்றும்',
      heroHighlight: 'பாதுகாப்பானது.',
      heroDescription:
        'மங்கிப்போகும் காகித ரசீதுகள் மற்றும் தொலைந்துபோகும் உத்தரவாத அட்டைகளுக்கு விடை கொடுங்கள். WarranTrack உங்கள் அனைத்து கொள்முதல்களையும் உடனடி QR சரிபார்ப்பு மற்றும் நேரடி கோரிக்கை கண்காணிப்புடன் பாதுகாக்கிறது.',
      createCustomerCta: 'வாடிக்கையாளர் கணக்கு உருவாக்கு',
      registerRetailerCta: 'கடையை பதிவு செய்க',
      goToDashboardCta: 'டாஷ்போர்டுக்குச் செல்',
      stats: {
        qrValue: '100%',
        qrLabel: 'பாதுகாப்பான QR குறியீடுகள்',
        paperValue: '0 காகிதம்',
        paperLabel: 'ரசீது விரயம் இல்லை',
        claimValue: '< 2 நிமிடம்',
        claimLabel: 'கோரிக்கை சமர்ப்பிப்பு',
        vaultValue: '1 கணக்கு',
        vaultLabel: 'அனைத்து இணைந்த கடைகளுக்கும்',
      },
      capabilitiesEyebrow: 'முக்கிய அம்சங்கள்',
      capabilitiesHeading: 'WarranTrack தளத்தை ஆராயுங்கள்',
      capabilitiesSub: 'கடைகள், வாடிக்கையாளர்கள் மற்றும் சேவை மையங்களை ஒரே டிஜிட்டல் தளத்தில் இணைக்கிறது.',
      howEyebrow: 'மூன்று எளிய படிகள்',
      howHeading: 'ரசீது வழங்கிய தருணத்திலிருந்து முழு உத்தரவாத பாதுகாப்பு.',
      howSub: 'இலங்கை கடைகளின் அன்றாட விற்பனைக்காக உருவாக்கப்பட்டது—காகித ரசீதுகளை ஸ்கேன் செய்யத் தேவையில்லை.',
      pricingEyebrow: 'கடைகளுக்கான வெளிப்படையான LKR விலை',
      pricingHeading: 'இலங்கை கடைகளுக்கான எளிய திட்டங்கள்',
      pricingSub:
        'வாடிக்கையாளர்களுக்கு WarranTrack எப்போதும் இலவசம். கடைகள் இலவசமாகத் தொடங்கி PayHere மூலம் எளிதாக மேம்படுத்தலாம்.',
      mostPopular: 'மிகவும் பிரபலமானது',
      managePlan: 'திட்டத்தை நிர்வகி',
      payHereBarTitle: 'PayHere மூலம் பாதுகாப்பான LKR கட்டணம்',
      reviewsEyebrow: 'சரிபார்க்கப்பட்ட சமூகம்',
      reviewsHeading: 'வாடிக்கையாளர்கள் & கடைகளின் நம்பிக்கை',
      reviewsSub: 'WarranTrack பயன்படுத்தும் வாடிக்கையாளர்கள் மற்றும் கடை உரிமையாளர்களின் அனுபவங்கள்.',
      writeReview: 'மதிப்புரை எழுதுங்கள்',
      editReview: 'மதிப்புரையைத் திருத்து',
      signInToReview: 'மதிப்புரை எழுத உள்நுழைக',
      ctaEyebrow: 'உத்தரவாதங்களை டிஜிட்டல் ஆக்க தயாரா?',
      ctaHeading: 'புதிய தலைமுறை டிஜிட்டல் உத்தரவாத பாதுகாப்பில் இணையுங்கள்.',
      ctaSub:
        '60 வினாடிகளில் இலவச கணக்கு உருவாக்கி உங்கள் முதல் பொருளை இணைக்கவும் அல்லது விற்பனையாளராக பதிவு செய்யவும்.',
      ctaPrimaryGuest: 'இன்றே இலவசமாக தொடங்கு',
      ctaPrimaryUser: 'டாஷ்போர்டை திற',
      ctaSecondary: 'விற்பனையாளராக இணையுங்கள்',
    },
    auth: {
      loginTitle: 'மீண்டும் வருக',
      loginSubtitle: 'உங்கள் டிஜிட்டல் உத்தரவாதங்கள், POS ரசீதுகள் மற்றும் கோரிக்கைகளை நிர்வகிக்க உள்நுழைக.',
      emailLabel: 'மின்னஞ்சல் முகவரி (Email)',
      passwordLabel: 'கடவுச்சொல் (Password)',
      forgotPassword: 'கடவுச்சொல் மறந்துவிட்டதா?',
      signInButton: 'உள்நுழைக',
      signingIn: 'உள்நுழைகிறது...',
      noAccount: 'கணக்கு இல்லையா?',
      registerCustomerLink: 'வாடிக்கையாளர் கணக்கு உருவாக்கு',
      areYouRetailer: 'கடை வைத்திருக்கிறீர்களா?',
      registerRetailerLink: 'கடையை பதிவு செய்க',
      registerCustomerTitle: 'வாடிக்கையாளர் கணக்கு உருவாக்கு',
      registerCustomerSubtitle: 'உங்கள் அனைத்து டிஜிட்டல் உத்தரவாதங்களையும் ஒரே இடத்தில் பாதுகாக்கவும்.',
      registerRetailerTitle: 'உங்கள் கடையை பதிவு செய்க',
      registerRetailerSubtitle: 'QR டிஜிட்டல் உத்தரவாதங்கள் மற்றும் POS ரசீதுகளை எளிதாக வழங்கவும்.',
      alreadyHaveAccount: 'ஏற்கனவே கணக்கு உள்ளதா?',
      signInLink: 'உள்நுழைக',
    },
    customer: {
      dashboardTitle: 'எனது உத்தரவாத டாஷ்போர்டு',
      dashboardSubtitle: 'செயலில் உள்ள உத்தரவாதங்கள், காலாவதி நினைவூட்டல்கள் மற்றும் கோரிக்கை நிலையைப் பார்க்கவும்.',
      activeWarranties: 'செயலில் உள்ளவை',
      expiringSoon: 'விரைவில் முடிபவை',
      openClaims: 'திறந்த கோரிக்கைகள்',
      unreadAlerts: 'படிக்காத அறிவிப்புகள்',
      viewAllWarranties: 'அனைத்து உத்தரவாதங்கள்',
      findPurchasesBtn: 'கொள்முதல்களை இணைக்க',
      submitClaimBtn: 'புதிய கோரிக்கை',
      warrantiesTitle: 'எனது டிஜிட்டல் உத்தரவாதங்கள்',
      warrantiesSubtitle: 'சரிபார்க்கப்பட்ட QR உத்தரவாத சான்றிதழ்களைப் பார்த்து எப்போது வேண்டுமானாலும் கோரிக்கை சமர்ப்பிக்கலாம்.',
      searchWarrantiesPlaceholder: 'பொருள், பிராண்ட், கடை அல்லது S/N தேடுங்கள்...',
      viewCertificate: 'சான்றிதழைப் பார்',
      submitClaim: 'கோரிக்கை அனுப்பு',
      expiredClosed: 'காலாவதியானது • கோரிக்கைகள் மூடப்பட்டன',
      claimsTitle: 'எனது உத்தரவாத கோரிக்கைகள்',
      claimsSubtitle: 'உங்கள் கோரிக்கைகளின் ஆய்வு மற்றும் பழுதுபார்ப்பு நிலையை உடனுக்குடன் கண்காணிக்கவும்.',
      newClaimBtn: 'புதிய கோரிக்கை',
      submitClaimTitle: 'உத்தரவாத கோரிக்கை சமர்ப்பிக்கவும்',
      submitClaimSubtitle: 'செயலில் உள்ள உத்தரவாதத்தைத் தேர்ந்தெடுத்து சிக்கலை விவரிக்கவும்.',
    },
  },
};
