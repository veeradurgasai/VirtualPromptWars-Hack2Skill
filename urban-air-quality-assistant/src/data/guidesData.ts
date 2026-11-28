export interface IndoorGuideItem {
  id: string;
  category: 'Filtration' | 'Ventilation' | 'Kitchen & Combustion' | 'Cleaning & Dust' | 'Myths & Maintenance';
  title: string;
  whatToDo: string;
  whyItHelps: string;
  difficulty: 'Easy' | 'Moderate' | 'Ongoing';
  estimatedCost: 'Free' | 'Low' | 'Moderate' | 'Higher';
  expectedBenefit: string;
  importantNote?: string;
}

export const INDOOR_AIR_GUIDES: IndoorGuideItem[] = [
  {
    id: 'hepa-purifier',
    category: 'Filtration',
    title: 'Use a Properly Sized True HEPA Air Purifier',
    whatToDo:
      'Place a portable air cleaner equipped with a certified True HEPA filter in the bedroom or main living space, keep doors closed, and match its Clean Air Delivery Rate (CADR) to the room size.',
    whyItHelps:
      'Mechanical HEPA media physically captures fine PM2.5 smoke and winter smog particles circulating indoors without generating ozone.',
    difficulty: 'Easy',
    estimatedCost: 'Higher',
    expectedBenefit: 'Substantially lowers indoor fine particulate buildup during severe outdoor smog episodes.',
    importantNote: 'Avoid ionizer or ozone-generating purifiers, as ground-level ozone irritates airways.',
  },
  {
    id: 'purifier-placement',
    category: 'Filtration',
    title: 'Optimize Air Purifier Placement and Runtime',
    whatToDo:
      'Keep at least 30–50 cm of clearance around intake and exhaust vents, run the unit continuously on medium-low rather than short bursts, and create a designated clean-air room during severe haze.',
    whyItHelps:
      'Unobstructed airflow lets the purifier cycle room air evenly, preventing stagnant pockets of fine particulates near beds or desks.',
    difficulty: 'Easy',
    estimatedCost: 'Low',
    expectedBenefit: 'More consistent indoor particle reduction with quieter operation and lower fan stress.',
  },
  {
    id: 'window-ventilation',
    category: 'Ventilation',
    title: 'Time Window Ventilation to Lower-AQI Hours',
    whatToDo:
      'Keep exterior windows closed during morning rush hour and late-evening winter inversions; open opposite windows briefly for cross-ventilation only when outdoor AQI drops into a cleaner afternoon window.',
    whyItHelps:
      'Balances the need to flush indoor CO₂ and humidity against preventing high-PM2.5 outdoor smog from rushing indoors.',
    difficulty: 'Easy',
    estimatedCost: 'Free',
    expectedBenefit: 'Fresher indoor air without inviting peak outdoor winter smog inside.',
  },
  {
    id: 'dust-reduction',
    category: 'Cleaning & Dust',
    title: 'Wet-Mop Floors and Damp-Wipe Surfaces',
    whatToDo:
      'Replace dry brooms and feather dusters with damp microfiber cloths and wet mopping, and leave outdoor footwear on a washable mat near the entrance.',
    whyItHelps:
      'Dry sweeping kicks settled PM10 road dust, soot, and allergens right back into the breathing zone where they stay suspended.',
    difficulty: 'Easy',
    estimatedCost: 'Free',
    expectedBenefit: 'Meaningfully cuts coarse indoor dust and tracked-in urban soot.',
  },
  {
    id: 'cleaning-routines',
    category: 'Cleaning & Dust',
    title: 'Adopt Low-VOC Cleaning and HEPA Vacuuming',
    whatToDo:
      'Vacuum rugs and upholstery using a sealed HEPA-filtered vacuum, wash bedding weekly in warm water, and choose fragrance-free liquid cleaners over aerosol sprays.',
    whyItHelps:
      'Aerosol sprays and harsh scented cleaners release volatile organic compounds (VOCs) that irritate lungs and react indoors to form secondary particulates.',
    difficulty: 'Moderate',
    estimatedCost: 'Low',
    expectedBenefit: 'Cleaner breathing air for asthma-prone family members and reduced chemical irritation.',
  },
  {
    id: 'cooking-smoke',
    category: 'Kitchen & Combustion',
    title: 'Reduce Cooking Smoke and Oil Aerosols',
    whatToDo:
      'Use back burners (closer to exhaust vents), cook with lids on pans, avoid overheating cooking oils past their smoke point, and prefer steaming, boiling, or electric appliances during smog days.',
    whyItHelps:
      'High-heat frying and charring rapidly emit dense indoor PM2.5 and ultrafine particles—even when outdoor air is clean.',
    difficulty: 'Easy',
    estimatedCost: 'Free',
    expectedBenefit: 'Prevents sharp indoor PM2.5 spikes during meal preparation.',
  },
  {
    id: 'kitchen-exhaust',
    category: 'Kitchen & Combustion',
    title: 'Run Vented Kitchen Exhaust Early and After Cooking',
    whatToDo:
      'Turn on an externally ducted range hood 2–3 minutes before lighting gas burners and keep it running for 10–15 minutes after finishing.',
    whyItHelps:
      'Captures combustion gases (including NO₂ and CO from gas stoves) and oil mist right at the source before they spread into living spaces.',
    difficulty: 'Easy',
    estimatedCost: 'Free',
    expectedBenefit: 'Significantly reduces kitchen NO₂ and smoke migration into bedrooms.',
  },
  {
    id: 'no-smoking',
    category: 'Kitchen & Combustion',
    title: 'Maintain a Strictly Smoke-Free Indoor Space',
    whatToDo:
      'Prohibit smoking and vaping completely indoors—including near open windows or balconies with open doors.',
    whyItHelps:
      'Secondhand smoke generates persistent fine particulates and toxic residues that cling to textiles and overwhelm household ventilation.',
    difficulty: 'Easy',
    estimatedCost: 'Free',
    expectedBenefit: 'Eliminates one of the highest-concentration preventable sources of indoor PM2.5.',
  },
  {
    id: 'avoid-incense',
    category: 'Kitchen & Combustion',
    title: 'Avoid Incense, Scented Candles, and Unnecessary Combustion',
    whatToDo:
      'Skip burning incense sticks, mosquito coils, paraffin candles, or indoor fireplaces during poor AQI periods; use electric warmers or unscented alternatives if needed.',
    whyItHelps:
      'Smoldering sticks and flames directly release fine particulate soot and carbon monoxide into closed rooms.',
    difficulty: 'Easy',
    estimatedCost: 'Free',
    expectedBenefit: 'Immediate drop in avoidable indoor soot and throat irritation.',
  },
  {
    id: 'houseplants-reality',
    category: 'Myths & Maintenance',
    title: 'Understand Houseplants and Their Realistic Limits',
    whatToDo:
      'Enjoy indoor plants for comfort and greenery, keep their soil mold-free, and rely on mechanical HEPA filtration and smart ventilation—not plants—to manage urban smog.',
    whyItHelps:
      'Scientific indoor-air reviews show that potted houseplants alone cannot meaningfully remove severe indoor PM2.5 or winter smog at realistic household densities.',
    difficulty: 'Easy',
    estimatedCost: 'Free',
    expectedBenefit: 'Avoids false confidence during severe pollution so families use proven protective steps.',
    importantNote:
      'A properly sized HEPA air purifier is generally far more reliable for reducing airborne particles than decorative houseplants.',
  },
  {
    id: 'filter-maintenance',
    category: 'Myths & Maintenance',
    title: 'Inspect and Replace Air Filters on Schedule',
    whatToDo:
      'Vacuum reusable pre-filters every 2–4 weeks, check HVAC/AC filters monthly during smog season, and replace HEPA and activated-carbon cartridges per manufacturer guidance (or sooner during heavy haze).',
    whyItHelps:
      'Clogged filters restrict airflow, drop effective particle capture, and allow fine dust to bypass worn seals.',
    difficulty: 'Ongoing',
    estimatedCost: 'Moderate',
    expectedBenefit: 'Keeps air cleaners and AC units operating reliably throughout winter smog season.',
  },
];

