import type { Bi } from "@/lib/site/lang-shared";

/**
 * Public website copy (English + Tamil). Single source for every public page.
 * Tamil is a working draft: have it proofread before relying on it.
 */

export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ??
  "https://www.manithamlawfoundation.com";

export const siteName: Bi = {
  en: "Manitham Law Foundation",
  ta: "மனிதம் சட்ட அறக்கட்டளை",
};

export type SiteNavKey =
  | "home"
  | "about"
  | "our-work"
  | "know-your-rights"
  | "gallery"
  | "contact";

export const siteNav: { key: SiteNavKey; href: string; label: Bi }[] = [
  { key: "home", href: "/", label: { en: "Home", ta: "முகப்பு" } },
  { key: "about", href: "/about", label: { en: "About", ta: "எங்களைப் பற்றி" } },
  {
    key: "our-work",
    href: "/our-work",
    label: { en: "Our Work", ta: "எங்கள் பணிகள்" },
  },
  {
    key: "know-your-rights",
    href: "/know-your-rights",
    label: { en: "Know Your Rights", ta: "உங்கள் உரிமைகள்" },
  },
  { key: "gallery", href: "/gallery", label: { en: "Gallery", ta: "புகைப்படங்கள்" } },
  { key: "contact", href: "/contact", label: { en: "Contact", ta: "தொடர்புக்கு" } },
];

/** Paths served by the public site (proxy + sitemap). */
export const SITE_PATHS = siteNav.map((n) => n.href);

export const ui = {
  login: { en: "Login", ta: "உள்நுழைய" },
  portal: { en: "Open portal", ta: "போர்டல்" },
  menu: { en: "Menu", ta: "பட்டியல்" },
  contactUs: { en: "Contact us", ta: "எங்களைத் தொடர்புகொள்ள" },
  seeOurWork: { en: "See our work", ta: "எங்கள் பணிகளைக் காண" },
  readOurStory: { en: "Read our story", ta: "எங்கள் கதையைப் படிக்க" },
  viewGallery: { en: "View full gallery", ta: "அனைத்துப் புகைப்படங்களும்" },
  all: { en: "All", ta: "அனைத்தும்" },
  quickLinks: { en: "Explore", ta: "பக்கங்கள்" },
  reachUs: { en: "Reach us", ta: "தொடர்பு" },
  policies: { en: "Policies", ta: "கொள்கைகள்" },
  staffLogin: { en: "Staff & client login", ta: "பணியாளர் / வாடிக்கையாளர் உள்நுழைவு" },
  rights: { en: "All rights reserved.", ta: "அனைத்து உரிமைகளும் பாதுகாக்கப்பட்டவை." },
  previous: { en: "Previous photo", ta: "முந்தைய படம்" },
  next: { en: "Next photo", ta: "அடுத்த படம்" },
} satisfies Record<string, Bi>;

export const footerBlurb: Bi = {
  en: "Working since 2016 so that justice reaches ordinary and underprivileged people — in villages, in the hills and in our courts.",
  ta: "2016 முதல், கிராமங்களிலும் மலைப்பகுதிகளிலும் நீதிமன்றங்களிலும் சாதாரண மற்றும் எளிய மக்களுக்கு நீதி சென்றடைய பணியாற்றி வருகிறோம்.",
};

/* ------------------------------------------------------------------ Home */

