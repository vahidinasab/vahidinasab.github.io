/* Pathways: four steps from school into a job, then real places and links for the area the pupil chooses.
   Only the heat pump engineer has one so far; another job gets one by adding an entry under its id.

   Each job: steps (four, in order) and entries.
   Each step: name, does (what you do in this step) and get (what you have at the end of it). The job page draws
   the four steps as a picture, the same for everyone, before the details for the pupil's area.
   Each entry: areas (the area ids from Near you in data/guide.js: gm, eng, sco, wal, ni), step (1 to 4), title,
   desc (one line), area (the borough or area, as shown), type ('course', 'apprenticeship', 'resource' or
   'contact route'), url (the organisation's own page), source (one or more { label, url }: where the entry's facts
   come from), checked and reviewBy (dates, YYYY-MM-DD). A pupil sees only the entries for the area they choose,
   so pupils outside Greater Manchester never see its colleges.

   Rules: open every link before adding it, and add only what the page itself says. Link only to an organisation's
   own course, careers or apprenticeship page. No company logos, no ranking, and no single brand may dominate.
   No personal contact details: contact goes through the school or the Greater Manchester Careers Hub.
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

  D.pathways = {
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
          desc: 'Maths, English, combined science, and design and technology. Grade 4 or above in English and maths helps with apprenticeships.',
          area: 'England', type: 'resource', url: NCS.url, source: [NCS], checked: CHECKED, reviewBy: REVIEW },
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
})(window.SLES);