export interface EducationTopic {
  id: string;
  title: string;
  summary: string;
  keyPoints: string[];
  familyTakeaway: string;
  hasInversionDiagram?: boolean;
}

export const EDUCATION_TOPICS: EducationTopic[] = [
  {
    id: 'what-is-aqi',
    title: 'What the Air Quality Index (AQI) Means',
    summary:
      'The US EPA Air Quality Index translates complex pollutant concentrations into a single 0–500 health scale so families can quickly judge daily outdoor air risk.',
    keyPoints: [
      '0–50 (Good): Air poses little or no risk for most people.',
      '51–100 (Moderate): Acceptable overall, though unusually sensitive individuals may feel mild effects.',
      '101–150 (Unhealthy for Sensitive Groups): Children, seniors, and people with asthma or heart disease should cut back prolonged outdoor exertion.',
      '151–200 (Unhealthy) and 201–300 (Very Unhealthy): Health risk rises for everyone; shift exercise indoors.',
      '301–500 (Hazardous): Emergency conditions requiring staying indoors with filtered air and following local advisories.',
    ],
    familyTakeaway:
      'The overall AQI is driven by the single worst (dominant) pollutant at that hour—not a simple average of all pollutants.',
  },
  {
    id: 'what-is-pm25',
    title: 'What PM2.5 Is and Why Size Matters',
    summary:
      'PM2.5 refers to airborne fine particulate matter with a diameter of 2.5 micrometers or less—roughly 30 times smaller than the width of a human hair.',
    keyPoints: [
      'Tiny enough to bypass nasal hairs and travel deep into the lower lungs (alveoli).',
      'Commonly produced by combustion: tailpipes, coal/wood heating, industry, power generation, and seasonal crop burning.',
      'Measured in micrograms per cubic meter (µg/m³).',
    ],
    familyTakeaway:
      'Cloth scarves do not block PM2.5 effectively; properly fitted N95/FFP2 masks and indoor HEPA filters are designed for particles this fine.',
  },
  {
    id: 'what-is-pm10',
    title: 'What PM10 Is',
    summary:
      'PM10 includes coarser inhalable particles up to 10 micrometers across, such as road dust, construction debris, pollen grains, and larger soot fragments.',
    keyPoints: [
      'Settles faster than PM2.5 but is easily kicked back into the air by traffic and dry winds.',
      'Tends to irritate eyes, sinuses, throat, and upper bronchial passages.',
    ],
    familyTakeaway:
      'Wet-mopping, shoe-free entryways, and keeping windows closed facing dusty construction roads help limit PM10 exposure.',
  },
  {
    id: 'what-is-smog',
    title: 'What Urban Smog Is',
    summary:
      'Smog is a dense mix of airborne particulates and reactive gases that creates visible haze and harms respiratory health.',
    keyPoints: [
      'Winter/particulate smog is dominated by PM2.5, soot, NO₂, and fog droplets trapped in cold stagnant air.',
      'Photochemical (summer) smog forms when strong sunlight reacts with traffic NOₓ and VOCs to generate ground-level ozone.',
    ],
    familyTakeaway:
      'Clear blue skies do not always guarantee clean air, and thick winter haze almost always signals elevated fine particulates.',
  },
  {
    id: 'why-winter-severe',
    title: 'Why Winter Air Pollution Becomes Severe',
    summary:
      'Many cities see their worst air quality in late autumn and winter due to a combination of colder weather physics and seasonal emission surges.',
    keyPoints: [
      'Lower wind speeds and cooler ground temperatures keep emissions concentrated near street level.',
      'Heating demand (wood, coal, gas, and biomass) rises sharply during cold nights.',
      'Cold vehicle engines emit more unburned pollutants during warm-up and congested commutes.',
    ],
    familyTakeaway:
      'Winter smog often peaks in the early morning and late evening, making mid-afternoon the relatively better time for brief errands or ventilation.',
  },
  {
    id: 'temperature-inversion',
    title: 'Temperature Inversion Explained Simply',
    summary:
      'Normally, air gets cooler as you go higher, allowing warm exhaust to rise and disperse. During a winter temperature inversion, a warm air layer sits above cool ground air like a lid.',
    keyPoints: [
      'Cool, dense air stays trapped near the ground underneath the warmer lid.',
      'Traffic exhaust, kitchen smoke, and industrial plumes cannot rise vertically to mix away.',
      'Sunlight warming the ground by midday often weakens the lid, temporarily improving afternoon AQI.',
    ],
    familyTakeaway:
      'Checking hourly forecasts helps you avoid scheduling morning runs right when the inversion lid is tightest.',
    hasInversionDiagram: true,
  },
  {
    id: 'urban-sources',
    title: 'Common Urban Pollution Sources',
    summary:
      'City air pollution comes from multiple overlapping everyday sources rather than a single smokestack.',
    keyPoints: [
      'Road transport: diesel trucks, older petrol vehicles, brake/tire wear, and idling traffic.',
      'Energy and heating: fossil-fuel power stations, diesel backup generators, and residential wood or coal stoves.',
      'Urban dust and waste: open construction materials, unpaved shoulders, and open burning of leaves or trash.',
    ],
    familyTakeaway:
      'Reducing vehicle trips and eliminating open waste burning address local emissions directly at street level.',
  },
  {
    id: 'indoor-vs-outdoor',
    title: 'Indoor vs. Outdoor Air Pollution',
    summary:
      'Closing windows helps during smog peaks, yet indoor air can become just as polluted as outdoor air if indoor sources go unmanaged.',
    keyPoints: [
      'Outdoor PM2.5 slowly leaks indoors through window seams and door frames.',
      'Indoor activities—high-heat frying, gas burners, incense, smoking, and aerosol sprays—add their own PM2.5 and NO₂.',
      'Combining tight sealing during smog peaks with exhaust hoods, HEPA filtration, and timed ventilation protects indoor lungs.',
    ],
    familyTakeaway:
      'Clean indoor air requires both blocking outdoor smog infiltration and avoiding indoor combustion sources.',
  },
  {
    id: 'weather-affects-pollution',
    title: 'How Weather Shapes Daily Air Quality',
    summary:
      'Even if city emissions stay constant from day to day, shifting weather can swing AQI from Good to Unhealthy within hours.',
    keyPoints: [
      'Wind: Stronger winds dilute and carry plumes away; calm air lets local pollution stack up.',
      'Rain: Falling raindrops physically scrub coarse and some fine particulates out of the air.',
      'Sunlight & Humidity: Strong sunlight drives afternoon ozone formation, while high humidity swells winter haze particles.',
    ],
    familyTakeaway:
      'Watching wind speed alongside AQI on your Dashboard gives early clues about whether haze will clear or linger.',
  },
  {
    id: 'individual-actions',
    title: 'How Individual Choices Contribute to Cleaner Air',
    summary:
      'While policy and clean energy grids drive large-scale change, collective household choices noticeably lower neighborhood exposure and emissions.',
    keyPoints: [
      'Shifting routine solo car commutes to transit or carpooling trims NO₂ and particulate buildup along school and residential corridors.',
      'Eliminating engine idling at pickups immediately reduces toxic exhaust where pedestrians wait.',
      'Avoiding leaf/trash burning and conserving home electricity prevents avoidable local smoke and power-plant demand.',
    ],
    familyTakeaway:
      'Consistent, practical habits—shared across a street, school, or office—turn awareness into measurable daily emission reductions.',
  },
];

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    question: 'Under the US EPA AQI scale, which range is classified as "Unhealthy for Sensitive Groups"?',
    options: ['0–50', '51–100', '101–150', '201–300'],
    correctIndex: 2,
    explanation:
      'US AQI 101–150 is Unhealthy for Sensitive Groups—meaning children, older adults, and people with heart or lung conditions should reduce prolonged outdoor exertion.',
  },
  {
    id: 'q2',
    question: 'Why does a winter temperature inversion worsen urban smog?',
    options: [
      'It pulls extra oxygen away from city streets',
      'A layer of warmer air traps cool polluted air near the ground like a lid',
      'It causes heavy rainfall that multiplies PM2.5',
      'It turns carbon dioxide into coarse dust',
    ],
    correctIndex: 1,
    explanation:
      'During a temperature inversion, warmer air aloft prevents cool, dense ground-level air from rising and dispersing traffic and heating emissions.',
  },
  {
    id: 'q3',
    question: 'Which statement about houseplants and severe indoor air pollution is scientifically accurate?',
    options: [
      'Two potted plants remove 95% of winter PM2.5 in a living room',
      'Houseplants completely replace the need for kitchen exhaust fans',
      'Houseplants alone cannot meaningfully remove severe indoor smog; a properly sized HEPA purifier is far more reliable',
      'Houseplants eliminate outdoor ozone before it enters windows',
    ],
    correctIndex: 2,
    explanation:
      'Controlled indoor-air studies demonstrate that decorative houseplants have negligible particle-removal rates compared to a properly sized True HEPA air purifier.',
  },
  {
    id: 'q4',
    question: 'Why is PM2.5 considered especially harmful compared to larger dust particles?',
    options: [
      'Its tiny size lets it penetrate deep into the lungs and enter the bloodstream',
      'It only forms inside air-conditioned rooms',
      'It is visible as large sand grains that block sunlight',
      'It cannot be filtered by HEPA media',
    ],
    correctIndex: 0,
    explanation:
      'PM2.5 particles are 2.5 micrometers or smaller, allowing them to bypass upper airway defenses and reach deep lung alveoli.',
  },
  {
    id: 'q5',
    question: 'When is generally the better time to briefly ventilate a home during a winter smog episode?',
    options: [
      'Early dawn during rush hour when temperatures are coldest',
      'During the lowest-AQI afternoon window when daytime warming helps disperse trapped air',
      'Late at night while wood and coal heating peaks',
      'Right next to an idling traffic lane',
    ],
    correctIndex: 1,
    explanation:
      'Daytime warming often weakens morning inversions, creating a relatively lower-AQI afternoon window for short cross-ventilation (unless severe haze persists all day).',
  },
  {
    id: 'q6',
    question: 'Which cleaning habit best avoids resuspending indoor PM10 dust back into the air?',
    options: [
      'Fast dry sweeping with a stiff broom',
      'Using scented aerosol air fresheners',
      'Wet-mopping floors and wiping surfaces with a damp microfiber cloth',
      'Shaking outdoor doormats inside the hallway',
    ],
    correctIndex: 2,
    explanation:
      'Damp wiping and wet-mopping capture settled dust and soot instead of kicking particles back into the room air you breathe.',
  },
  {
    id: 'q7',
    question: 'How is the overall US AQI value determined from multiple monitored pollutants?',
    options: [
      'By taking a simple mathematical average of all pollutant concentrations',
      'By using the highest individual pollutant sub-index calculated via EPA breakpoints',
      'By adding PM2.5 and humidity together',
      'By measuring wind speed alone',
    ],
    correctIndex: 1,
    explanation:
      'Each pollutant is converted to its own sub-index using official EPA breakpoint linear interpolation, and the highest sub-index becomes the reported overall AQI.',
  },
  {
    id: 'q8',
    question: 'Which indoor kitchen habit helps reduce indoor NO₂ and cooking PM2.5 exposure?',
    options: [
      'Turning on a vented exhaust hood before cooking and keeping it on briefly afterward',
      'Burning scented candles beside the stove to mask smells',
      'Closing all doors while frying at maximum heat without exhaust',
      'Using dry brooms while pans are smoking',
    ],
    correctIndex: 0,
    explanation:
      'Running an externally vented range hood before and slightly after cooking captures gas-burner NO₂ and fine cooking aerosols before they spread.',
  },
];