export const home = {
  eyebrow: {
    en: "Since 2016 · Erode District, Tamil Nadu",
    ta: "2016 முதல் · ஈரோடு மாவட்டம், தமிழ்நாடு",
  },
  title: {
    en: "Justice should never depend on money, power or influence.",
    ta: "பணம், அதிகாரம், செல்வாக்கு இல்லை என்பதற்காக யாருக்கும் நீதி மறுக்கப்படக் கூடாது.",
  },
  /** Headline split so the accent phrase can be set in italic gold. */
  titleParts: {
    en: ["Justice should ", "never", " depend on money, power or influence."],
    ta: ["பணம், அதிகாரம், செல்வாக்கு இல்லை என்பதற்காக யாருக்கும் நீதி ", "மறுக்கப்படக் கூடாது", "."],
  } as { en: [string, string, string]; ta: [string, string, string] },
  callNow: { en: "Need help now? Call", ta: "உடனடி உதவிக்கு அழையுங்கள்" },
  stamp: { en: "MANITHAM LAW FOUNDATION · SINCE 2016 · ", ta: "மனிதம் சட்ட அறக்கட்டளை · 2016 முதல் · " },
  marquee: [
    { en: "Gobichettipalayam", ta: "கோபிசெட்டிபாளையம்" },
    { en: "Free legal aid camps", ta: "இலவச சட்ட உதவி முகாம்கள்" },
    { en: "Nambiyur", ta: "நம்பியூர்" },
    { en: "Tribal outreach", ta: "பழங்குடி மக்கள் சந்திப்பு" },
    { en: "Sathyamangalam", ta: "சத்தியமங்கலம்" },
    { en: "Legal awareness", ta: "சட்ட விழிப்புணர்வு" },
    { en: "Asanur", ta: "ஆசனூர்" },
    { en: "Puliyampatti", ta: "புளியம்பட்டி" },
    { en: "Social justice", ta: "சமூக நீதி" },
    { en: "T.N. Palayam", ta: "டி.என். பாளையம்" },
  ],
  pillars: [
    {
      title: { en: "We go to people", ta: "மக்களைத் தேடிச் செல்கிறோம்" },
      body: {
        en: "Villages, hill settlements and evening meetings — we travel so people don’t have to.",
        ta: "கிராமங்கள், மலைக் குடியிருப்புகள், மாலைக் கூட்டங்கள் — மக்கள் அலையாமல் இருக்க நாங்கள் பயணிக்கிறோம்.",
      },
    },
    {
      title: { en: "We listen first", ta: "முதலில் கேட்கிறோம்" },
      body: {
        en: "Every camp begins with hearing people’s pain, struggles and hardships in their own words.",
        ta: "ஒவ்வொரு முகாமும் மக்களின் வலிகளையும் போராட்டங்களையும் அவர்களின் சொந்த வார்த்தைகளில் கேட்பதிலிருந்தே தொடங்குகிறது.",
      },
    },
    {
      title: { en: "We bring the system closer", ta: "அமைப்பை அருகில் கொண்டு வருகிறோம்" },
      body: {
        en: "Judges, Collectors and officials have joined our camps so problems reach those who can act.",
        ta: "நீதிபதிகள், ஆட்சியர்கள், அலுவலர்கள் எங்கள் முகாம்களில் பங்கேற்று, தீர்வு காணக்கூடியவர்களிடம் பிரச்சினைகளைச் சேர்க்கின்றனர்.",
      },
    },
  ],
  lead: {
    en: "Manitham Law Foundation takes free legal help and legal awareness to the people who need it most — village by village, hill by hill.",
    ta: "மனிதம் சட்ட அறக்கட்டளை, அதிகம் தேவைப்படும் மக்களுக்கு இலவச சட்ட உதவியையும் சட்ட விழிப்புணர்வையும் கிராமம் கிராமமாக, மலை மலையாகக் கொண்டு சேர்க்கிறது.",
  },
  heroCaption: {
    en: "Special legal advice camp for tribal people, Asanur — 26 December 2022",
    ta: "பழங்குடியின மக்களுக்கான சிறப்பு சட்ட ஆலோசனை முகாம், ஆசனூர் — 26.12.2022",
  },
  facts: [
    {
      value: { en: "2016", ta: "2016" },
      label: { en: "Founded to serve the common people", ta: "எளிய மக்களுக்காகத் தொடங்கப்பட்டது" },
    },
    {
      value: { en: "Free", ta: "இலவசம்" },
      label: { en: "Legal aid camps & awareness programmes", ta: "சட்ட உதவி முகாம்கள் & விழிப்புணர்வு" },
    },
    {
      value: { en: "Hills", ta: "மலைகள்" },
      label: { en: "Tribal and remote villages reached on foot", ta: "பழங்குடி & தொலைதூர கிராமங்கள்" },
    },
    {
      value: { en: "Judges", ta: "நீதிபதிகள்" },
      label: { en: "High Court & District Judges have graced our camps", ta: "உயர் நீதிமன்ற & மாவட்ட நீதிபதிகள் பங்கேற்பு" },
    },
  ],
  storyTitle: { en: "Who we are", ta: "நாங்கள் யார்" },
  storyBody: {
    en: "We were established in 2016 with one objective: that justice reaches ordinary and underprivileged people. Since then we have travelled to villages in search of people who need legal assistance, climbed hills to meet tribal communities, and listened to their pain, struggles and hardships.",
    ta: "சாதாரண மற்றும் எளிய மக்களுக்கு நீதி சென்றடைய வேண்டும் என்ற ஒரே நோக்கத்துடன் 2016 இல் தொடங்கப்பட்டோம். அன்று முதல் சட்ட உதவி தேவைப்படும் மக்களைத் தேடி கிராமங்களுக்குப் பயணம் செய்து, மலைகளில் ஏறி பழங்குடியின மக்களைச் சந்தித்து, அவர்களின் வலிகளையும் போராட்டங்களையும் கேட்டறிந்துள்ளோம்.",
  },
  workTitle: { en: "What we do", ta: "நாங்கள் செய்வது" },
  workLead: {
    en: "Five strands of work, one purpose: making justice reachable.",
    ta: "ஐந்து பணிகள், ஒரே நோக்கம்: நீதியை எட்டக்கூடியதாக்குவது.",
  },
  gracedTitle: { en: "Our programmes have been graced by", ta: "எங்கள் நிகழ்ச்சிகளைச் சிறப்பித்தவர்கள்" },
  graced: [
    { en: "Hon’ble Judges of the Madras High Court", ta: "மாண்புமிகு சென்னை உயர் நீதிமன்ற நீதிபதிகள்" },
    { en: "District Judges", ta: "மாவட்ட நீதிபதிகள்" },
    { en: "District Collectors", ta: "மாவட்ட ஆட்சியர்கள்" },
    { en: "Senior government officials", ta: "மூத்த அரசு அலுவலர்கள்" },
  ],
  quote: {
    en: "No one should be denied justice merely because they lack money, power or influence.",
    ta: "பணம், அதிகாரம் அல்லது செல்வாக்கு இல்லை என்ற ஒரே காரணத்திற்காக யாருக்கும் நீதி மறுக்கப்படக் கூடாது.",
  },
  quoteBy: { en: "Our fundamental belief", ta: "எங்கள் அடிப்படை நம்பிக்கை" },
  leaderEyebrow: { en: "People’s voice", ta: "மக்களின் குரல்" },
  leaderTitle: {
    en: "Carrying people’s concerns to national leaders",
    ta: "மக்களின் கோரிக்கைகளைத் தேசியத் தலைவர்களிடம் கொண்டு செல்கிறோம்",
  },
  leaderBody: {
    en: "What we hear in villages and camps does not stay there. Our team met Shri Rahul Gandhi and presented a representation on behalf of the people we serve.",
    ta: "கிராமங்களிலும் முகாம்களிலும் நாங்கள் கேட்பவை அங்கேயே நின்றுவிடுவதில்லை. எங்கள் குழு திரு. ராகுல் காந்தி அவர்களைச் சந்தித்து, நாங்கள் பணியாற்றும் மக்களின் சார்பில் கோரிக்கை மனு அளித்தது.",
  },
  leaderCaptionMain: {
    en: "Presenting a representation to Shri Rahul Gandhi",
    ta: "திரு. ராகுல் காந்தி அவர்களிடம் கோரிக்கை மனு அளித்தல்",
  },
  heroSliderLabel: { en: "Featured photos", ta: "சிறப்புப் படங்கள்" },
  thinkersCaption: {
    en: "Inspired by Thanthai Periyar, Karl Marx and Dr. B. R. Ambedkar",
    ta: "தந்தை பெரியார், காரல் மார்க்ஸ், டாக்டர் பி.ஆர். அம்பேத்கர் — எங்கள் உந்துசக்தி",
  },
  leaderCaptionSmall: {
    en: "With Shri Rahul Gandhi",
    ta: "திரு. ராகுல் காந்தி அவர்களுடன்",
  },
  galleryTitle: { en: "From the field", ta: "களத்திலிருந்து" },
  ctaTitle: {
    en: "Need legal help, or want a legal aid camp in your village?",
    ta: "சட்ட உதவி தேவையா? உங்கள் கிராமத்தில் சட்ட உதவி முகாம் நடத்த வேண்டுமா?",
  },
  ctaBody: {
    en: "Call or write to us. We will listen first, and help you find the right way forward.",
    ta: "எங்களை அழையுங்கள் அல்லது எழுதுங்கள். முதலில் கேட்போம்; பின்னர் சரியான வழியைக் கண்டறிய உதவுவோம்.",
  },
};

