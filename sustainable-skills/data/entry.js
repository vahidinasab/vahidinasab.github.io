/* Entry requirements for each job, copied word for word from the "How to become" section of its official job profile
   on the official careers website for England (the profile each job already links to). Crown copyright, reused under
   the Open Government Licence v3.0.

   Each job: profile (the official profile's own title) and routes, in the order the profile shows them:
   k (the route), lead (the line before the list) and items (the list, as written). Routes with nothing listed are
   left out. When you re-check them, copy the profile's wording exactly and change D.entryChecked. */
(function (S) {
  'use strict';
  var D = S.data;

  D.entryChecked = 'November 2026';

  D.entry = {
    electrician: { profile: 'Electrician', routes: [
        { k: 'College', lead: 'Entry requirements for these courses vary.', items: ['4 or 5 GCSEs at grades 9 to 4 (A* to C), or equivalent, including English and maths for a T Level'] },
        { k: 'Apprenticeship', lead: 'You\'ll usually need:', items: ['5 GCSEs at grades 9 to 4 (A* to C), or equivalent, including English and maths, for an advanced apprenticeship'] }
      ] },
    solar: { profile: 'Solar panel installer', routes: [
        { k: 'College', lead: 'Entry requirements for these courses vary.', items: [] },
        { k: 'Apprenticeship', lead: 'You\'ll usually need:', items: ['no specific qualifications or experience to apply for a foundation apprenticeship', '5 GCSEs at grades 9 to 4 (A* to C), or equivalent, including English and maths, for an advanced apprenticeship'] }
      ] },
    heatpump: { profile: 'Heat pump engineer', routes: [
        { k: 'College', lead: 'Entry requirements for these courses vary.', items: ['4 or 5 GCSEs at grades 9 to 4 (A* to C), or equivalent, including English and maths for a T Level'] },
        { k: 'Apprenticeship', lead: 'You\'ll usually need:', items: ['no specific qualifications or experience to apply for a foundation apprenticeship', '5 GCSEs at grades 9 to 4 (A* to C), or equivalent, including English and maths, for an advanced apprenticeship'] }
      ] },
    evtech: { profile: 'Motor mechanic', routes: [
        { k: 'College', lead: 'Entry requirements for these courses vary.', items: ['4 or 5 GCSEs at grades 9 to 4 (A* to C), or equivalent, including English and maths for a T Level'] },
        { k: 'Apprenticeship', lead: 'You\'ll usually need:', items: ['5 GCSEs at grades 9 to 4 (A* to C), or equivalent, including English and maths, for an advanced apprenticeship'] }
      ] },
    wind: { profile: 'Wind turbine technician', routes: [
        { k: 'University', lead: 'You\'ll usually need:', items: ['1 or 2 A levels, or equivalent, for a foundation degree or higher national diploma', '2 to 3 A levels, or equivalent, for a degree'] },
        { k: 'College', lead: 'Entry requirements for these courses vary.', items: ['4 or 5 GCSEs at grades 9 to 4 (A* to C), or equivalent, including English and maths for a T Level'] },
        { k: 'Apprenticeship', lead: 'You\'ll usually need:', items: ['5 GCSEs at grades 9 to 4 (A* to C), or equivalent, including English and maths, for an advanced apprenticeship'] }
      ] },
    grid: { profile: 'Electricity distribution worker', routes: [
        { k: 'College', lead: 'Entry requirements for these courses vary.', items: [] },
        { k: 'Apprenticeship', lead: 'You\'ll usually need:', items: ['4 or 5 GCSEs at grades 9 to 4 (A* to C) and A levels, or equivalent, for a higher or degree apprenticeship'] }
      ] },
    assessor: { profile: 'Domestic energy assessor', routes: [] },
    renew: { profile: 'Renewable energy engineer', routes: [
        { k: 'University', lead: 'You\'ll usually need:', items: ['2 or 3 A levels, or equivalent, including maths and a science for a degree', 'a degree in a relevant subject for postgraduate study'] }
      ] },
    electronics: { profile: 'Electronics engineer', routes: [
        { k: 'University', lead: 'You\'ll usually need:', items: ['1 or 2 A levels, or equivalent, for a foundation degree or higher national diploma', '2 to 3 A levels, or equivalent, for a degree'] },
        { k: 'College', lead: 'Entry requirements for these courses vary.', items: [] },
        { k: 'Apprenticeship', lead: 'You\'ll usually need:', items: ['4 or 5 GCSEs at grades 9 to 4 (A* to C) and A levels, or equivalent, for a degree apprenticeship'] }
      ] },
    data: { profile: 'Data scientist', routes: [
        { k: 'University', lead: 'You\'ll usually need:', items: ['2 to 3 A levels, or equivalent, for a degree'] },
        { k: 'Apprenticeship', lead: 'You\'ll usually need:', items: ['4 or 5 GCSEs at grades 9 to 4 (A* to C) and A levels, or equivalent, for a higher or degree apprenticeship'] }
      ] },
    sustain: { profile: 'Corporate responsibility and sustainability practitioner', routes: [
        { k: 'University', lead: 'You\'ll usually need:', items: ['2 to 3 A levels, or equivalent, for a degree', 'a degree in any subject for a postgraduate course'] },
        { k: 'College', lead: 'Entry requirements for these courses vary.', items: [] },
        { k: 'Apprenticeship', lead: 'You\'ll usually need:', items: ['4 or 5 GCSEs at grades 9 to 4 (A* to C) and A levels, or equivalent, for a higher or degree apprenticeship'] }
      ] },
    plumber: { profile: 'Plumber', routes: [
        { k: 'College', lead: 'Entry requirements for these courses vary.', items: ['4 or 5 GCSEs at grades 9 to 4 (A* to C), or equivalent, including English and maths for a T Level'] },
        { k: 'Apprenticeship', lead: 'You\'ll usually need:', items: ['no specific qualifications or experience to apply for a foundation apprenticeship', '5 GCSEs at grades 9 to 4 (A* to C), or equivalent, including English and maths, for an advanced apprenticeship'] }
      ] },
    refrig: { profile: 'Refrigeration and air-conditioning installer', routes: [
        { k: 'University', lead: 'You\'ll usually need:', items: ['4 or 5 GCSEs at grades 9 to 4 (A* to C), or equivalent, including English, maths and science', '1 or 2 A levels, or equivalent, including a science'] },
        { k: 'College', lead: 'Entry requirements for these courses vary.', items: ['4 or 5 GCSEs at grades 9 to 4 (A* to C), or equivalent, including English and maths for a T Level'] },
        { k: 'Apprenticeship', lead: 'You\'ll usually need:', items: ['no specific qualifications or experience to apply for a foundation apprenticeship', 'some GCSEs, usually including English and maths, or equivalent, for an intermediate apprenticeship', '5 GCSEs at grades 9 to 4 (A* to C), or equivalent, including English and maths, for an advanced apprenticeship'] }
      ] },
    buildserv: { profile: 'Building services engineer', routes: [
        { k: 'University', lead: 'You\'ll usually need:', items: ['2 or 3 A levels, or equivalent, including maths'] },
        { k: 'College', lead: 'Entry requirements for these courses vary.', items: ['4 or 5 GCSEs at grades 9 to 4 (A* to C), or equivalent, including English and maths for a T Level'] },
        { k: 'Apprenticeship', lead: 'You\'ll usually need:', items: ['no specific qualifications or experience to apply for a foundation apprenticeship', '5 GCSEs at grades 9 to 4 (A* to C), or equivalent, including English and maths, for an advanced apprenticeship', '4 or 5 GCSEs at grades 9 to 4 (A* to C) and A levels, or equivalent, for a higher or degree apprenticeship'] }
      ] },
    smartmeter: { profile: 'Smart meter installer', routes: [
        { k: 'College', lead: 'Entry requirements for these courses vary.', items: ['4 or 5 GCSEs at grades 9 to 4 (A* to C), or equivalent, including English and maths for a T Level'] },
        { k: 'Apprenticeship', lead: 'You\'ll usually need:', items: ['some GCSEs, usually including English and maths, or equivalent, for an intermediate apprenticeship'] }
      ] },
    smarthome: { profile: 'Smart home installer', routes: [
        { k: 'College', lead: 'Entry requirements for these courses vary.', items: ['4 or 5 GCSEs at grades 9 to 4 (A* to C), or equivalent, including English and maths for a T Level'] },
        { k: 'Apprenticeship', lead: 'To get onto an apprenticeship, you\'ll find it useful to have:', items: ['2 or more GCSEs at grades 9 to 4 (A* to C), or equivalent, including English and maths'] }
      ] },
    insulation: { profile: 'Cavity insulation installer', routes: [
        { k: 'College', lead: 'Entry requirements for these courses vary.', items: [] },
        { k: 'Apprenticeship', lead: 'You\'ll usually need:', items: ['some GCSEs, usually including English and maths, or equivalent, for an intermediate apprenticeship', '5 GCSEs at grades 9 to 4 (A* to C), or equivalent, including English and maths, for an advanced apprenticeship'] }
      ] },
    eltech: { profile: 'Electrical engineering technician', routes: [
        { k: 'University', lead: 'You\'ll usually need:', items: ['1 or 2 A levels, or equivalent, for a foundation degree or higher national diploma'] },
        { k: 'College', lead: 'Entry requirements for these courses vary.', items: ['4 or 5 GCSEs at grades 9 to 4 (A* to C), or equivalent, including English and maths for a T Level'] },
        { k: 'Apprenticeship', lead: 'You\'ll usually need:', items: ['no specific qualifications or experience to apply for a foundation apprenticeship', '5 GCSEs at grades 9 to 4 (A* to C), or equivalent, including English and maths, for an advanced apprenticeship'] }
      ] },
    maint: { profile: 'Engineering maintenance technician', routes: [
        { k: 'University', lead: 'You\'ll usually need:', items: ['4 or 5 GCSEs at grades 9 to 4 (A* to C), or equivalent, including English, maths and science', '1 or 2 A levels, or equivalent, for a foundation degree or higher national diploma'] },
        { k: 'College', lead: 'Entry requirements for these courses vary.', items: ['4 or 5 GCSEs at grades 9 to 4 (A* to C), or equivalent, including English and maths for a T Level'] },
        { k: 'Apprenticeship', lead: 'You\'ll usually need:', items: ['no specific qualifications or experience to apply for a foundation apprenticeship', 'some GCSEs, usually including English and maths, or equivalent, for an intermediate apprenticeship', '5 GCSEs at grades 9 to 4 (A* to C), or equivalent, including English and maths, for an advanced apprenticeship'] }
      ] }
  };
})(window.SLES = window.SLES || { data: {} });
