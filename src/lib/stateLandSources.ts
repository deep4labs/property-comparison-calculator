export interface StateLandSource {
  state: string;
  portalName: string;
  landRecordsUrl: string;
  mapUrl?: string;
  note: string;
}

// Official state portals are entry points for manual checks, not proof of title.
// Availability and parcel-level coverage vary by district and record type.
export const PHASE_ONE_LAND_SOURCES: StateLandSource[] = [
  {
    state: 'Uttar Pradesh',
    portalName: 'UP Bhulekh',
    landRecordsUrl: 'https://upbhulekh.gov.in/',
    mapUrl: 'https://upbhunaksha.gov.in/',
    note: 'खतौनी / खसरा और भू-नक्शा की उपलब्धता तहसील व गाँव के अनुसार बदलती है।',
  },
  {
    state: 'Haryana',
    portalName: 'Jamabandi Haryana',
    landRecordsUrl: 'https://jamabandi.nic.in/',
    note: 'जमाबंदी, म्यूटेशन और संबंधित राजस्व रिकॉर्ड की ऑनलाइन उपलब्धता जाँचें।',
  },
  {
    state: 'Delhi',
    portalName: 'Delhi Land Records',
    landRecordsUrl: 'https://dlrc.delhi.gov.in/',
    note: 'दिल्ली में रिकॉर्ड और प्रॉपर्टी श्रेणी के अनुसार संबंधित विभाग अलग हो सकता है।',
  },
  {
    state: 'Rajasthan',
    portalName: 'Apna Khata Rajasthan',
    landRecordsUrl: 'https://apnakhata.rajasthan.gov.in/',
    note: 'जमाबंदी / खाता रिकॉर्ड के लिए जिला, तहसील और गाँव चुनें।',
  },
  {
    state: 'Bihar',
    portalName: 'Bihar Bhumi',
    landRecordsUrl: 'https://biharbhumi.bihar.gov.in/',
    note: 'जमाबंदी, खेसरा और म्यूटेशन सेवाओं की उपलब्धता स्थान के अनुसार जाँचें।',
  },
];