/* ------------------------------------------------------------------ Work */

export type WorkArea = {
  id: string;
  icon: "tent" | "megaphone" | "mountain" | "hand" | "award";
  title: Bi;
  short: Bi;
  body: Bi;
  photo: string;
};

export const workAreas: WorkArea[] = [
  {
    id: "camps",
    icon: "tent",
    title: { en: "Legal aid camps", ta: "சட்ட உதவி முகாம்கள்" },
    short: {
      en: "Free camps where people meet advocates, judges and officials face to face.",
      ta: "மக்கள் வழக்கறிஞர்கள், நீதிபதிகள், அலுவலர்களை நேரில் சந்திக்கும் இலவச முகாம்கள்.",
    },
    body: {
      en: "We organise free legal aid and legal advice camps, including special camps for tribal people. Hon’ble Judges of the Madras High Court, District Judges, District Collectors and senior officials have taken part, so that people’s problems are heard by those who can act on them.",
      ta: "பழங்குடியின மக்களுக்கான சிறப்பு முகாம்கள் உட்பட இலவச சட்ட உதவி மற்றும் சட்ட ஆலோசனை முகாம்களை நடத்துகிறோம். மக்களின் பிரச்சினைகள் தீர்வு காணக்கூடியவர்களால் நேரடியாகக் கேட்கப்பட, மாண்புமிகு சென்னை உயர் நீதிமன்ற நீதிபதிகள், மாவட்ட நீதிபதிகள், மாவட்ட ஆட்சியர்கள் மற்றும் மூத்த அலுவலர்கள் பங்கேற்றுள்ளனர்.",
    },
    photo: "/images/gallery/tribal-camp-asanur-2022.jpeg",
  },
  {
    id: "awareness",
    icon: "megaphone",
    title: { en: "Legal awareness", ta: "சட்ட விழிப்புணர்வு" },
    short: {
      en: "Talks in colleges, halls, buses and street campaigns on everyday rights.",
      ta: "கல்லூரிகள், அரங்குகள், பேருந்துகள், வீதிப் பிரச்சாரங்களில் உரிமைகள் குறித்த விளக்கம்.",
    },
    body: {
      en: "We run continuous legal awareness programmes — in college auditoriums, community halls, on buses and through vehicle campaigns — so that people know their rights before they need them.",
      ta: "உரிமைகள் தேவைப்படும் முன்பே மக்கள் அவற்றை அறிந்துகொள்ள, கல்லூரி அரங்குகள், சமுதாயக் கூடங்கள், பேருந்துகள், வாகனப் பிரச்சாரங்கள் மூலம் தொடர்ந்து சட்ட விழிப்புணர்வு நிகழ்ச்சிகளை நடத்துகிறோம்.",
    },
    photo: "/images/gallery/college-audience.jpeg",
  },
  {
    id: "outreach",
    icon: "mountain",
    title: { en: "Village & tribal outreach", ta: "கிராம & பழங்குடி மக்கள் சந்திப்பு" },
    short: {
      en: "We go to people — across villages and up the hills — to listen.",
      ta: "கிராமங்களுக்கும் மலைகளுக்கும் மக்களைத் தேடிச் சென்று கேட்கிறோம்.",
    },
    body: {
      en: "We have travelled to many villages in search of people who need legal assistance, and climbed many hills to meet tribal communities and listen to their pain, struggles and hardships — often in evening meetings after the day’s work is done.",
      ta: "சட்ட உதவி தேவைப்படும் மக்களைத் தேடி பல கிராமங்களுக்குச் சென்றுள்ளோம்; பல மலைகளில் ஏறி பழங்குடியின மக்களைச் சந்தித்து, அவர்களின் வலிகள், போராட்டங்கள், துயரங்களைக் கேட்டறிந்துள்ளோம் — பெரும்பாலும் அன்றைய வேலை முடிந்த பின் மாலைக் கூட்டங்களில்.",
    },
    photo: "/images/gallery/night-village-meeting.jpeg",
  },
  {
    id: "standing",
    icon: "hand",
    title: { en: "Standing with people", ta: "மக்களுடன் துணை நிற்பது" },
    short: {
      en: "Petitions and representations to authorities when people are wronged.",
      ta: "மக்கள் பாதிக்கப்படும்போது அதிகாரிகளிடம் மனுக்கள் மற்றும் முறையீடுகள்.",
    },
    body: {
      en: "When ordinary people face harassment or injustice — for example, borrowers intimidated at night by private finance staff — we stand with them and take their petitions to the authorities.",
      ta: "சாதாரண மக்கள் துன்புறுத்தல் அல்லது அநீதியைச் சந்திக்கும்போது — உதாரணமாக, இரவு நேரங்களில் தனியார் நிதி நிறுவன ஊழியர்களால் மிரட்டப்படும் கடன்தாரர்கள் — அவர்களுடன் துணை நின்று அவர்களின் மனுக்களை அதிகாரிகளிடம் கொண்டு செல்கிறோம்.",
    },
    photo: "/images/gallery/public-grievance-2.jpeg",
  },
  {
    id: "honours",
    icon: "award",
    title: { en: "Honouring contributors to law", ta: "சட்டத் துறை பங்களிப்பாளர்களுக்கு கௌரவம்" },
    short: {
      en: "Recognising people who have made remarkable contributions to law.",
      ta: "சட்டத் துறையில் குறிப்பிடத்தக்க பங்களிப்பு செய்தவர்களை அங்கீகரித்தல்.",
    },
    body: {
      en: "We recognise and honour individuals who have made remarkable contributions to the field of law, to inspire the next generation of lawyers and citizens.",
      ta: "அடுத்த தலைமுறை வழக்கறிஞர்களுக்கும் குடிமக்களுக்கும் ஊக்கமளிக்க, சட்டத் துறையில் குறிப்பிடத்தக்க பங்களிப்பு செய்தவர்களை அங்கீகரித்து கௌரவிக்கிறோம்.",
    },
    photo: "/images/gallery/office-event.jpeg",
  },
];

