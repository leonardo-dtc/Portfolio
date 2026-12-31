'use strict';
/* v6 · the pixel edition · content.js: the long form of every entry, for its page.
   Owner: the page builder. Contract: v6/BUILD.md, "The entry page".

   V6.content[slug] = {
     lede      runs          the paragraph under the title (when absent, the entry's short
                             line from data.js, note, is shown instead)
     short     true          the short line is shown under the lede as well
     where     'text'        written after the entry's `when` in the line under the title
     paper     'text'        the title of a manuscript, shown above the description
     note      runs          a callout at the head of the description ("What this is.")
     photos    [photo]       photographs hang side by side, the first one large, each with
                             its caption; figures and screenshots are shown on a stage, one
                             large and all in a row under it; a click enlarges any of them; no photos: the entry's icon on a plate, or, when
                             the first block of the first section is a timeline, that
         photo = { src, srcset, w, h, alt, caption, avif?, thumb?: { src, w, h } }
               | { pair: [img, img], caption }   two images shown together, one caption
     sections  [section]     the description: { h?, when?, sub?, p: [block] }
         block = runs (a paragraph) | { ul: [runs] } | { timeline: [event], open? }
         event = { when, y, t, sub?, p?, to?, at?, photo? }, oldest to newest
             when    'text'  the date as he gives it, never more exact than that
             y       2025.7  a decimal year: the year is the cell it stands in, the rest only orders it
             to      2021    the last year of something that lasted (a bar)
             at      'text'  the name of its cell, when years would not say enough (all events or none)
             t, sub, p       the title, the line under it, a paragraph or several (runs)
             photo   { src, srcset?, w, h, alt }
         open      the event the page opens on, counted from 0 (the last when absent):
                   the one the photos or the page's icon belong to, or the one that matters most
     facts     [[label, runs]]   label and value pairs, as on the v5 pages
     tables    [group]       { h?, p?: [runs], items: [table], after?: [runs] }
         table = { caption, head?: ['...'], rows: [['row heading', 'cell', ...]], narrow? }
     links     [{ href, t, host }]   his projects' own sites (a new tab, rel noopener)
     refs      { p?: [runs], list: [runs] }   references, numbered
   }
   runs = 'text' | ['text', { b: 'bold text' }, { a: 'https://...', t: 'link text' }, ...]
          and *...* inside a text is a title in italics, as he marks it in his own document
   The words are his own, from the text he sent on December 30, 2026, sentence for
   sentence; the few plain slips repaired in it, and what his answers of December 30
   changed, are listed at the head of CONTENT.md.
   Left out on purpose: his email and phone, and anything about other editions.
   CONTENT.md lists what each page has and still needs. */
