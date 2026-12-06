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

  D.pathways = {
    heatpump: {
      steps: [
        { name: 'Discover', does: 'Find out what the job involves and where the work is.', get: 'You know what a heat pump engineer does.' },
        { name: 'Explore', does: 'Meet people who do the job, through your school.', get: 'You know what a day in the job is like.' },
        { name: 'Prepare', does: 'Choose subjects that help, and look at first courses.', get: 'You know which GCSEs help and what you could do at 16.' },
        { name: 'Get in', does: 'Apply for an apprenticeship or a college course from 16.', get: 'You start training for the job.' }
      ],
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
          area: 'England', type: 'resource', url: FAA_ENG, source: [{ label: 'GOV.UK: Find an apprenticeship', url: FAA_ENG }], checked: CHECKED, reviewBy: REVIEW }
      ]
    }
  };
})(window.SLES);