export const ourWork = {
  title: { en: "Our Work", ta: "எங்கள் பணிகள்" },
  lead: {
    en: "From hill villages to college halls, our work has one aim: that justice is accessible to the common people.",
    ta: "மலைக் கிராமங்கள் முதல் கல்லூரி அரங்குகள் வரை, எங்கள் பணியின் ஒரே நோக்கம்: சாதாரண மக்களுக்கு நீதி எட்டக்கூடியதாக இருக்க வேண்டும்.",
  },
  requestTitle: { en: "Request a legal aid camp", ta: "சட்ட உதவி முகாம் கோர" },
  requestSteps: [
    {
      en: "Call or write to us with your village, panchayat and the problems people face.",
      ta: "உங்கள் கிராமம், ஊராட்சி மற்றும் மக்கள் சந்திக்கும் பிரச்சினைகளுடன் எங்களை அழையுங்கள் அல்லது எழுதுங்கள்.",
    },
    {
      en: "We visit, listen, and plan the camp with local people and officials.",
      ta: "நாங்கள் நேரில் வந்து கேட்டறிந்து, உள்ளூர் மக்கள் மற்றும் அலுவலர்களுடன் முகாமைத் திட்டமிடுகிறோம்.",
    },
    {
      en: "On the day, advocates, and where possible judges and officials, hear people directly.",
      ta: "முகாம் நாளில் வழக்கறிஞர்களும், இயன்றவரை நீதிபதிகளும் அலுவலர்களும் மக்களை நேரடியாகக் கேட்கின்றனர்.",
    },
  ],
};

/* ----------------------------------------------------------------- About */

export const about = {
  title: { en: "About us", ta: "எங்களைப் பற்றி" },
  lead: {
    en: "Manitham Law Foundation was established in 2016 with the noble objective of ensuring that justice reaches ordinary and underprivileged people.",
    ta: "சாதாரண மற்றும் எளிய மக்களுக்கு நீதி சென்றடைய வேண்டும் என்ற உயரிய நோக்கத்துடன் மனிதம் சட்ட அறக்கட்டளை 2016 ஆம் ஆண்டு தொடங்கப்பட்டது.",
  },
  sections: [
    {
      heading: { en: "On the ground", ta: "களத்தில்" },
      body: {
        en: "We have travelled to various villages in search of people who need legal assistance. We have climbed many hills and met tribal communities, listening to their pain, struggles and hardships.",
        ta: "சட்ட உதவி தேவைப்படும் மக்களைத் தேடி பல்வேறு கிராமங்களுக்குப் பயணம் செய்துள்ளோம். பல மலைகளில் ஏறி பழங்குடியின மக்களைச் சந்தித்து, அவர்களின் வலிகளையும் போராட்டங்களையும் துயரங்களையும் கேட்டறிந்துள்ளோம்.",
      },
      photo: "/images/gallery/hill-village-child.jpeg",
    },
    {
      heading: { en: "Camps & awareness", ta: "முகாம்கள் & விழிப்புணர்வு" },
      body: {
        en: "We have been continuously conducting legal awareness programmes and legal aid camps. The Hon’ble Judges of the Madras High Court and District Judges have participated in and graced the legal aid camps organised by us. District Collectors and other senior government officials have also participated in these programmes.",
        ta: "தொடர்ந்து சட்ட விழிப்புணர்வு நிகழ்ச்சிகளையும் சட்ட உதவி முகாம்களையும் நடத்தி வருகிறோம். நாங்கள் நடத்திய சட்ட உதவி முகாம்களில் மாண்புமிகு சென்னை உயர் நீதிமன்ற நீதிபதிகளும் மாவட்ட நீதிபதிகளும் பங்கேற்று சிறப்பித்துள்ளனர். மாவட்ட ஆட்சியர்களும் பிற மூத்த அரசு அலுவலர்களும் இந்நிகழ்ச்சிகளில் பங்கேற்றுள்ளனர்.",
      },
      photo: "/images/gallery/tribal-camp-group.jpeg",
    },
    {
      heading: { en: "Recognition", ta: "அங்கீகாரம்" },
      body: {
        en: "We have been recognising and honouring individuals who have made remarkable contributions to the field of law.",
        ta: "சட்டத் துறையில் குறிப்பிடத்தக்க பங்களிப்பு செய்தவர்களை அங்கீகரித்து கௌரவித்து வருகிறோம்.",
      },
      photo: "/images/gallery/office-inauguration.jpeg",
    },
    {
      heading: { en: "Our belief", ta: "எங்கள் நம்பிக்கை" },
      body: {
        en: "We strive to extend all possible assistance to ensure that justice is accessible to the common people. Our fundamental belief is that no one should be denied justice merely because they lack money, power or influence.",
        ta: "சாதாரண மக்களுக்கு நீதி எட்டக்கூடியதாக இருக்க எங்களால் இயன்ற அனைத்து உதவிகளையும் செய்ய முயல்கிறோம். பணம், அதிகாரம் அல்லது செல்வாக்கு இல்லை என்ற ஒரே காரணத்திற்காக யாருக்கும் நீதி மறுக்கப்படக் கூடாது என்பதே எங்கள் அடிப்படை நம்பிக்கை.",
      },
      photo: "/images/gallery/team-photo.jpeg",
    },
  ],
  closing: {
    en: "We take immense pride and happiness in our continued journey of working for the rights of ordinary people and the cause of social justice.",
    ta: "சாதாரண மக்களின் உரிமைகளுக்காகவும் சமூக நீதிக்காகவும் பணியாற்றும் எங்கள் தொடர் பயணத்தில் பெருமிதமும் மகிழ்ச்சியும் கொள்கிறோம்.",
  },
  journeyTitle: { en: "Our journey", ta: "எங்கள் பயணம்" },
  journey: [
    {
      year: "2016",
      title: { en: "The foundation is born", ta: "அறக்கட்டளை தொடக்கம்" },
      body: {
        en: "Established with one aim — that justice reaches ordinary and underprivileged people.",
        ta: "சாதாரண மற்றும் எளிய மக்களுக்கு நீதி சென்றடைய வேண்டும் என்ற ஒரே நோக்கத்துடன் தொடங்கப்பட்டது.",
      },
    },
    {
      year: "2017",
      title: { en: "Free legal advice camp, Gobi", ta: "இலவச சட்ட ஆலோசனை முகாம், கோபி" },
      body: {
        en: "On 22 October 2017, people from across the region came to meet advocates free of cost.",
        ta: "22.10.2017 அன்று சுற்றுவட்டார மக்கள் வழக்கறிஞர்களை இலவசமாகச் சந்தித்தனர்.",
      },
    },
    {
      year: "2022",
      title: { en: "Special camp for tribal people, Asanur", ta: "பழங்குடியினருக்கான சிறப்பு முகாம், ஆசனூர்" },
      body: {
        en: "On 26 December 2022, a special legal advice camp was held in the hills with the District Collector presiding.",
        ta: "26.12.2022 அன்று மாவட்ட ஆட்சியர் தலைமையில் மலைப்பகுதியில் சிறப்பு சட்ட ஆலோசனை முகாம் நடைபெற்றது.",
      },
    },
    {
      year: "2024",
      title: { en: "Awareness on wheels", ta: "சக்கரங்களில் விழிப்புணர்வு" },
      body: {
        en: "A legal awareness vehicle campaign and village meetings carried rights information into towns and villages.",
        ta: "சட்ட விழிப்புணர்வு வாகனப் பிரச்சாரமும் கிராமக் கூட்டங்களும் நகரங்களுக்கும் கிராமங்களுக்கும் உரிமைகள் குறித்த தகவலைக் கொண்டு சென்றன.",
      },
    },
    {
      year: { en: "Today", ta: "இன்று" },
      title: { en: "The journey continues", ta: "பயணம் தொடர்கிறது" },
      body: {
        en: "Camps, awareness programmes and support for people’s rights — continuing the cause of social justice.",
        ta: "முகாம்கள், விழிப்புணர்வு நிகழ்ச்சிகள், மக்களின் உரிமைகளுக்கான ஆதரவு — சமூக நீதிக்கான பணி தொடர்கிறது.",
      },
    },
  ] as { year: string | Bi; title: Bi; body: Bi }[],
  valuesTitle: { en: "What guides us", ta: "எங்களை வழிநடத்துபவை" },
  values: [
    {
      title: { en: "Access", ta: "அணுகல்" },
      body: { en: "Justice must reach people where they are.", ta: "மக்கள் இருக்கும் இடத்திற்கே நீதி சென்றடைய வேண்டும்." },
    },
    {
      title: { en: "Dignity", ta: "மாண்பு" },
      body: { en: "Every person is heard with respect, without fear.", ta: "ஒவ்வொருவரும் அச்சமின்றி மரியாதையுடன் கேட்கப்பட வேண்டும்." },
    },
    {
      title: { en: "Equality", ta: "சமத்துவம்" },
      body: { en: "Money, power or influence must not decide outcomes.", ta: "பணமோ அதிகாரமோ செல்வாக்கோ நீதியைத் தீர்மானிக்கக் கூடாது." },
    },
    {
      title: { en: "Social justice", ta: "சமூக நீதி" },
      body: { en: "We stand with ordinary and underprivileged people.", ta: "சாதாரண மற்றும் எளிய மக்களுடன் நிற்கிறோம்." },
    },
  ],
};

