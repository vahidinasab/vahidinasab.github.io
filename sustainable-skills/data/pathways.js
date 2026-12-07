/* Pathways: four steps from school into a job, then real places and links for the area the pupil chooses.
   Every job has one. The heat pump engineer's is written out in full; the other jobs list only their own links,
   and build() below adds what every job shares: the four steps, school careers advice for step 2, a search for
   apprenticeship vacancies at the end of step 4, and the short note above each area's list.

   Each job: steps (four, in order) and entries.
   Each step: name, does (what you do in this step) and get (what you have at the end of it). The job page draws
   the four steps as a picture, the same for everyone, before the details for the pupil's area.
   Each entry: areas (the area ids from Near you in data/guide.js: gm, eng, sco, wal, ni), step (1 to 4), title,
   desc (one line), area (the borough or area, as shown), type ('course', 'apprenticeship', 'resource' or
   'contact route'), url (the organisation's own page), source (one or more { label, url }: where the entry's facts
   come from), checked and reviewBy (dates, YYYY-MM-DD; build() fills them in when an entry leaves them out).
   A pupil sees only the entries for the area they choose, so pupils outside Greater Manchester never see its colleges.

   Rules: open every link before adding it, and add only what the page itself says. Link only to an organisation's
   own course, careers or apprenticeship page. No company logos, no ranking, and no single brand may dominate:
   within one job, a college appears once. No personal contact details: contact goes through the school, the
   Greater Manchester Careers Hub or each nation's careers service.
   The job page shows "Checked" with the month of the newest checked date. node _build/build-pages.mjs warns
   when an entry is past its reviewBy date. After a change, run:  node _build/build-pages.mjs */