export interface CommunityActivity {
  id: string;
  title: string;
  category: string;
  description: string;
  howToStart: string;
  targetGroup: string;
}

export const COMMUNITY_ACTIVITIES: CommunityActivity[] = [
  {
    id: 'act-transit',
    title: 'Promote Shared Commutes & Public Transit Days',
    category: 'Mobility',
    description:
      'Coordinate a weekly neighborhood or workplace transit/carpool day to reduce solo peak-hour vehicles on congested roads.',
    howToStart: 'Share local bus/metro schedules and match neighbors heading toward the same office district or college campus.',
    targetGroup: 'Offices, Colleges & Apartment Associations',
  },
  {
    id: 'act-anti-idling',
    title: 'Launch a School-Gate Anti-Idling Pledge',
    category: 'Child Health',
    description:
      'Encourage parents and drivers to switch off engines while waiting in school pickup and drop-off zones where children breathe exhaust at tailpipe height.',
    howToStart: 'Draft a polite reminder with school leadership asking drivers to turn off engines whenever stopped for more than 30 seconds.',
    targetGroup: 'School Parents & Local Drivers',
  },
  {
    id: 'act-clean-air-campaign',
    title: 'Organize Seasonal Winter Smog Preparedness Briefings',
    category: 'Education',
    description:
      'Share practical checklists on checking daily AQI, creating clean-air rooms for seniors, and recognizing symptoms early before winter inversions peak.',
    howToStart: 'Circulate a concise one-page family guide in community chat groups at the start of winter.',
    targetGroup: 'Families & Resident Welfare Groups',
  },
  {
    id: 'act-waste',
    title: 'Encourage Composting Over Open Leaf & Waste Burning',
    category: 'Waste Management',
    description:
      'Open burning of dry leaves and household trash releases intense localized PM2.5 and dioxins directly into nearby homes.',
    howToStart: 'Coordinate municipal garden-waste pickup or neighborhood leaf-compost bins during autumn and winter cleanup.',
    targetGroup: 'Neighborhoods & Parks Volunteers',
  },
  {
    id: 'act-commute',
    title: 'Share Pollution-Conscious Commuting Habits',
    category: 'Daily Habits',
    description:
      'Help commuters combine errands into fewer trips, check tire pressure for fuel efficiency, and shift active commuting to cleaner air windows.',
    howToStart: 'Post a short weekly reminder pairing your city’s forecast with practical low-emission commuting tips.',
    targetGroup: 'Local Commuters & Youth Groups',
  },
];