/* ------------------------------------------------------ Know your rights */

export type RightsTopic = { id: string; title: Bi; points: Bi[] };

export const rights = {
  title: { en: "Know Your Rights", ta: "உங்கள் உரிமைகளை அறியுங்கள்" },
  lead: {
    en: "Simple answers to questions people ask us most often at our camps.",
    ta: "எங்கள் முகாம்களில் மக்கள் அடிக்கடி கேட்கும் கேள்விகளுக்கு எளிய பதில்கள்.",
  },
  disclaimer: {
    en: "This is general information to help you understand your rights. It is not legal advice for your particular case — please speak to us or an advocate.",
    ta: "இது உங்கள் உரிமைகளைப் புரிந்துகொள்ள உதவும் பொதுவான தகவல் மட்டுமே. உங்கள் குறிப்பிட்ட வழக்கிற்கான சட்ட ஆலோசனை அல்ல — எங்களிடம் அல்லது ஒரு வழக்கறிஞரிடம் பேசுங்கள்.",
  },
  helplinesTitle: { en: "Helplines (free, 24×7 where available)", ta: "உதவி எண்கள் (இலவசம்)" },
  helplines: [
    { number: "112", label: { en: "Emergency (police, fire, ambulance)", ta: "அவசர உதவி (காவல், தீ, ஆம்புலன்ஸ்)" } },
    { number: "181", label: { en: "Women helpline", ta: "பெண்கள் உதவி எண்" } },
    { number: "1098", label: { en: "Child helpline", ta: "குழந்தைகள் உதவி எண்" } },
    { number: "15100", label: { en: "Free legal aid (NALSA)", ta: "இலவச சட்ட உதவி (NALSA)" } },
    { number: "1930", label: { en: "Cyber crime / online fraud", ta: "இணையக் குற்றம் / மோசடி" } },
    { number: "1915", label: { en: "Consumer helpline", ta: "நுகர்வோர் உதவி எண்" } },
  ],
  topics: [
    {
      id: "free-legal-aid",
      title: { en: "Free legal aid", ta: "இலவச சட்ட உதவி" },
      points: [
        {
          en: "Under the Legal Services Authorities Act, 1987, women, children, members of Scheduled Castes and Scheduled Tribes, persons with disabilities, industrial workers, victims of disaster or trafficking, persons in custody and people with low income can get a lawyer free of cost.",
          ta: "சட்டப் பணிகள் ஆணைக்குழுக்கள் சட்டம், 1987-இன் கீழ் பெண்கள், குழந்தைகள், பட்டியல் சாதி மற்றும் பழங்குடியினர், மாற்றுத் திறனாளிகள், தொழிலாளர்கள், பேரிடர் அல்லது ஆள் கடத்தலால் பாதிக்கப்பட்டோர், காவலில் உள்ளோர், குறைந்த வருமானம் உடையோர் இலவசமாக வழக்கறிஞரைப் பெறலாம்.",
        },
        {
          en: "Ask at the District Legal Services Authority (DLSA) at your district court, the Taluk Legal Services Committee, or call 15100.",
          ta: "உங்கள் மாவட்ட நீதிமன்றத்தில் உள்ள மாவட்ட சட்டப் பணிகள் ஆணைக்குழு (DLSA), வட்ட சட்டப் பணிகள் குழு அல்லது 15100 என்ற எண்ணை அணுகுங்கள்.",
        },
      ],
    },
    {
      id: "arrest",
      title: { en: "If you or a family member is arrested", ta: "நீங்களோ குடும்பத்தினரோ கைது செய்யப்பட்டால்" },
      points: [
        {
          en: "You have the right to know why you are being arrested, and to consult a lawyer of your choice.",
          ta: "எதற்காகக் கைது செய்யப்படுகிறீர்கள் என்று அறியவும், நீங்கள் விரும்பும் வழக்கறிஞரை அணுகவும் உங்களுக்கு உரிமை உண்டு.",
        },
        {
          en: "The police must inform a relative or friend about the arrest, and you must be produced before a magistrate within 24 hours.",
          ta: "கைது குறித்து உறவினர் அல்லது நண்பருக்குக் காவல்துறை தெரிவிக்க வேண்டும்; 24 மணி நேரத்திற்குள் நீதித்துறை நடுவர் முன் ஆஜர்படுத்தப்பட வேண்டும்.",
        },
        {
          en: "You have the right to a medical examination, and must not be tortured or forced to confess.",
          ta: "மருத்துவப் பரிசோதனை பெற உரிமை உண்டு; சித்திரவதை செய்யவோ வாக்குமூலம் அளிக்கக் கட்டாயப்படுத்தவோ கூடாது.",
        },
      ],
    },
    {
      id: "fir",
      title: { en: "Giving a police complaint (FIR)", ta: "காவல் நிலையப் புகார் (FIR)" },
      points: [
        {
          en: "For a serious (cognizable) offence the police must register an FIR. You are entitled to a free copy.",
          ta: "கடுமையான (பிடியாணையின்றி கைது செய்யக்கூடிய) குற்றத்திற்குக் காவல்துறை FIR பதிவு செய்ய வேண்டும். அதன் நகலை இலவசமாகப் பெற உரிமை உண்டு.",
        },
        {
          en: "You can give the complaint at any police station (Zero FIR); it will be transferred to the right station.",
          ta: "எந்தக் காவல் நிலையத்திலும் புகார் அளிக்கலாம் (ஜீரோ FIR); அது உரிய நிலையத்திற்கு மாற்றப்படும்.",
        },
        {
          en: "If the police refuse, send your complaint in writing to the Superintendent of Police, or approach the Magistrate.",
          ta: "காவல்துறை மறுத்தால், புகாரை எழுத்துப்பூர்வமாக காவல் கண்காணிப்பாளருக்கு அனுப்புங்கள் அல்லது நீதித்துறை நடுவரை அணுகுங்கள்.",
        },
      ],
    },
    {
      id: "women",
      title: { en: "Women’s rights", ta: "பெண்களின் உரிமைகள்" },
      points: [
        {
          en: "A woman facing violence at home can seek protection, residence and maintenance orders under the Protection of Women from Domestic Violence Act, 2005, through the Protection Officer or the Magistrate.",
          ta: "வீட்டில் வன்முறையைச் சந்திக்கும் பெண், குடும்ப வன்முறையிலிருந்து பெண்களைப் பாதுகாக்கும் சட்டம், 2005-இன் கீழ் பாதுகாப்பு அலுவலர் அல்லது நீதித்துறை நடுவர் மூலம் பாதுகாப்பு, வசிப்பிடம், ஜீவனாம்ச உத்தரவுகளைப் பெறலாம்.",
        },
        {
          en: "Every workplace with 10 or more workers must have an Internal Committee to hear complaints of sexual harassment.",
          ta: "10 அல்லது அதற்கு மேற்பட்ட பணியாளர்கள் உள்ள ஒவ்வொரு பணியிடத்திலும் பாலியல் துன்புறுத்தல் புகார்களை விசாரிக்க உள் குழு இருக்க வேண்டும்.",
        },
        {
          en: "Women helpline: 181. In an emergency: 112.",
          ta: "பெண்கள் உதவி எண்: 181. அவசரத்திற்கு: 112.",
        },
      ],
    },
    {
      id: "tribal",
      title: { en: "Tribal & forest rights", ta: "பழங்குடி & வன உரிமைகள்" },
      points: [
        {
          en: "Under the Forest Rights Act, 2006, forest-dwelling Scheduled Tribes and other traditional forest dwellers can claim rights over land they cultivate and over community forest resources, through the Gram Sabha.",
          ta: "வன உரிமைச் சட்டம், 2006-இன் கீழ் வனத்தில் வாழும் பழங்குடியினரும் பிற பாரம்பரிய வனவாசிகளும் தாங்கள் பயிரிடும் நிலம் மற்றும் சமூக வன வளங்கள் மீதான உரிமைகளைக் கிராம சபை மூலம் கோரலாம்.",
        },
        {
          en: "Atrocities against members of Scheduled Castes and Scheduled Tribes are punishable under a special law, with support and relief for victims.",
          ta: "பட்டியல் சாதி மற்றும் பழங்குடியினருக்கு எதிரான வன்கொடுமைகள் சிறப்புச் சட்டத்தின் கீழ் தண்டனைக்குரியவை; பாதிக்கப்பட்டோருக்கு உதவியும் நிவாரணமும் உண்டு.",
        },
      ],
    },
    {
      id: "loans",
      title: { en: "Loans & harassment by recovery agents", ta: "கடன் வசூல் துன்புறுத்தல்" },
      points: [
        {
          en: "Lenders and their agents must not threaten, abuse or humiliate borrowers, or visit or call at odd hours. RBI rules allow recovery calls only between 8 am and 7 pm.",
          ta: "கடன் வழங்குவோரும் அவர்களின் முகவர்களும் கடன்தாரர்களை மிரட்டவோ, அவமதிக்கவோ, நேரம் கடந்து வீட்டிற்கு வரவோ அழைக்கவோ கூடாது. RBI விதிகளின்படி வசூல் அழைப்புகள் காலை 8 முதல் இரவு 7 மணி வரை மட்டுமே.",
        },
        {
          en: "Keep a record of calls and visits. You can complain to the lender, the RBI Ombudsman, or the police.",
          ta: "அழைப்புகள் மற்றும் வருகைகளைப் பதிவு செய்து வையுங்கள். கடன் வழங்கியவர், RBI குறைதீர் அலுவலர் அல்லது காவல்துறையிடம் புகார் அளிக்கலாம்.",
        },
      ],
    },
    {
      id: "consumer",
      title: { en: "Consumer rights", ta: "நுகர்வோர் உரிமைகள்" },
      points: [
        {
          en: "If you are cheated by a seller or service provider, you can file a complaint before the District Consumer Commission — online through e-Daakhil — without a lawyer.",
          ta: "விற்பனையாளர் அல்லது சேவை வழங்குநரால் ஏமாற்றப்பட்டால், வழக்கறிஞர் இல்லாமலேயே மாவட்ட நுகர்வோர் ஆணையத்தில் — e-Daakhil மூலம் இணையத்திலும் — புகார் அளிக்கலாம்.",
        },
        { en: "National Consumer Helpline: 1915.", ta: "தேசிய நுகர்வோர் உதவி எண்: 1915." },
      ],
    },
    {
      id: "rti",
      title: { en: "Right to Information (RTI)", ta: "தகவல் அறியும் உரிமை (RTI)" },
      points: [
        {
          en: "Any citizen can ask a government office for information under the RTI Act, 2005. The fee is ₹10; people below the poverty line pay nothing.",
          ta: "தகவல் அறியும் உரிமைச் சட்டம், 2005-இன் கீழ் எந்தக் குடிமகனும் அரசு அலுவலகத்திடம் தகவல் கேட்கலாம். கட்டணம் ₹10; வறுமைக் கோட்டிற்குக் கீழ் உள்ளோருக்குக் கட்டணம் இல்லை.",
        },
        {
          en: "A reply must be given within 30 days — within 48 hours if it concerns someone’s life or liberty.",
          ta: "30 நாட்களுக்குள் பதில் அளிக்கப்பட வேண்டும் — ஒருவரின் உயிர் அல்லது சுதந்திரம் தொடர்பானது என்றால் 48 மணி நேரத்திற்குள்.",
        },
      ],
    },
  ] satisfies RightsTopic[],
};