(function (S) {
  'use strict';
  var D = S.data;

  var CHECKED = '2026-12-06', REVIEW = '2027-03-31';
  var GM_RETROFIT = { label: 'Greater Manchester Combined Authority: RetrofitGM Strategy Draft 2026, page 2', url: 'https://democracy.greatermanchester-ca.gov.uk/documents/s44174/11a%20RetrofitGM%20Refresh%20Draft.pdf' };
  var GM_HUB = { label: 'Greater Manchester Combined Authority: Greater Manchester Careers Hub', url: 'https://www.greatermanchester-ca.gov.uk/what-we-do/education-work-and-skills/greater-manchester-careers-hub/' };
  var NCS = { label: 'National Careers Service: Heat pump engineer', url: 'https://nationalcareers.service.gov.uk/job-profiles/heat-pump-engineer' };
  var RAP = 'https://www.nwnetzerohub.org.uk/wp-content/uploads/2026/10/Clean-Energy-Skills-Regional-Action-Plan-V1.6.pdf';
  var HOPWOOD_FA = 'https://www.hopwood.ac.uk/course-detail/foundation-apprenticeship-standard--level-2-building-service-engineering/ASTLEV2BSE/';
  var HOPWOOD_APPS = 'https://www.hopwood.ac.uk/apprenticeships/';
  var BOLTON = 'https://www.boltoncollege.ac.uk/courses/building-services-12/';
  var FAA_GM = 'https://www.findapprenticeship.service.gov.uk/apprenticeships?searchTerm=heat%20pump&location=Manchester&distance=20';
  var FAA_ENG = 'https://www.findapprenticeship.service.gov.uk/apprenticeships?searchTerm=heat%20pump';
  // Scotland (Skills Development Scotland runs My World of Work and Apprenticeships.scot)
  var MWW_PLUMBER = { label: 'My World of Work: Plumber', url: 'https://www.myworldofwork.co.uk/search-job-profiles/job-profiles/plumber' };
  var MWW_ADVICE = { label: 'My World of Work: Get careers advice in school', url: 'https://www.myworldofwork.co.uk/career-help/get-careers-advice-in-school' };
  var SCOT_MA = { label: 'Apprenticeships.scot: Plumbing and Heating Modern Apprenticeship', url: 'https://www.apprenticeships.scot/modern-apprenticeships/plumbing-and-heating/individual' };
  var SCOT_FA = { label: 'Apprenticeships.scot: Engineering Foundation Apprenticeship', url: 'https://www.apprenticeships.scot/foundation-apprenticeships/engineering/individual' };
  var SCOT_FIND = { label: 'Apprenticeships.scot: Find apprenticeship vacancies', url: 'https://www.apprenticeships.scot/find-a-vacancy/' };
  var AYRSHIRE = { label: 'Ayrshire College: Pre-Apprenticeship in Plumbing with Renewables', url: 'https://www1.ayrshire.ac.uk/courses/browse/construction/pre-apprenticeship-in-plumbing-with-renewables-scqf5' };
  // Wales (Careers Wales, and the Welsh Government's Find an apprenticeship service)
  var CW_HV = { label: 'Careers Wales: Heating and Ventilating Installer', url: 'https://careerswales.gov.wales/job-information/heating-and-ventilating-installer' };
  var CW_HV_ROLE = { label: 'Careers Wales: Heating and Ventilating Installer, job role', url: 'https://careerswales.gov.wales/job-information/heating-and-ventilating-installer/job-role' };
  var CW_HV_HOW = { label: 'Careers Wales: Heating and Ventilating Installer, how to become', url: 'https://careerswales.gov.wales/job-information/heating-and-ventilating-installer/how-to-become' };
  var CW_SCHOOL = { label: 'Careers Wales: How Careers Wales supports your child', url: 'https://careerswales.gov.wales/parents/how-careers-wales-supports-your-child' };
  var CW_Y10 = { label: 'Careers Wales: Your child in Years 10 and 11', url: 'https://careerswales.gov.wales/parents/your-child-in-years-10-and-11' };
  var CW_SEARCH = { label: 'Careers Wales: Apprenticeship search', url: 'https://careerswales.gov.wales/apprenticeship-search' };
  var FAW_PH = { label: 'Find an apprenticeship Wales: Plumbing and Heating', url: 'https://findanapprenticeship.service.gov.wales/find-an-apprenticeship-framework/construction-and-building-services/plumbing-and-heating' };
  var FAW_RACHP = { label: 'Find an apprenticeship Wales: Refrigeration, air conditioning and heat pumps', url: 'https://findanapprenticeship.service.gov.wales/find-an-apprenticeship-framework/construction-and-building-services/refrigeration-air-0' };
  var CAVC = { label: 'Cardiff and Vale College: Plumbing and Heating', url: 'https://cavc.ac.uk/en/apprenticeships/plumbing-and-heating' };
  var GLLM = { label: 'Grŵp Llandrillo Menai: Apprenticeship, Plumbing and Heating Level 3', url: 'https://www.gllm.ac.uk/courses/plumbing-and-heating-apprenticeships' };
  // Northern Ireland (nidirect is the government's official website for Northern Ireland)
  var NI_HVACR = { label: 'nidirect: Occupational profile, heating, ventilation, air conditioning and refrigeration (HVACR)', url: 'https://www.nidirect.gov.uk/articles/occupational-profile-heating-ventilation-air-conditioning-and-refrigeration-hvacr' };
  var NI_CAREERS = { label: 'nidirect: How the Careers Service can help you', url: 'https://www.nidirect.gov.uk/articles/how-careers-service-can-help-you' };
  var NI_PH3 = { label: 'nidirect: Plumbing and heating, level 3 apprenticeship framework', url: 'https://www.nidirect.gov.uk/articles/plumbing-and-heating-level-3-apprenticeship-framework' };
  var NI_HVACR3 = { label: 'nidirect: HVACR level 3 apprenticeship', url: 'https://www.nidirect.gov.uk/articles/heating-ventilation-air-conditioning-and-refrigeration-hvacr-level-3-apprenticeship' };
  var NI_EXPLAINED = { label: 'nidirect: Apprenticeships explained', url: 'https://www.nidirect.gov.uk/articles/apprenticeships-explained' };
  var NI_TYPES = { label: 'nidirect: Types of apprenticeships', url: 'https://www.nidirect.gov.uk/articles/types-apprenticeships' };
  var NI_SEARCH = { label: 'nidirect: Search for apprenticeship opportunities', url: 'https://www.nidirect.gov.uk/services/search-apprenticeship-opportunities' };
  var SERC = { label: 'SERC: Level 2 Traineeship in Plumbing', url: 'https://www.serc.ac.uk/course/Level-2-Traineeship-in-Plumbing/366' };
  var NWRC = { label: 'North West Regional College: Plumbing (Level 2 Apprenticeship / Traineeship)', url: 'https://www.nwrc.ac.uk/courses/plumbing-level-2-apprenticeship-traineeship' };
  var NWRC_SPRINGTOWN = { label: 'North West Regional College: Springtown campus', url: 'https://www.nwrc.ac.uk/about/our-venues/campus-and-facilities/springtown' };
  var WCS = { label: 'West College Scotland: NPA Plumbing with Renewable Technologies', url: 'https://www.westcollegescotland.ac.uk/courses/construction-building-services/npa-plumbing-with-renewable-technologies/' };

  var PATHWAYS = {
    heatpump: {
      steps: [
        { name: 'Discover', does: 'Find out what the job involves and where the work is.', get: 'You know what a heat pump engineer does.' },
        { name: 'Explore', does: 'Meet people who do the job, through your school.', get: 'You know what a day in the job is like.' },
        { name: 'Prepare', does: 'Choose subjects that help, and look at first courses.', get: 'You know which subjects help and what you could do at 16.' },
        { name: 'Get in', does: 'Apply for an apprenticeship or a college course from 16.', get: 'You start training for the job.' }
      ],
      // A short note shown above an area's courses. "Near you" becomes a link to the Near you screen.
      notes: {
        eng: 'This guide has local colleges for Greater Manchester so far. To find colleges and T Levels near you, see Near you.',
        sco: 'The two colleges here are examples. To find courses at colleges near you, ask your school careers adviser or see Near you.',
        wal: 'The two colleges here are examples. To find courses at colleges near you, ask your school careers adviser or see Near you.',
        ni: 'The two colleges here are examples. To find courses at colleges near you, ask your school careers teacher or see Near you.'
      },
      entries: [
        { areas: ['gm'], step: 1, title: '64,000 low carbon heating systems by 2030',
          desc: 'A draft plan for Greater Manchester aims to install 64,000 low carbon heating systems, such as heat pumps, by 2030.',
          area: 'Greater Manchester', type: 'resource', url: GM_RETROFIT.url, source: [GM_RETROFIT], checked: CHECKED, reviewBy: REVIEW },
        { areas: ['gm', 'eng'], step: 1, title: 'Heat pump engineer job profile',
          desc: 'What the job involves, the pay, the hours and the ways in, on the official careers website for England.',
          area: 'England', type: 'resource', url: NCS.url, source: [NCS], checked: CHECKED, reviewBy: REVIEW },

        { areas: ['gm'], step: 2, title: 'Meet employers through your school',
          desc: 'Ask your school careers leader about employer talks through the Greater Manchester Careers Hub.',
          area: 'Greater Manchester', type: 'contact route', url: GM_HUB.url, source: [GM_HUB], checked: CHECKED, reviewBy: REVIEW },

        { areas: ['gm', 'eng'], step: 3, title: 'GCSEs that help',
          desc: 'For a T Level you’ll usually need 4 or 5 GCSEs at grades 9 to 4, including English and maths. An advanced apprenticeship asks for 5. A foundation apprenticeship needs no set qualifications.',
          area: 'England', type: 'resource', url: NCS.url, source: [NCS], checked: '2026-12-07', reviewBy: REVIEW },
        { areas: ['gm'], step: 3, title: 'Building Services Engineering foundation apprenticeship (level 2)',
          desc: 'An 8-month first step into the work for 16 to 21-year-olds, covering heating, heat pumps and plumbing, at Hopwood Hall College.',
          area: 'Rochdale (Middleton campus)', type: 'apprenticeship', url: HOPWOOD_FA,
          source: [{ label: 'North West Clean Energy Skills Regional Action Plan, Box 5', url: RAP }, { label: 'Hopwood Hall College: Foundation Apprenticeship, Level 2 Building Services Engineering', url: HOPWOOD_FA }],
          checked: CHECKED, reviewBy: REVIEW },

        { areas: ['gm'], step: 4, title: 'Low Carbon Heating Technician apprenticeship (level 3)',
          desc: 'A paid job with training at Bolton College, usually 36 months, working with heat pumps, solar thermal systems and their controls.',
          area: 'Bolton', type: 'apprenticeship', url: BOLTON, source: [{ label: 'Bolton College: Low Carbon Heating Technician', url: BOLTON }], checked: CHECKED, reviewBy: REVIEW },
        { areas: ['gm'], step: 4, title: 'Low Carbon Heating Technician apprenticeship (level 3) at Hopwood Hall College',
          desc: 'Hopwood Hall College is also named as offering this apprenticeship in the North West regional plan for clean energy skills.',
          area: 'Rochdale', type: 'apprenticeship', url: HOPWOOD_APPS,
          source: [{ label: 'North West Clean Energy Skills Regional Action Plan, section 5.3.2', url: RAP }], checked: CHECKED, reviewBy: REVIEW },
        { areas: ['gm'], step: 4, title: 'Search apprenticeship vacancies',
          desc: 'Current vacancies for “heat pump” within 20 miles of Manchester, on the government’s Find an apprenticeship service. There may be none listed on the day you look.',
          area: 'Manchester and 20 miles around', type: 'resource', url: FAA_GM, source: [{ label: 'GOV.UK: Find an apprenticeship', url: FAA_GM }], checked: CHECKED, reviewBy: REVIEW },
        { areas: ['eng'], step: 4, title: 'Search apprenticeship vacancies',
          desc: 'Current vacancies for “heat pump” across England, on the government’s Find an apprenticeship service. Add your town or postcode to see ones near you. There may be none listed on the day you look.',
          area: 'England', type: 'resource', url: FAA_ENG, source: [{ label: 'GOV.UK: Find an apprenticeship', url: FAA_ENG }], checked: CHECKED, reviewBy: REVIEW },

        // Scotland
        { areas: ['sco'], step: 1, title: 'Plumber job profile',
          desc: 'What plumbers do, including work with renewable technologies like heat pumps, on My World of Work, the careers website of Skills Development Scotland.',
          area: 'Scotland', type: 'resource', url: MWW_PLUMBER.url, source: [MWW_PLUMBER], checked: CHECKED, reviewBy: REVIEW },
        { areas: ['sco'], step: 2, title: 'Talk to your school careers adviser',
          desc: 'Every school in Scotland has a careers adviser from Skills Development Scotland. They can advise on course options, training and apprenticeships.',
          area: 'Scotland', type: 'contact route', url: MWW_ADVICE.url, source: [MWW_ADVICE], checked: CHECKED, reviewBy: REVIEW },
        { areas: ['sco'], step: 3, title: 'Subjects that help',
          desc: 'Useful subjects include Design and Manufacture, Engineering Science, Practical Craft Skills, Practical Metalwork, and Skills for Work courses in Construction Craft or Building Services Engineering.',
          area: 'Scotland', type: 'resource', url: MWW_PLUMBER.url, source: [MWW_PLUMBER], checked: CHECKED, reviewBy: REVIEW },
        { areas: ['sco'], step: 3, title: 'Engineering Foundation Apprenticeship',
          desc: 'A subject you can choose in S5 or S6, at the same level as a Higher, with a work placement of about one day a week. Check whether your school offers it.',
          area: 'Scotland', type: 'course', url: SCOT_FA.url, source: [SCOT_FA], checked: CHECKED, reviewBy: REVIEW },
        { areas: ['sco'], step: 4, title: 'Plumbing and Heating Modern Apprenticeship',
          desc: 'A paid job with training at SCQF level 7, usually around 3 years, working on hot and cold water and central heating systems. You need to pass an entry test first.',
          area: 'Scotland', type: 'apprenticeship', url: SCOT_MA.url, source: [SCOT_MA, MWW_PLUMBER], checked: CHECKED, reviewBy: REVIEW },
        { areas: ['sco'], step: 4, title: 'Pre-Apprenticeship in Plumbing with Renewables',
          desc: 'A full-time college course at SCQF level 5, 36 weeks at Ayrshire College’s Ayr campus, with the next start in August 2027.',
          area: 'Ayr', type: 'course', url: AYRSHIRE.url, source: [AYRSHIRE], checked: CHECKED, reviewBy: REVIEW },
        { areas: ['sco'], step: 4, title: 'NPA Plumbing with Renewable Technologies',
          desc: 'A full-time, 1-year course at SCQF level 5 at West College Scotland, covering plumbing, heating and ventilation, and energy and the environment. It can lead to an apprenticeship.',
          area: 'Greenock, Clydebank and Paisley', type: 'course', url: WCS.url, source: [WCS], checked: CHECKED, reviewBy: REVIEW },
        { areas: ['sco'], step: 4, title: 'Search apprenticeship vacancies',
          desc: 'Current apprenticeship vacancies in Scotland on Apprenticeships.scot, where you can apply online. There may be none for heat pump work on the day you look.',
          area: 'Scotland', type: 'resource', url: SCOT_FIND.url, source: [SCOT_FIND, SCOT_MA], checked: CHECKED, reviewBy: REVIEW },

        // Wales
        { areas: ['wal'], step: 1, title: 'Heating and ventilating installer job information',
          desc: 'What the job involves, including work with renewable energy systems such as heat pumps, and how to move into heat pump installing, on Careers Wales.',
          area: 'Wales', type: 'resource', url: CW_HV.url, source: [CW_HV_ROLE, CW_HV_HOW], checked: CHECKED, reviewBy: REVIEW },
        { areas: ['wal'], step: 2, title: 'Talk to your school careers adviser',
          desc: 'Every maintained secondary school in Wales has a Careers Wales adviser. During Year 10 or 11 your careers adviser will contact you.',
          area: 'Wales', type: 'contact route', url: CW_SCHOOL.url, source: [CW_SCHOOL, CW_Y10], checked: CHECKED, reviewBy: REVIEW },
        { areas: ['wal'], step: 3, title: 'GCSEs that help',
          desc: 'For an apprenticeship you’ll usually need five GCSEs at grade C or above, possibly including English and maths. The plumbing and heating apprenticeship lists maths, a communication subject, and science or a technical subject such as design and technology.',
          area: 'Wales', type: 'resource', url: CW_HV_HOW.url, source: [CW_HV_HOW, FAW_PH], checked: CHECKED, reviewBy: REVIEW },
        { areas: ['wal'], step: 4, title: 'Plumbing and Heating apprenticeship (level 3)',
          desc: 'A job with training from age 16, for at least 30 hours a week. An optional environmental technologies route covers installing and servicing heat pumps.',
          area: 'Wales', type: 'apprenticeship', url: FAW_PH.url, source: [FAW_PH], checked: CHECKED, reviewBy: REVIEW },
        { areas: ['wal'], step: 4, title: 'Refrigeration, air conditioning and heat pumps apprenticeship (level 3)',
          desc: 'For ages 16 and over. It is expected to take 3 years, and leads to recognition as a qualified refrigeration, air conditioning and heat pumps engineer.',
          area: 'Wales', type: 'apprenticeship', url: FAW_RACHP.url, source: [FAW_RACHP], checked: CHECKED, reviewBy: REVIEW },
        { areas: ['wal'], step: 4, title: 'Plumbing and Heating apprenticeship at Cardiff and Vale College',
          desc: 'Level 3, 36 to 48 months, for people aged 16 and over who work in the trade. It includes extra courses in heat pumps, solar thermal, water regulations and unvented hot water.',
          area: 'Cardiff and Barry', type: 'apprenticeship', url: CAVC.url, source: [CAVC], checked: CHECKED, reviewBy: REVIEW },
        { areas: ['wal'], step: 4, title: 'Plumbing and Heating apprenticeship at Grŵp Llandrillo Menai',
          desc: 'Level 3, part-time, up to 4.5 years. Its environmental pathway trains you to install renewable energy systems such as heat pumps.',
          area: 'Llangefni, Rhos-on-Sea and Dolgellau', type: 'apprenticeship', url: GLLM.url, source: [GLLM], checked: CHECKED, reviewBy: REVIEW },
        { areas: ['wal'], step: 4, title: 'Search apprenticeship vacancies',
          desc: 'Search and apply for apprenticeships in Wales, from the Welsh Government’s Apprenticeship Vacancy Service. There may be none for heat pump work on the day you look.',
          area: 'Wales', type: 'resource', url: CW_SEARCH.url, source: [CW_SEARCH], checked: CHECKED, reviewBy: REVIEW },

        // Northern Ireland
        { areas: ['ni'], step: 1, title: 'Refrigeration, air conditioning and heat pump work',
          desc: 'What heating, ventilation, air conditioning and refrigeration technicians do, including installing, servicing and commissioning heat pump systems, on nidirect.',
          area: 'Northern Ireland', type: 'resource', url: NI_HVACR.url, source: [NI_HVACR], checked: CHECKED, reviewBy: REVIEW },
        { areas: ['ni'], step: 2, title: 'Careers guidance in your school',
          desc: 'The Careers Service offers pupils impartial careers guidance in their own school, usually in Year 12. Its advisers can help with apprenticeships and training.',
          area: 'Northern Ireland', type: 'contact route', url: NI_CAREERS.url, source: [NI_CAREERS], checked: CHECKED, reviewBy: REVIEW },
        { areas: ['ni'], step: 3, title: 'GCSEs that help',
          desc: 'A level 3 apprenticeship in plumbing and heating, or in heating, ventilation, air conditioning and refrigeration, asks for at least grade C in GCSE maths and English, or equivalent.',
          area: 'Northern Ireland', type: 'resource', url: NI_PH3.url, source: [NI_PH3, NI_HVACR3], checked: CHECKED, reviewBy: REVIEW },
        { areas: ['ni'], step: 4, title: 'Plumbing and heating apprenticeship',
          desc: 'A paid job with training from age 16, usually four days a week with your employer and one with a training provider. Most apprentices start at level 2. Level 3 includes environmental technology systems.',
          area: 'Northern Ireland', type: 'apprenticeship', url: NI_PH3.url, source: [NI_EXPLAINED, NI_TYPES, NI_PH3], checked: CHECKED, reviewBy: REVIEW },
        { areas: ['ni'], step: 4, title: 'Heating, ventilation, air conditioning and refrigeration apprenticeship (level 3)',
          desc: 'On its air conditioning route you work towards an NVQ in servicing and maintaining air conditioning and heat pump systems. You usually move up to it from the level 2 apprenticeship.',
          area: 'Northern Ireland', type: 'apprenticeship', url: NI_HVACR3.url, source: [NI_HVACR3], checked: CHECKED, reviewBy: REVIEW },
        { areas: ['ni'], step: 4, title: 'Level 2 Traineeship in Plumbing',
          desc: 'A full-time course at SERC for 16-year-olds who have just left school with GCSEs, covering hot and cold water systems and central heating.',
          area: 'Downpatrick, Lisburn and Newtownards', type: 'course', url: SERC.url, source: [SERC], checked: CHECKED, reviewBy: REVIEW },
        { areas: ['ni'], step: 4, title: 'Plumbing (Level 2 Apprenticeship / Traineeship)',
          desc: 'A full-time course at North West Regional College’s Springtown campus. Plumbers install hot and cold water and heating systems, and can work in industries including renewables.',
          area: 'Derry~Londonderry', type: 'course', url: NWRC.url, source: [NWRC, NWRC_SPRINGTOWN], checked: CHECKED, reviewBy: REVIEW },
        { areas: ['ni'], step: 4, title: 'Search apprenticeship opportunities',
          desc: 'Search JobApplyNI for apprenticeship opportunities with employers across Northern Ireland, and apply like any other job. There may be none for heat pump work on the day you look.',
          area: 'Northern Ireland', type: 'resource', url: NI_SEARCH.url, source: [NI_SEARCH], checked: CHECKED, reviewBy: REVIEW }
      ]
    }
  };

  // ---------- The other jobs ----------
  // Each lists only its own links (steps 1, 3 and 4). kind: 'trade' (in from 16, through an apprenticeship or a
  // college course) or 'degree' (A levels, Highers or a T Level first, then a degree or a degree apprenticeship).
  // term: the words searched for on Find an apprenticeship. work: the words in "There may be none for ... ".
  var JOBS = {
    electrician: {
      kind: 'trade', term: 'electrical', work: 'electrical work',
      entries: [
        // England
        { areas: ['gm', 'eng'], step: 1, title: 'Electrician job profile',
          desc: 'What the job involves, the pay, the hours and the ways in, on the official careers website for England. It shows how the job can be green, like fitting solar panels or electric car charging points.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/electrician',
          source: [{ label: 'National Careers Service: Electrician', url: 'https://nationalcareers.service.gov.uk/job-profiles/electrician' }] },
        { areas: ['gm', 'eng'], step: 3, title: 'GCSEs that help',
          desc: 'English and maths. You’ll usually need 5 GCSEs at grades 9 to 4, including English and maths, for an advanced apprenticeship, or 4 or 5 for a T Level.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/electrician',
          source: [{ label: 'National Careers Service: Electrician', url: 'https://nationalcareers.service.gov.uk/job-profiles/electrician' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Installation and Maintenance Electrician apprenticeship (level 3)',
          desc: 'An advanced apprenticeship you can do with an electrical company. Apprenticeships are open to all ages.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/electrician',
          source: [{ label: 'National Careers Service: Electrician', url: 'https://nationalcareers.service.gov.uk/job-profiles/electrician' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Domestic Electrician apprenticeship (level 3)',
          desc: 'Another advanced apprenticeship with an electrical company. You can also train as an electrician through an apprenticeship in the armed forces.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/electrician',
          source: [{ label: 'National Careers Service: Electrician', url: 'https://nationalcareers.service.gov.uk/job-profiles/electrician' }] }
      ]
    },
    solar: {
      kind: 'trade', term: 'solar', work: 'solar panel work',
      entries: [
        // England
        { areas: ['gm', 'eng'], step: 1, title: 'Solar panel installer job profile',
          desc: 'What the job involves, the pay, the hours and the ways in, on the official careers website for England. It says you’ll usually need an electrical qualification to work as an installer.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/solar-panel-installer',
          source: [{ label: 'National Careers Service: Solar panel installer', url: 'https://nationalcareers.service.gov.uk/job-profiles/solar-panel-installer' }] },
        { areas: ['gm', 'eng'], step: 3, title: 'GCSEs that help',
          desc: 'English and maths. No set qualifications for a foundation apprenticeship. For an advanced apprenticeship you’ll usually need 5 GCSEs at grades 9 to 4, including English and maths.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/solar-panel-installer',
          source: [{ label: 'National Careers Service: Solar panel installer', url: 'https://nationalcareers.service.gov.uk/job-profiles/solar-panel-installer' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Building Services Engineering foundation apprenticeship (level 2)',
          desc: 'A first step with an installation or construction company, for 16 to 21-year-olds. You need no specific qualifications or experience to apply.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/solar-panel-installer',
          source: [{ label: 'National Careers Service: Solar panel installer', url: 'https://nationalcareers.service.gov.uk/job-profiles/solar-panel-installer' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Installation and Maintenance Electrician apprenticeship (level 3)',
          desc: 'An advanced apprenticeship. Once qualified as an electrician, you could take a short course in fitting and looking after small solar panel systems.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/solar-panel-installer',
          source: [{ label: 'National Careers Service: Solar panel installer', url: 'https://nationalcareers.service.gov.uk/job-profiles/solar-panel-installer' }] }
      ]
    },
    evtech: {
      kind: 'trade', term: 'vehicle technician', work: 'vehicle technician work',
      entries: [
        // England
        { areas: ['gm', 'eng'], step: 1, title: 'Motor mechanic job profile',
          desc: 'What the job involves, the pay, the hours and the ways in, on the official careers website for England. Its other job titles include hybrid and electric vehicle technician.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/motor-mechanic',
          source: [{ label: 'National Careers Service: Motor mechanic', url: 'https://nationalcareers.service.gov.uk/job-profiles/motor-mechanic' }] },
        { areas: ['gm', 'eng'], step: 3, title: 'GCSEs that help',
          desc: 'English and maths. You’ll usually need 5 GCSEs at grades 9 to 4, including English and maths, for an advanced apprenticeship, or 4 or 5 for a T Level.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/motor-mechanic',
          source: [{ label: 'National Careers Service: Motor mechanic', url: 'https://nationalcareers.service.gov.uk/job-profiles/motor-mechanic' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Motor Vehicle Service and Maintenance Technician (light vehicle) apprenticeship (level 3)',
          desc: 'Usually takes 2 to 3 years. You train on the job and spend time at a college or training provider.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/motor-mechanic',
          source: [{ label: 'National Careers Service: Motor mechanic', url: 'https://nationalcareers.service.gov.uk/job-profiles/motor-mechanic' }] }
      ]
    },
    wind: {
      kind: 'trade', term: 'wind', work: 'wind turbine work',
      entries: [
        // England
        { areas: ['gm', 'eng'], step: 1, title: 'Wind turbine technician job profile',
          desc: 'What the job involves, the pay, the hours and the ways in, on the official careers website for England. It says companies are predicted to need more wind turbine technicians in the future.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/wind-turbine-technician',
          source: [{ label: 'National Careers Service: Wind turbine technician', url: 'https://nationalcareers.service.gov.uk/job-profiles/wind-turbine-technician' }] },
        { areas: ['gm', 'eng'], step: 3, title: 'GCSEs that help',
          desc: 'English and maths. You’ll usually need 5 GCSEs at grades 9 to 4, including English and maths, for an advanced apprenticeship, or 4 or 5 for a T Level.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/wind-turbine-technician',
          source: [{ label: 'National Careers Service: Wind turbine technician', url: 'https://nationalcareers.service.gov.uk/job-profiles/wind-turbine-technician' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Maintenance Operations Engineering Technician apprenticeship (level 3)',
          desc: 'An advanced apprenticeship named on the official profile for this job. It can take between 3 and 4 years to complete.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/wind-turbine-technician',
          source: [{ label: 'National Careers Service: Wind turbine technician', url: 'https://nationalcareers.service.gov.uk/job-profiles/wind-turbine-technician' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Engineering Maintenance Technician apprenticeship (level 3)',
          desc: 'Another advanced apprenticeship named on the profile, also taking between 3 and 4 years.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/wind-turbine-technician',
          source: [{ label: 'National Careers Service: Wind turbine technician', url: 'https://nationalcareers.service.gov.uk/job-profiles/wind-turbine-technician' }] }
      ]
    },
    grid: {
      kind: 'trade', term: 'power', work: 'electricity network work',
      entries: [
        // England
        { areas: ['gm', 'eng'], step: 1, title: 'Electricity distribution worker job profile',
          desc: 'What the job involves, the pay, the hours and the ways in, on the official careers website for England. It covers the power lines and cables that connect homes and businesses to the national grid.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/electricity-distribution-worker',
          source: [{ label: 'National Careers Service: Electricity distribution worker', url: 'https://nationalcareers.service.gov.uk/job-profiles/electricity-distribution-worker' }] },
        { areas: ['gm', 'eng'], step: 3, title: 'GCSEs that help',
          desc: 'For a higher apprenticeship you’ll usually need 4 or 5 GCSEs at grades 9 to 4, and A levels.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/electricity-distribution-worker',
          source: [{ label: 'National Careers Service: Electricity distribution worker', url: 'https://nationalcareers.service.gov.uk/job-profiles/electricity-distribution-worker' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Power Industry Overhead Linesperson apprenticeship (level 3)',
          desc: 'An advanced apprenticeship that can take up to 3 years, mixing on-the-job training with study away from work.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/electricity-distribution-worker',
          source: [{ label: 'National Careers Service: Electricity distribution worker', url: 'https://nationalcareers.service.gov.uk/job-profiles/electricity-distribution-worker' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Power Industry Distribution Cable Jointer apprenticeship (level 3)',
          desc: 'Another advanced apprenticeship in the power industry. It can take up to 3 years and mixes on-the-job training with study away from work.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/electricity-distribution-worker',
          source: [{ label: 'National Careers Service: Electricity distribution worker', url: 'https://nationalcareers.service.gov.uk/job-profiles/electricity-distribution-worker' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Electrical Power Networks Engineer apprenticeship (level 4)',
          desc: 'A higher apprenticeship. You’ll usually need 4 or 5 GCSEs at grades 9 to 4, and A levels.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/electricity-distribution-worker',
          source: [{ label: 'National Careers Service: Electricity distribution worker', url: 'https://nationalcareers.service.gov.uk/job-profiles/electricity-distribution-worker' }] }
      ]
    },
    assessor: {
      kind: 'trade', term: 'energy', work: 'energy assessment work',
      entries: [
        // England
        { areas: ['gm', 'eng'], step: 1, title: 'Domestic energy assessor job profile',
          desc: 'What the job involves, the pay, the hours and the ways in, on the official careers website for England. It says a visit to a home generally lasts from 30 minutes to 1 hour.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/domestic-energy-assessor',
          source: [{ label: 'National Careers Service: Domestic energy assessor', url: 'https://nationalcareers.service.gov.uk/job-profiles/domestic-energy-assessor' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Level 3 Certificate in Domestic Energy Assessment',
          desc: 'The way in is a specialist course run by private training organisations. After the certificate, you join an approved accreditation scheme.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/domestic-energy-assessor',
          source: [{ label: 'National Careers Service: Domestic energy assessor', url: 'https://nationalcareers.service.gov.uk/job-profiles/domestic-energy-assessor' }] }
      ]
    },
    renew: {
      kind: 'degree', term: 'energy', work: 'renewable energy work',
      entries: [
        // England
        { areas: ['gm', 'eng'], step: 1, title: 'Renewable energy engineer job profile',
          desc: 'What the job involves, the pay, the hours and the ways in, on the official careers website for England. It covers finding ways to make power from wind, solar, hydrogen and biomass.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/energy-engineer',
          source: [{ label: 'National Careers Service: Renewable energy engineer', url: 'https://nationalcareers.service.gov.uk/job-profiles/energy-engineer' }] },
        { areas: ['gm', 'eng'], step: 3, title: 'A levels that help',
          desc: 'Maths and a science. For a degree you’ll usually need 2 or 3 A levels, including maths and a science.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/energy-engineer',
          source: [{ label: 'National Careers Service: Renewable energy engineer', url: 'https://nationalcareers.service.gov.uk/job-profiles/energy-engineer' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'A degree in energy, engineering or science',
          desc: 'You get into this job with a degree in an engineering or science subject, such as renewable or sustainable energy, or environmental engineering.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/energy-engineer',
          source: [{ label: 'National Careers Service: Renewable energy engineer', url: 'https://nationalcareers.service.gov.uk/job-profiles/energy-engineer' }] }
      ]
    },
    electronics: {
      kind: 'degree', term: 'electronics', work: 'electronics work',
      entries: [
        // England
        { areas: ['gm', 'eng'], step: 1, title: 'Electronics engineer job profile',
          desc: 'What the job involves, the pay, the hours and the ways in, on the official careers website for England.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/electronics-engineer',
          source: [{ label: 'National Careers Service: Electronics engineer', url: 'https://nationalcareers.service.gov.uk/job-profiles/electronics-engineer' }] },
        { areas: ['gm', 'eng'], step: 3, title: 'A levels that help',
          desc: 'For a degree you’ll usually need 2 to 3 A levels. A degree apprenticeship asks for 4 or 5 GCSEs at grades 9 to 4, and A levels.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/electronics-engineer',
          source: [{ label: 'National Careers Service: Electronics engineer', url: 'https://nationalcareers.service.gov.uk/job-profiles/electronics-engineer' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Embedded Electronic Systems Design and Development Engineer apprenticeship (level 6)',
          desc: 'A degree apprenticeship that takes between 3 and 5 years. You train on the job and spend time with a college or training provider.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/electronics-engineer',
          source: [{ label: 'National Careers Service: Electronics engineer', url: 'https://nationalcareers.service.gov.uk/job-profiles/electronics-engineer' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Electrical or Electronic Technical Support Engineer apprenticeship (level 6)',
          desc: 'Another degree apprenticeship in electronic engineering, also taking between 3 and 5 years.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/electronics-engineer',
          source: [{ label: 'National Careers Service: Electronics engineer', url: 'https://nationalcareers.service.gov.uk/job-profiles/electronics-engineer' }] }
      ]
    },
    data: {
      kind: 'degree', term: 'data', work: 'data science work',
      entries: [
        // England
        { areas: ['gm', 'eng'], step: 1, title: 'Data scientist job profile',
          desc: 'What the job involves, the pay, the hours and the ways in, on the official careers website for England. It shows how the job can be green, such as using data to help businesses waste less, or in climate modelling.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/data-scientist',
          source: [{ label: 'National Careers Service: Data scientist', url: 'https://nationalcareers.service.gov.uk/job-profiles/data-scientist' }] },
        { areas: ['gm', 'eng'], step: 3, title: 'A levels that help',
          desc: 'For a relevant degree you’ll usually need 2 to 3 A levels. The job needs knowledge of maths and statistics.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/data-scientist',
          source: [{ label: 'National Careers Service: Data scientist', url: 'https://nationalcareers.service.gov.uk/job-profiles/data-scientist' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Data Engineer apprenticeship (level 5)',
          desc: 'A higher apprenticeship that can take between 2 and 3 years. You’ll usually need 4 or 5 GCSEs at grades 9 to 4, and A levels.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/data-scientist',
          source: [{ label: 'National Careers Service: Data scientist', url: 'https://nationalcareers.service.gov.uk/job-profiles/data-scientist' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Data Scientist apprenticeship (level 6)',
          desc: 'A degree apprenticeship that can take between 2 and 3 years. Finishing one lets you apply for the Civil Service Fast Stream to work in data.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/data-scientist',
          source: [{ label: 'National Careers Service: Data scientist', url: 'https://nationalcareers.service.gov.uk/job-profiles/data-scientist' }] }
      ]
    },
    sustain: {
      kind: 'degree', term: 'sustainability', work: 'sustainability work',
      entries: [
        // England
        { areas: ['gm', 'eng'], step: 1, title: 'Corporate responsibility and sustainability practitioner job profile',
          desc: 'What the job involves, the pay, the hours and the ways in, on the official careers website for England. Its other job titles include sustainability officer.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/corporate-responsibility-and-sustainability-practitioner',
          source: [{ label: 'National Careers Service: Corporate responsibility and sustainability practitioner', url: 'https://nationalcareers.service.gov.uk/job-profiles/corporate-responsibility-and-sustainability-practitioner' }] },
        { areas: ['gm', 'eng'], step: 3, title: 'A levels that help',
          desc: 'For a degree you’ll usually need 2 to 3 A levels. A higher or degree apprenticeship asks for 4 or 5 GCSEs at grades 9 to 4, and A levels.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/corporate-responsibility-and-sustainability-practitioner',
          source: [{ label: 'National Careers Service: Corporate responsibility and sustainability practitioner', url: 'https://nationalcareers.service.gov.uk/job-profiles/corporate-responsibility-and-sustainability-practitioner' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Corporate Responsibility and Sustainability Practitioner apprenticeship (level 4)',
          desc: 'A higher apprenticeship that can take between 2 and 3 years to complete.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/corporate-responsibility-and-sustainability-practitioner',
          source: [{ label: 'National Careers Service: Corporate responsibility and sustainability practitioner', url: 'https://nationalcareers.service.gov.uk/job-profiles/corporate-responsibility-and-sustainability-practitioner' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Sustainability Business Specialist apprenticeship (level 7)',
          desc: 'A degree apprenticeship at level 7, which can also take between 2 and 3 years.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/corporate-responsibility-and-sustainability-practitioner',
          source: [{ label: 'National Careers Service: Corporate responsibility and sustainability practitioner', url: 'https://nationalcareers.service.gov.uk/job-profiles/corporate-responsibility-and-sustainability-practitioner' }] }
      ]
    },
    plumber: {
      kind: 'trade', term: 'plumbing', work: 'plumbing work',
      entries: [
        // England
        { areas: ['gm', 'eng'], step: 1, title: 'Plumber job profile',
          desc: 'What the job involves, the pay, the hours and the ways in, on the official careers website for England. It shows how the job can be green, such as fitting heat pumps or solar powered hot water.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/plumber',
          source: [{ label: 'National Careers Service: Plumber', url: 'https://nationalcareers.service.gov.uk/job-profiles/plumber' }] },
        { areas: ['gm', 'eng'], step: 3, title: 'GCSEs that help',
          desc: 'English and maths. No set qualifications for a foundation apprenticeship. For an advanced apprenticeship you’ll usually need 5 GCSEs at grades 9 to 4, including English and maths.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/plumber',
          source: [{ label: 'National Careers Service: Plumber', url: 'https://nationalcareers.service.gov.uk/job-profiles/plumber' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Plumbing and Domestic Heating Technician apprenticeship (level 3)',
          desc: 'An advanced apprenticeship to learn the skills you need to become a plumber.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/plumber',
          source: [{ label: 'National Careers Service: Plumber', url: 'https://nationalcareers.service.gov.uk/job-profiles/plumber' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Low Carbon Heating Technician apprenticeship (level 3)',
          desc: 'An advanced apprenticeship you could do if you want to become a heat pump engineer.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/plumber',
          source: [{ label: 'National Careers Service: Plumber', url: 'https://nationalcareers.service.gov.uk/job-profiles/plumber' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Building Services Engineering foundation apprenticeship (level 2)',
          desc: 'Start in an assistant role if you’re 16 to 21. You need no specific qualifications or experience to apply.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/plumber',
          source: [{ label: 'National Careers Service: Plumber', url: 'https://nationalcareers.service.gov.uk/job-profiles/plumber' }] }
      ]
    },
    refrig: {
      kind: 'trade', term: 'refrigeration', work: 'refrigeration work',
      entries: [
        // England
        { areas: ['gm', 'eng'], step: 1, title: 'Refrigeration and air-conditioning installer job profile',
          desc: 'What the job involves, the pay, the hours and the ways in, on the official careers website for England. Tasks include updating buildings so they meet new environmental standards.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/refrigeration-and-air-conditioning-installer',
          source: [{ label: 'National Careers Service: Refrigeration and air-conditioning installer', url: 'https://nationalcareers.service.gov.uk/job-profiles/refrigeration-and-air-conditioning-installer' }] },
        { areas: ['gm', 'eng'], step: 3, title: 'GCSEs that help',
          desc: 'English, maths and science. For a higher national certificate or diploma, the profile lists 4 or 5 GCSEs at grades 9 to 4 in these. An advanced apprenticeship usually needs 5, including English and maths.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/refrigeration-and-air-conditioning-installer',
          source: [{ label: 'National Careers Service: Refrigeration and air-conditioning installer', url: 'https://nationalcareers.service.gov.uk/job-profiles/refrigeration-and-air-conditioning-installer' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Refrigeration, Air Conditioning and Heat Pump Engineering apprenticeship (level 3)',
          desc: 'An advanced apprenticeship named on the official profile for this job. You’ll usually need 5 GCSEs at grades 9 to 4, including English and maths.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/refrigeration-and-air-conditioning-installer',
          source: [{ label: 'National Careers Service: Refrigeration and air-conditioning installer', url: 'https://nationalcareers.service.gov.uk/job-profiles/refrigeration-and-air-conditioning-installer' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Building Services Engineering Installer apprenticeship (level 2)',
          desc: 'An intermediate apprenticeship. You’ll usually need some GCSEs, usually including English and maths.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/refrigeration-and-air-conditioning-installer',
          source: [{ label: 'National Careers Service: Refrigeration and air-conditioning installer', url: 'https://nationalcareers.service.gov.uk/job-profiles/refrigeration-and-air-conditioning-installer' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Building Services Engineering foundation apprenticeship (level 2)',
          desc: 'A first step for 16 to 21-year-olds. You need no specific qualifications or experience to apply.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/refrigeration-and-air-conditioning-installer',
          source: [{ label: 'National Careers Service: Refrigeration and air-conditioning installer', url: 'https://nationalcareers.service.gov.uk/job-profiles/refrigeration-and-air-conditioning-installer' }] }
      ]
    },
    buildserv: {
      kind: 'degree', term: 'building services', work: 'building services work',
      entries: [
        // England
        { areas: ['gm', 'eng'], step: 1, title: 'Building services engineer job profile',
          desc: 'What the job involves, the pay, the hours and the ways in, on the official careers website for England. It shows how the job can be green, such as making buildings more energy efficient.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/building-services-engineer',
          source: [{ label: 'National Careers Service: Building services engineer', url: 'https://nationalcareers.service.gov.uk/job-profiles/building-services-engineer' }] },
        { areas: ['gm', 'eng'], step: 3, title: 'A levels that help',
          desc: 'Maths. For a degree you’ll usually need 2 or 3 A levels, including maths. A higher or degree apprenticeship asks for 4 or 5 GCSEs at grades 9 to 4, and A levels.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/building-services-engineer',
          source: [{ label: 'National Careers Service: Building services engineer', url: 'https://nationalcareers.service.gov.uk/job-profiles/building-services-engineer' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Building Services Engineering Technician apprenticeship (level 3)',
          desc: 'An advanced apprenticeship. You’ll usually need 5 GCSEs at grades 9 to 4, including English and maths.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/building-services-engineer',
          source: [{ label: 'National Careers Service: Building services engineer', url: 'https://nationalcareers.service.gov.uk/job-profiles/building-services-engineer' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Building Energy Management Systems Controls Engineer apprenticeship (level 4)',
          desc: 'A higher apprenticeship. You’ll usually need 4 or 5 GCSEs at grades 9 to 4, and A levels.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/building-services-engineer',
          source: [{ label: 'National Careers Service: Building services engineer', url: 'https://nationalcareers.service.gov.uk/job-profiles/building-services-engineer' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Building Services Design Engineer apprenticeship (level 6)',
          desc: 'A degree apprenticeship, named on the official profile as a way into this job.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/building-services-engineer',
          source: [{ label: 'National Careers Service: Building services engineer', url: 'https://nationalcareers.service.gov.uk/job-profiles/building-services-engineer' }] }
      ]
    },
    smartmeter: {
      kind: 'trade', term: 'energy', work: 'smart meter work',
      entries: [
        // England
        { areas: ['gm', 'eng'], step: 1, title: 'Smart meter installer job profile',
          desc: 'What the job involves, the pay, the hours and the ways in, on the official careers website for England. It says smart meters help people to monitor and reduce the energy they use.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/smart-meter-installer',
          source: [{ label: 'National Careers Service: Smart meter installer', url: 'https://nationalcareers.service.gov.uk/job-profiles/smart-meter-installer' }] },
        { areas: ['gm', 'eng'], step: 3, title: 'GCSEs that help',
          desc: 'English and maths. An intermediate apprenticeship usually needs some GCSEs, usually including English and maths. Some employers ask for GCSEs including maths and English.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/smart-meter-installer',
          source: [{ label: 'National Careers Service: Smart meter installer', url: 'https://nationalcareers.service.gov.uk/job-profiles/smart-meter-installer' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Dual Fuel Smart Meter Installer apprenticeship (level 2)',
          desc: 'An intermediate apprenticeship to start your installation career. It takes a minimum of one year and 2 months to complete.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/smart-meter-installer',
          source: [{ label: 'National Careers Service: Smart meter installer', url: 'https://nationalcareers.service.gov.uk/job-profiles/smart-meter-installer' }] }
      ]
    },
    smarthome: {
      kind: 'trade', term: 'smart home', work: 'smart home work',
      entries: [
        // England
        { areas: ['gm', 'eng'], step: 1, title: 'Smart home installer job profile',
          desc: 'What the job involves, the pay, the hours and the ways in, on the official careers website for England. It covers designing and fitting systems that control lighting, heating and security in homes.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/smart-home-installer',
          source: [{ label: 'National Careers Service: Smart home installer', url: 'https://nationalcareers.service.gov.uk/job-profiles/smart-home-installer' }] },
        { areas: ['gm', 'eng'], step: 3, title: 'GCSEs that help',
          desc: 'English and maths. To get onto an apprenticeship, it’s useful to have 2 or more GCSEs at grades 9 to 4, including English and maths.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/smart-home-installer',
          source: [{ label: 'National Careers Service: Smart home installer', url: 'https://nationalcareers.service.gov.uk/job-profiles/smart-home-installer' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Smart Home Technician apprenticeship (level 3)',
          desc: 'An advanced apprenticeship named on the official profile for this job.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/smart-home-installer',
          source: [{ label: 'National Careers Service: Smart home installer', url: 'https://nationalcareers.service.gov.uk/job-profiles/smart-home-installer' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Electrical, Electronic Product Service and Installation Engineer apprenticeship (level 3)',
          desc: 'Another advanced apprenticeship. After an apprenticeship, you could take on-the-job training to become certified.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/smart-home-installer',
          source: [{ label: 'National Careers Service: Smart home installer', url: 'https://nationalcareers.service.gov.uk/job-profiles/smart-home-installer' }] }
      ]
    },
    insulation: {
      kind: 'trade', term: 'installer', work: 'insulation work',
      entries: [
        // England
        { areas: ['gm', 'eng'], step: 1, title: 'Cavity insulation installer job profile',
          desc: 'What the job involves, the pay, the hours and the ways in, on the official careers website for England. You would fit insulation in new buildings and upgrade it in older ones.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/cavity-insulation-installer',
          source: [{ label: 'National Careers Service: Cavity insulation installer', url: 'https://nationalcareers.service.gov.uk/job-profiles/cavity-insulation-installer' }] },
        { areas: ['gm', 'eng'], step: 3, title: 'GCSEs that help',
          desc: 'English, maths, or design and technology. Employers usually look for GCSEs at grades 9 to 4 in subjects like these. An intermediate apprenticeship usually needs some GCSEs, including English and maths.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/cavity-insulation-installer',
          source: [{ label: 'National Careers Service: Cavity insulation installer', url: 'https://nationalcareers.service.gov.uk/job-profiles/cavity-insulation-installer' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Insulation Installation Operative apprenticeship (level 2)',
          desc: 'An intermediate apprenticeship with an insulation or construction company. You’ll usually need some GCSEs, usually including English and maths.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/cavity-insulation-installer',
          source: [{ label: 'National Careers Service: Cavity insulation installer', url: 'https://nationalcareers.service.gov.uk/job-profiles/cavity-insulation-installer' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Industrial Thermal Insulation Technician apprenticeship (level 3)',
          desc: 'An advanced apprenticeship. You’ll usually need 5 GCSEs at grades 9 to 4, including English and maths.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/cavity-insulation-installer',
          source: [{ label: 'National Careers Service: Cavity insulation installer', url: 'https://nationalcareers.service.gov.uk/job-profiles/cavity-insulation-installer' }] }
      ]
    },
    eltech: {
      kind: 'trade', term: 'electrical engineering', work: 'electrical engineering work',
      entries: [
        // England
        { areas: ['gm', 'eng'], step: 1, title: 'Electrical engineering technician job profile',
          desc: 'What the job involves, the pay, the hours and the ways in, on the official careers website for England. It shows how the job can be green, such as fitting and looking after wind turbines and heat pumps.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/electrical-engineering-technician',
          source: [{ label: 'National Careers Service: Electrical engineering technician', url: 'https://nationalcareers.service.gov.uk/job-profiles/electrical-engineering-technician' }] },
        { areas: ['gm', 'eng'], step: 3, title: 'GCSEs that help',
          desc: 'English and maths. You’ll usually need 5 GCSEs at grades 9 to 4, including English and maths, for an advanced apprenticeship, or 4 or 5 for a T Level.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/electrical-engineering-technician',
          source: [{ label: 'National Careers Service: Electrical engineering technician', url: 'https://nationalcareers.service.gov.uk/job-profiles/electrical-engineering-technician' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Engineering Technician apprenticeship (level 3)',
          desc: 'An advanced apprenticeship named on the official profile. You’ll usually need 5 GCSEs at grades 9 to 4, including English and maths.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/electrical-engineering-technician',
          source: [{ label: 'National Careers Service: Electrical engineering technician', url: 'https://nationalcareers.service.gov.uk/job-profiles/electrical-engineering-technician' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Power Industry Substation Fitter apprenticeship (level 3)',
          desc: 'Another advanced apprenticeship named on the profile, in the power industry.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/electrical-engineering-technician',
          source: [{ label: 'National Careers Service: Electrical engineering technician', url: 'https://nationalcareers.service.gov.uk/job-profiles/electrical-engineering-technician' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Engineering and Manufacturing foundation apprenticeship (level 2)',
          desc: 'A first step into engineering. You need no specific qualifications or experience to apply.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/electrical-engineering-technician',
          source: [{ label: 'National Careers Service: Electrical engineering technician', url: 'https://nationalcareers.service.gov.uk/job-profiles/electrical-engineering-technician' }] }
      ]
    },
    maint: {
      kind: 'trade', term: 'maintenance technician', work: 'maintenance work',
      entries: [
        // England
        { areas: ['gm', 'eng'], step: 1, title: 'Engineering maintenance technician job profile',
          desc: 'What the job involves, the pay, the hours and the ways in, on the official careers website for England.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/engineering-maintenance-technician',
          source: [{ label: 'National Careers Service: Engineering maintenance technician', url: 'https://nationalcareers.service.gov.uk/job-profiles/engineering-maintenance-technician' }] },
        { areas: ['gm', 'eng'], step: 3, title: 'GCSEs that help',
          desc: 'English, maths and science. Its foundation degree or higher national diploma route lists 4 or 5 GCSEs at grades 9 to 4 in these. An advanced apprenticeship usually needs 5, including English and maths.',
          area: 'England', type: 'resource', url: 'https://nationalcareers.service.gov.uk/job-profiles/engineering-maintenance-technician',
          source: [{ label: 'National Careers Service: Engineering maintenance technician', url: 'https://nationalcareers.service.gov.uk/job-profiles/engineering-maintenance-technician' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Engineering Maintenance Technician apprenticeship (level 3)',
          desc: 'An advanced apprenticeship you could apply for with a company. You’ll usually need 5 GCSEs at grades 9 to 4, including English and maths.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/engineering-maintenance-technician',
          source: [{ label: 'National Careers Service: Engineering maintenance technician', url: 'https://nationalcareers.service.gov.uk/job-profiles/engineering-maintenance-technician' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Mechatronics Maintenance Technician apprenticeship (level 3)',
          desc: 'Another advanced apprenticeship named on the official profile for this job.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/engineering-maintenance-technician',
          source: [{ label: 'National Careers Service: Engineering maintenance technician', url: 'https://nationalcareers.service.gov.uk/job-profiles/engineering-maintenance-technician' }] },
        { areas: ['gm', 'eng'], step: 4, title: 'Engineering and Manufacturing foundation apprenticeship (level 2)',
          desc: 'A first step for 16 to 21-year-olds. You need no specific qualifications or experience to apply.',
          area: 'England', type: 'apprenticeship', url: 'https://nationalcareers.service.gov.uk/job-profiles/engineering-maintenance-technician',
          source: [{ label: 'National Careers Service: Engineering maintenance technician', url: 'https://nationalcareers.service.gov.uk/job-profiles/engineering-maintenance-technician' }] }
      ]
    }
  };

  // ---------- What every job shares ----------
  var NEW_CHECKED = '2026-12-07';
  // Step 2 is the same for every job: careers advice through school, in each nation.
  var EXPLORE = [
    { areas: ['gm'], step: 2, title: 'Meet employers through your school',
      desc: 'Ask your school careers leader about employer talks through the Greater Manchester Careers Hub.',
      area: 'Greater Manchester', type: 'contact route', url: GM_HUB.url, source: [GM_HUB], checked: CHECKED, reviewBy: REVIEW },
    { areas: ['sco'], step: 2, title: 'Talk to your school careers adviser',
      desc: 'Every school in Scotland has a careers adviser from Skills Development Scotland. They can advise on course options, training and apprenticeships.',
      area: 'Scotland', type: 'contact route', url: MWW_ADVICE.url, source: [MWW_ADVICE], checked: CHECKED, reviewBy: REVIEW },
    { areas: ['wal'], step: 2, title: 'Talk to your school careers adviser',
      desc: 'Every maintained secondary school in Wales has a Careers Wales adviser. During Year 10 or 11 your careers adviser will contact you.',
      area: 'Wales', type: 'contact route', url: CW_SCHOOL.url, source: [CW_SCHOOL, CW_Y10], checked: CHECKED, reviewBy: REVIEW },
    { areas: ['ni'], step: 2, title: 'Careers guidance in your school',
      desc: 'The Careers Service offers pupils impartial careers guidance in their own school, usually in Year 12. Its advisers can help with apprenticeships and training.',
      area: 'Northern Ireland', type: 'contact route', url: NI_CAREERS.url, source: [NI_CAREERS], checked: CHECKED, reviewBy: REVIEW }
  ];
  // The last link in step 4, in each area: a search for apprenticeship vacancies.
  var FAA = 'https://www.findapprenticeship.service.gov.uk/apprenticeships?searchTerm=';
  function vacancies(term, work) {
    var gm = FAA + encodeURIComponent(term) + '&location=Manchester&distance=20', eng = FAA + encodeURIComponent(term);
    var none = ' There may be none for ' + work + ' on the day you look.';
    return [
      { areas: ['gm'], step: 4, title: 'Search apprenticeship vacancies',
        desc: 'Current vacancies for “' + term + '” within 20 miles of Manchester, on the government’s Find an apprenticeship service. There may be none listed on the day you look.',
        area: 'Manchester and 20 miles around', type: 'resource', url: gm, source: [{ label: 'GOV.UK: Find an apprenticeship', url: gm }] },
      { areas: ['eng'], step: 4, title: 'Search apprenticeship vacancies',
        desc: 'Current vacancies for “' + term + '” across England, on the government’s Find an apprenticeship service. Add your town or postcode to see ones near you. There may be none listed on the day you look.',
        area: 'England', type: 'resource', url: eng, source: [{ label: 'GOV.UK: Find an apprenticeship', url: eng }] },
      { areas: ['sco'], step: 4, title: 'Search apprenticeship vacancies',
        desc: 'Find and apply for apprenticeship jobs in Scotland on Apprenticeships.scot.' + none,
        area: 'Scotland', type: 'resource', url: SCOT_FIND.url, source: [SCOT_FIND] },
      { areas: ['wal'], step: 4, title: 'Search apprenticeship vacancies',
        desc: 'Search and apply for apprenticeships in Wales, from the Welsh Government’s Apprenticeship Vacancy Service.' + none,
        area: 'Wales', type: 'resource', url: CW_SEARCH.url, source: [CW_SEARCH] },
      { areas: ['ni'], step: 4, title: 'Search apprenticeship opportunities',
        desc: 'Search JobApplyNI for apprenticeship opportunities with employers across Northern Ireland, and apply like any other job.' + none,
        area: 'Northern Ireland', type: 'resource', url: NI_SEARCH.url, source: [NI_SEARCH] }
    ];
  }
  // The four steps, worded for the job.
  function steps(name, kind) {
    var a = /^[aeiou]/i.test(name) ? 'an ' : 'a ', degree = kind === 'degree';
    return [
      { name: 'Discover', does: 'Find out what the job involves and where the work is.', get: 'You know what ' + a + name.toLowerCase() + ' does.' },
      { name: 'Explore', does: 'Meet people who do the job, through your school.', get: 'You know what a day in the job is like.' },
      degree ? { name: 'Prepare', does: 'Choose subjects that help, then the courses you take after 16.', get: 'You know which subjects help and what to study after 16.' }
        : { name: 'Prepare', does: 'Choose subjects that help, and look at first courses.', get: 'You know which subjects help and what you could do at 16.' },
      degree ? { name: 'Get in', does: 'Apply for a degree, or an apprenticeship that includes a degree.', get: 'You start training for the job.' }
        : { name: 'Get in', does: 'Apply for an apprenticeship or a college course from 16.', get: 'You start training for the job.' }
    ];
  }
  // The note above each area's list. "Near you" becomes a link to the Near you screen.
  var COUNT = ['', 'one', 'two', 'three', 'four', 'five', 'six'];
  function notes(entries) {
    var out = { eng: 'This guide has local colleges for Greater Manchester so far. To find colleges and courses near you, see Near you.' };
    [['sco', 'Scotland', 'adviser'], ['wal', 'Wales', 'adviser'], ['ni', 'Northern Ireland', 'teacher']].forEach(function (n) {
      var hosts = {};
      entries.forEach(function (e) {
        if (e.areas.indexOf(n[0]) !== -1 && e.area !== n[1] && (e.type === 'course' || e.type === 'apprenticeship')) hosts[e.url.split('/')[2].replace(/^www\d?\./, '')] = 1;
      });
      var c = Object.keys(hosts).length;
      out[n[0]] = (c > 1 ? 'The ' + COUNT[c] + ' colleges here are examples. ' : c === 1 ? 'The college here is an example. ' : '') +
        'To find courses at colleges near you, ask your school careers ' + n[2] + ' or see Near you.';
    });
    return out;
  }
  function build(id, j) {
    var job = D.jobs.filter(function (x) { return x.id === id; })[0];
    var entries = j.entries.concat(EXPLORE, vacancies(j.term, j.work)).map(function (e) {
      if (!e.checked) e.checked = NEW_CHECKED;
      if (!e.reviewBy) e.reviewBy = REVIEW;
      return e;
    });
    return { steps: steps(job.name, j.kind), notes: notes(entries), entries: entries };
  }
  Object.keys(JOBS).forEach(function (id) { PATHWAYS[id] = build(id, JOBS[id]); });
  D.pathways = PATHWAYS;
})(window.SLES);
