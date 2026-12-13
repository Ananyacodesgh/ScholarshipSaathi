-- =============================================================================
-- SAMPLE DATA — VERIFY BEFORE USE
-- Confirm eligibility, deadlines, and benefit amounts on the official portal
-- before applying. Dates and income slabs reflect recent public cycles and
-- may be revised by providers each academic year.
-- =============================================================================

BEGIN;

TRUNCATE TABLE scholarship_rejection_tips, scholarship_documents, scholarships RESTART IDENTITY CASCADE;

INSERT INTO scholarships (
    id, name, provider, provider_type, benefit_amount_inr, benefit_description,
    min_level, max_level, allowed_courses, allowed_states, allowed_categories,
    gender_restriction, max_family_income_inr, min_percentage, requires_sop,
    application_steps, deadline, official_url, last_verified_at
) VALUES
(
    1,
    'Central Sector Scheme of Scholarships for College and University Students (PM-USP CSSS)',
    'Department of Higher Education, Ministry of Education',
    'central',
    20000,
    '₹12,000/year for first 3 years of UG and ₹20,000/year for PG or 4th/5th year professional courses.',
    'ug', 'pg',
    '{}',
    '{}',
    '{}',
    'all',
    450000,
    80.00,
    FALSE,
    ARRAY[
        'Register on the National Scholarship Portal (NSP) and complete OTR (One Time Registration).',
        'Select PM-USP Central Sector Scheme and fill academic & Class 12 board roll details.',
        'Upload parental income certificate and Class 12 marksheet.',
        'Submit and notify your college Nodal Officer for institute-level verification before the cutoff.'
    ],
    '2026-10-31',
    'https://scholarships.gov.in/',
    '2026-09-15'
),
(
    2,
    'AICTE Pragati Scholarship for Girl Students',
    'All India Council for Technical Education (AICTE)',
    'central',
    50000,
    '₹50,000 per annum lump-sum towards tuition, books, and equipment for up to 4 years of technical degree/diploma.',
    'diploma', 'ug',
    ARRAY['engineering', 'diploma_iti'],
    '{}',
    '{}',
    'female',
    800000,
    50.00,
    FALSE,
    ARRAY[
        'Ensure your college and technical programme are AICTE-approved for the current session.',
        'Apply via the National Scholarship Portal (NSP) under AICTE schemes.',
        'Attach admission allotment letter, Class 10/12 marksheet, and family income certificate.',
        'Complete biometric/OTR verification and track institute endorsement on NSP.'
    ],
    '2026-10-31',
    'https://www.aicte-india.org/schemes/students-development-schemes/Pragati',
    '2026-09-15'
),
(
    3,
    'DST INSPIRE Scholarship for Higher Education (SHE)',
    'Department of Science & Technology, Govt. of India',
    'central',
    80000,
    '₹60,000/year cash scholarship plus ₹20,000/year summer research mentorship grant for B.Sc./Integrated M.Sc. in Basic & Natural Sciences.',
    'ug', 'pg',
    ARRAY['science'],
    '{}',
    '{}',
    'all',
    NULL,
    85.00,
    FALSE,
    ARRAY[
        'Check if your Class 12 board score is within the top 1% of your board or if you hold a valid JEE/NEET/IISER rank.',
        'Register on the INSPIRE online portal (online-inspire.gov.in).',
        'Get the Endorsement Certificate signed by your college Principal/Dean.',
        'Upload marksheets and endorsement form before the portal window closes.'
    ],
    '2026-11-15',
    'https://online-inspire.gov.in/',
    '2026-09-10'
),
(
    4,
    'Post-Matric Scholarship for SC Students (Central / State Portal)',
    'Ministry of Social Justice & Empowerment',
    'central',
    35000,
    'Full non-refundable tuition fee reimbursement plus annual academic allowance (₹2,500–₹13,500 depending on course group and hosteller status).',
    'class_11_12', 'phd',
    '{}',
    '{}',
    ARRAY['SC'],
    'all',
    250000,
    40.00,
    FALSE,
    ARRAY[
        'Apply via your State Scholarship Portal (e.g., MahaDBT, UP Scholarship, SSP) or NSP depending on domicile state.',
        'Enter caste certificate number and parental annual income certificate details.',
        'Upload current year fee receipt and bonafide certificate from your institution.',
        'Ensure your bank account is Aadhaar-seeded (NPCI DBT mapped) to avoid payment bounce.'
    ],
    '2026-11-30',
    'https://scholarships.gov.in/',
    '2026-09-12'
),
(
    5,
    'PM-YASASVI Post-Matric Scholarship for OBC, EBC & DNT Students',
    'Ministry of Social Justice & Empowerment',
    'central',
    20000,
    'Academic allowance up to ₹20,000/year plus compulsory non-refundable fee support for OBC/EBC/DNT post-matric scholars.',
    'class_11_12', 'phd',
    '{}',
    '{}',
    ARRAY['OBC', 'EWS'],
    'all',
    250000,
    45.00,
    FALSE,
    ARRAY[
        'Log into your State Post-Matric portal or NSP using your OTR ID.',
        'Verify your OBC Non-Creamy Layer or EBC certificate issued by a competent authority.',
        'Submit institutional fee structure and previous exam passing marksheet.',
        'Track state verification officer approval after college forwarding.'
    ],
    '2026-11-30',
    'https://socialjustice.gov.in/',
    '2026-09-12'
),
(
    6,
    'National Fellowship & Post-Matric Scholarship for ST Students',
    'Ministry of Tribal Affairs',
    'central',
    40000,
    'Compulsory tuition fee coverage plus maintenance allowance and book grant for ST students in post-matric & higher education.',
    'class_11_12', 'phd',
    '{}',
    '{}',
    ARRAY['ST'],
    'all',
    250000,
    40.00,
    FALSE,
    ARRAY[
        'Register on NSP or your state Tribal Welfare scholarship portal.',
        'Upload valid Scheduled Tribe certificate and parental income proof.',
        'Attach bonafide student certificate and hosteller certificate if staying in a hostel.',
        'Obtain verification from your college Nodal Officer.'
    ],
    '2026-11-30',
    'https://tribal.nic.in/',
    '2026-09-10'
),
(
    7,
    'Ishan Uday Special Scholarship Scheme for North Eastern Region',
    'University Grants Commission (UGC)',
    'central',
    64800,
    '₹5,400/month (general degree) to ₹7,800/month (technical/medical/professional) for domiciled students of NER states.',
    'ug', 'ug',
    '{}',
    ARRAY['Assam', 'Arunachal Pradesh', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Sikkim', 'Tripura'],
    '{}',
    'all',
    450000,
    50.00,
    FALSE,
    ARRAY[
        'Confirm your Class 12 passing status and enrollment in a UGC-recognised 1st-year UG programme.',
        'Apply on the National Scholarship Portal under UGC -> Ishan Uday.',
        'Upload Permanent Resident Certificate (PRC) of a North Eastern state and income certificate.',
        'Submit joining report verified by your Head of Institution.'
    ],
    '2026-10-31',
    'https://scholarships.gov.in/',
    '2026-09-14'
),
(
    8,
    'Begum Hazrat Mahal National Scholarship (Minority Girls)',
    'Maulana Azad Education Foundation (MAEF)',
    'central',
    6000,
    '₹6,000/year for Class 11 & 12 girl students from notified minority communities towards school fees and books.',
    'class_11_12', 'class_11_12',
    '{}',
    '{}',
    ARRAY['Minority'],
    'female',
    200000,
    50.00,
    FALSE,
    ARRAY[
        'Apply via NSP under Ministry of Minority Affairs schemes.',
        'Download the School Verification Form from the portal and get it signed by your Principal.',
        'Upload self-attested minority community declaration and family income certificate.',
        'Submit online before the deadline and retain the application acknowledgement.'
    ],
    '2026-10-31',
    'https://www.maef.nic.in/',
    '2026-09-05'
),
(
    9,
    'Swami Vivekananda Merit-cum-Means Scholarship (SVMCM)',
    'Higher Education Department, Govt. of West Bengal',
    'state',
    60000,
    '₹12,000/year (HS/UG Arts/Commerce) up to ₹60,000/year (Engineering/Medical/PG) for West Bengal domiciled students.',
    'class_11_12', 'phd',
    '{}',
    ARRAY['West Bengal'],
    '{}',
    'all',
    250000,
    60.00,
    FALSE,
    ARRAY[
        'Register on svmcm.wbhed.gov.in as a fresh applicant.',
        'Enter Madhyamik/HS/UG marks and current West Bengal institution admission details.',
        'Upload BDO/SDO/Municipal income certificate in the prescribed SVMCM proforma.',
        'Submit application and follow up with your college HOI for online forwarding.'
    ],
    '2026-12-31',
    'https://svmcm.wbhed.gov.in/',
    '2026-09-18'
),
(
    10,
    'Rajarshi Chhatrapati Shahu Maharaj Shikshan Shulkh Shishyavrutti (EBC)',
    'Directorate of Higher / Technical Education, Maharashtra (MahaDBT)',
    'state',
    50000,
    '50% tuition fee and exam fee waiver for Economically Backward Class (General/EWS) students in Maharashtra CAP-admitted colleges.',
    'diploma', 'pg',
    ARRAY['engineering', 'medical', 'science', 'arts_commerce', 'law', 'diploma_iti'],
    ARRAY['Maharashtra'],
    ARRAY['General', 'EWS'],
    'all',
    800000,
    50.00,
    FALSE,
    ARRAY[
        'Create a profile on mahadbt.maharashtra.gov.in and link your Maharashtra domicile.',
        'Select Directorate of Technical/Higher Education -> Rajarshi Chhatrapati Shahu Maharaj scheme.',
        'Upload CAP allotment letter, previous year marksheet, and Tahsildar income certificate.',
        'Submit and keep checking MahaDBT dashboard for college clerk scrutiny.'
    ],
    '2027-03-31',
    'https://mahadbt.maharashtra.gov.in/',
    '2026-09-15'
),
(
    11,
    'UP Post-Matric Scholarship (Dasamottar Shishyavrutti)',
    'Social Welfare Department, Govt. of Uttar Pradesh',
    'state',
    30000,
    'Non-refundable tuition fee reimbursement plus monthly maintenance allowance for UP domiciled students.',
    'class_11_12', 'phd',
    '{}',
    ARRAY['Uttar Pradesh'],
    ARRAY['General', 'OBC', 'SC', 'ST', 'EWS', 'Minority'],
    'all',
    250000,
    45.00,
    FALSE,
    ARRAY[
        'Register on scholarship.up.gov.in under the relevant category portal.',
        'Verify e-district income and caste certificate numbers online during form entry.',
        'Print the verification hardcopy, attach marksheets and fee receipt, and submit to your college office.',
        'Check status during the correction window to fix any PFMS/board mismatch.'
    ],
    '2026-12-20',
    'https://scholarship.up.gov.in/',
    '2026-09-14'
),
(
    12,
    'Vidyasiri & Post-Matric Food and Accommodation Assistance',
    'Backward Classes Welfare Department, Govt. of Karnataka (SSP)',
    'state',
    15000,
    '₹1,500/month (₹15,000 for 10 months) boarding & lodging stipend for non-hosteller students studying away from home.',
    'diploma', 'pg',
    '{}',
    ARRAY['Karnataka'],
    ARRAY['OBC', 'SC', 'ST', 'Minority'],
    'all',
    250000,
    50.00,
    FALSE,
    ARRAY[
        'Create an account on the Karnataka State Scholarship Portal (ssp.postmatric.karnataka.gov.in).',
        'Link your RD number for Karnataka Caste & Income certificates.',
        'Enter college admission ID / UUCMS registration number and hostel/distance declaration.',
        'Complete e-attestation of documents where prompted by your district officer.'
    ],
    '2026-12-15',
    'https://ssp.postmatric.karnataka.gov.in/',
    '2026-09-11'
),
(
    13,
    'Reliance Foundation Undergraduate Scholarships',
    'Reliance Foundation',
    'private',
    200000,
    'Up to ₹2,00,000 over the duration of the undergraduate degree, plus alumni network and leadership mentorship.',
    'ug', 'ug',
    '{}',
    '{}',
    '{}',
    'all',
    1500000,
    60.00,
    TRUE,
    ARRAY[
        'Complete the online eligibility questionnaire on scholarships.reliancefoundation.org.',
        'Fill academic details, family income declaration, and write your short Statement of Purpose.',
        'Take the mandatory 60-minute online aptitude test within the allotted testing window.',
        'Wait for shortlist announcement and verify original documents if selected.'
    ],
    '2026-10-15',
    'https://www.scholarships.reliancefoundation.org/',
    '2026-09-20'
),
(
    14,
    'Kotak Kanya Scholarship',
    'Kotak Education Foundation',
    'private',
    150000,
    'Up to ₹1,50,000 per year for meritorious girl students pursuing professional UG degrees (Engineering, MBBS, Law, Architecture, Design).',
    'ug', 'ug',
    ARRAY['engineering', 'medical', 'law'],
    '{}',
    '{}',
    'female',
    600000,
    75.00,
    TRUE,
    ARRAY[
        'Apply via the Kotak Kanya Scholarship portal on Buddy4Study.',
        'Upload Class 12 marksheet (75%+), college fee receipt, and parental income proof.',
        'Write a sincere SOP explaining your educational goals and financial background.',
        'Attend two rounds of telephonic/video interviews if shortlisted.'
    ],
    '2026-10-31',
    'https://www.kotakeducation.org/',
    '2026-09-18'
),
(
    15,
    'HDFC Bank Parivartan ECSS Scholarship Programme',
    'HDFC Bank CSR',
    'private',
    75000,
    '₹18,000 (school), ₹30,000–₹50,000 (general UG/diploma), up to ₹75,000 (professional UG/PG) for students facing financial crisis.',
    'class_11_12', 'pg',
    '{}',
    '{}',
    '{}',
    'all',
    250000,
    55.00,
    TRUE,
    ARRAY[
        'Select either the Merit-cum-Means or Family Crisis category on the ECSS application portal.',
        'Upload recent marksheets, fee structure, income certificate, and crisis proof if applicable.',
        'Draft a clear personal statement describing your financial situation and academic plan.',
        'Complete telephone verification when contacted by the screening partner.'
    ],
    '2026-11-30',
    'https://www.hdfcbank.com/personal/about-us/corporate-social-responsibility',
    '2026-09-16'
),
(
    16,
    'ONGC Scholarship to Meritorious Students',
    'Oil and Natural Gas Corporation (ONGC Foundation)',
    'private',
    48000,
    '₹48,000 per annum (₹4,000/month) for 1st-year UG/PG students in Engineering, MBBS, MBA, or Geology/Geophysics.',
    'ug', 'pg',
    ARRAY['engineering', 'medical', 'science'],
    '{}',
    ARRAY['General', 'OBC', 'SC', 'ST', 'EWS'],
    'all',
    450000,
    60.00,
    FALSE,
    ARRAY[
        'Check your category-specific portal window on ongcscholar.org (separate slots for SC/ST, OBC, and General EWS).',
        'Fill the online application and attach certified Class 12 / UG marksheet and income certificate.',
        'Print the completed form, get it attested by your college Head of Department, and upload the signed scan.',
        'Send hardcopy documents by post only if specified in the cycle instructions.'
    ],
    '2026-11-15',
    'https://ongcscholar.org/',
    '2026-09-12'
),
(
    17,
    'Sitaram Jindal Foundation Scholarship Scheme',
    'Sitaram Jindal Foundation',
    'private',
    38400,
    '₹1,500–₹3,200 per month throughout the course duration for Class 11–12, ITI, Diploma, UG, and PG students from low-income families.',
    'class_11_12', 'pg',
    '{}',
    '{}',
    '{}',
    'all',
    250000,
    55.00,
    FALSE,
    ARRAY[
        'Download the Category-wise Application Form (A/B/C/D/E) from sitaramjindalfoundation.org.',
        'Fill the form neatly and get the Principal/Head of Institution verification seal and signature.',
        'Attach self-attested marksheets, income certificate, and fee receipt.',
        'Post the application packet to the Bangalore foundation address (no online fee required).'
    ],
    NULL,
    'https://www.sitaramjindalfoundation.org/scholarships-for-students-in-india.php',
    '2026-09-10'
),
(
    18,
    'LIC Golden Jubilee Scholarship Scheme',
    'Life Insurance Corporation of India (LIC HFL / LIC)',
    'private',
    40000,
    '₹20,000–₹40,000/year for regular scholars and ₹15,000/year special girl-child grant for Class 11/12, ITI, Diploma, and UG.',
    'class_11_12', 'ug',
    '{}',
    '{}',
    '{}',
    'all',
    250000,
    60.00,
    FALSE,
    ARRAY[
        'Open the official Golden Jubilee Scholarship link on licindia.in.',
        'Submit family income details, Class 10/12 percentage, and current college admission details.',
        'Note down the registration number sent to your email and preserve original marksheets.',
        'Submit documents to your nearest LIC Divisional Office when called for verification.'
    ],
    '2026-12-22',
    'https://licindia.in/golden-jubilee-foundation',
    '2026-09-14'
),
(
    19,
    'J.N. Tata Endowment Loan Scholarship for Higher Studies',
    'Tata Trusts (J.N. Tata Endowment)',
    'institution',
    1000000,
    'Merit loan-scholarship of ₹1,00,000 to ₹10,00,000 (plus potential travel & gift grants) for full-time Postgraduate/PhD studies.',
    'pg', 'phd',
    ARRAY['engineering', 'medical', 'science', 'arts_commerce', 'law'],
    '{}',
    '{}',
    'all',
    NULL,
    60.00,
    TRUE,
    ARRAY[
        'Register on jntataendowment.org once applications open for the upcoming academic intake.',
        'Upload academic transcripts, CV, admission offer letter (or proof of application), and a 800-word Statement of Purpose.',
        'Complete the online Thinking & Reasoning test (Phase 2).',
        'Appear for a panel interview with subject experts if shortlisted.'
    ],
    '2027-03-15',
    'https://jntataendowment.org/',
    '2026-09-18'
),
(
    20,
    'Aditya Birla Scholarship Programme',
    'Aditya Birla Group',
    'private',
    180000,
    'Up to ₹1,80,000/year towards academic & hostel fees for top-ranked entrants at IITs, NITs, BITS, IIMs, XLRI, and NLUs.',
    'ug', 'pg',
    ARRAY['engineering', 'law'],
    '{}',
    '{}',
    'all',
    NULL,
    75.00,
    TRUE,
    ARRAY[
        'Receive nomination link through your institute Dean/Director office (open to top-20 rankers in partner campuses).',
        'Complete the Aditya Birla Scholar application form and two personal essays.',
        'Submit academic transcripts and extracurricular summary before the campus deadline.',
        'Participate in the final panel interview in Mumbai or online if shortlisted.'
    ],
    '2026-09-30',
    'https://www.adityabirlascholars.net/',
    '2026-09-05'
);

-- Documents required per scholarship
INSERT INTO scholarship_documents (scholarship_id, document_name, where_to_get, notes) VALUES
-- 1. CSSS
(1, 'Class 12 Board Marksheet', 'DigiLocker / State or CBSE Board', 'Must show stream-wise aggregate >= 80th percentile.'),
(1, 'Family Income Certificate', 'Tehsildar / SDM / Revenue Office', 'Issued in parent name for the current financial year; <= ₹4.5L.'),
(1, 'Bonafide Student Certificate', 'Your College / University Admin Office', 'Confirms regular full-time enrollment in an eligible UG/PG course.'),
-- 2. Pragati
(2, 'Class 10 & Class 12 / ITI Marksheet', 'School / DigiLocker', 'Used for merit ranking in technical diploma/degree.'),
(2, 'AICTE College Admission Allotment Letter', 'State Counselling Portal / College Admission Cell', 'Shows admission into 1st year or 2nd year lateral entry.'),
(2, 'Family Income Certificate (<= ₹8L)', 'Tehsildar / Municipal Authority', 'Maximum 2 girl children per family can avail.'),
-- 3. INSPIRE SHE
(3, 'Top 1% Board Advisory Note / Competitive Exam Rank Card', 'State/Central Board Website or JEE/NEET Portal', 'Required proof of top 1% Class 12 or qualifying rank.'),
(3, 'Principal Endorsement Certificate', 'Download format on INSPIRE portal, signed by College Principal', 'Must list B.Sc./BS/Int. M.Sc. basic science subjects.'),
(3, 'Class 12 Marksheet', 'DigiLocker / Board Office', 'Ensure subject codes match natural sciences eligibility.'),
-- 4. SC Post-Matric
(4, 'Valid Scheduled Caste (SC) Certificate', 'Tehsildar / e-District Portal', 'Must contain verifiable certificate serial/bar code.'),
(4, 'Income Certificate (<= ₹2.5L)', 'Tehsildar / Revenue Circle Officer', 'Required for freeship/post-matric maintenance slab.'),
(4, 'Current Year Tuition Fee Receipt & Bonafide', 'College Accounts Office', 'Shows non-refundable compulsory fees paid.'),
-- 5. PM-YASASVI OBC/EBC
(5, 'OBC (Non-Creamy Layer) / EBC Certificate', 'SDM / Tehsildar Office', 'NCL validity should be current for the academic year.'),
(5, 'Family Income Certificate (<= ₹2.5L)', 'Revenue Authority / e-District', 'Parental combined annual income must not exceed limit.'),
(5, 'Previous Year Passing Marksheet & Fee Receipt', 'College / University Portal', 'Must show promotion to the current class.'),
-- 6. ST Post-Matric
(6, 'Scheduled Tribe (ST) Certificate', 'District Magistrate / Tehsildar', 'Digitally signed state certificate preferred.'),
(6, 'Parental Income Certificate (<= ₹2.5L)', 'Tehsildar / BDO Office', 'Mandatory for full tuition and maintenance.'),
(6, 'Hosteller Certificate (if applicable)', 'College Hostel Warden', 'Higher maintenance allowance applies to verified hostellers.'),
-- 7. Ishan Uday
(7, 'Permanent Resident Certificate (PRC) of NER State', 'DC / SDO Office of your North Eastern State', 'Mandatory domicile proof for all 8 NER states.'),
(7, 'Income Certificate (<= ₹4.5L)', 'Competent State Revenue Authority', 'Must be valid on the date of application.'),
(7, 'Joining Report / Bonafide Certificate', 'Head of Institution (College)', 'Proves active 1st-year enrollment in a UGC-recognised degree.'),
-- 8. Begum Hazrat Mahal
(8, 'School Verification Form', 'Download from NSP, signed by School Principal', 'Includes school UDISE code and principal stamp.'),
(8, 'Minority Community Self-Declaration', 'Self-signed prescribed format', 'Confirms notified minority community status.'),
(8, 'Family Income Certificate (<= ₹2L)', 'Tehsildar / Revenue Officer', 'Must be in father/mother/guardian name.'),
-- 9. SVMCM
(9, 'West Bengal Domicile / Residence Proof', 'Self-declaration / Ration / Voter / SDO Domicile', 'Proves West Bengal residency.'),
(9, 'SVMCM Proforma Income Certificate (<= ₹2.5L)', 'BDO / SDO / Municipal Commissioner / Gazetted Officer', 'Must follow the exact SVMCM portal proforma.'),
(9, 'Admission Fee Receipt & Last Exam Marksheet', 'College Office & Board/University', 'Minimum 60% in qualifying exam required.'),
-- 10. MahaDBT Shahu Maharaj
(10, 'Maharashtra Domicile Certificate', 'Aaple Sarkar / MahaOnline / Tehsildar', 'Proves Maharashtra residency.'),
(10, 'CAP Admission Allotment Letter', 'CET Cell Maharashtra Portal', 'Mandatory for professional courses under Shahu Maharaj EBC.'),
(10, 'Income Certificate (<= ₹8L)', 'Tehsildar / e-Seva Kendra', 'Issued for current assessment year.'),
-- 11. UP Post-Matric
(11, 'UP e-District Income & Caste Certificates', 'UP e-District / Jan Seva Kendra', 'Certificate serial & application numbers are verified online.'),
(11, 'Non-Refundable Fee Receipt & Admission Slip', 'College Accounts Section', 'Must match the institute master fee table.'),
(11, 'Previous Exam Marksheet', 'Board / University / DigiLocker', 'Ensure roll number matches exactly.'),
-- 12. Karnataka Vidyasiri
(12, 'Karnataka RD Caste & Income Certificate', 'Nadakacheri / Atalji Janasnehi Kendra', 'Enter the 15-digit RD number directly in SSP.'),
(12, 'Distance & Non-Hostel Residence Proof', 'College Principal / Village Accountant', 'Confirms distance > 5 km and no govt hostel allotment.'),
(12, 'UUCMS / College Admission ID & Fee Receipt', 'College Admission Cell', 'Links your active academic enrollment on SSP.'),
-- 13. Reliance Foundation
(13, 'Class 10 & Class 12 Marksheets', 'School / DigiLocker', 'Proves >= 60% aggregate score.'),
(13, 'Family Income Proof / Ration Card / Pay Slips', 'Tehsildar or Employer', 'Required if household income < ₹15L (priority < ₹2.5L).'),
(13, 'College Admission Proof & Bonafide', 'College Registrar', 'Must confirm enrollment in 1st year full-time UG.'),
-- 14. Kotak Kanya
(14, 'Class 12 Marksheet (75%+)', 'CBSE / ISC / State Board', 'Must show >= 75% aggregate or equivalent CGPA.'),
(14, 'Annual Family Income Certificate (<= ₹6L)', 'Tehsildar / Revenue Authority', 'Official government certificate required.'),
(14, 'Professional UG Admission & Fee Structure', 'College Admission Cell', 'Covers NIRF/NAAC accredited professional colleges.'),
-- 15. HDFC ECSS
(15, 'Previous Academic Marksheet (>= 55%)', 'School / College', 'Latest passed examination transcript.'),
(15, 'Family Income Proof (<= ₹2.5L)', 'Tehsildar / Gram Panchayat / Income Tax Return', 'Shows household income within limit.'),
(15, 'Crisis Proof (if applying under Crisis category)', 'Hospital bills / Death certificate / Job loss notice', 'Optional for Merit-cum-Means; mandatory for Crisis track.'),
-- 16. ONGC
(16, 'Class 12 or UG Marksheet (>= 60%)', 'Board / University', 'Attested copy verifying >= 60% or 6.0 CGPA.'),
(16, 'Category Certificate & Income Proof (<= ₹4.5L)', 'Tehsildar / SDM', 'Needed for SC/ST/OBC and General EWS slots.'),
(16, 'College Attested Application Form', 'College HOD / Registrar', 'Must carry official round seal and signature.'),
-- 17. Sitaram Jindal
(17, 'Filled Application Form (Category A–E)', 'Download from sitaramjindalfoundation.org', 'Signed and stamped by Head of Institution.'),
(17, 'Income Certificate (<= ₹2.5L for non-employed)', 'Tehsildar / BDO / Employer Salary Certificate', 'Must be issued by competent authority.'),
(17, 'Attested Marksheet & Fee Receipt', 'College / School Office', 'Proves minimum qualifying percentage and current enrollment.'),
-- 18. LIC Golden Jubilee
(18, 'Class 10 / 12 Marksheet (>= 60%)', 'School / Board', 'Must show >= 60% in the qualifying board exam.'),
(18, 'Parental Income Certificate (<= ₹2.5L)', 'Tehsildar / Revenue Authority', 'Verified during LIC divisional office scrutiny.'),
(18, 'College Admission Receipt', 'Current Institution', 'Proves regular enrollment in UG/Diploma/ITI/Class 11–12.'),
-- 19. J.N. Tata Endowment
(19, 'University Admission Offer Letter', 'Target Postgraduate University', 'Unconditional or conditional admit for full-time PG/PhD.'),
(19, 'Academic Transcripts & CV', 'College / University Controller of Exams', 'All semester marksheets consolidated.'),
(19, '800-Word Statement of Purpose', 'Written by Applicant', 'Explains academic motivation, career plan, and societal impact.'),
-- 20. Aditya Birla
(20, 'Institute Nomination & Rank Proof', 'Dean / Director Office (IIT/IIM/NLU/BITS)', 'Top 20 entrance rank eligibility proof.'),
(20, 'Academic Transcripts & Curriculum Vitae', 'University Exam Cell', 'Covers Class 10, 12, and UG where applicable.'),
(20, 'Personal Essays / SOP', 'Written by Applicant', 'Assesses leadership potential and clarity of vision.');

-- Rejection tips per scholarship
INSERT INTO scholarship_rejection_tips (scholarship_id, tip) VALUES
(1, 'Income certificates older than 1 financial year or issued in the student''s own name instead of parent''s name are frequently rejected.'),
(1, 'Unverified college Nodal Officer status before the closing date automatically disqualifies the application.'),
(2, 'Applying from an unapproved private institute or non-AICTE course leads to immediate rejection.'),
(2, 'Uploading blurred scans of the Class 12 marksheet or missing the family declaration for max 2 daughters stalls verification.'),
(3, 'Enrolling in applied sciences/engineering instead of eligible Basic & Natural Sciences (Physics, Chemistry, Maths, Biology) invalidates INSPIRE SHE.'),
(3, 'Missing the Principal''s endorsement signature or official college seal is the #1 rejection cause.'),
(4, 'Bank account not seeded with NPCI DBT mapper causes payment failure even after sanction.'),
(4, 'Caste certificates without digital QR/barcode verification from the state portal get flagged as defective.'),
(5, 'Submitting an expired OBC Non-Creamy Layer certificate (older than 1–3 years per state rules) leads to rejection.'),
(5, 'Mismatch between marksheet name spelling and portal profile causes scrutiny hold.'),
(6, 'Missing hosteller warden certificate reduces your payout to day-scholar rates or triggers discrepancy flags.'),
(7, 'Uploading a generic domicile letter instead of a Permanent Resident Certificate (PRC) from an NER state causes rejection.'),
(8, 'Missing the School Verification Form stamp or UDISE code invalidates the application on NSP.'),
(9, 'Uploading an income certificate not in the prescribed SVMCM BDO/SDO proforma is the top cause of rejection.'),
(9, 'Applying with a break-year without a valid justification affidavit is automatically screened out.'),
(10, 'Management-quota / institutional-round admissions (non-CAP) are NOT eligible for Shahu Maharaj EBC.'),
(11, 'Not submitting the printed hardcopy to your college office within 3–7 days of final lock cancels your UP form.'),
(11, 'Incorrect board roll number or attendance recorded below 75% by the college results in rejection.'),
(12, 'Students staying within 5 km of college or already availing a government hostel seat are ineligible for Vidyasiri.'),
(13, 'Skipping the mandatory 60-minute online aptitude test automatically disqualifies your Reliance Foundation form.'),
(14, 'Applying for non-professional BA/B.Com/B.Sc. general degrees instead of listed professional programmes causes rejection.'),
(15, 'Generic copy-pasted SOPs without concrete family/academic context score poorly during screening.'),
(16, 'Failing to get the printed ONGC form attested by your Head of Department causes disqualification.'),
(17, 'Sending forms without Principal signature or applying when receiving another major scholarship leads to rejection.'),
(18, 'Income exceeding ₹2.5L or pursuing distance/correspondence education disqualifies the candidate.'),
(19, 'Applying for part-time, online, or undergraduate courses is ineligible for the J.N. Tata Endowment.'),
(20, 'Applying directly without being in the top-20 nominated cohort of a partner campus is not accepted.');

SELECT setval('scholarships_id_seq', (SELECT MAX(id) FROM scholarships));

COMMIT;