/* --------------------------------------------------------------- Contact */

export const contact = {
  title: { en: "Contact us", ta: "எங்களைத் தொடர்புகொள்ள" },
  lead: {
    en: "Tell us your problem in your own words. We will listen and guide you.",
    ta: "உங்கள் பிரச்சினையை உங்கள் சொந்த வார்த்தைகளில் சொல்லுங்கள். கேட்டு வழிகாட்டுவோம்.",
  },
  phone: { en: "Phone", ta: "தொலைபேசி" },
  whatsapp: { en: "WhatsApp", ta: "வாட்ஸ்அப்" },
  email: { en: "Email", ta: "மின்னஞ்சல்" },
  office: { en: "Office", ta: "அலுவலகம்" },
  areas: { en: "Areas we regularly serve", ta: "நாங்கள் தொடர்ந்து பணியாற்றும் பகுதிகள்" },
  states: { en: "States", ta: "மாநிலங்கள்" },
  bring: { en: "When you meet us, please bring", ta: "எங்களைச் சந்திக்கும்போது கொண்டு வர வேண்டியவை" },
  bringList: [
    { en: "Any notice, FIR copy, petition or court order you have", ta: "உங்களிடம் உள்ள நோட்டீஸ், FIR நகல், மனு அல்லது நீதிமன்ற உத்தரவு" },
    { en: "Land, loan or agreement papers related to the problem", ta: "பிரச்சினை தொடர்பான நிலம், கடன் அல்லது ஒப்பந்த ஆவணங்கள்" },
    { en: "An ID proof (please cover all but the last 4 digits of Aadhaar)", ta: "அடையாளச் சான்று (ஆதார் எண்ணின் கடைசி 4 இலக்கங்கள் தவிர மற்றவற்றை மறைக்கவும்)" },
  ],
  quickTitle: { en: "Talk to us", ta: "எங்களிடம் பேசுங்கள்" },
  callNote: {
    en: "Phone calls are answered during office hours. In an emergency, dial 112.",
    ta: "அலுவலக நேரத்தில் அழைப்புகளுக்குப் பதில் அளிக்கப்படும். அவசரத்திற்கு 112 அழையுங்கள்.",
  },
};

