// Static locality knowledge for the seven focus regions.
// This is GENERAL locality-level information (transport, character, typical concerns)
// meant to seed the UI when live AI research is unavailable. It is NOT live research,
// NOT a substitute for official records, and every entry must be presented as
// "general knowledge, not independently verified" in the UI.

import type { PropertyAnalysis } from '@/lib/analyzerTypes';

interface LocalityKnowledge {
  city: string;
  aliases: string[];
  summary: string;
  merits: string[];
  demerits: string[];
  connectivity: string;
  infrastructure: string;
  typical_risk_comment: string;
}

const KB: LocalityKnowledge[] = [
  {
    city: 'Greater Noida',
    aliases: ['greater noida', 'gnida', 'greater noida authority'],
    summary:
      'नोएडा से आगे विकसित हो रहा नियोजित शहर, जिसमें GNIDA के अधिकार क्षेत्र में बड़े प्लॉट और ग्रुप हाउसिंग प्रोजेक्ट हैं।',
    merits: [
      'योजनाबद्ध लेआउट, चौड़ी सड़कें और सेक्टर-आधारित विकास',
      'प्रयागराज एक्सप्रेसवे/यमुना एक्सप्रेसवे से अच्छी कनेक्टिविटी',
      'शारदा व गौतम बुद्ध यूनिवर्सिटी सहित कई शिक्षण संस्थान',
      'Jewar Airport (Noida International Airport) के कारण दीर्घकालिक विकास संभावना',
    ],
    demerits: [
      'कुछ सेक्टरों में अभी भी कम occupancy और कम commercial गतिविधि',
      'Authority dues या lease विवाद के कारण कुछ प्रोजेक्ट में registry रुकने की खबरें',
      'मेट्रो कनेक्टिविटी सीमित, बस/शेयर-ऑटो पर अधिक निर्भरता',
      'गर्मियों में धूल और यातायात से प्रदूषण की समस्या',
    ],
    connectivity:
      'नोएडा-ग्रेटर नोएडा एक्सप्रेसवे, यमुना एक्सप्रेसवे और प्रस्तावित Jewar Airport से जुड़ा। Aqua Line मेट्रो ग्रेटर नोएडा के कुछ हिस्सों तक जाती है, पर सभी सेक्टर तक नहीं।',
    infrastructure:
      'GNIDA द्वारा नियोजित जल, सीवर और सड़क अवसंरचना। बाहरी सेक्टरों में समय-समय पर सड़क/नाली की कमियाँ रिपोर्ट होती रहती हैं।',
    typical_risk_comment:
      'रजिस्ट्री की स्थिति प्रोजेक्ट-दर-प्रोजेक्ट अलग होती है। GNIDA अधिसूचना या प्रोजेक्ट के हस्ताक्षरित आवंटन पत्र से ही पुष्टि की जा सकती है — सामान्य खबरों पर भरोसा न करें।',
  },
  {
    city: 'Noida',
    aliases: ['noida', 'noida authority'],
    summary:
      'स्थापित और अच्छी तरह विकसित औद्योगिक-आवासीय शहर, मजबूत रोजगार क्षेत्र और मेट्रो कनेक्टिविटी के साथ।',
    merits: [
      'मजबूत रोजगार क्षेत्र (Sector 62, 125, 132, 144 आदि ऑफिस हब)',
      'Blue Line और Aqua Line मेट्रो की अच्छी कवरेज',
      'अच्छी संख्या में स्कूल, अस्पताल और शॉपिंग सेंटर',
      'अपेक्षाकृत मजबूत रेंटल मार्केट',
    ],
    demerits: [
      'मुख्य सड़कों पर भीड़ और यातायात जाम',
      'हवा में प्रदूषण का स्तर सर्दियों में अक्सर खराब',
      'कुछ पुराने प्रोजेक्ट में OC/CC या registry विलंब की खबरें',
    ],
    connectivity:
      'दिल्ली, गाजियाबाद और ग्रेटर नोएडा से मेट्रो, सड़क और रेल से जुड़ा। DND, Kalindi Kunj और FNG के जरिए सुविधाजनक पहुँच।',
    infrastructure:
      'Noida Authority द्वारा प्रबंधित, आम तौर पर अच्छी नागरिक सुविधाएँ। पुराने सेक्टरों में जल भराव की कुछ शिकायतें।',
    typical_risk_comment:
      'Noida Authority के रिकॉर्ड से ही lease/dues/registry की पुष्टि करें; प्रोजेक्ट-स्तर पर OC/CC जरूर जाँचें।',
  },
  {
    city: 'Greater Noida West',
    aliases: ['greater noida west', 'noida extension', 'greater noida west authority'],
    summary:
      'ग्रेटर नोएडा के पश्चिमी हिस्से में घने आवासीय प्रोजेक्ट, किफायती कीमत और बड़ी आबादी के साथ।',
    merits: [
      'अपेक्षाकृत सस्ती कीमत पर बड़े अपार्टमेंट',
      'तेज़ी से बढ़ती आबादी और स्थानीय बाज़ार',
      'स्कूल और रोजमर्रा की सुविधाएँ तेज़ी से विकसित हो रही हैं',
    ],
    demerits: [
      'कई प्रोजेक्ट अभी भी निर्माणाधीन या विलंबित',
      'पीक आवर्स में भारी यातायात, चौड़ी सड़कों की कमी',
      'मेट्रो कनेक्टिविटी अभी दूर, सार्वजनिक परिवहन सीमित',
      'कुछ प्रोजेक्ट में registry/OC विलंब की खबरें',
    ],
    connectivity:
      'नोएडा और ग्रेटर नोएडा से सड़कों से जुड़ा; मेट्रो अभी दूर है। ऑफिस हब तक पहुँचने में समय लगता है।',
    infrastructure:
      'विकास जारी, लेकिन सीवर/जल और सड़क चौड़ीकरण के काम कई जगह अधूरे।',
    typical_risk_comment:
      'Registry स्थिति प्रोजेक्ट-दर-प्रोजेक्ट बहुत भिन्न होती है — एक सेक्टर/प्रोजेक्ट की समस्या दूसरे पर लागू नहीं होती। UP RERA और GNIDA रिकॉर्ड जाँचें।',
  },
  {
    city: 'Yamuna Expressway',
    aliases: ['yamuna expressway', 'yeida', 'yamuna expressway industrial development authority'],
    summary:
      'यमुना एक्सप्रेसवे औद्योगिक विकास अधिकारी (YEIDA) क्षेत्र — Jewar Airport के आसपास तेज़ी से विकसित हो रहा नया कॉरिडोर।',
    merits: [
      'Noida International Airport (Jewar) के कारण दीर्घकालिक विकास संभावना',
      'चौड़ी एक्सप्रेसवे और नियोजित सड़क नेटवर्क',
      'अपेक्षाकृत कम कीमत पर प्लॉट/फ्लैट',
    ],
    demerits: [
      'अभी सीमित आबादी, स्कूल/अस्पताल/बाज़ार की कमी',
      'मेट्रो या मजबूत सार्वजनिक परिवहन अभी नहीं',
      'कुछ जगहों पर जल भराव और अधूरी अवसंरचना',
      'स्थानीय रोजगार अभी सीमित, अधिकतर लोग दूर काम करते हैं',
    ],
    connectivity:
      'यमुना एक्सप्रेसवे से नोएडा/आगरा दोनों दिशाओं में अच्छी पहुँच; एयरपोर्ट तक स्थानीय सड़कें विकसित हो रही हैं।',
    infrastructure:
      'YEIDA द्वारा नियोजित अवसंरचना, पर कई सेक्टर अभी विकासशील।',
    typical_risk_comment:
      'YEIDA की आधिकारिक वेबसाइट से ही आवंटन, lease और registry संबंधी नियम जाँचें; एयरपोर्ट की तारीखें और मास्टर प्लान बदल सकते हैं।',
  },
  {
    city: 'Ghaziabad',
    aliases: ['ghaziabad', 'kaushambi', 'vasundhara', 'indirapuram', 'raj nagar extension', 'ghaziabad authority'],
    summary:
      'दिल्ली से जुड़ा पुराना औद्योगिक-आवासीय शहर, Indirapuram, Vasundhara, Raj Nagar Extension जैसे क्षेत्रों के साथ।',
    merits: [
      'दिल्ली और नोएडा से अच्छी कनेक्टिविटी (मेट्रो Blue/Red/RRTS प्रस्तावित)',
      'Indirapuram/Vaishali में मजबूत सामाजिक अवसंरचना',
      'किफायती कीमतें, अच्छी रेंटल मांग',
    ],
    demerits: [
      'यातायात जाम और सड़कों की गुणवत्ता में उतार-चढ़ाव',
      'प्रदूषण का स्तर अक्सर उच्च',
      'कुछ क्षेत्रों में जल भराव और अधूरी सीवर/जल व्यवस्था',
      'Raj Nagar Extension में कुछ पुराने प्रोजेक्ट विलंबित',
    ],
    connectivity:
      'दिल्ली मेट्रो (Red/Blue), रेल और NH-9, NH-24 से जुड़ा। RRTS (Rapid Rail) परियोजना प्रगतिपर है।',
    infrastructure:
      'GDA (Ghaziabad Development Authority) द्वारा प्रबंधित; अवसंरचना की गुणवत्ता क्षेत्र-दर-क्षेत्र भिन्न।',
    typical_risk_comment:
      'GDA/UP RERA रिकॉर्ड और स्थानीय OC/CC स्थिति जाँचें; पुराने प्रोजेक्ट में registry विलंब की खबरें सत्यापित करें।',
  },
  {
    city: 'Gurugram',
    aliases: ['gurgaon', 'gurugram', 'hrera', 'haryana rera'],
    summary:
      'मजबूत ऑफिस और कॉर्पोरेट हब, उच्च रेंटल मांग और प्रीमियम रियल एस्टेट कीमतों के साथ।',
    merits: [
      'मजबूत रोजगार और कॉर्पोरेट उपस्थिति',
      'उच्च रेंटल मांग और बेहतर रेंटल यील्ड',
      'अच्छी स्कूल/अस्पताल/शॉपिंग सुविधाएँ',
    ],
    demerits: [
      'बहुत ऊँची कीमतें, कम affordability',
      'मानसून में सिग्नचर चौक/मुख्य सड़कों पर जल भराव की लगातार खबरें',
      'यातायात जाम और सार्वजनिक परिवहन की कमी',
      'कुछ प्रोजेक्ट में बिल्डर विवाद या विलंबित delivery की खबरें',
    ],
    connectivity:
      'दिल्ली से NH-48, मेट्रो Yellow Line और Dwarka Expressway के माध्यम से जुड़ा; सार्वजनिक परिवहन अपेक्षाकृत कमजोर।',
    infrastructure:
      'HSVP/तत्कालीन HUDA और निजी डेवलपर द्वारा विकसित; क्षेत्र-दर-क्षेत्र बहुत भिन्न गुणवत्ता।',
    typical_risk_comment:
      'HRERA और निजी बिल्डर रिकॉर्ड जाँचें; प्रोजेक्ट-स्तर पर CC/OC, लीगल टाइटल और maintenance व्यवस्था की पुष्टि जरूरी है।',
  },
  {
    city: 'Delhi NCR',
    aliases: ['delhi ncr', 'delhi', 'ncr', 'national capital region'],
    summary:
      'राष्ट्रीय राजधानी क्षेत्र — दिल्ली और आसपास के शहरों का समग्र समूह, अलग-अलग अधिकारियों और नियमों के साथ।',
    merits: [
      'बहुत मजबूत रोजगार और शिक्षा के अवसर',
      'व्यापक मेट्रो नेटवर्क और परिवहन विकल्प',
      'विविध कीमत सीमा में विकल्प',
    ],
    demerits: [
      'कीमतें अपेक्षाकृत ऊँची, affordability की समस्या',
      'प्रदूषण का स्तर सर्दियों में बहुत खराब',
      'यातायात और जल भराव की समस्या कई क्षेत्रों में',
      'अलग-अलग अधिकारियों (DDA, GNIDA, YEIDA, HRERA, UP RERA) के नियम भिन्न',
    ],
    connectivity:
      'मेट्रो, रेल, एक्सप्रेसवे और हवाई मार्ग से व्यापक रूप से जुड़ा।',
    infrastructure:
      'क्षेत्र-दर-क्षेत्र बहुत भिन्न — दिल्ली में DDA, नोएडा में Noida Authority, ग्रेटर नोएडा में GNIDA, गुरुग्राम में HSVP।',
    typical_risk_comment:
      'सटीक शहर/सेक्टर बताए बिना सामान्य NCR रिपोर्ट पर भरोसा न करें; संबंधित अधिकारी और RERA पोर्टल अलग-अलग जाँचें।',
  },
];

