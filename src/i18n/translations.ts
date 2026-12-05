import type { LanguageCode } from '../../shared/types.ts';

export const TRANSLATIONS: Record<
  LanguageCode,
  {
    disclaimer: string;
    brandName: string;
    tagline: string;
    nav: {
      home: string;
      about: string;
      services: string;
      howItWorks: string;
      help: string;
      login: string;
      register: string;
      dashboard: string;
      catalogue: string;
      verifyReceipt: string;
      signOut: string;
    };
    hero: {
      kicker: string;
      title: string;
      subtitle: string;
      loginCta: string;
      registerCta: string;
      demoAccessCta: string;
    };
    sections: {
      aboutTitle: string;
      aboutSubtitle: string;
      benefitsTitle: string;
      servicesTitle: string;
      servicesSubtitle: string;
      howItWorksTitle: string;
      howItWorksSubtitle: string;
      govConfigTitle: string;
      govConfigSubtitle: string;
    };
    footer: {
      contact: string;
      help: string;
      privacy: string;
      disclaimerLink: string;
    };
  }
> = {
  en: {
    disclaimer: 'Independent proposed digital ration management platform. Not an official government service.',
    brandName: 'e-Ration India',
    tagline: 'Digital Access to Public Distribution Services',
    nav: {
      home: 'Home',
      about: 'About',
      services: 'Services',
      howItWorks: 'How It Works',
      help: 'Help',
      login: 'Login',
      register: 'Register',
      dashboard: 'Dashboard',
      catalogue: 'Catalogue',
      verifyReceipt: 'Verify Receipt',
      signOut: 'Sign Out',
    },
    hero: {
      kicker: 'Tamil Nadu Pilot Configuration · Multi-State Architecture',
      title: 'Transparent digital access to monthly public ration entitlements.',
      subtitle:
        'An independent proposed civic technology platform enabling beneficiaries to verify ration cards, check state-configured monthly quotas, calculate subsidies, and generate QR-verifiable PDF receipts.',
      loginCta: 'Beneficiary Login',
      registerCta: 'New Registration',
      demoAccessCta: 'Try Tamil Nadu Demo Session',
    },
    sections: {
      aboutTitle: 'About e-Ration India & Citizen Benefits',
      aboutSubtitle:
        'Designed to streamline Public Distribution System workflows, reduce manual paperwork, and offer clear household entitlement visibility.',
      benefitsTitle: 'Key Benefits for Citizens',
      servicesTitle: 'Seven Major Digital Ration Services',
      servicesSubtitle:
        'Every service module connects directly to a live demonstration workflow backed by configurable multi-state rules.',
      howItWorksTitle: 'How It Works',
      howItWorksSubtitle:
        'Four structured steps from household registration to QR-verifiable demonstration receipt.',
      govConfigTitle: 'Central & State Government Configurations',
      govConfigSubtitle:
        'Built on a two-tier configurable rule engine separating central interoperability standards from state-specific quotas, card categories, and subsidies.',
    },
    footer: {
      contact: 'Contact',
      help: 'Help',
      privacy: 'Privacy',
      disclaimerLink: 'Disclaimer',
    },
  },
  ta: {
    disclaimer: 'சுயாதீன முன்மொழியப்பட்ட டிஜிட்டல் ரேஷன் மேலாண்மை தளம். அதிகாரப்பூர்வ அரசு சேவை அல்ல.',
    brandName: 'e-Ration India',
    tagline: 'பொது விநியோக சேவைகளுக்கான டிஜிட்டல் அணுகல்',
    nav: {
      home: 'முகப்பு',
      about: 'அறிமுகம்',
      services: 'சேவைகள்',
      howItWorks: 'செயல்முறை',
      help: 'உதவி',
      login: 'உள்நுழைவு',
      register: 'பதிவு',
      dashboard: 'முகப்புப் பலகை',
      catalogue: 'பொருட்கள்',
      verifyReceipt: 'ரசீது சரிபார்ப்பு',
      signOut: 'வெளியேறு',
    },
    hero: {
      kicker: 'தமிழ்நாடு மாதிரி அமைப்பு · பல-மாநில கட்டமைப்பு',
      title: 'மாதாந்திர பொது விநியோக உரிமைகளுக்கான வெளிப்படையான டிஜிட்டல் அணுகல்.',
      subtitle:
        'குடும்ப அட்டை சரிபார்ப்பு, மாநில விதிகளின்படி பொருட்கள் ஒதுக்கீடு, மானிய கணக்கீடு மற்றும் QR குறியீடு கொண்ட PDF ரசீதுகளை வழங்கும் முன்மொழியப்பட்ட டிஜிட்டல் தளம்.',
      loginCta: 'பயனாளர் உள்நுழைவு',
      registerCta: 'புதிய பதிவு',
      demoAccessCta: 'தமிழ்நாடு மாதிரி அமர்வு',
    },
    sections: {
      aboutTitle: 'e-Ration India அறிமுகம் & குடிமக்கள் நன்மைகள்',
      aboutSubtitle:
        'நியாய விலைக் கடை செயல்முறைகளை எளிமைப்படுத்தவும், குடும்ப அட்டை உரிமைகளில் வெளிப்படைத்தன்மையை அதிகரிக்கவும் உருவாக்கப்பட்ட முன்மொழிவு.',
      benefitsTitle: 'குடிமக்களுக்கான முக்கிய நன்மைகள்',
      servicesTitle: 'ஏழு முக்கிய டிஜிட்டல் ரேஷன் சேவைகள்',
      servicesSubtitle:
        'ஒவ்வொரு சேவையும் மாநில வாரியான விதிமுறைகளின் அடிப்படையில் நேரடி செயல்முறை பக்கத்துடன் இணைக்கப்பட்டுள்ளது.',
      howItWorksTitle: 'செயல்முறை எவ்வாறு இயங்குகிறது',
      howItWorksSubtitle:
        'பயனாளர் பதிவு முதல் QR குறியீடு கொண்ட PDF ரசீது வரை நான்கு எளிய படிகள்.',
      govConfigTitle: 'மத்திய & மாநில அரசு கட்டமைப்புகள்',
      govConfigSubtitle:
        'மத்திய அடிப்படை தரநிலைகளையும் மாநில அளவிலான குடும்ப அட்டை வகைகள், ஒதுக்கீடு மற்றும் மானிய விதிகளையும் தனித்தனியாக கட்டமைக்கும் திறன்.',
    },
    footer: {
      contact: 'தொடர்பு',
      help: 'உதவி',
      privacy: 'தனியுரிமை',
      disclaimerLink: 'பொறுப்புத் துறப்பு',
    },
  },
  hi: {
    disclaimer: 'स्वतंत्र प्रस्तावित डिजिटल राशन प्रबंधन मंच। यह आधिकारिक सरकारी सेवा नहीं है।',
    brandName: 'e-Ration India',
    tagline: 'सार्वजनिक वितरण सेवाओं तक डिजिटल पहुंच',
    nav: {
      home: 'मुख्य पृष्ठ',
      about: 'परिचय',
      services: 'सेवाएं',
      howItWorks: 'कार्यप्रणाली',
      help: 'सहायता',
      login: 'लॉगिन',
      register: 'पंजीकरण',
      dashboard: 'डैशबोर्ड',
      catalogue: 'राशन सूची',
      verifyReceipt: 'रसीद सत्यापन',
      signOut: 'लॉग आउट',
    },
    hero: {
      kicker: 'तमिलनाडु डेमो विन्यास · बहु-राज्य प्रणाली',
      title: 'मासिक सार्वजनिक राशन पात्रता तक पारदर्शी डिजिटल पहुंच।',
      subtitle:
        'लाभार्थी सत्यापन, राज्य-आधारित राशन कोटा जांच, सब्सिडी गणना और QR-सत्यापन योग्य PDF रसीदें प्रदान करने वाला प्रस्तावित डिजिटल मंच।',
      loginCta: 'लाभार्थी लॉगिन',
      registerCta: 'नया पंजीकरण',
      demoAccessCta: 'तमिलनाडु डेमो सत्र आज़माएं',
    },
    sections: {
      aboutTitle: 'e-Ration India परिचय और नागरिक लाभ',
      aboutSubtitle:
        'सार्वजनिक वितरण प्रणाली की प्रक्रियाओं को सरल बनाने और मासिक पात्रता में पारदर्शिता लाने हेतु प्रस्तावित मंच।',
      benefitsTitle: 'नागरिकों के लिए प्रमुख लाभ',
      servicesTitle: 'सात प्रमुख डिजिटल राशन सेवाएं',
      servicesSubtitle:
        'प्रत्येक सेवा बहु-राज्य कॉन्फ़िगरेशन द्वारा संचालित कार्यशील मॉड्यूल से जुड़ी है।',
      howItWorksTitle: 'यह कैसे काम करता है',
      howItWorksSubtitle:
        'लाभार्थी पंजीकरण से QR-सत्यापन योग्य PDF रसीद तक चार स्पष्ट चरण।',
      govConfigTitle: 'केंद्र और राज्य सरकार विन्यास',
      govConfigSubtitle:
        'केंद्रीय मानकों और राज्य-स्तरीय कोटा, कार्ड श्रेणियों तथा सब्सिडी नियमों के लिए लचीला दो-स्तरीय विन्यास।',
    },
    footer: {
      contact: 'संपर्क',
      help: 'सहायता',
      privacy: 'गोपनीयता',
      disclaimerLink: 'अस्वीकरण',
    },
  },
  kn: {
    disclaimer: 'ಸ್ವತಂತ್ರ ಪ್ರಸ್ತಾವಿತ ಡಿಜಿಟಲ್ ರೇಷನ್ ನಿರ್ವಹಣಾ ವೇದಿಕೆ. ಅಧಿಕೃತ ಸರ್ಕಾರಿ ಸೇವೆಯಲ್ಲ.',
    brandName: 'e-Ration India',
    tagline: 'ಸಾರ್ವಜನಿಕ ವಿತರಣಾ ಸೇವೆಗಳಿಗೆ ಡಿಜಿಟಲ್ ಪ್ರವೇಶ',
    nav: {
      home: 'ಮುಖಪುಟ',
      about: 'ಪರಿಚಯ',
      services: 'ಸೇವೆಗಳು',
      howItWorks: 'ಕಾರ್ಯವಿಧಾನ',
      help: 'ಸಹಾಯ',
      login: 'ಲಾಗಿನ್',
      register: 'ನೋಂದಣಿ',
      dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
      catalogue: 'ಪಟ್ಟಿ',
      verifyReceipt: 'ರಸೀದಿ ಪರಿಶೀಲನೆ',
      signOut: 'ಸೈನ್ ಔಟ್',
    },
    hero: {
      kicker: 'ಬಹು-ರಾಜ್ಯ ವಿನ್ಯಾಸ · ಕರ್ನಾಟಕ ಮತ್ತು ತಮಿಳುನಾಡು ಮಾದರಿ',
      title: 'ಮಾಸಿಕ ಸಾರ್ವಜನಿಕ ರೇಷನ್ ಅರ್ಹತೆಗೆ ಪಾರದರ್ಶಕ ಡಿಜಿಟಲ್ ಪ್ರವೇಶ.',
      subtitle:
        'ರಾಜ್ಯ-ವಿನ್ಯಾಸಗೊಳಿಸಿದ ರೇಷನ್ ಕೋಟಾ, ಸಬ್ಸಿಡಿ ಲೆಕ್ಕಾಚಾರ ಮತ್ತು QR ಪರಿಶೀಲಿಸಬಹುದಾದ PDF ರಸೀದಿಗಳನ್ನು ಒದಗಿಸುವ ಪ್ರಸ್ತಾವಿತ ವೇದಿಕೆ.',
      loginCta: 'ಫಲಾನುಭವಿ ಲಾಗಿನ್',
      registerCta: 'ಹೊಸ ನೋಂದಣಿ',
      demoAccessCta: 'ಮಾದರಿ ಸೆಷನ್ ಪ್ರಯತ್ನಿಸಿ',
    },
    sections: {
      aboutTitle: 'e-Ration India ಪರಿಚಯ ಮತ್ತು ನಾಗರಿಕ ಪ್ರಯೋಜನಗಳು',
      aboutSubtitle: 'ನ್ಯಾಯಬೆಲೆ ಅಂಗಡಿ ಪ್ರಕ್ರಿಯೆಗಳನ್ನು ಸರಳಗೊಳಿಸಲು ಮತ್ತು ಪಾರದರ್ಶಕತೆ ಹೆಚ್ಚಿಸಲು ರೂಪಿಸಿದ ವೇದಿಕೆ.',
      benefitsTitle: 'ನಾಗರಿಕರಿಗೆ ಪ್ರಮುಖ ಪ್ರಯೋಜನಗಳು',
      servicesTitle: 'ಏಳು ಪ್ರಮುಖ ಡಿಜಿಟಲ್ ರೇಷನ್ ಸೇವೆಗಳು',
      servicesSubtitle: 'ಪ್ರತಿ ಸೇವೆಯೂ ಬಹು-ರಾಜ್ಯ ನಿಯಮಗಳ ಆಧಾರಿತ ಲೈವ್ ಮಾದರಿಯೊಂದಿಗೆ ಸಂಪರ್ಕ ಹೊಂದಿದೆ.',
      howItWorksTitle: 'ಇದು ಹೇಗೆ ಕಾರ್ಯನಿರ್ವಹಿಸುತ್ತದೆ',
      howItWorksSubtitle: 'ನೋಂದಣಿಯಿಂದ QR ಪರಿಶೀಲಿತ PDF ರಸೀದಿಯವರೆಗೆ ನಾಲ್ಕು ಹಂತಗಳು.',
      govConfigTitle: 'ಕೇಂದ್ರ ಮತ್ತು ರಾಜ್ಯ ಸರ್ಕಾರದ ವಿನ್ಯಾಸಗಳು',
      govConfigSubtitle: 'ಕೇಂದ್ರೀಯ ಮಾನದಂಡಗಳು ಮತ್ತು ರಾಜ್ಯ-ನಿರ್ದಿಷ್ಟ ಪಡಿತರ ನಿಯಮಗಳಿಗಾಗಿ ಪ್ರತ್ಯೇಕ ವಿನ್ಯಾಸ.',
    },
    footer: {
      contact: 'ಸಂಪರ್ಕಿಸಿ',
      help: 'ಸಹಾಯ',
      privacy: 'ಗೌಪ್ಯತೆ',
      disclaimerLink: 'ಹಕ್ಕುತ್ಯಾಗ',
    },
  },
  mr: {
    disclaimer: 'स्वतंत्र प्रस्तावित डिजिटल शिधावाटप व्यवस्थापन मंच. अधिकृत सरकारी सेवा नाही.',
    brandName: 'e-Ration India',
    tagline: 'सार्वजनिक वितरण सेवांसाठी डिजिटल प्रवेश',
    nav: {
      home: 'मुख्यपृष्ठ',
      about: 'माहिती',
      services: 'सेवा',
      howItWorks: 'कार्यपद्धती',
      help: 'मदत',
      login: 'लॉगिन',
      register: 'नोंदणी',
      dashboard: 'डॅशबोर्ड',
      catalogue: 'धान्य यादी',
      verifyReceipt: 'पावती पडताळणी',
      signOut: 'बाहेर पडा',
    },
    hero: {
      kicker: 'बहु-राज्य प्रणाली · महाराष्ट्र आणि तामिळनाडू नमुना',
      title: 'मासिक सार्वजनिक शिधावाटप हक्कासाठी पारदर्शक डिजिटल प्रवेश.',
      subtitle:
        'राज्य-नियोजित धान्य कोटा, अनुदान गणना आणि QR-पडताळणीयोग्य PDF पावत्या देणारा प्रस्तावित डिजिटल मंच.',
      loginCta: 'लाभार्थी लॉगिन',
      registerCta: 'नवीन नोंदणी',
      demoAccessCta: 'नमुना सत्र सुरू करा',
    },
    sections: {
      aboutTitle: 'e-Ration India परिचय व नागरिक फायदे',
      aboutSubtitle: 'रास्त भाव दुकान प्रक्रिया सुलभ करण्यासाठी आणि कुटुंब हक्कांमध्ये पारदर्शकता आणण्यासाठी प्रस्तावित प्रणाली.',
      benefitsTitle: 'नागरिकांसाठी प्रमुख फायदे',
      servicesTitle: 'सात प्रमुख डिजिटल शिधा सेवा',
      servicesSubtitle: 'प्रत्येक सेवा बहु-राज्य नियमांवर आधारित कार्यरत नमुन्याशी जोडलेली आहे.',
      howItWorksTitle: 'हे कसे कार्य करते',
      howItWorksSubtitle: 'नोंदणीपासून QR-पडताळणीयोग्य PDF पावतीपर्यंत चार सुस्पष्ट टप्पे.',
      govConfigTitle: 'केंद्र व राज्य शासन रचना',
      govConfigSubtitle: 'केंद्रीय मानके आणि राज्य-निहाय कार्ड श्रेणी, कोटा व अनुदान नियमांची स्वतंत्र मांडणी.',
    },
    footer: {
      contact: 'संपर्क',
      help: 'मदत',
      privacy: 'गोपनीयता',
      disclaimerLink: 'अस्वीकरण',
    },
  },
  ml: {
    disclaimer: 'സ്വതന്ത്രമായി നിർദ്ദേശിച്ച ഡിജിറ്റൽ റേഷൻ മാനേജ്‌മെന്റ് പ്ലാറ്റ്‌ഫോം. ഔദ്യോഗിക സർക്കാർ സേവനമല്ല.',
    brandName: 'e-Ration India',
    tagline: 'പൊതുവിതരണ സേവനങ്ങളിലേക്കുള്ള ഡിജിറ്റൽ പ്രവേശനം',
    nav: {
      home: 'ഹോം',
      about: 'വിവരണം',
      services: 'സേവനങ്ങൾ',
      howItWorks: 'പ്രവർത്തന രീതി',
      help: 'സഹായം',
      login: 'ലോഗിൻ',
      register: 'രജിസ്ട്രേഷൻ',
      dashboard: 'ഡാഷ്‌ബോർഡ്',
      catalogue: 'പട്ടിക',
      verifyReceipt: 'രസീത് പരിശോധന',
      signOut: 'സൈൻ ഔട്ട്',
    },
    hero: {
      kicker: 'ബഹു-സംസ്ഥാന ഘടന · ഡിജിറ്റൽ പൈലറ്റ് മാതൃക',
      title: 'പ്രതിമാസ പൊതുവിതരണ റേഷൻ അവകാശങ്ങളിലേക്ക് സുതാര്യമായ ഡിജിറ്റൽ പ്രവേശനം.',
      subtitle:
        'സംസ്ഥാനതല റേഷൻ ക്വാട്ട, സബ്‌സിഡി കണക്കുകൂട്ടൽ, QR പരിശോധിക്കാവുന്ന PDF രസീതുകൾ എന്നിവ നൽകുന്ന നിർദ്ദിഷ്ട മാതൃകാ സംവിധാനം.',
      loginCta: 'ഗുണഭോക്തൃ ലോഗിൻ',
      registerCta: 'പുതിയ രജിസ്ട്രേഷൻ',
      demoAccessCta: 'ഡെമോ സെഷൻ ശ്രമിക്കുക',
    },
    sections: {
      aboutTitle: 'e-Ration India ആമുഖവും പൗര പ്രയോജനങ്ങളും',
      aboutSubtitle: 'റേഷൻ കട നടപടികൾ ലളിതമാക്കാനും കുടുംബ അവകാശങ്ങളിൽ വ്യക്തത ഉറപ്പാക്കാനും തയ്യാറാക്കിയ സംവിധാനം.',
      benefitsTitle: 'പൗരന്മാർക്കുള്ള പ്രധാന നേട്ടങ്ങൾ',
      servicesTitle: 'ഏഴ് പ്രധാന ഡിജിറ്റൽ റേഷൻ സേവനങ്ങൾ',
      servicesSubtitle: 'ഓരോ സേവനവും ബഹു-സംസ്ഥാന നിയമങ്ങളാൽ നിയന്ത്രിക്കപ്പെടുന്ന ലൈവ് ഡെമോയുമായി ബന്ധിപ്പിച്ചിരിക്കുന്നു.',
      howItWorksTitle: 'ഇത് എങ്ങനെ പ്രവർത്തിക്കുന്നു',
      howItWorksSubtitle: 'രജിസ്ട്രേഷൻ മുതൽ QR പരിശോധിക്കാവുന്ന PDF രസീത് വരെയുള്ള നാല് ഘട്ടങ്ങൾ.',
      govConfigTitle: 'കേന്ദ്ര-സംസ്ഥാന സർക്കാർ ക്രമീകരണങ്ങൾ',
      govConfigSubtitle: 'കേന്ദ്ര മാനദണ്ഡങ്ങളും സംസ്ഥാനതല കാർഡ് വിഭാഗങ്ങളും ക്വാട്ട നിയമങ്ങളും വേറിട്ട് ക്രമീകരിക്കാം.',
    },
    footer: {
      contact: 'ബന്ധപ്പെടുക',
      help: 'സഹായം',
      privacy: 'സ്വകാര്യത',
      disclaimerLink: 'നിരാകരണം',
    },
  },
};