/* --------------------------------------------------------------- Gallery */

export type GalleryCategory =
  | "camps"
  | "outreach"
  | "awareness"
  | "people"
  | "events"
  | "news";

export const galleryCategories: { id: GalleryCategory; label: Bi }[] = [
  { id: "camps", label: { en: "Legal aid camps", ta: "சட்ட உதவி முகாம்கள்" } },
  { id: "outreach", label: { en: "Villages & hills", ta: "கிராமங்கள் & மலைகள்" } },
  { id: "awareness", label: { en: "Awareness", ta: "விழிப்புணர்வு" } },
  { id: "people", label: { en: "Standing with people", ta: "மக்களுடன்" } },
  { id: "events", label: { en: "Events & meetings", ta: "நிகழ்வுகள்" } },
  { id: "news", label: { en: "In the news", ta: "செய்திகளில்" } },
];

export type GalleryItem = {
  src: string;
  width: number;
  height: number;
  category: GalleryCategory;
  caption: Bi;
};

const g = (
  file: string,
  width: number,
  height: number,
  category: GalleryCategory,
  caption: Bi
): GalleryItem => ({
  src: `/images/gallery/${file}.jpeg`,
  width,
  height,
  category,
  caption,
});

export const gallery: GalleryItem[] = [
  g("tribal-camp-asanur-2022", 1600, 1200, "camps", {
    en: "Special legal advice camp for tribal people, Asanur (26.12.2022)",
    ta: "பழங்குடியின மக்களுக்கான சிறப்பு சட்ட ஆலோசனை முகாம், ஆசனூர் (26.12.2022)",
  }),
  g("tribal-camp-group", 960, 960, "camps", {
    en: "With the community at a special camp in the hills",
    ta: "மலைப்பகுதி சிறப்பு முகாமில் மக்களுடன்",
  }),
  g("special-camp-panel", 960, 720, "camps", {
    en: "Advocates and officials hearing grievances at a special camp",
    ta: "சிறப்பு முகாமில் குறைகளைக் கேட்கும் வழக்கறிஞர்களும் அலுவலர்களும்",
  }),
  g("free-legal-camp-gobi-2017", 960, 720, "camps", {
    en: "Free legal advice camp, Gobichettipalayam (22.10.2017)",
    ta: "இலவச சட்ட ஆலோசனை முகாம், கோபி (22.10.2017)",
  }),
  g("free-legal-camp-audience-2017", 960, 720, "camps", {
    en: "People attending the free legal advice camp at Gobi",
    ta: "கோபி இலவச சட்ட ஆலோசனை முகாமில் பங்கேற்ற மக்கள்",
  }),
  g("hill-village-visit", 592, 274, "outreach", {
    en: "Visiting a hill village to meet families",
    ta: "மலைக் கிராமத்தில் குடும்பங்களைச் சந்தித்தல்",
  }),
  g("hill-village-child", 960, 959, "outreach", {
    en: "A moment with the children of a tribal settlement",
    ta: "பழங்குடிக் குடியிருப்புக் குழந்தைகளுடன் ஒரு தருணம்",
  }),
  g("village-roadside-meeting", 960, 720, "outreach", {
    en: "Listening to villagers by the roadside",
    ta: "சாலையோரத்தில் கிராம மக்களின் குறைகளைக் கேட்டல்",
  }),
  g("night-village-meeting", 720, 540, "outreach", {
    en: "Evening meeting with villagers after the day’s work",
    ta: "வேலை முடிந்த பின் கிராம மக்களுடன் மாலைக் கூட்டம்",
  }),
  g("village-gathering-2024", 720, 406, "outreach", {
    en: "Village gathering on legal rights (2024)",
    ta: "சட்ட உரிமைகள் குறித்த கிராமக் கூட்டம் (2024)",
  }),
  g("community-hall-meeting", 960, 540, "outreach", {
    en: "Community meeting in a village hall",
    ta: "கிராம சமுதாயக் கூடத்தில் கூட்டம்",
  }),
  g("women-night-meeting", 960, 540, "outreach", {
    en: "Listening to women of the village",
    ta: "கிராமப் பெண்களின் குரலைக் கேட்டல்",
  }),
  g("village-hall-meeting", 1422, 640, "outreach", {
    en: "Discussion with villagers on their land and documents",
    ta: "நிலம் மற்றும் ஆவணங்கள் குறித்து கிராம மக்களுடன் கலந்துரையாடல்",
  }),
  g("college-talk-kaamadhenu", 960, 720, "awareness", {
    en: "“Equality for All” talk at Kaamadhenu Arts and Science College, Sathyamangalam",
    ta: "சத்தியமங்கலம் காமதேனு கலை அறிவியல் கல்லூரியில் “அனைவருக்கும் சமத்துவம்” உரை",
  }),
  g("college-audience", 960, 720, "awareness", {
    en: "Students at a legal awareness programme",
    ta: "சட்ட விழிப்புணர்வு நிகழ்ச்சியில் மாணவர்கள்",
  }),
  g("awareness-session-hall", 1280, 575, "awareness", {
    en: "Legal awareness session in a community hall",
    ta: "சமுதாயக் கூடத்தில் சட்ட விழிப்புணர்வு அமர்வு",
  }),
  g("awareness-kg-mahal", 1080, 499, "awareness", {
    en: "Public legal awareness meeting at K.G. Mahal, Puliyampatti",
    ta: "புளியம்பட்டி கே.ஜி. மஹாலில் பொது சட்ட விழிப்புணர்வுக் கூட்டம்",
  }),
  g("bus-awareness", 960, 542, "awareness", {
    en: "Awareness campaign with passengers on a town bus",
    ta: "நகரப் பேருந்துப் பயணிகளிடம் விழிப்புணர்வு",
  }),
  g("awareness-vehicle-campaign", 960, 542, "awareness", {
    en: "Launch of the legal awareness vehicle campaign",
    ta: "சட்ட விழிப்புணர்வு வாகனப் பிரச்சாரத் தொடக்கம்",
  }),
  g("awareness-vehicle-team", 1422, 640, "awareness", {
    en: "The team at the awareness vehicle campaign (2024)",
    ta: "விழிப்புணர்வு வாகனப் பிரச்சாரக் குழு (2024)",
  }),
  g("public-grievance-1", 960, 540, "people", {
    en: "Standing with people raising a public grievance",
    ta: "பொதுக் குறையை எழுப்பிய மக்களுடன் துணை நின்று",
  }),
  g("public-grievance-2", 960, 540, "people", {
    en: "Explaining the law to a gathered crowd",
    ta: "திரண்ட மக்களுக்குச் சட்டத்தை விளக்குதல்",
  }),
  g("office-inauguration", 960, 733, "events", {
    en: "Inauguration of the legal aid centre office",
    ta: "சட்ட உதவி மைய அலுவலகத் திறப்பு விழா",
  }),
  g("team-photo", 1440, 1440, "events", {
    en: "The Manitham team with well-wishers",
    ta: "நலம் விரும்பிகளுடன் மனிதம் குழு",
  }),
  g("office-event", 960, 658, "events", {
    en: "Felicitation at a foundation event",
    ta: "அறக்கட்டளை நிகழ்வில் பாராட்டு",
  }),
  g("public-procession", 960, 855, "events", {
    en: "Public procession",
    ta: "பொது ஊர்வலம்",
  }),
  g("meeting-delegation-1", 960, 720, "events", {
    en: "With Shri Rahul Gandhi",
    ta: "திரு. ராகுல் காந்தி அவர்களுடன்",
  }),
  g("meeting-delegation-2", 960, 640, "events", {
    en: "Presenting a representation to Shri Rahul Gandhi on behalf of the people",
    ta: "மக்கள் சார்பில் திரு. ராகுல் காந்தி அவர்களிடம் கோரிக்கை மனு அளித்தல்",
  }),
  g("news-microfinance-petition", 780, 960, "news", {
    en: "Petition seeking action against harassment of borrowers by private finance staff, Gobi",
    ta: "கோபியில் கடன்தாரர்களைத் துன்புறுத்தும் தனியார் நிதி நிறுவன ஊழியர்கள் மீது நடவடிக்கை கோரி மனு",
  }),
  g("news-self-respect-marriage", 640, 1563, "news", {
    en: "Self-respect marriage held at the centre with the blessings of both families",
    ta: "இரு வீட்டார் சம்மதத்துடன் மையத்தில் நடைபெற்ற சுயமரியாதைத் திருமணம்",
  }),
];

/** Photos featured on the home page, in order. */
export const homeGallery = [
  "tribal-camp-group",
  "hill-village-child",
  "night-village-meeting",
  "college-audience",
  "bus-awareness",
  "free-legal-camp-gobi-2017",
].map((name) => gallery.find((p) => p.src.endsWith(`/${name}.jpeg`))!);
