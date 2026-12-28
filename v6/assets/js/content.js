'use strict';
/* v6 · the pixel edition · content.js: the long form of every entry, for its page.
   Owner: the page builder. Contract: v6/BUILD.md, "The entry page".

   V6.content[slug] = {
     lede      runs          the paragraph under the title (when absent, the entry's note
                             from data.js is shown instead)
     where     'text'        written after the entry's `when` in the line under the title
     paper     'text'        the title of a manuscript, shown above the description
     note      runs          a callout at the head of the description ("What this is.")
     photos    [photo]       the first is shown large, the others in a row under it;
                             no photos: the page shows the entry's icon on a plate instead
         photo = { src, srcset, w, h, alt, caption, avif?, thumb?: { src, w, h } }
               | { pair: [img, img], caption }   two images shown together, one caption
     sections  [section]     the description: { h?, when?, sub?, p: [block] }
         block = runs (a paragraph) | { ul: [runs] } | { cv: [{ t, when, sub }] }
     facts     [[label, runs]]   label and value pairs, as on the v5 pages
     tables    [group]       { h?, p?: [runs], items: [table], after?: [runs] }
         table = { caption, head?: ['...'], rows: [['row heading', 'cell', ...]], narrow? }
     links     [{ href, t, host }]   his projects' own sites (a new tab, rel noopener)
     refs      { p?: [runs], list: [runs] }   references, numbered
   }
   runs = 'text' | ['text', { b: 'bold text' }, { a: 'https://...', t: 'link text' }, ...]

   Every string is copied word for word from the v5 pages, with its source in a
   comment: v5/work/<project>/index.html, v5/hockey, v5/resume (#id is the résumé
   item), v5/about, v5/index.html (home). The v5 pages hold no en or em dashes, so
   nothing here was changed. Left out on purpose: his email and phone, anything
   about other editions or this site's own design (v5/work/this-site), and the
   v5 pages' own navigation. CONTENT.md lists what each page has and still needs. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  const IMG = 'assets/img/';
  const C = V6.content = {};

  /* ---------------------------------------------------------------- rink */

  C['groton-hockey'] = {
    // (no lede: the entry's note, from v5/about, "Now, fall 2026")
    where: 'Independent School League, NEPSAC. Massachusetts', // hockey, Team history, Groton School Boys’ Varsity
    photos: [
      { // hockey, header portrait (v5/assets/img/leonardo-square-320); no caption on the page
        src: IMG + 'leonardo-square-320.webp', avif: IMG + 'leonardo-square-320.avif', w: 320, h: 320,
        alt: 'Leonardo Carvalho, a studio portrait in a dark suit and tie' }
    ],
    sections: [
      { h: 'How I play', p: [ // hockey, "How I play"
        'I am a butterfly goaltender who relies on positioning, reflexes and skating rather than size, and on reading the play early. In 2025-26 I was the second goaltender at Groton; this season I am the starter. College hockey is the goal, and Division I is the long-term goal.',
        'I train with goaltending coach Patrick Spano in Florida in the summer and take his guidance remotely during the school year, and I help coach the younger goalies at his clinics. This year’s work is reflexes, agility and balance.'
      ] }
    ],
    facts: [ // hockey, "Measurables" (height, weight, birth and film left out: see CONTENT.md)
      ['Style', 'Butterfly'],
      ['Catches', 'Left'],
      ['Number', '#1 in 2026-27, #30 in 2025-26'],
      ['Registered', 'NCAA Eligibility Center, USA Hockey']
    ],
    tables: [
      { h: 'Stats', // hockey, "Stats"
        items: [{
          caption: '2025-26, Groton Boys’ Varsity Hockey, second goaltender, wearing #30. A two-game sample. Team record 14-12-1.',
          head: ['Season', 'GP', 'W', 'L', 'GA', 'SO', 'GAA'],
          rows: [['2025-26', '2', '2', '0', '1', '1', '0.50']],
          narrow: true
        }],
        after: ['2026-27: starting goaltender, wearing #1. Season statistics will be posted once there is a meaningful sample.'] }
    ],
    links: [ // hockey and home, "Write to me" (the email is left out)
      { href: 'https://www.eliteprospects.com/player/836323/leonardo-carvalho', t: 'Elite Prospects', host: 'eliteprospects.com' },
      { href: 'https://recruit-match.ncsasports.org/clientrms/athlete_profiles/13086136', t: 'NCSA recruiting profile', host: 'ncsasports.org' }
    ]
  };

  C['crew-and-soccer'] = {
    where: 'Groton, Massachusetts', // resume #groton
    sections: [ // hockey, "Crew and soccer"
      { h: 'Groton Varsity Crew', when: 'Spring 2026', sub: 'Sweep rowing. Starboard, seats two and three', p: [
        'A first spring on the Nashua River. I began in the fifth boat, joined the third boat the evening before the NEIRA Regatta on Lake Quinsigamond, and the crew reached the grand final.'
      ] },
      { h: 'Groton JV Soccer', when: 'Fall 2026', sub: 'Attacking midfielder. Thirds in 2025', p: [
        'A different sport each season. The lateral movement and read-and-react habits from the pitch carry back into the crease.'
      ] }
    ]
  };

  C['prep-hockey'] = {
    sections: [
      { p: [
        'NEFPHL 16U Fall Prep, 2025. National Collegiate Development Camp, 2025. Jon Elkin Goaltending Camp, 2026. Chowder Cup Jr. A with the Boston Jr. Rangers, 2026. Northern Cyclones Maroon 18U Prep, fall 2026.', // hockey, "Prep, showcases and camps"
        'Summers with goaltending coach Patrick Spano in Florida, remote guidance in season.' // resume #prep
      ] }
    ]
  };

  C['team-history'] = {
    lede: 'Started skating in Ontario and playing goal in 2016, with travel hockey across Canada and the United States before Groton. Registered with Hockey Canada before moving to Florida in 2019.', // hockey, "Team history"
    where: 'Ontario. Florida. New Jersey', // resume #teams
    sections: [
      { p: [{ cv: [ // hockey, "Team history" (the teams before Groton)
        { t: 'Palm Beach Breakers U16 AA', when: '2024', sub: 'Florida' },
        { t: 'NJ Rockets AAA', when: '2022 to 2023', sub: 'New Jersey' },
        { t: 'Florida Alliance AAA', when: '2019 to 2021', sub: 'South Florida' },
        { t: 'Brampton 45s AAA', when: '2017 to 2018', sub: 'Ontario' },
        { t: 'Heartland Dragons', when: '2016', sub: 'Mississauga, Ontario. First season in the crease' }
      ] }] }
    ]
  };

  /* --------------------------------------------------------------- music */

  C['chamber-orchestra'] = {
    lede: 'Principal violist, 2026-27. Assistant principal, 2025-26', // resume #orchestra
    where: 'Groton, Massachusetts', // resume #groton
    sections: [
      { p: [ // resume #orchestra
        'Studies with Dorcas McCall at Groton and Alberto Zilberstein in Florida. Performed the first movement of Walton’s Viola Concerto at a student recital in spring 2026; repertoire also includes Bartók, the Bach (Casadesus) concerto in C minor and Bach’s first cello suite. Violin since age six, viola since thirteen; I still play both, and I take voice lessons and play open mics at Groton.'
      ] }
    ]
  };

  C['amora-quartet'] = {
    lede: 'Viola. Formed through Select Chamber Music', // resume #amora
    sections: [
      { p: [ // resume #amora
        'Four classmates who kept playing together beyond the term the group was formed in. Performed the first movement of Dvořák’s “American” Quartet at an assisted living community, Revisit Day Chapel and the spring concerts. Now arranging Vivaldi’s The Four Seasons, one season per player; I am arranging Summer. Plans include Mendelssohn. I also arranged The Phantom of the Opera for string quartet.'
      ] }
    ]
  };

  C['vivaldi-summer'] = {
    // (no lede: the entry's note, from home, "Experiments")
    sections: [
      { p: ['Now arranging Vivaldi’s The Four Seasons, one season per player; I am arranging Summer.'] } // resume #amora
    ]
  };

  C['phantom-quartet'] = {
    // (no lede: the entry's note, from home, "Experiments")
    sections: [
      { p: ['I also arranged The Phantom of the Opera for string quartet.'] } // resume #amora
    ]
  };

  C['music-video'] = {
    // (no lede: the entry's note, from home, "Experiments")
    where: 'Groton School', // resume #class-projects
    sections: [
      { p: ['A produced cover with its own music video as a Calculus BC final.'] } // resume #class-projects
    ]
  };

  C['carnegie-hall'] = {
    lede: 'NY Classical Debut Awards winners’ concert. Violin', // resume #carnegie
    sections: [
      { p: ['Bruch’s Violin Concerto No. 1, with my brother Adriano Carvalho accompanying on piano.'] } // resume #carnegie
    ]
  };

  C['florida-youth-orchestra'] = {
    lede: 'Symphony Orchestra, first violin (2022). Principal Orchestra, second violin (2023, 2024)', // resume #fyo
    sections: [
      { p: ['Four seasons. Additional recitals for Alberto Zilberstein and for violin teacher Huifang Chen.'] } // resume #fyo
    ]
  };

  C['competitions'] = {
    sections: [
      { p: [{ ul: [ // resume #competitions (Honors, Music)
        'Florida All-State Orchestra: first and second stand viola across 2023 and 2024.',
        'Palm Beach All-County Orchestra: second stand viola, 2023 and 2024.',
        'Florida Federation of Music Clubs State Junior Convention, five first places: string quartet, viola concerto and viola solo (2024); viola sight-playing and violin-viola duet (2025).',
        'Charleston International Music Competition, winner, 2025: Mozart’s Piano Quartet in G minor, K. 478, and a Passacaglia arranged for violin and viola.',
        'NY Classical Debut Awards, Carnegie Hall winners’ concert, 2025.',
        'Peel Music Festival, violin winner, 2019.'
      ] }] }
    ]
  };

  /* ------------------------------------------------------------ research */

  C['aducanumab'] = {
    lede: 'A comparative pharmacovigilance analysis of FDA adverse-event reports.', // work/aducanumab, header
    paper: 'Amyloid-related imaging abnormalities dominate aducanumab’s complete post-marketing record', // work/aducanumab, paper title
    note: [{ b: 'What this is.' }, ' A pharmacovigilance analysis of adverse-event reports submitted to the FDA. It is not an efficacy study, and it is not Harvard research. I did the analysis and wrote the manuscript as independent work, with Dr. Sujata K. Bhatia of Harvard University advising on background, methods and presentation.'], // work/aducanumab, callout
    sections: [ // work/aducanumab
      { h: 'Abstract', p: [
        'Aducanumab (Aduhelm) was the first Alzheimer’s therapy approved for the disease’s pathology rather than its symptoms. It received accelerated approval in 2021 over the advice of the FDA’s own advisory committee, and Biogen withdrew it in 2024. I analyzed every adverse-event case filed for it in the FDA’s public dashboard, 486 cases received between 2016 and 2024, and repeated the procedure for its successors lecanemab and donanemab.',
        'Of the 486 cases, 266 (54.7%) were serious, including 29 deaths (6.0%). Five amyloid-related imaging abnormality (ARIA) terms accounted for 253 reaction entries in 181 unique cases, 37.2% of the record. Reports were split almost evenly by sex, against a disease population that is mostly women. ARIA cases were reported by healthcare professionals far more often than other cases, 69.6% against 48.2%, and reporting volume followed the drug’s commercial life cycle rather than staying constant. Against lecanemab (25.7%) and donanemab (34.0%), aducanumab carried the largest ARIA share of the three.'
      ] },
      { h: 'Question', p: [
        'Pharmacovigilance is the part of a drug’s life that begins after the trials end: detecting, assessing and understanding adverse effects once a medicine is in ordinary use. Adverse-event reporting systems are its main data source. Aducanumab is a sharp case because its whole commercial life, from first reports to withdrawal, is now closed, while two antibodies with the same mechanism and the same principal toxicity are in growing use.',
        'I set four hypotheses before pulling the data. First, ARIA-related terms would dominate the reported profile. Second, women would account for the majority of reports overall and of ARIA reports specifically, because both the disease population and adverse-drug-reaction reporting in general are female-predominant. Third, ARIA cases would be reported disproportionately by healthcare professionals, because ARIA is detected on MRI rather than felt as a symptom. Fourth, reporting volume would track the drug’s regulatory and commercial life cycle rather than remain constant.',
        'The question started at home. My grandfather died of Alzheimer’s disease.'
      ] },
      { h: 'Method', p: [
        'I gathered the data from the FDA Adverse Event Monitoring System Public Dashboard on August 31, 2026. The dashboard is refreshed daily, so every count is bound to that retrieval date. I searched two names for the same antibody, “Aducanumab” and “Aducanumab-Avwa”, the generic and nonproprietary names reports may be filed under, and recorded the summary statistics, the data table and the time-trend chart.',
        'Using the dashboard’s reaction-types view, I selected the five terms compatible with ARIA: ARIA-E, ARIA-H, cerebral haemorrhage, unspecified ARIA and superficial siderosis of the central nervous system. Those terms together form the ARIA subset, and their case counts, demographics and outcomes were compared with the rest of the record. All counts are unique cases as marked by the dashboard; one case can carry more than one reaction term. I replicated the sex-distribution and reaction-type results for lecanemab (“Lecanemab”, “Lecanemab-Irmb”) and donanemab (“Donanemab”, “Donanemab-Azbt”).',
        'Proportions were compared with two-sided tests at α = .05: exact binomial tests for departures from sex parity, two-proportion z-tests between independent groups, and chi-squared tests of independence for dichotomous associations, with odds ratios and 95% confidence intervals. Comparisons involving the ARIA subset used the non-ARIA cases as the reference group. Wilson score intervals were used for single proportions. No adjustment was made for multiple comparisons, and the p values are descriptive. The analysis ran in Python with SciPy.'
      ] },
      { h: 'Findings', p: [
        { ul: [
          [{ b: 'ARIA dominated the record.' }, ' 181 of 486 cases (37.2%, 95% CI 33.1 to 41.6) involved at least one ARIA term, and the two principal ARIA terms were the two most reported reactions overall. Of the 181 ARIA cases, 61 were serious and 4 resulted in death.'],
          [{ b: 'Women did not form the expected majority.' }, ' Female patients accounted for 48.1% of all cases and 52.8% of cases with known sex. None of the four groups tested departed significantly from parity, and the female share of ARIA cases (53.8%) did not differ from the non-ARIA cases (52.2%, p = .74). That share matches the composition of the EMERGE and ENGAGE trials and sits well below the ARIA cases for the successor antibodies, 64.8% for lecanemab and 65.6% for donanemab. I read it as the signature of a small, trial-like treated population rather than a sex-specific susceptibility.'],
          [{ b: 'Healthcare professionals reported ARIA.' }, ' 69.6% of ARIA cases were professionally reported against 48.2% of non-ARIA cases, χ²(1, N = 486) = 21.2, p < .001, odds ratio 2.46 (95% CI 1.67 to 3.63). ARIA cases were also less often coded as serious than other cases, 33.7% against 67.2%, which fits a finding usually made on scheduled MRI without symptoms.'],
          [{ b: 'Reporting followed the life cycle.' }, ' Cases peaked at 223 in 2022, the first full year of use, fell to 160 in 2023 and 51 in 2024, and stopped after withdrawal. The ARIA share of cases rose over the same period, from 36.8% in 2022 to 48.8% in 2023, coinciding with lecanemab’s traditional approval and the attention it brought to ARIA.'],
          [{ b: 'Aducanumab carried the largest ARIA share of the three.' }, ' 37.2% against 25.7% for lecanemab (z = 5.40, p < .001) and 34.0% for donanemab (z = 1.42, p = .16). For ARIA-E alone, aducanumab’s 23.5% exceeded both successors.']
        ] },
        'The comparison with the database as a whole runs the other way: aducanumab’s serious-or-fatal share (54.7%) was lower than the 63.3% across all products (z = −3.92, p < .001). That is not evidence that the drug is safer. It reflects a reporting stream with a large share of non-serious, MRI-detected ARIA findings.'
      ] },
      { h: 'Limitations', p: [
        'The limits are mostly those of spontaneous reporting, and the FDA attaches them to every dashboard query. A report does not establish that the drug caused the event. Reports can be duplicated, incomplete or unverified, and one patient can appear more than once. Because the size of the exposed population is unknown, neither incidence rates nor between-drug risk comparisons can be computed from report counts. Under-reporting is substantial and uneven: asymptomatic, MRI-detected ARIA is captured only when a clinician chooses to file it, so the ARIA proportions here are far below trial incidence and must not be read as real-world rates.',
        'Sex was unspecified in 8.8% of aducanumab cases, and more often for lecanemab (10.1%) and donanemab (19.8%), which widens the uncertainty of the sex comparisons. With these case counts the sex analysis has limited power to detect a difference. The successor profiles are moving targets on a dashboard refreshed daily. And the dashboard does not distinguish spontaneous from study-derived reports, so the near-even sex split cannot be separated from the composition of the treated population.',
        ['Reporting patterns alone cannot establish causation or compare the drugs’ clinical safety. ', { a: 'https://www.fda.gov/drugs/fdas-adverse-event-reporting-system-faers/fda-adverse-event-reporting-system-faers-public-dashboard', t: 'The FDA’s guidance on interpreting adverse-event reports' }, ' is the reference for how these numbers should and should not be read.']
      ] }
    ],
    facts: [ // work/aducanumab, facts
      ['Type', 'Independent research, sole author'],
      ['Year', '2026'],
      ['Advisor', 'Dr. Sujata K. Bhatia, Harvard University'],
      ['Status', 'Manuscript submitted to the Scholarly Review Journal; publication pending'],
      ['Data', 'FDA Adverse Event Monitoring System (AEMS) Public Dashboard, retrieved August 31, 2026'],
      ['Tools', 'Python, SciPy']
    ],
    tables: [
      { h: 'The record in numbers', // work/aducanumab, "The record in numbers"
        p: ['The values are as printed in the manuscript. They describe submitted reports, not the likelihood of an event in treated patients.'],
        items: [
          { caption: 'Table 1. The three antibodies in the AEMS Public Dashboard, retrieved August 31, 2026. Lecanemab and donanemab remain in active use, so their counts keep changing.',
            head: ['Category', 'Aducanumab', 'Lecanemab', 'Donanemab'],
            rows: [
              ['Total cases', '486', '3,728', '3,238'],
              ['Serious cases, including deaths', '266 (54.7%)', '1,579 (42.4%)', '1,670 (51.6%)'],
              ['Deaths', '29 (6.0%)', '154 (4.1%)', '74 (2.3%)'],
              ['ARIA cases', '181 (37.2%)', '957 (25.7%)', '1,100 (34.0%)'],
              ['ARIA-E cases', '114 (23.5%)', '504 (13.5%)', '518 (16.0%)'],
              ['ARIA-H cases', '78 (16.0%)', '470 (12.6%)', '428 (13.2%)'],
              ['Female, of cases with known sex', '52.8%', '58.4%', '61.5%'],
              ['Female, of ARIA cases with known sex', '53.8%', '64.8%', '65.6%'],
              ['Reported by healthcare professionals', '56.2%', '71.2%', '40.1%'],
              ['First to last year received', '2016 to 2024', '2021 to 2026', '2024 to 2026']
            ] },
          { caption: 'Table 2. Adverse-event cases for aducanumab by year received, unique cases. The 2022 peak is the first full year of clinical use after the June 2021 approval; there are no cases after 2024.',
            head: ['Year received', 'Cases'],
            rows: [['2016', '18'], ['2017', '0'], ['2018', '3'], ['2019', '14'], ['2020', '0'], ['2021', '17'], ['2022', '223'], ['2023', '160'], ['2024', '51']],
            narrow: true },
          { caption: 'Table 3. The ten most common reaction terms for aducanumab, in cases. Terms can overlap within one case. Spellings follow the MedDRA dictionary used by the dashboard; the five ARIA-related terms are marked.',
            head: ['Reaction term', 'Cases'],
            rows: [
              ['ARIA-E (oedema or effusion), ARIA term', '114'],
              ['ARIA-H (microhaemorrhages and haemosiderin deposits), ARIA term', '78'],
              ['Headache', '36'],
              ['Confusional state', '33'],
              ['Cerebral haemorrhage, ARIA term', '27'],
              ['Fall', '23'],
              ['Dementia Alzheimer’s type', '22'],
              ['Seizure', '19'],
              ['ARIA, unspecified, ARIA term', '17'],
              ['Superficial siderosis of the central nervous system, ARIA term', '17']
            ] }
        ] }
    ],
    refs: { // work/aducanumab, "References"
      p: ['Manuscript. Amyloid-Related Imaging Abnormalities Dominate Aducanumab’s Complete Post-Marketing Record: A Comparative Pharmacovigilance Analysis. Leonardo Carvalho, September 2026. Submitted to the Scholarly Review Journal; publication pending. A link will be added if it is published.'],
      list: [
        ['U.S. Food and Drug Administration. ', { a: 'https://www.fda.gov/safety/fda-adverse-event-monitoring-system-aems', t: 'FDA Adverse Event Monitoring System (AEMS)' }, ', March 11, 2026.'],
        ['Salloway S, et al. Amyloid-related imaging abnormalities in 2 phase 3 studies evaluating aducanumab in patients with early Alzheimer disease. JAMA Neurology, 2022;79(1):13-21. ', { a: 'https://doi.org/10.1001/jamaneurol.2021.4161', t: 'doi:10.1001/jamaneurol.2021.4161' }],
        ['Alexander GC, et al. Revisiting FDA approval of aducanumab. New England Journal of Medicine, 2021;385(9):769-771. ', { a: 'https://doi.org/10.1056/NEJMp2110468', t: 'doi:10.1056/NEJMp2110468' }],
        ['Huang J, Long X, Chen C. A real-world safety surveillance study of aducanumab through the FDA Adverse Event Reporting System. Frontiers in Pharmacology, 2025;16:1592204. ', { a: 'https://doi.org/10.3389/fphar.2025.1592204', t: 'doi:10.3389/fphar.2025.1592204' }],
        ['Hartnell NR, Wilson JP. Replication of the Weber effect using postmarketing adverse event reports voluntarily submitted to the United States Food and Drug Administration. Pharmacotherapy, 2004;24(6):743-749. ', { a: 'https://doi.org/10.1592/phco.24.8.743.36068', t: 'doi:10.1592/phco.24.8.743.36068' }],
        ['Pariente A, et al. Impact of safety alerts on measures of disproportionality in spontaneous reporting databases: the notoriety bias. Drug Safety, 2007;30(10):891-898. ', { a: 'https://doi.org/10.2165/00002018-200730100-00007', t: 'doi:10.2165/00002018-200730100-00007' }],
        ['Watson S, Caster O, Rochon PA, den Ruijter H. Reported adverse drug reactions in women and men: aggregated evidence from globally collected individual case reports during half a century. EClinicalMedicine, 2019;17:100188. ', { a: 'https://doi.org/10.1016/j.eclinm.2019.10.001', t: 'doi:10.1016/j.eclinm.2019.10.001' }],
        ['Alzheimer’s Association. 2025 Alzheimer’s disease facts and figures. Alzheimer’s & Dementia, 2025;21(4):e70235. ', { a: 'https://doi.org/10.1002/alz.70235', t: 'doi:10.1002/alz.70235' }],
        ['van Dyck CH, et al. Lecanemab in early Alzheimer’s disease. New England Journal of Medicine, 2023;388(1):9-21. ', { a: 'https://doi.org/10.1056/NEJMoa2212948', t: 'doi:10.1056/NEJMoa2212948' }],
        ['Sims JR, et al. Donanemab in early symptomatic Alzheimer disease: the TRAILBLAZER-ALZ 2 randomized clinical trial. JAMA, 2023;330(6):512-527. ', { a: 'https://doi.org/10.1001/jama.2023.13239', t: 'doi:10.1001/jama.2023.13239' }]
      ]
    }
  };

  C['genuvalens'] = {
    lede: 'An assist-as-needed knee exoskeleton for ACL-reconstruction rehabilitation, designed and simulated.', // work/genuvalens, header
    note: [{ b: 'What this is.' }, ' A design study and a simplified simulation with a prescribed recovery curve. The numbers are model results, not patient outcomes. No hardware was built or tested, and clinical validation remains future work.'], // work/genuvalens, callout
    photos: [ // work/genuvalens, "Figures": images, alt text and captions as on the page
      { src: IMG + 'genuvalens-hardware-1000.webp', srcset: IMG + 'genuvalens-hardware-1000.webp 1000w, ' + IMG + 'genuvalens-hardware-1600.webp 1600w', w: 1000, h: 496,
        thumb: { src: IMG + 'genuvalens-hardware-crop-640.webp', w: 640, h: 427 }, // the home card's crop of the same sketch
        alt: 'Hand-drawn sketch of a leg wearing the exoskeleton, with ten numbered callouts: thigh cuff, shank cuff, sagittal knee hinge, electric quasi-direct-drive motor with a gearbox of ten to one or less, spring deflection, absolute encoder, mechanical hard stop, quick-release disengage, battery and pressure-sensing insoles',
        caption: 'Figure 1. Sketched component layout in a neutral standing pose, drawn by hand. Ten callouts: thigh cuff, shank cuff, sagittal knee hinge, quasi-direct-drive motor with gearbox, spring deflection, absolute encoder, mechanical hard stop, quick-release disengage, battery, pressure-sensing insoles.' },
      { src: IMG + 'genuvalens-control-1000.webp', srcset: IMG + 'genuvalens-control-1000.webp 1000w, ' + IMG + 'genuvalens-control-1800.webp 1800w', w: 1000, h: 518,
        alt: 'Block diagram of the Genuvalens control architecture: sensing feeds signal processing, then a logistic-regression classifier and an 85 percent confidence gate choose a gain set for the impedance control law, which passes through a safety layer to the actuator and the one-degree-of-freedom plant; an asymmetry estimator and a trajectory generator feed the control law, and a dashed offline-training block produces the classifier',
        caption: 'Figure 2. Control architecture. Filtered angle and velocity enter the control law and the classifier; the classifier’s probability passes an 85% confidence gate that selects the gain set for that time step. The hard stop, the torque ceiling and the stiff default are three independent safety layers. Two feedback paths close the loop: the joint state each time step, and the previous step’s delivered torque into the asymmetry estimator. The dashed block is the offline training.' },
      { src: IMG + 'genuvalens-capacity-800.webp', srcset: IMG + 'genuvalens-capacity-800.webp 800w, ' + IMG + 'genuvalens-capacity-1200.webp 1200w', w: 800, h: 426,
        alt: 'Line chart of quadriceps limb symmetry index from three to six months after ACL reconstruction: the simulated capacity input rises from 50 to 70 percent in five steps, between a published closed-kinetic-chain curve from 47 to 62 percent and an early open-kinetic-chain curve from 76 to 91 percent, with the 90 percent return-to-sport threshold marked',
        caption: 'Figure 3. The single scripted input against published quadriceps symmetry after reconstruction. The simulated 50% to 70% ramp sits inside the closed-kinetic-chain band; five repetitions compressed into three months is not a clinically plausible rate.' },
      { src: IMG + 'genuvalens-deficit-800.webp', srcset: IMG + 'genuvalens-deficit-800.webp 800w, ' + IMG + 'genuvalens-deficit-1200.webp 1200w', w: 800, h: 440,
        alt: 'Line chart of quadriceps deficit remaining from three to six months under conventional and accelerated rehabilitation, with a flat band marking what a fixed-assist device keeps delivering, labeled under-assisted above it and over-assisted below',
        caption: 'Figure 4. Why fixed assistance is the wrong shape: the deficit falls over months while a fixed device keeps delivering the same torque, under-assisting early and over-assisting late.' },
      { src: IMG + 'genuvalens-results-800.webp', srcset: IMG + 'genuvalens-results-800.webp 800w, ' + IMG + 'genuvalens-results-1200.webp 1200w', w: 800, h: 1104,
        alt: 'Four stacked plots over a two-second repetition: knee angle for no support, fixed support, adaptive and the target; assistive torque, with the fixed schedule as a smooth arc and the adaptive trace wandering around ten newton metres; the stiffness gain switching between 60 and 90; and classifier confidence against the 0.85 and 0.15 gate lines',
        caption: 'Figure 5. First repetition, all three conditions. (a) Knee angle against target. (b) Assistive torque: the fixed schedule against the adaptive trace, whose wander is the residual velocity noise. (c) Stiffness gain selected by the gate. (d) Classifier confidence with the 0.85 and 0.15 boundaries.' }
    ],
    sections: [ // work/genuvalens
      { h: 'Abstract', p: [
        'Quadriceps weakness is the longest-lasting deficit after anterior cruciate ligament (ACL) reconstruction and the one most correlated with re-injury on return to sport. Genuvalens is a simulated single-joint knee exoskeleton that provides extension assistance in proportion to continuously measured loading asymmetry between the two legs, so that the help tapers as the reconstructed leg recovers.',
        'The design is an electric quasi-direct-drive actuator with a series elastic element that doubles as a torque sensor, an absolute knee-angle encoder and pressure-sensing insoles under both feet. The controller is impedance control about a time-dependent equilibrium, with an assistance term proportional to the measured asymmetry and three independent safety layers. A logistic-regression classifier reads knee angle and angular velocity and predicts the probability that the athlete is in the rise phase of a squat; a confidence gate turns that probability into the gain set used at each time step. I simulated a two-leg squat-to-stand movement over five repetitions under three conditions. Adaptive assistance reached 98.0% of the target extension at a peak of 3.6 N·m of athlete torque, against 87.2% and 9.6 N·m with no support and 113.9% and 23.3 N·m with fixed support, and its assistance fell 11.8% across the repetitions with no scheduled decline in the code.'
      ] },
      { h: 'Question', p: [
        'Reconstruction repairs the ligament. It does not repair the quadriceps inhibition around it, a protective neurological response that suppresses the muscle through rehabilitation and beyond. A passive brace limits movement without adding any torque. A fixed-assistance device can fill the torque gap, but the amount that is right at three months is over-assistance at six, and an athlete who is helped too much does not rebuild the strength that protects the knee.',
        'So the design question is how much to help, and when to take the help away. I play three sports that all load the legs, ACL tears are common in every one of them, and rehabilitation is the part I wanted to work on. The name comes from genu, the knee.'
      ] },
      { h: 'Method', p: [
        [{ b: 'Plant.' }, ' A one-degree-of-freedom knee integrated with forward Euler at 0.01 s, with a range of motion from 0 to 80 degrees of extension. Only the reconstructed leg’s torque deficit is a scripted input, a capacity ramp from 50% to 70% across the five repetitions anchored to published quadriceps symmetry after ACL reconstruction. Knee angle, velocity, loading state and assistance are all computed by the simulation each time step.'],
        [{ b: 'Sensing.' }, ' An absolute encoder on the hinge axis gives the knee angle, modeled with Gaussian noise of 0.015 rad. There is no velocity sensor: angular velocity is differentiated from the angle after a 14-point moving-average filter, to avoid derivative kick. Pressure-sensing insoles give left and right ground reaction forces, from which an asymmetry estimator computes the reconstructed leg’s effective capacity.'],
        [{ b: 'Control.' }, ' The torque command is an impedance law, proportional and derivative gains on the angle and velocity error to a target trajectory, plus an assistance term equal to a gain times the measured asymmetry. A logistic-regression classifier trained offline on the simulator’s own output (three conditions, five repetitions, 200 steps, 3,000 samples, a 75/25 stratified split) outputs the probability of rising; an 85% confidence gate selects one of two gain sets, a softer set for a confident rise and a stiffer set otherwise, because stiffer is safer. Three safety layers act independently: the command is clipped to a maximum torque, the device is extension-only, and a mechanical hard stop bounds the range. The actuator rating, 15 N·m continuous and 40 N·m peak, was set from the simulation’s own torque history.'],
        [{ b: 'Experiments.' }, ' Three assistance conditions, none, fixed and adaptive, ran through the same plant with the same random seed. A separate sensor study ran the adaptive controller with ideal, unfiltered and filtered angle sensing to measure what the filter is worth rather than assert it.']
      ] },
      { h: 'Findings', p: [
        { ul: [
          [{ b: 'Without support the limb plateaus at 87.2%.' }, ' That is steady-state error: a proportional-derivative controller under a constant disturbance, gravity, settles where the proportional action balances the load.'],
          [{ b: 'Fixed support overshoots to 113.9% at the highest athlete torque.' }, ' A schedule sized for a limb doing 50% of the work keeps applying the same effort when the limb can do 70%, and the athlete works against it.'],
          [{ b: 'The taper emerges; it is not programmed.' }, ' Delivered assistance raises the effective capacity, higher capacity lowers the measured asymmetry, and lower asymmetry lowers the assistance term. Across five repetitions that loop reduced the delivered torque by 11.8%.'],
          [{ b: 'Loading symmetry alone is the wrong target.' }, ' The fixed scheme scores higher on symmetry, 85.8% against 78.6%, because it overdoses: a limb doing less work looks more symmetric with the healthy one. The purpose of the exercise is for the reconstructed limb to take more of the load as it recovers.'],
          [{ b: 'Quieting the controller costs the adaptivity.' }, ' Filtering the angle brings overshoot from 104.5% to 97.6%, but velocity noise still leaks through. Sweeping the filter window and derivative gain cuts torque jitter to 27% to 42% of baseline while extension drifts to 100.6% and the taper collapses from 11.8% to 7.2%. Undertuning buys silence at the expense of the behavior the device exists for.'],
          [{ b: 'The gate is a rise detector in practice.' }, ' Confident hold fires on fewer than 0.2% of time steps, because late rise and the top of the squat are not linearly separable in angle and velocity. It does no harm, since the uncertain state selects the same gains as a confident hold would, but it is a place to improve.']
        ] }
      ] },
      { h: 'Limitations', p: [
        'The plant is a unit-inertia pendulum, so every torque above is in model units and does not correspond to the body-scaled moments of a real knee in a squat, which would be an order of magnitude larger. The 15 and 40 N·m rating has no clinical meaning until the model is re-derived on a normalized biomechanical plant. The model has a single sagittal joint and does not capture the frontal-plane motion that dominates real ACL injury mechanics. The athlete’s capacity is a preset input rather than something the device measures.',
        'The classifier was trained on the same simulator’s output, with labels defined by time within the rise, in a space where rise and hold are already nearly separable, so its 86.6% deployed accuracy is an easier result than it appears. Less athlete torque is not automatically a better rehabilitation outcome; the objective has to be stated explicitly, for example completing the repetition at the highest effort the athlete can safely sustain, and lower modeled effort alone does not establish better rehabilitation. Hardware testing and clinical validation remain future work.'
      ] }
    ],
    facts: [ // work/genuvalens, facts
      ['Type', 'Individual design and simulation project'],
      ['When', 'Summer 2026; presented August 23, 2026'],
      ['Guidance', 'Dr. Aaron Young and doctoral student Dongho Park, EPIC Lab, Georgia Tech'],
      ['Deliverables', 'Seven-page IEEE-format report, five figures and two tables; a Colab simulation; a hand-drawn hardware layout'],
      ['Tools', 'Python, NumPy, SciPy, scikit-learn, Google Colab']
    ],
    tables: [
      { items: [ // work/genuvalens, tables
        { caption: 'Table 1. Main comparison, averaged over five repetitions per condition.',
          head: ['Condition', 'Extension completed', 'Time to complete', 'Loading symmetry', 'Peak athlete torque', 'Assist taper'],
          rows: [
            ['No support', '87.2%', '2.00 s', '74.8%', '9.6 N·m', '0.0%'],
            ['Fixed support', '113.9%', '0.81 s', '85.8%', '23.3 N·m', '0.0%'],
            ['Adaptive (Genuvalens)', '98.0%', '1.30 s', '78.6%', '3.6 N·m', '11.8%']
          ] },
        { caption: 'Table 2. Standalone sensor study, adaptive controller. Values above 100% are overshoot of the model’s target.',
          head: ['Sensor condition', 'Extension completed', 'Loading symmetry'],
          rows: [
            ['Ideal, noise-free', '97.3%', '77.7%'],
            ['Unfiltered, σ = 0.015 rad', '104.5%', '79.6%'],
            ['Filtered, N = 14', '97.6%', '78.6%']
          ] }
      ] }
    ],
    refs: { // work/genuvalens, "References"
      p: ['Report. Genuvalens: An Assist-as-Needed Knee Exoskeleton for ACL-Reconstruction Rehabilitation. Leonardo Carvalho, IEEE format, August 2026. Presented August 23, 2026.'],
      list: [
        ['Herzog MM, et al. Trends in incidence of ACL reconstruction and concomitant procedures among commercially insured individuals in the United States, 2002-2014. Sports Health, 2018;10(6):523-531. ', { a: 'https://doi.org/10.1177/1941738118803616', t: 'doi:10.1177/1941738118803616' }],
        ['Barfod KW, et al. Knee extensor strength and hop test performance following anterior cruciate ligament reconstruction. The Knee, 2019;26(1):149-154. ', { a: 'https://doi.org/10.1016/j.knee.2018.11.004', t: 'doi:10.1016/j.knee.2018.11.004' }],
        ['Schilaty ND, et al. Arthrogenic muscle inhibition manifests in thigh musculature motor unit characteristics after anterior cruciate ligament injury. European Journal of Sport Science, 2023;23(5):840-850. ', { a: 'https://doi.org/10.1080/17461391.2022.2056520', t: 'doi:10.1080/17461391.2022.2056520' }],
        ['Grindem H, et al. Simple decision rules can reduce reinjury risk by 84% after ACL reconstruction: the Delaware-Oslo ACL cohort study. British Journal of Sports Medicine, 2016;50(13):804-808. ', { a: 'https://doi.org/10.1136/bjsports-2016-096031', t: 'doi:10.1136/bjsports-2016-096031' }],
        ['Forelli F, et al. Evaluation of muscle strength and graft laxity with early open kinetic chain exercise after ACL reconstruction: a cohort study. Orthopaedic Journal of Sports Medicine, 2023;11(6). ', { a: 'https://doi.org/10.1177/23259671231177594', t: 'doi:10.1177/23259671231177594' }],
        ['Maggioni S, et al. Assessing walking ability using a robotic gait trainer: opportunities and limitations of assist-as-needed control in spinal cord injury. Journal of NeuroEngineering and Rehabilitation, 2023;20:121. ', { a: 'https://doi.org/10.1186/s12984-023-01226-4', t: 'doi:10.1186/s12984-023-01226-4' }],
        ['Young AJ, Ferris DP. State of the art and future directions for lower limb robotic exoskeletons. IEEE Transactions on Neural Systems and Rehabilitation Engineering, 2017;25(2):171-182. ', { a: 'https://doi.org/10.1109/TNSRE.2016.2521160', t: 'doi:10.1109/TNSRE.2016.2521160' }],
        ['Brunst C, et al. Return-to-sport quadriceps strength symmetry impacts 5-year cartilage integrity after anterior cruciate ligament reconstruction. Journal of Orthopaedic Research, 2022;40(1):285-294. ', { a: 'https://doi.org/10.1002/jor.25029', t: 'doi:10.1002/jor.25029' }]
      ]
    }
  };

  /* --------------------------------------------------------------- build */

  C['loquar'] = {
    lede: 'A language-learning web app that teaches through conversation in an open world.', // work/loquar, header
    note: [{ b: 'About the screenshots.' }, ' They show the landing page, not the finished product.'], // work/loquar, callout
    photos: [ // work/loquar: images, alt text and captions as on the page
      { src: IMG + 'loquar-openworld-960.webp', srcset: IMG + 'loquar-openworld-640.webp 640w, ' + IMG + 'loquar-openworld-960.webp 960w, ' + IMG + 'loquar-openworld-1440.webp 1440w', w: 960, h: 600,
        alt: 'Loquar landing page: photographed city scenes fanned into a spiral beside the headline “A world of experiences. You choose which ones.” and a section titled “Two things level up at once”',
        caption: 'The open-world section of the landing page. Screenshot, in development.' },
      { src: IMG + 'loquar-journey-800.webp', srcset: IMG + 'loquar-journey-640.webp 640w, ' + IMG + 'loquar-journey-800.webp 800w, ' + IMG + 'loquar-journey-1280.webp 1280w', w: 800, h: 450,
        alt: 'Loquar landing page section titled “A city, not a syllabus”, with word cards for taxi, airport and beef noodles fanned around a courtyard photograph, and the line “Scroll to move through the world · drag to look around”',
        caption: '“A city, not a syllabus.” Landing page, screenshot.' }
    ],
    sections: [ // work/loquar
      { h: 'Problem', p: [
        'Most language apps teach from a lesson list. I grew up speaking Mandarin at home, and I learned it by needing it: the words arrived with the situations that required them. Loquar is built on that idea. Put the learner in a place where the language is necessary, give them a companion to speak to, and let the language come from what they are trying to do.'
      ] },
      { h: 'Approach', p: [
        'Loquar is an open world rather than a sequence of story events. The product opens as a city, not a syllabus: streets, counters and back rooms, with the people standing in them, and the learner chooses the way through. Every scene is meant to move the language and the reading of the culture together: words, tones and listening on one side; who orders, who pays and when “maybe” means no on the other.',
        'We started with Mandarin because it is the language we can judge. The full product ships when it is ready.'
      ] },
      { h: 'Interaction system', p: [
        'On the landing page the world is wound into a spiral: scrolling walks through it and dragging looks around. A progress line under each scene shows where the learner is in the sequence, and each scene carries the word it teaches, in characters and pinyin, before the description of what the scene is for.',
        'A short loop of the in-app interaction will be added here once it can be shown.'
      ] },
      { h: 'Visual design', p: [
        'The landing page sets photographs of real places and people into a paper-toned field, with a serif for the headlines and Chinese characters given room to sit large on their own cards. Wireframes, the concepts we rejected and product screens will be added here when they can be shown.'
      ] },
      { h: 'Implementation', p: [
        'I am responsible for implementing the systems, the interface and the code, and for the small things that make an app pleasant to use. Details of the stack will follow when the product ships.'
      ] },
      { h: 'Current state', p: [
        'In development. The landing page is public; the full product ships when it is ready, and no release date has been announced.'
      ] }
    ],
    facts: [ // work/loquar, facts
      ['Type', 'Product. Language-learning web app'],
      ['Role', 'Co-founder and CTO: systems, interface design and code'],
      ['Team', 'Founded by a friend; built with friends'],
      ['First language', 'Mandarin'],
      ['Status', 'In development. No release date has been announced']
    ]
  };

  C['daedalus'] = {
    lede: 'A cooperative survival-horror game set in a changing labyrinth.', // work/daedalus, header
    note: [{ b: 'No images yet.' }, ' Daedalus is at the design stage, and there is no released gameplay to show.'], // work/daedalus, callout
    sections: [ // work/daedalus
      { h: 'Premise', p: [
        'A first-person cooperative survival-horror game for two to six players, set inside the Labyrinth as Daedalus’s still-running machine. Players are meant to need each other: the game is built so that isolation is what it punishes.'
      ] },
      { h: 'Approach', p: [
        'We wrote a full design document before building: the systems, a bestiary, the items and a story with two endings. The rule for all of it is to show rather than tell. Every mechanic has a cause in the fiction, and the dread is meant to come from scale and wrongness rather than speed.'
      ] },
      { h: 'Interaction system', p: [
        'Cooperation is the core interaction: parts of the labyrinth need more than one pair of hands, and the labyrinth itself changes. Map sketches, creature concepts and a short loop of a two-player mechanism will be added here once they can be shown.'
      ] },
      { h: 'Implementation', p: [
        'Built on Roblox. I am the main builder; design and implementation are shared across the three of us as the project develops.'
      ] },
      { h: 'Current state', p: [
        'Working toward an alpha release. No release date has been announced.'
      ] }
    ],
    facts: [ // work/daedalus, facts
      ['Type', 'Product. Cooperative game'],
      ['Role', 'Main builder: design and implementation'],
      ['Team', 'Three people, under the studio name Gompurkle. Roles shift to whatever the week needs'],
      ['Platform', 'Roblox'],
      ['Status', 'Working toward an alpha. No release date has been announced']
    ]
  };

  C['ap-cs-games'] = {
    // (no lede: the entry's note, from home, "Experiments"; the résumé line says the same)
    where: 'Groton School' // resume #class-projects
  };

  C['composite-index'] = {
    // (no lede: the entry's note, from home, "Experiments")
    where: 'Groton School', // resume #class-projects
    sections: [
      { p: ['A composite index ranking ten sports across five categories (AP Statistics).'] } // resume #class-projects
    ]
  };

  /* "This site" keeps its one line (the entry's note). v5/work/this-site describes
     another edition and is not used. */
  C['this-site'] = {};

  C['rocketry'] = {
    // (no lede: the entry's note, from home, "Experiments")
    sections: [
      { p: ['Contributed to an American Rocketry Challenge entry; the team did not qualify for nationals.'] } // resume #robotics
    ]
  };

  C['robotics'] = {
    // (no lede: the entry's note, from home, "Experiments")
    sections: [
      { p: [ // resume #robotics (the rocketry sentence is on its own page)
        'FRC 5472 Wyld Stallyns. FTC 16759 Wyld Stallyns Untamed.',
        'Programmer in Java on both teams, with basic mechanical work on both and electrical work on the FTC team; the FRC team reached the state championship. Python with VEX Robotics in 2021.'
      ] }
    ]
  };

  /* -------------------------------------------------------------- shared */

  C['freecode'] = {
    lede: 'Free coding classes for children who do not have access to them.', // work/freecode, header
    where: 'Nova Southeastern University’s Alvin Sherman Library', // work/freecode, facts, Where
    sections: [ // work/freecode
      { h: 'What it is', p: [
        'Free classes in Scratch, then Python, for children aged eight and up who do not have access to those resources or cannot get to them. Sessions are monthly and in person at Nova Southeastern University’s Alvin Sherman Library.'
      ] },
      { h: 'How far it has come', p: [
        'Across the first four sessions the program reached more than 40 students, and I taught around ten of them myself. Classes grew from three or four participants to six to ten.'
      ] },
      { h: 'My role', p: [
        'I help teach, organize the sessions and support the student team. From Groton I teach remotely and coordinate the program. A photograph of a session at the library will be added when it is supplied.'
      ] }
    ],
    facts: [ // work/freecode, facts
      ['Type', 'Community. Free coding classes'],
      ['Role', 'Co-founder and instructor'],
      ['Where', 'Nova Southeastern University’s Alvin Sherman Library, monthly, in person'],
      ['Under', 'UStartTeaching, a nonprofit that gives student projects structure'],
      ['Since', 'June 2026']
    ]
  };

  C['congressional-award'] = {
    lede: 'Bronze application submitted September 2026. Silver in progress', // resume #congressional
    sections: [
      { p: [ // resume #congressional
        'Recorded activities: 232 hours of voluntary public service, 163.5 hours of personal development, 251.75 hours of physical fitness and a three-day, two-night expedition in the Florida Keys. The minimum participation period for Silver is expected to be reached in February 2027. Logged hours do not by themselves constitute an awarded medal.'
      ] }
    ]
  };

  C['imagina'] = {
    lede: 'Volunteer. Junior Ambassador since August 2026', // resume #imagina
    sections: [
      { p: [ // resume #imagina
        'I help manage an inventory of around 200 handmade items created by children in León, Mexico, for fundraising auctions that support music and education programs, and I supported promotion and fundraising for The Sound of Giving, which was streamed to the children in León.'
      ] }
    ]
  };

  C['ocapex'] = {
    lede: 'A student-led music nonprofit that brings live performances to the people who cannot come to the concert hall.', // work/ocapex, header
    where: 'South Florida', // work/ocapex, facts, Founded
    note: [{ b: 'About the numbers.' }, ' Every total on this page is organization-wide, the work of more than seventy student musicians together, as of September 2026. Photographs of performances will be added when they are supplied.'], // work/ocapex, callout
    photos: [ // work/ocapex: the pair of screenshots, alt text and caption as on the page
      { pair: [
        { src: IMG + 'ocapex-site-1440.webp', srcset: IMG + 'ocapex-site-720.webp 720w, ' + IMG + 'ocapex-site-1440.webp 1440w', w: 1440, h: 900,
          alt: 'ocapex.com on a laptop screen: a violinist’s hands under the words The Sound of Giving' },
        { src: IMG + 'ocapex-phone-780.webp', srcset: IMG + 'ocapex-phone-390.webp 390w, ' + IMG + 'ocapex-phone-780.webp 780w', w: 780, h: 1688,
          alt: 'ocapex.com on a phone' }
      ], caption: 'ocapex.com, the organization’s site, on a laptop and a phone. Screenshots, September 2026.' }
    ],
    sections: [ // work/ocapex
      { h: 'What it is', p: [
        'OCAPEX is a registered 501(c)(3) led and run by students: more than seventy musicians aged 6 to 20 who bring live music to senior living communities, memory care, rehabilitation centers, hospitals and community festivals across South Florida. Every performance is planned, rehearsed and led by students.',
        'The name is the values: Opportunity, Compassion, Action, Purpose, Empowerment, eXperience.'
      ] },
      { h: 'How it started', p: [
        'It began in 2022 with a visit to a senior living community that my viola teacher, Alberto Zilberstein, arranged. The residents got up out of their chairs. A few student musicians gathered after that, and the group became OCAPEX.'
      ] },
      { h: 'The calendar', p: [
        'The calendar runs all year. Sunscape Boca Raton, Aston Gardens at Parkland Commons, The Arbor at Delray, Covenant Village and Cleveland Clinic Weston Hospital are the communities we keep returning to. Two standing partners sit alongside them: the Ann Storck Center, which serves people with developmental disabilities of all ages, and the Imagina Children’s Foundation.'
      ] },
      { h: 'Benefit concerts, 2026', p: [
        'Two benefit concerts in 2026, Notes for Tomorrow at Lynn University on April 11 and The Sound of Giving on August 8, raised more than $13,500 for the Imagina Children’s Foundation. The Sound of Giving was live-streamed to the children in León, Mexico, whose programs it was raising money for.'
      ] },
      { h: 'My role', p: [
        'Running the organization means contacting the facilities and booking them, coordinating performers, making the concert programs and the promotional material, and working with the student team on outreach. OCAPEX has been featured twice by the Asiana Post.'
      ] },
      { h: 'Next', p: [
        'Plans for a Groton chapter are underway. I am also a volunteer with the Imagina Children’s Foundation, where since 2025 I have helped manage an inventory of around 200 handmade items made by children in León for fundraising auctions, and a Junior Ambassador since August 2026.'
      ] }
    ],
    facts: [ // work/ocapex, facts (its "Links" row is the links list below)
      ['Type', 'Community. Student-led music nonprofit'],
      ['Role', 'Founder and president'],
      ['Founded', '2022, South Florida'],
      ['Form', 'Registered 501(c)(3), led and run by students']
    ],
    tables: [
      { h: 'In numbers', items: [ // work/ocapex, "In numbers"
        { caption: 'Organization-wide totals as of September 2026, for the work of all OCAPEX students together.',
          rows: [
            ['Performances', '50+'],
            ['Community members reached', '3,000+'],
            ['Student musicians, ages 6 to 20', '70+'],
            ['Service hours', '2,000+'],
            ['Pieces performed', '100+'],
            ['Raised for Imagina in 2026', '$13,500+']
          ],
          narrow: true }
      ] }
    ],
    links: [ // work/ocapex, facts, Links
      { href: 'https://ocapex.com', t: 'ocapex.com', host: 'ocapex.com' },
      { href: 'https://www.youtube.com/@OCApex', t: 'Performances on YouTube', host: 'youtube.com' }
    ]
  };
})();