function findKnowledge(city: string): LocalityKnowledge | undefined {
  const c = city.trim().toLowerCase();
  if (!c) return undefined;
  return (
    KB.find((k) => k.aliases.includes(c)) ??
    KB.find((k) => k.aliases.some((a) => c.includes(a) || a.includes(c)))
  );
}

// Builds a clearly-labeled, general-knowledge analysis when no AI research is available.
// Every field is framed as an estimate / general knowledge, never as verified fact.
export function buildStaticAnalysis(input: {
  city: string;
  locality: string;
  projectName: string;
  builderName: string;
  reraNumber: string;
  registryStatus: string;
}): PropertyAnalysis {
  const kb = findKnowledge(input.city);
  const hasProjectDetails = Boolean(input.projectName || input.builderName || input.reraNumber);
  const insufficient = !kb && !hasProjectDetails;

  return {
    schema_version: 1,
    language: 'hi',
    generated_at: new Date().toISOString(),
    city: input.city,
    locality: input.locality,
    project_name: input.projectName,
    builder_name: input.builderName,
    data_basis: insufficient ? 'insufficient_input' : 'static_locality_knowledge',
    ...(insufficient
      ? {
          insufficient_data_reason:
            'पर्याप्त जानकारी उपलब्ध नहीं है। कृपया शहर, स्थानीयता, प्रोजेक्ट या बिल्डर का नाम भरें ताकि विश्लेषण किया जा सके।',
        }
      : {}),
    locality_profile: {
      summary: kb?.summary ?? 'Information not independently verified.',
      demographics: 'सामान्य जानकारी — विश्वसनीय आँकड़े उपलब्ध नहीं, कृपया आधिकारिक जनगणना देखें।',
      employment: kb ? `${kb.summary}` : 'Information not independently verified.',
      schools: 'Information not independently verified.',
      hospitals: 'Information not independently verified.',
      shopping: 'Information not independently verified.',
      transport: kb?.connectivity ?? 'Information not independently verified.',
      metro_connectivity: kb?.connectivity ?? 'Information not independently verified.',
      utilities: kb?.infrastructure ?? 'Information not independently verified.',
      pollution_traffic: 'Information not independently verified.',
      waterlogging: 'Information not independently verified.',
      social_infrastructure: kb?.infrastructure ?? 'Information not independently verified.',
      verified_vs_estimates_note:
        'यह सामान्य जानकारी है, सत्यापित आँकड़े नहीं। किसी भी निर्णय से पहले संबंधित अधिकारी/आधिकारिक रिकॉर्ड से पुष्टि करें।',
    },
    merits: (kb?.merits ?? []).map((m) => ({
      point: m,
      category: 'Locality',
      info_date: new Date().toISOString().slice(0, 10),
      source: 'General knowledge (not independently verified)',
    })),
    demerits: (kb?.demerits ?? []).map((d) => ({
      point: d,
      category: 'Locality',
      info_date: new Date().toISOString().slice(0, 10),
      source: 'General knowledge (not independently verified)',
    })),
    registry_legal: {
      rera_registered: null,
      rera_number_checked: input.reraNumber,
      registry_status: 'Registry status requires official confirmation.',
      registry_verified: false,
      land_title_info: 'Information not independently verified.',
      authority_dues_info: 'Information not independently verified.',
      cc_oc_status: 'Information not independently verified.',
      litigation_info: 'Information not independently verified.',
      restrictions: [],
      notes: kb?.typical_risk_comment ?? '',
    },
    builder_background: {
      track_record: 'Information not independently verified.',
      delivered_projects: 'Information not independently verified.',
      delayed_projects: 'Information not independently verified.',
      complaints: 'Information not independently verified.',
      regulatory_action: 'Information not independently verified.',
      litigation_info: 'Information not independently verified.',
      occupancy_info: 'Information not independently verified.',
      facts_vs_allegations_note:
        'बिल्डर-विशिष्ट जानकारी के बिना कोई पुष्टि या अलग-अलग तथ्य/आरोप नहीं किए जा सकते।',
    },
    infrastructure: kb?.infrastructure ?? 'Information not independently verified.',
    connectivity: kb?.connectivity ?? 'Information not independently verified.',
    possession_risk: 'Information not independently verified.',
    resale_potential: 'Information not independently verified.',
    risk_scores: {
      locality: { score: null, confidence: 'Low', reason: 'Insufficient data' },
      legal_registry: { score: null, confidence: 'Low', reason: 'Insufficient data' },
      builder: { score: null, confidence: 'Low', reason: 'Insufficient data' },
      construction_possession: { score: null, confidence: 'Low', reason: 'Insufficient data' },
      infrastructure: { score: null, confidence: 'Low', reason: 'Insufficient data' },
      investment_resale: { score: null, confidence: 'Low', reason: 'Insufficient data' },
    },
    overall_risk_comment:
      'पर्याप्त सत्यापित जानकारी नहीं है, इसलिए कोई संख्यात्मक स्कोर नहीं दिया जा रहा। कृपया आधिकारिक रिकॉर्ड जाँचें।',
    red_flags: [],
    documents_to_verify: [
      'रजिस्ट्री प्रमाणपत्र (Registry/Title Deed)',
      'RERA पंजीकरण प्रमाणपत्र',
      'Occupancy Certificate (OC) और Completion Certificate (CC)',
      'आवंटन/एलॉटमेंट पत्र और भुगतान रसीदें',
      'Authority dues clearance (GNIDA / Noida / YEIDA / GDA / HSVP के अनुसार)',
      'भूमि उपयोग / लैंड लीज़ दस्तावेज़',
    ],
    questions_for_builder: [
      'क्या प्रोजेक्ट की registry अभी खुली है या रुकी हुई है? कारण क्या है?',
      'क्या Authority dues पूरी तरह जमा हैं? कृपया रसीद दिखाएँ।',
      'क्या OC/CC प्राप्त है? कब और किससे?',
      'क्या कोई लिटिगेशन या NCLT प्रक्रिया चालू है?',
      'प्रोजेक्ट की अब तक की वास्तविक प्रगति और possession तारीख क्या है?',
    ],
    sources: [],
    final_caution:
      'यह AI रिपोर्ट उपलब्ध सार्वजनिक जानकारी पर आधारित प्रारंभिक रिसर्च है। यह कानूनी जाँच, टाइटल सर्च, आधिकारिक रजिस्ट्री पुष्टि या स्वतंत्र प्रॉपर्टी निरीक्षण का विकल्प नहीं है। खरीदारी से पहले संबंधित प्राधिकरण, वकील और आधिकारिक रिकॉर्ड से पुष्टि करें।',
  };
}

export function findLocalityKnowledge(city: string): LocalityKnowledge | undefined {
  return findKnowledge(city);
}