(function () {
  const V6 = window.V6 = window.V6 || {};
  const IMG = 'assets/img/';
  const C = V6.content = {};
  /** a photograph in its widths (assets/img/<name>-<width>.webp, without metadata); w and h are the widest file's */
  const pic = (name, widths, w, h, alt, caption) => ({ src: IMG + name + '-' + widths[0] + '.webp', srcset: widths.map(x => IMG + name + '-' + x + '.webp ' + x + 'w').join(', '), w, h, alt, caption });

  /* ----------------------------------------------------------- athletics */

  C['groton-hockey'] = {
    // (no lede: the entry's short line)
    where: 'Independent School League, NEPSAC. Massachusetts',
    photos: [
      pic('hockey-groton', [610], 610, 740, 'Leonardo crouched in front of the net in Groton’s black jersey, a white mask, and white pads, with his glove and blocker up', 'In goal for Groton.'),
      pic('hockey-training', [640, 790], 790, 959, 'Leonardo down in the butterfly at the front of the net, his pads flat along the ice and the puck just in front of them; a skater seen from behind faces him, and more pucks lie on the ice', 'A training session, in an Elite Goaltending jersey.'),
      pic('hockey-practice', [640, 960, 1100], 1100, 1335, 'Leonardo out of his net at a rink, both hands on his goalie stick, sweeping it along the ice', 'Playing the puck at a practice.')
    ],
    sections: [
      { h: 'How I play', p: [
        'I am a butterfly goaltender who relies on skating, reading the play, positioning, and reflexes over size or stature. I’ve played for Groton since the 2025-26 winter.',
        'I train with goaltending coach Patrick Spano in Florida in the summer and take his guidance remotely during the school year, and I help coach the younger goalies at his clinics. This year I plan to build my reflexes, agility, athleticism, and balance.'
      ] }
    ],
    facts: [
      ['Style', 'Butterfly'],
      ['Catches', 'Left'],
      ['Number', '#1 in 2026-27, #30 in 2025-26'],
      ['Registered', 'NCAA Eligibility Center, USA Hockey']
    ],
    tables: [
      { h: 'Stats',
        items: [{
          caption: '2025-26, Groton Boys’ Varsity Hockey, wearing #30. Two-game sample; team record 14-12-1.',
          head: ['Season', 'GP', 'W', 'L', 'GA', 'SO', 'GAA'],
          rows: [['2025-26', '2', '2', '0', '1', '1', '0.50']],
          narrow: true
        }],
        after: ['2026-27: Varsity goaltender in a rotating, game-playing role, wearing #1. Season statistics will be added once there is a meaningful sample.'] }
    ],
    links: [
      { href: 'https://www.eliteprospects.com/player/836323/leonardo-carvalho', t: 'Elite Prospects', host: 'eliteprospects.com' },
      { href: 'https://recruit-match.ncsasports.org/clientrms/athlete_profiles/13086136', t: 'NCSA recruiting profile', host: 'ncsasports.org' }
    ]
  };

  C['crew-and-cross-country'] = {
    where: 'Groton, Massachusetts',
    photos: [pic('crew-groton', [640, 727], 727, 909, 'Leonardo rowing in a red long-sleeved Groton shirt and orange sunglasses, his arms stretched forward', 'Rowing for Groton.')],
    sections: [
      { p: [
        { timeline: [
          { when: 'Spring 2026', at: 'Spring 2026', y: 2026.25, t: 'Fifth boat', sub: 'Groton Varsity Crew',
            p: 'This was my first time rowing. In spring on the Nashua River, I began rowing for the fifth boat with a 5:27.2 1.5k RowErg time.' },
          { when: 'Spring 2026', at: 'Spring 2026', y: 2026.4, t: 'Third boat', sub: 'Groton Varsity Crew',
            p: 'I joined the third boat the evening before the New England Interscholastic Rowing Association Regatta on Lake Quinsigamond, and the crew reached the grand final.' },
          { when: 'Fall 2026', at: 'Fall 2026', y: 2026.7, t: 'First race of the season', sub: 'Groton Varsity Cross Country',
            p: 'This was the beginning of my tri-varsity career. I began the season with a 22:47 time at Lawrence Academy’s course, having started quick but tired out.' },
          { when: 'Fall 2026', at: 'Fall 2026', y: 2026.75, t: 'First varsity race', sub: 'Groton Varsity Cross Country',
            p: 'My endurance quickly improved, and I soon ran my first varsity race at home against three other schools.' },
          { when: 'Fall 2026', at: 'Fall 2026', y: 2026.85, t: 'ISL championship race', sub: 'Groton Varsity Cross Country',
            p: 'Throughout the season, I ran in 5 varsity races, all as the seventh seed, and recorded a 19:31 5k at the ISL race.' }
        ], open: 1 },   // the photo and the icon on this page are the rowing's
        'In crew, I row sweep on starboard, in seats two and three.',
        'Playing a varsity sport in each season has greatly improved my conditioning and athleticism.'
      ] }
    ]
  };

  C['prep-hockey'] = {
    sections: [
      { p: [
        { timeline: [
          { when: '2025', y: 2025.1, t: 'National Collegiate Development Camp' },
          { when: '2025', y: 2025.2, t: 'NEFPHL 16U Fall Prep' },
          { when: '2026', y: 2026.1, t: 'Jon Elkin Goaltending Camp' },
          { when: '2026', y: 2026.2, t: 'Chowder Cup Jr. A', sub: 'With the Boston Jr. Rangers' },
          { when: 'Fall 2026', y: 2026.7, t: 'Northern Cyclones Maroon 18U Prep' }
        ] },
        'Summer spent with goaltending coach Patrick Spano in Florida, and remote guidance during the season.'
      ] }
    ]
  };

  C['team-history'] = {
    lede: 'I started my hockey career in Ontario in 2014, and since then have participated in travel hockey across Canada and the United States. I was initially registered with Hockey Canada before moving to Florida in 2019.',
    where: 'Ontario. Florida. New Jersey',
    photos: [pic('hockey-crunch', [640, 960, 1135], 1135, 767, 'Leonardo crouched low in front of a red net in a navy Tampa Bay Crunch jersey, blue and white pads, and a white mask, with the puck in the air to one side', 'In goal in a Tampa Bay Crunch jersey.')],
    sections: [
      { p: [{ timeline: [
        { when: 'From 2014', y: 2014, to: 2015, t: 'House league', sub: 'Ontario', p: 'I played on house league teams before I joined the Heartland Dragons.' },
        { when: '2016', y: 2016, t: 'Heartland Dragons', sub: 'Mississauga, Ontario' },
        { when: '2017 to 2018', y: 2017, to: 2018, t: 'Brampton 45s AAA', sub: 'Ontario' },
        { when: '2019 to 2021', y: 2019, to: 2021, t: 'Florida Alliance AAA', sub: 'South Florida' },
        { when: '2022 to 2023', y: 2022, to: 2023, t: 'NJ Rockets AAA', sub: 'New Jersey' },
        { when: '2024', y: 2024, t: 'Palm Beach Breakers U16 AA', sub: 'Florida' }
      ] }] }
    ]
  };

  /* --------------------------------------------------------------- music */

  C['chamber-orchestra'] = {
    lede: 'Principal violist, 2026-27. Assistant principal, 2025-26',
    where: 'Groton, Massachusetts',
    sections: [
      { p: [
        'I have played the violin since I was six years old and the viola since I was thirteen; I currently study with Dorcas McCall at Groton and Alberto Zilberstein in Florida. At a student recital in spring 2026, I performed the first movement of William Walton’s *Viola Concerto*, and I am working on the second and third movements. My repertoire also includes Béla Bartók’s *Viola Concerto*, Henri Casadesus’s *Viola Concerto in C minor* in the style of Johann Christian Bach, and Johann Sebastian Bach’s *Cello Suite No. 1 in G major*, BWV 1007.'
      ] }
    ]
  };

  C['select-chamber'] = {
    lede: 'Viola, in ensembles formed through Select Chamber Music',
    sections: [
      { p: [
        { timeline: [
          { when: 'Fall 2025', at: 'Fall 2025', y: 2025.75, t: 'Amy Beach', sub: '*Theme and Variations for Flute and String Quartet*, Op. 80',
            p: 'Four other musicians and I performed this one.' },
          { when: 'Winter', at: 'Winter', y: 2025.95, t: 'Wolfgang Amadeus Mozart', sub: '*String Quintet No. 4 in G minor*, K. 516',
            p: 'A separate group I was in performed this viola quintet.' },
          { when: 'Spring 2026', at: 'Spring 2026', y: 2026.3, t: 'Antonín Dvořák', sub: '*String Quartet No. 12 in F major*, Op. 96, B. 179, known as the “American” Quartet',
            p: 'Three other musicians and I performed the first movement at an assisted-living community, Revisit Day Chapel, and the spring concerts.' },
          { when: 'Fall 2026', at: 'Fall 2026', y: 2026.75, t: 'Felix Mendelssohn', sub: 'Capriccio, Op. 81 No. 3: Andante con moto and Allegro fugato, assai vivace',
            p: 'The group from the spring, first the Amora Quartet and now the Vida Quartet, completed this one in the fall.' },
          { when: 'Now', at: 'Now', y: 2026.95, t: 'Ludwig van Beethoven', sub: '*String Quartet No. 9 in C major*, Op. 59 No. 3',
            p: 'The Vida Quartet is now working on this one.' }
        ] },
        'Since joining Select Chamber Music, I have built a substantial repertoire of ensemble pieces. I have also performed Leroy Anderson’s *Jazz Pizzicato* and am now working on the storm from Ludwig van Beethoven’s *Symphony No. 6*, known as the “Pastoral.”'
      ] }
    ]
  };

  C['arrangement'] = {
    // (no lede: the entry's short line)
    sections: [
      { p: ['I arranged “The Phantom of the Opera” for the OCAPEX string quartet, and the quartet performed it several times in 2025 and a few times in 2026. Future plans include “Summer” from Antonio Vivaldi’s *The Four Seasons* (Violin Concerto in G minor, RV 315).'] }
    ]
  };

  C['maqupellas'] = {
    // (no lede: the entry's short line)
    where: 'Groton School',
    sections: [
      { p: ['I auditioned in 2026 and joined as a baritone. We have performed for trustees, parents, and students. Our repertoire includes “Mr. Blue Sky,” “Put Your Records On,” and “God Rest Ye Merry, Gentlemen.” Since coming to Groton, I have also discovered a passion for singing, performing at open mics (“Pink Pony Club,” “Starman,” “Just the Way You Are,” “Bad Romance,” and “Don’t Stop Me Now”) and taking vocal lessons with Junhan Choi. I have started making covers, including a full vocal recording of “Silent Night.”'] }
    ],
    links: [ // his address, as a link: never an embed (no requests to other sites)
      { href: 'https://youtube.com/shorts/LC_BXVlT_vo', t: 'Silent Night, full vocal recording', host: 'youtube.com' }
    ]
  };

  C['carnegie-hall'] = {
    lede: 'NY Classical Debut Awards winners’ concert. Violin',
    sections: [
      { p: ['I performed the first movement (I. Prelude, Allegro moderato) of Max Bruch’s *Violin Concerto No. 1 in G minor*, Op. 26, with my brother Adriano Carvalho accompanying me on the piano.'] }
    ]
  };

  C['florida-youth-orchestra'] = {
    // (no lede: the timeline has the orchestras and the seats)
    sections: [
      { p: [
        { timeline: [
          { when: '2020 and 2021', y: 2020, to: 2021, t: 'Repertoire Orchestra', sub: 'Violin' },
          { when: '2022', y: 2022, t: 'Symphony Orchestra', sub: 'First violin' },
          { when: '2023 to 2024', y: 2023, to: 2024, t: 'Principal Orchestra', sub: 'Second violin' }
        ] },
        'I played in Florida Youth Orchestra for four years. I also participated in recitals for viola teacher Alberto Zilberstein and for violin teacher Huifang Chen.'
      ] }
    ]
  };

  C['competitions'] = {
    sections: [
      { p: [{ timeline: [ // his two lists, "Competitions and festivals" and "Musical experience", in one: every detail of both, nothing twice
        { when: '2019', y: 2019, t: 'Peel Music Festival', sub: 'Violin winner' },
        { when: '2020 to 2024', y: 2020, to: 2024, t: 'Florida Youth Orchestra', sub: 'Violin',
          p: 'Repertoire Orchestra in 2020 and 2021; Symphony Orchestra, first violin, in 2022; and Principal Orchestra, second violin, in 2023 and 2024.' },
        { when: '2023', y: 2023, t: 'All-State and All-County', sub: 'Viola',
          p: 'First stand in the Florida All-State Orchestra (grades 9 to 10), and second stand in the Palm Beach All-County Orchestra.' },
        { when: '2024', y: 2024.1, t: 'All-State and All-County', sub: 'Viola',
          p: 'Second stand in both the Florida All-State Orchestra (grades 9 to 10) and the Palm Beach All-County Orchestra.' },
        { when: '2024', y: 2024.2, t: 'FFMC State Junior Convention', sub: 'Florida Federation of Music Clubs',
          p: 'Three first places: string quartet, Difficulty I; viola concerto, Junior III; and viola solo, Advanced II.' },
        { when: '2025', y: 2025.1, t: 'FFMC State Junior Convention', sub: 'Florida Federation of Music Clubs',
          p: 'Two first places: viola sight-playing, Advanced II; and violin-viola duet, Difficulty II.' },
        { when: '2025', y: 2025.2, t: 'Charleston International Music Competition', sub: 'Winner',
          p: 'Wolfgang Amadeus Mozart’s *Piano Quartet No. 1 in G minor*, K. 478, and the Handel-Halvorsen Passacaglia for violin and viola.' },
        { when: 'November 2025', y: 2025.85, t: 'NY Classical Debut Awards', sub: 'Violin concerto',
          p: 'I played in the winners’ concert at Carnegie Hall.' }
      ] }] }
    ]
  };

  /* ------------------------------------------------------------ research */

  C['aducanumab'] = {
    short: true, // his short line too, under the lede: the prize is named only there
    lede: 'A comparative pharmacovigilance analysis of FDA adverse-event reports.',
    paper: 'Amyloid-Related Imaging Abnormalities Dominate Aducanumab’s Complete Post-Marketing Record: A Comparative Pharmacovigilance Analysis',
    note: [{ b: 'What this is.' }, ' A pharmacovigilance analysis of adverse-event reports submitted to the FDA. I performed the analysis and wrote the paper as independent work, with Dr. Sujata K. Bhatia of Harvard University advising on background research, methodology, and presentation.'],
    sections: [
      { h: 'Abstract', p: [
        'Aducanumab (Aduhelm) was the first Alzheimer’s therapy approved for the disease’s pathology rather than its symptoms. It received accelerated approval in 2021 over the advice of the FDA’s own advisory committee, and Biogen withdrew it in 2024. I analyzed every adverse-event case filed for it in the FDA’s public dashboard, 486 cases received between 2016 and 2024, and repeated the procedure for its successors lecanemab and donanemab.',
        'Of the 486 cases, 266 (54.7%) were serious, including 29 deaths (6.0%). Five amyloid-related imaging abnormality (ARIA) terms accounted for 253 reaction entries in 181 unique cases, 37.2% of the record. Reports were split almost evenly by sex, against a disease population that is mostly women. ARIA cases were reported by healthcare professionals far more often than other cases, 69.6% against 48.2%, and reporting volume followed the drug’s commercial life cycle rather than staying constant. Against lecanemab (25.7%) and donanemab (34.0%), aducanumab carried the largest ARIA share of the three.'
      ] },
      { h: 'Question', p: [
        'Pharmacovigilance is the part of a drug’s life that begins after the trials end, including detecting, assessing, and understanding adverse effects once a medicine is in ordinary use. Adverse-event reporting systems, such as the FDA’s AEMS, are the main source of data. Aducanumab is an interesting case because its entire commercial life, from first reports to withdrawal, is now closed, while two antibodies with the same mechanism and the same principal toxicity are in growing use.',
        'I set four hypotheses before pulling the data. First, ARIA-related terms would dominate the reported profile. Second, women would account for the majority of reports overall and of ARIA reports specifically, because both the disease population and adverse-drug-reaction reporting in general are female-predominant. Third, ARIA cases would be reported disproportionately by healthcare professionals, because ARIA is detected on MRI rather than felt as a symptom. Fourth, reporting volume would track the drug’s regulatory and commercial life cycle rather than remain constant.',
        'My interest in this drug started with my grandfather, who passed from Alzheimer’s disease in 2025.'
      ] },
      { h: 'Method', p: [
        'I gathered the data from the FDA Adverse Event Monitoring System Public Dashboard on August 31, 2026. The dashboard is refreshed daily, so every count is bound to that retrieval date. I searched two names for the same antibody, “Aducanumab” and “Aducanumab-Avwa”, the generic and nonproprietary names reports may be filed under, and recorded the summary statistics, the data table, and the time-trend chart.',
        'Using the dashboard’s reaction-types view, I selected the five terms compatible with ARIA: ARIA-E, ARIA-H, cerebral haemorrhage, unspecified ARIA, and superficial siderosis of the central nervous system. Those terms together form the ARIA subset, and their case counts, demographics, and outcomes were compared with the rest of the record. All counts are unique cases as marked by the dashboard; one case can carry more than one reaction term. I replicated the sex-distribution and reaction-type results for lecanemab (“Lecanemab”, “Lecanemab-Irmb”) and donanemab (“Donanemab”, “Donanemab-Azbt”).',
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
        'The comparison with the database as a whole runs the other way: aducanumab’s serious and fatal share (54.7%) was lower than the 63.3% across all products (z = −3.92, p < .001). That is not evidence that the drug is safer. It reflects a reporting stream with a large share of non-serious, MRI-detected ARIA findings.'
      ] },
      { h: 'Limitations', p: [
        'The limits are mostly those of spontaneous reporting, and the FDA attaches them to every dashboard query. A report does not establish that the drug caused the event. Reports can be duplicated, incomplete, or unverified, and one patient can appear more than once. Because the size of the exposed population is unknown, neither incidence rates nor between-drug risk comparisons can be computed from report counts. Under-reporting is substantial and uneven: asymptomatic, MRI-detected ARIA is captured only when a clinician chooses to file it, so the ARIA proportions here are far below trial incidence and must not be read as real-world rates.',
        'Sex was unspecified in 8.8% of aducanumab cases, and more often for lecanemab (10.1%) and donanemab (19.8%), which widens the uncertainty of the sex comparisons. With these case counts the sex analysis has limited power to detect a difference. The successor profiles are moving targets on a dashboard refreshed daily. And the dashboard does not distinguish spontaneous from study-derived reports, so the near-even sex split cannot be separated from the composition of the treated population.',
        ['Reporting patterns alone cannot establish causation or compare the drugs’ clinical safety. ', { a: 'https://www.fda.gov/drugs/fdas-adverse-event-reporting-system-faers/fda-adverse-event-reporting-system-faers-public-dashboard', t: 'The FDA’s guidance on interpreting adverse-event reports' }, ' is the reference for how these numbers should and should not be read.']
      ] }
    ],
    facts: [
      ['Type', 'Independent research, sole author'],
      ['Year', '2026'],
      ['Advisor', 'Dr. Sujata K. Bhatia, Harvard University'],
      ['Status', 'Published in *Scholarly Review Journal*, Scholarly Debut (Equinox 2026), October 30, 2026'],
      ['Data', 'FDA Adverse Event Monitoring System (AEMS) Public Dashboard, retrieved August 31, 2026'],
      ['Tools', 'Python, SciPy']
    ],
    tables: [
      { h: 'The record in numbers',
        p: ['The values shown below are as printed in the manuscript, describing only the results of submitted reports.'],
        items: [
          { caption: 'Table 1. The three antibodies in the AEMS Public Dashboard, retrieved August 31, 2026. Lecanemab and donanemab remain in active use, so their counts are dynamic.',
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
          { caption: 'Table 2. Unique adverse-event cases for aducanumab by year received. The 2022 peak is the first full year of clinical use after the June 2021 approval; there are no cases after 2024.',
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
    links: [
      { href: 'https://www.scholarlyreview.org/article/172218-amyloid-related-imaging-abnormalities-dominate-aducanumab-s-complete-post-marketing-record-a-comparative-pharmacovigilance-analysis', t: 'The paper in Scholarly Review Journal', host: 'scholarlyreview.org' }
    ],
    refs: {
      p: [['Published paper. Carvalho, Leonardo. “Amyloid-Related Imaging Abnormalities Dominate Aducanumab’s Complete Post-Marketing Record: A Comparative Pharmacovigilance Analysis.” *Scholarly Review Journal*, Scholarly Debut (Equinox 2026). ', { a: 'https://doi.org/10.70121/001c.172218', t: 'doi:10.70121/001c.172218' }]],
      list: [
        ['U.S. Food and Drug Administration. ', { a: 'https://www.fda.gov/safety/fda-adverse-event-monitoring-system-aems', t: 'FDA Adverse Event Monitoring System (AEMS)' }, ', March 11, 2026.'],
        ['Salloway S, et al. Amyloid-related imaging abnormalities in 2 phase 3 studies evaluating aducanumab in patients with early Alzheimer disease. *JAMA Neurology*, 2022;79(1):13-21. ', { a: 'https://doi.org/10.1001/jamaneurol.2021.4161', t: 'doi:10.1001/jamaneurol.2021.4161' }],
        ['Alexander GC, et al. Revisiting FDA approval of aducanumab. *New England Journal of Medicine*, 2021;385(9):769-771. ', { a: 'https://doi.org/10.1056/NEJMp2110468', t: 'doi:10.1056/NEJMp2110468' }],
        ['Huang J, Long X, Chen C. A real-world safety surveillance study of aducanumab through the FDA Adverse Event Reporting System. *Frontiers in Pharmacology*, 2025;16:1522058. ', { a: 'https://doi.org/10.3389/fphar.2025.1522058', t: 'doi:10.3389/fphar.2025.1522058' }],
        ['Hartnell NR, Wilson JP. Replication of the Weber effect using postmarketing adverse event reports voluntarily submitted to the United States Food and Drug Administration. *Pharmacotherapy*, 2004;24(6):743-749. ', { a: 'https://doi.org/10.1592/phco.24.8.743.36068', t: 'doi:10.1592/phco.24.8.743.36068' }],
        ['Pariente A, et al. Impact of safety alerts on measures of disproportionality in spontaneous reporting databases: the notoriety bias. *Drug Safety*, 2007;30(10):891-898. ', { a: 'https://doi.org/10.2165/00002018-200730100-00007', t: 'doi:10.2165/00002018-200730100-00007' }],
        ['Watson S, Caster O, Rochon PA, den Ruijter H. Reported adverse drug reactions in women and men: aggregated evidence from globally collected individual case reports during half a century. *EClinicalMedicine*, 2019;17:100188. ', { a: 'https://doi.org/10.1016/j.eclinm.2019.10.001', t: 'doi:10.1016/j.eclinm.2019.10.001' }],
        ['Alzheimer’s Association. 2025 Alzheimer’s disease facts and figures. *Alzheimer’s & Dementia*, 2025;21(4):e70235. ', { a: 'https://doi.org/10.1002/alz.70235', t: 'doi:10.1002/alz.70235' }],
        ['van Dyck CH, et al. Lecanemab in early Alzheimer’s disease. *New England Journal of Medicine*, 2023;388(1):9-21. ', { a: 'https://doi.org/10.1056/NEJMoa2212948', t: 'doi:10.1056/NEJMoa2212948' }],
        ['Sims JR, et al. Donanemab in early symptomatic Alzheimer disease: the TRAILBLAZER-ALZ 2 randomized clinical trial. *JAMA*, 2023;330(6):512-527. ', { a: 'https://doi.org/10.1001/jama.2023.13239', t: 'doi:10.1001/jama.2023.13239' }]
      ]
    }
  };

  C['genuvalens'] = {
    lede: 'A knee-exoskeleton project for ACL-reconstruction rehabilitation, beginning with an assist-as-needed design and simulation.',
    note: [{ b: 'What this is.' }, ' The results below come from the original design study and simplified simulation, which used a prescribed recovery curve. They are model results, not patient outcomes. Nothing physical exists yet. Building the exoskeleton, testing the hardware, and validating it clinically all come later.'],
    photos: [
      { src: IMG + 'genuvalens-hardware-1000.webp', srcset: IMG + 'genuvalens-hardware-1000.webp 1000w, ' + IMG + 'genuvalens-hardware-1600.webp 1600w', w: 1000, h: 496,
        thumb: { src: IMG + 'genuvalens-hardware-crop-640.webp', w: 640, h: 427 }, // the home card's crop of the same sketch
        alt: 'Hand-drawn sketch of a leg wearing the exoskeleton, with ten numbered callouts: thigh cuff, shank cuff, sagittal knee hinge, electric quasi-direct-drive motor with a gearbox of ten to one or less, spring deflection, absolute encoder, mechanical hard stop, quick-release disengage, battery, and pressure-sensing insoles',
        caption: 'Figure 1. Sketched component layout in a neutral standing pose, drawn by hand. Ten callouts: thigh cuff, shank cuff, sagittal knee hinge, quasi-direct-drive motor with gearbox, spring deflection, absolute encoder, mechanical hard stop, quick-release disengage, battery, and pressure-sensing insoles.' },
      { src: IMG + 'genuvalens-control-1000.webp', srcset: IMG + 'genuvalens-control-1000.webp 1000w, ' + IMG + 'genuvalens-control-1800.webp 1800w', w: 1000, h: 518,
        alt: 'Block diagram of the Genuvalens control architecture: sensing feeds signal processing, then a logistic-regression classifier and an 85 percent confidence gate choose a gain set for the impedance control law, which passes through a safety layer to the actuator and the one-degree-of-freedom plant; an asymmetry estimator and a trajectory generator feed the control law, and a dashed offline-training block produces the classifier',
        caption: 'Figure 2. Control architecture. Filtered angle and velocity enter the control law and the classifier; the classifier’s probability passes an 85% confidence gate that selects the gain set for that time step. The hard stop, the torque ceiling, and the stiff default are three independent safety layers. Two feedback paths close the loop: the joint state each time step, and the previous step’s delivered torque into the asymmetry estimator. The dashed block is the offline training.' },
      { src: IMG + 'genuvalens-capacity-800.webp', srcset: IMG + 'genuvalens-capacity-800.webp 800w, ' + IMG + 'genuvalens-capacity-1200.webp 1200w', w: 800, h: 426,
        alt: 'Line chart of quadriceps limb symmetry index from three to six months after ACL reconstruction: the simulated capacity input rises from 50 to 70 percent in five steps, between a published closed-kinetic-chain curve from 47 to 62 percent and an early open-kinetic-chain curve from 76 to 91 percent, with the 90 percent return-to-sport threshold marked',
        caption: 'Figure 3. The single scripted input against published quadriceps symmetry after reconstruction. The simulated 50% to 70% ramp sits inside the closed-kinetic-chain band; five repetitions compressed into three months is not a clinically plausible rate.' },
      { src: IMG + 'genuvalens-deficit-800.webp', srcset: IMG + 'genuvalens-deficit-800.webp 800w, ' + IMG + 'genuvalens-deficit-1200.webp 1200w', w: 800, h: 440,
        alt: 'Line chart of quadriceps deficit remaining from three to six months under conventional and accelerated rehabilitation, with a flat band marking what a fixed-assist device keeps delivering, labeled under-assisted above it and over-assisted below',
        caption: 'Figure 4. Why fixed assistance is the wrong shape: the deficit falls over months while a fixed device keeps delivering the same torque, under-assisting early and over-assisting late.' },
      { src: IMG + 'genuvalens-results-800.webp', srcset: IMG + 'genuvalens-results-800.webp 800w, ' + IMG + 'genuvalens-results-1200.webp 1200w', w: 800, h: 1104,
        alt: 'Four stacked plots over a two-second repetition: knee angle for no support, fixed support, adaptive, and the target; assistive torque, with the fixed schedule as a smooth arc and the adaptive trace wandering around ten newton meters; the stiffness gain switching between 60 and 90; and classifier confidence against the 0.85 and 0.15 gate lines',
        caption: 'Figure 5. First repetition, all three conditions. (a) Knee angle against target. (b) Assistive torque: the fixed schedule against the adaptive trace, whose wander is the residual velocity noise. (c) Stiffness gain selected by the gate. (d) Classifier confidence with the 0.85 and 0.15 boundaries.' }
    ],
    sections: [
      { h: 'Abstract', p: [
        'Quadriceps weakness is the longest-lasting deficit after anterior cruciate ligament (ACL) reconstruction and one of the deficits most associated with re-injury on return to sport. The original Genuvalens model was a single-joint knee exoskeleton that provided extension assistance in proportion to continuously measured loading asymmetry between the two legs, so that assistance tapered as the reconstructed leg recovered.',
        'The design is an electric quasi-direct-drive actuator with a series elastic element that doubles as a torque sensor, an absolute knee-angle encoder, and pressure-sensing insoles under both feet. The controller is impedance control about a time-dependent equilibrium, with an assistance term proportional to the measured asymmetry and three independent safety layers. A logistic-regression classifier reads knee angle and angular velocity and predicts the probability that the athlete is in the rise phase of a squat; a confidence gate turns that probability into the gain set used at each time step. I simulated a two-leg squat-to-stand movement over five repetitions under three conditions. Adaptive assistance reached 98.0% of the target extension at a peak of 3.6 N·m of athlete torque, against 87.2% and 9.6 N·m with no support and 113.9% and 23.3 N·m with fixed support, and its assistance fell 11.8% across the repetitions with no scheduled decline in the code.'
      ] },
      { h: 'Question', p: [
        'Reconstruction repairs the ligament. It does not repair the quadriceps inhibition around it, a protective neurological response that suppresses the muscle through rehabilitation and beyond. A passive brace limits movement without adding any torque. A fixed-assistance device can fill the torque gap, but the amount that is right at three months is over-assistance at six, and an athlete who is helped too much does not rebuild the strength that protects the knee.',
        'So the design question is how much to help, and when to take the help away. I play three sports that all load the legs, and rehabilitation is the part I wanted to work on. The name comes from genu, the knee.'
      ] },
      { h: 'Method', p: [
        [{ b: 'Plant.' }, ' A one-degree-of-freedom knee integrated with forward Euler at 0.01 s, with a range of motion from 0 to 80 degrees of extension. Only the reconstructed leg’s torque deficit is a scripted input, a capacity ramp from 50% to 70% across the five repetitions anchored to published quadriceps symmetry after ACL reconstruction. Knee angle, velocity, loading state, and assistance are all computed by the simulation each time step.'],
        [{ b: 'Sensing.' }, ' An absolute encoder on the hinge axis gives the knee angle, modeled with Gaussian noise of 0.015 rad. There is no velocity sensor: angular velocity is differentiated from the angle after a 14-point moving-average filter, to avoid derivative kick. Pressure-sensing insoles give left and right ground reaction forces, from which an asymmetry estimator computes the reconstructed leg’s effective capacity.'],
        [{ b: 'Control.' }, ' The torque command is an impedance law, proportional and derivative gains on the angle and velocity error to a target trajectory, plus an assistance term equal to a gain times the measured asymmetry. A logistic-regression classifier trained offline on the simulator’s own output (three conditions, five repetitions, 200 steps, 3,000 samples, a 75/25 stratified split) outputs the probability of rising; an 85% confidence gate selects one of two gain sets, a softer set for a confident rise and a stiffer set otherwise, because stiffer is safer. Three safety layers act independently: the command is clipped to a maximum torque, the device is extension-only, and a mechanical hard stop bounds the range. The actuator rating, 15 N·m continuous and 40 N·m peak, was set from the simulation’s own torque history.'],
        [{ b: 'Experiments.' }, ' Three assistance conditions, none, fixed, and adaptive, ran through the same plant with the same random seed. A separate sensor study ran the adaptive controller with ideal, unfiltered, and filtered angle sensing to measure what the filter is worth rather than assert it.']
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
    facts: [
      ['Type', 'Individual knee-exoskeleton design project; initial design study and simulation'],
      ['When', 'Summer 2026; presented August 23, 2026'],
      ['Guidance', 'Dr. Aaron Young and doctoral student Dongho Park, EPIC Lab, Georgia Tech'],
      ['Deliverables', 'Seven-page IEEE-format report, five figures, and two tables; a Colab simulation; and a hand-drawn hardware layout'],
      ['Tools', 'Python, NumPy, SciPy, scikit-learn, Google Colab']
    ],
    tables: [
      { items: [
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
    refs: {
      p: ['Report. Genuvalens: An Assist-as-Needed Knee Exoskeleton for ACL-Reconstruction Rehabilitation. Leonardo Carvalho, IEEE format, August 2026. Presented August 23, 2026.'],
      list: [
        ['Herzog MM, et al. Trends in incidence of ACL reconstruction and concomitant procedures among commercially insured individuals in the United States, 2002-2014. *Sports Health*, 2018;10(6):523-531. ', { a: 'https://doi.org/10.1177/1941738118803616', t: 'doi:10.1177/1941738118803616' }],
        ['Barfod KW, et al. Knee extensor strength and hop test performance following anterior cruciate ligament reconstruction. *The Knee*, 2019;26(1):149-154. ', { a: 'https://doi.org/10.1016/j.knee.2018.11.004', t: 'doi:10.1016/j.knee.2018.11.004' }],
        ['Schilaty ND, et al. Arthrogenic muscle inhibition manifests in thigh musculature motor unit characteristics after anterior cruciate ligament injury. *European Journal of Sport Science*, 2023;23(5):840-850. ', { a: 'https://doi.org/10.1080/17461391.2022.2056520', t: 'doi:10.1080/17461391.2022.2056520' }],
        ['Grindem H, et al. Simple decision rules can reduce reinjury risk by 84% after ACL reconstruction: the Delaware-Oslo ACL cohort study. *British Journal of Sports Medicine*, 2016;50(13):804-808. ', { a: 'https://doi.org/10.1136/bjsports-2016-096031', t: 'doi:10.1136/bjsports-2016-096031' }],
        ['Forelli F, et al. Evaluation of muscle strength and graft laxity with early open kinetic chain exercise after ACL reconstruction: a cohort study. *Orthopaedic Journal of Sports Medicine*, 2023;11(6). ', { a: 'https://doi.org/10.1177/23259671231177594', t: 'doi:10.1177/23259671231177594' }],
        ['Maggioni S, et al. Assessing walking ability using a robotic gait trainer: opportunities and limitations of assist-as-needed control in spinal cord injury. *Journal of NeuroEngineering and Rehabilitation*, 2023;20:121. ', { a: 'https://doi.org/10.1186/s12984-023-01226-4', t: 'doi:10.1186/s12984-023-01226-4' }],
        ['Young AJ, Ferris DP. State of the art and future directions for lower limb robotic exoskeletons. *IEEE Transactions on Neural Systems and Rehabilitation Engineering*, 2017;25(2):171-182. ', { a: 'https://doi.org/10.1109/TNSRE.2016.2521160', t: 'doi:10.1109/TNSRE.2016.2521160' }],
        ['Brunst C, et al. Return-to-sport quadriceps strength symmetry impacts 5-year cartilage integrity after anterior cruciate ligament reconstruction. *Journal of Orthopaedic Research*, 2022;40(1):285-294. ', { a: 'https://doi.org/10.1002/jor.25029', t: 'doi:10.1002/jor.25029' }]
      ]
    }
  };

  /* ------------------------------------------------------------ projects */

  C['loquar'] = {
    lede: 'A language-learning web app that teaches through conversation in an open world. The method of learning involves intensive cultural context, which allows users to learn what they need and enjoy about Chinese culture, language, and history rather than unnecessary flashcards and random sentences. Through AI-generated videos and an AI chatbot, Loquar gives everything users will need to prepare themselves for their goals at all levels of experience.',
    note: [{ b: 'About the screenshots.' }, ' They show the landing page at loquar.app. Loquar itself is still in development.'],
    photos: [
      { src: IMG + 'loquar-city-960.webp', srcset: IMG + 'loquar-city-640.webp 640w, ' + IMG + 'loquar-city-960.webp 960w, ' + IMG + 'loquar-city-1440.webp 1440w', w: 960, h: 600,
        alt: 'Loquar landing page: a drawn city on an island in the clouds, at night, with its districts named in English and Chinese: Hotspot, Film City, Neon Quarter, Transit Hub, Food Alley, Style Street, and Residence',
        caption: 'The city and its districts. Landing page, screenshot.' },
      { src: IMG + 'loquar-line-960.webp', srcset: IMG + 'loquar-line-640.webp 640w, ' + IMG + 'loquar-line-960.webp 960w, ' + IMG + 'loquar-line-1440.webp 1440w', w: 960, h: 600,
        alt: 'Loquar landing page section titled “Say your first line.”: a video of Lin Xia asking 我今天怎么样? (How do I look today?), above word cards to put in order for the answer',
        caption: '“Say your first line.” Landing page, screenshot.' },
      { src: IMG + 'loquar-ask-960.webp', srcset: IMG + 'loquar-ask-640.webp 640w, ' + IMG + 'loquar-ask-960.webp 960w, ' + IMG + 'loquar-ask-1440.webp 1440w', w: 960, h: 600,
        alt: 'Loquar landing page section titled “Ask anything, anytime.”: a sample chat in which Loquar explains that 离谱 means ridiculous, way over the top',
        caption: '“Ask anything, anytime.” Landing page, screenshot.' }
    ],
    sections: [
      { h: 'Problem', p: [
        'Most language apps teach from flashcards and games. I grew up speaking Mandarin at home, and I learned it by needing it, because I learned words with the situations that required them. Loquar is built on that idea by placing the learner where language is necessary, and letting the language come from their objectives, a method researchers call comprehensible input.'
      ] },
      { h: 'Approach', p: [
        'Loquar is an open world rather than a sequence of story events. The product opens as a city, creating a world of scenes, scenarios, and locations that users can explore to learn what they need and want. Through visual and auditory information, users learn to associate ideas and objects in the context where they’re needed.'
      ] },
      { h: 'Implementation', p: [
        'I am responsible for implementing the systems, the interface, and the code, and for the microinteractions that make an app pleasant to use.'
      ] },
      { h: 'Current state', p: [
        ['Loquar is live at ', { a: 'https://loquar.app', t: 'loquar.app' }, ', and you can use it now. It’s still in development: the initial release is coming soon, and the full release will come later.']
      ] }
    ],
    facts: [
      ['Type', 'Product. Language-learning web app'],
      ['Role', 'Co-founder and CTO: systems, interface design, and code'],
      ['Team', 'Co-founded with friends'],
      ['First language', 'Mandarin'],
      ['Status', 'In development. Live at loquar.app, with the initial release soon and the full release later']
    ],
    links: [
      { href: 'https://loquar.app', t: 'loquar.app', host: 'loquar.app' }
    ]
  };

  C['daedalus'] = {
    lede: 'A cooperative survival-horror game set in a changing labyrinth.',
    photos: [pic('daedalus-creature', [640, 960, 1600], 1600, 900, 'A player in a knit hat and a backpack, seen from behind, holds up a lantern in a tall stone passage; a dark creature with four torn wings, long barbed tentacles, and a glowing teal head hangs in the air ahead', 'A player with a lantern, and one of the creatures.')],
    note: [{ b: 'Not released yet.' }, ' There is no gameplay to show so far.'],
    sections: [
      { h: 'Premise', p: [
        'A first-person cooperative survival-horror game for two to six players, set inside the Labyrinth as Daedalus’s still-running machine. Players are meant to need each other: the game is built so that isolation is what it punishes.'
      ] },
      { h: 'Approach', p: [
        'We wrote a full design document before building: the systems, a bestiary, the items, and a story with two endings. The rule for all of it is to show rather than tell. Every mechanic has a cause in the fiction, and the dread is meant to come from scale and wrongness rather than speed.'
      ] },
      { h: 'Interaction system', p: [
        'Cooperation is the core interaction: parts of the labyrinth need more than one pair of hands, and the labyrinth itself changes. Map sketches, more creature concepts, and a short loop of a two-player mechanism will be added here once they can be shown.'
      ] },
      { h: 'Implementation', p: [
        'Built on Roblox. I am the main builder; design and implementation are shared across the three of us as the project develops.'
      ] },
      { h: 'Current state', p: [
        'Daedalus is in early development, and we’re working toward an alpha release. No release date has been announced.'
      ] }
    ],
    facts: [
      ['Type', 'Product. Cooperative game'],
      ['Role', 'Main builder: design and implementation'],
      ['Team', 'Three people, under the studio name Gompurkle. Roles shift to whatever the week needs'],
      ['Platform', 'Roblox'],
      ['Status', 'Working toward an alpha']
    ]
  };

  C['robotics'] = {
    // (no lede: the entry's short line)
    photos: [
      pic('ftc-robot', [640, 960, 1390], 1390, 1737, 'A robot on a black cart: a metal frame on yellow and black wheels, two tall lifts leaning back, a white arm at the front, red and black wires, and the team number 16759 on a blue plate', 'Our FTC robot, team 16759.'),
      pic('drill-press', [640, 960, 1250], 1250, 1562, 'Leonardo in safety glasses at an orange and black drill press, holding a clamped piece of wood under the bit', 'At the drill press, working on the wood for my CO2 car.'),
      pic('co2-car', [640, 960, 1312], 1312, 1640, 'A narrow wooden car seen from above on a red tartan cloth, painted like a cola bottle: a red tip, a dark brown body, a red label with Coca Cola lettered on it by hand, two small pink wheels at the front, and two wide black wheels at the back', 'My CO2 car, painted like a cola bottle.'),
      pic('marble-sorter', [640, 960, 1440], 1440, 1800, 'A marble sorter on a desk: an orange funnel above a sloping track on a perforated metal board, three red cups under the track, and a small controller with its wires in front', 'My marble sorter.')
    ],
    sections: [
      { p: [{ timeline: [
        { when: '2021', y: 2021, t: 'VEX Robotics', sub: 'Python' },
        { when: '2023-24', y: 2023.7, to: 2024, t: 'Introduction to Engineering Design', sub: 'Project Lead The Way, ninth grade',
          p: 'I learned the fundamentals of CAD and worked on projects like a Rube Goldberg machine.' },
        { when: '2024', y: 2024.2, t: 'FIRST Impact Award', sub: 'FRC 5472 Wyld Stallyns',
          p: 'Our FRC team won it at the Tallahassee regional championship.' },
        { when: '2024-25', y: 2024.7, to: 2025, t: 'Principles of Engineering', sub: 'Project Lead The Way',
          p: 'I made the CO2 car, the marble sorter, and more.' },
        { when: '2025', y: 2025.3, t: 'American Rocketry Challenge', sub: 'American Heritage School',
          p: 'I built the rocket with others at school. The team did not qualify for nationals.' }
      ], open: 2 }] },   // the award
      { h: 'FRC and FTC', p: [
        'FRC 5472 Wyld Stallyns. FTC 16759 Wyld Stallyns Untamed.',
        'On both teams, I programmed the autonomous part and the end effector in Java and did basic mechanical work. On the FTC team, I also did electrical work.'
      ] },
      { h: 'Engineering classes', p: [
        'I took two Project Lead The Way courses at school, Introduction to Engineering Design and Principles of Engineering, and got college credit for both through the Rochester Institute of Technology.'
      ] }
    ]
  };

  /* ------------------------------------------------------------- service */

  C['freecode'] = {
    lede: 'Free coding classes for children who do not have access to them.',
    where: 'Nova Southeastern University’s Alvin Sherman Library',
    photos: [
      pic('freecode-teaching', [640, 960, 1269], 1269, 1586, 'Leonardo in a black polo leaning over a table to help a student in a yellow shirt with code on a laptop, with the lesson’s Python on the screen behind them', 'Helping a student with Python.'),
      pic('freecode-team', [640, 960, 1440], 1440, 1080, 'The student team in black polos around a long white table, with Leonardo at the far end beside a laptop, speaking', 'Talking with the student team.'),
      pic('freecode-group', [640, 960], 960, 720, 'The students and the team standing together in a hallway of the library, beside a sign that welcomes them to FreeCode Juniors', 'The students and the team at the library.')
    ],
    sections: [
      { h: 'What it is', p: [
        'FreeCode Juniors is a nonprofit branch that offers free classes in Scratch and Python for children aged eight and up who do not have access to those resources or cannot get to them. Sessions are held roughly every two weeks, in person at Nova Southeastern University’s Alvin Sherman Library.'
      ] },
      { h: 'How far it has come', p: [
        'Across the first four sessions the program reached more than 40 students, and I taught around ten of them myself. Classes grew from three or four participants to six to ten.'
      ] },
      { h: 'My role', p: [
        'I help teach, organize the sessions, and support the student team. From Groton I teach remotely and coordinate the program.'
      ] }
    ],
    facts: [
      ['Type', 'Community. Free coding classes'],
      ['Role', 'Co-founder and instructor'],
      ['Where', 'Nova Southeastern University’s Alvin Sherman Library, roughly biweekly, in person'],
      ['Under', 'UStartTeaching, a nonprofit that gives student projects structure'],
      ['Since', 'June 2026']
    ]
  };

  C['congressional-award'] = {
    // (no lede: the entry's short line)
    sections: [
      { p: [
        'Recorded activities as of August 31, 2025: 232 hours of voluntary public service, 163.5 hours of personal development, 251.75 hours of physical fitness, and a three-day, two-night expedition in the Florida Keys. The minimum participation period for Silver is expected to be reached in February 2027. Logged hours do not by themselves constitute an awarded medal.'
      ] }
    ]
  };

  C['imagina'] = {
    lede: 'Volunteer. Junior Ambassador since August 2026',
    sections: [
      { p: [
        'I help manage an inventory of around 200 handmade items created by children in León, Mexico, for fundraising auctions that support music and education programs, and I supported promotion and fundraising for The Sound of Giving, which was streamed to the children in León.'
      ] }
    ]
  };

  C['ocapex'] = {
    lede: 'A student-led music nonprofit that brings live performances to the people who cannot come to the concert hall.',
    where: 'South Florida and Groton, Massachusetts',
    note: [{ b: 'About the numbers.' }, ' Every total on this page is organization-wide, reflecting the work of OCAPEX’s student musicians. The figures are current as of December 25, 2026.'],
    photos: [
      { pair: [
        { src: IMG + 'ocapex-site-1440.webp', srcset: IMG + 'ocapex-site-720.webp 720w, ' + IMG + 'ocapex-site-1440.webp 1440w', w: 1440, h: 900,
          alt: 'ocapex.com on a laptop screen: a violinist’s hands under the words The Sound of Giving' },
        { src: IMG + 'ocapex-phone-780.webp', srcset: IMG + 'ocapex-phone-390.webp 390w, ' + IMG + 'ocapex-phone-780.webp 780w', w: 780, h: 1688,
          alt: 'ocapex.com on a phone' }
      ], caption: 'ocapex.com, the organization’s site, on a laptop and a phone. Screenshots, September 2026.' }
    ],
    sections: [
      { h: 'What it is', p: [
        'OCAPEX is a registered 501(c)(3) led and run by students: more than seventy musicians aged 5 to 20 who bring live music to senior living communities, memory care, rehabilitation centers, hospitals, and community events across South Florida and Massachusetts. Every performance is planned, rehearsed, and led by students.',
        'The name is the values: Opportunity, Compassion, Action, Purpose, Empowerment, eXperience.'
      ] },
      { h: 'Timeline', p: [{ timeline: [
        { when: '2022', y: 2022, t: 'How it started', sub: 'South Florida',
          p: 'It began in 2022 with a visit to a senior living community that my viola teacher, Alberto Zilberstein, arranged. The residents got up out of their chairs. A few student musicians gathered after that, and the group became OCAPEX.' },
        { when: '2026', y: 2026, t: 'Massachusetts chapter',
          p: 'OCAPEX has now expanded beyond South Florida, with a Massachusetts chapter established in 2026.' },
        { when: 'April 11, 2026', y: 2026.28, t: 'Notes for Tomorrow', sub: 'Lynn University',
          p: 'This was the first of two benefit concerts in 2026 for the Imagina Children’s Foundation.' },
        { when: 'August 8, 2026', y: 2026.6, t: 'The Sound of Giving',
          p: 'Together, the two benefit concerts raised more than $13,500 for the Imagina Children’s Foundation. The Sound of Giving was live-streamed to the children in León, Mexico, whose programs it was raising money for.' }
      ] }] },
      { h: 'The calendar', p: [
        'The calendar runs all year. In South Florida, we keep returning to communities including Sunscape Boca Raton, Aston Gardens at Parkland Commons, The Arbor at Delray, Covenant Living of Florida, and Cleveland Clinic Weston Hospital. The newer Massachusetts chapter has also performed in Groton and Littleton. Two standing partners sit alongside these visits: the Ann Storck Center, which serves people with developmental disabilities of all ages, and the Imagina Children’s Foundation.'
      ] },
      { h: 'My role', p: [
        'I founded OCAPEX and have worked on contacting facilities, booking performances, coordinating musicians, preparing concert programs and promotional material, and supporting student outreach. Since starting boarding school, my day-to-day involvement has been more limited, but I remain invested in the organization and am working to become more involved as it grows. OCAPEX has been featured twice by the Asiana Post.'
      ] },
      { h: 'Imagina', p: [
        'I am also a volunteer with the Imagina Children’s Foundation. Since 2025, I have helped manage an inventory of around 200 handmade items created by children in León for fundraising auctions, and I have served as a Junior Ambassador since August 2026.'
      ] }
    ],
    facts: [
      ['Type', 'Community. Student-led music nonprofit'],
      ['Role', 'Founder and president'],
      ['Founded', '2022, South Florida'],
      ['Form', 'Registered 501(c)(3), led and run by students']
    ],
    tables: [
      { h: 'In numbers', items: [
        { caption: 'Organization-wide totals as of December 25, 2026, for the work of all OCAPEX students together.',
          rows: [
            ['Performances listed in the archive', '71'],
            ['Places played across two states', '38'],
            ['Community members reached', '3,000+'],
            ['Active student musicians, ages 5 to 20', '70+'],
            ['Active community partners', '25+'],
            ['Student performance participations', '300+'],
            ['Community service hours', '2,000+'],
            ['Music pieces performed', '100+'],
            ['Raised for Imagina in 2026', '$13,500+']
          ],
          narrow: true }
      ] }
    ],
    links: [
      { href: 'https://ocapex.com', t: 'ocapex.com', host: 'ocapex.com' },
      { href: 'https://www.youtube.com/@OCApex', t: 'Performances on YouTube', host: 'youtube.com' },
      { href: 'https://www.youtube.com/watch?v=OwzJAgue63o', t: 'Asiana Post, “Honoring the Missing and the Brave! Memorial Day!”', host: 'youtube.com' },
      { href: 'https://www.instagram.com/reels/DKMqkrGuuE3/', t: 'Asiana Post feature', host: 'instagram.com' }
    ]
  };
})();
