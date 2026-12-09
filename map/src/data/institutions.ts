export interface Institution {
    id: string;
    name: string;
    category: string;
    description: string;
    /** [latitude, longitude] */
    position: [number, number];
    facultyCount: number | string;
    placementRate: string;
    /** Year the unit was founded, when publicly documented. */
    established?: number;
    color: string;
    projects?: { title: string; description: string }[];
    events?: string[];
}

type Category =
    | 'Engineering'
    | 'Science'
    | 'Humanities'
    | 'Admin'
    | 'Hostel'
    | 'Lab'
    | 'Canteen'
    | 'Facility';

interface Seed {
    id: string;
    name: string;
    category: Category;
    position: [number, number];
    description: string;
    established?: number;
    facultyCount?: number | string;
    placementRate?: string;
    events?: string[];
}

const CATEGORY_COLORS: Record<Category, string> = {
    Engineering: '#22d3ee',
    Science: '#a78bfa',
    Humanities: '#f472b6',
    Admin: '#94a3b8',
    Hostel: '#fbbf24',
    Lab: '#34d399',
    Canteen: '#f87171',
    Facility: '#60a5fa',
};

/**
 * Curated CUSAT Thrikkakara campus gazetteer.
 *
 * Unit names come from CUSAT's public site, prospectus and hostel office pages.
 * Positions are campus-zone approximations inside the surveyed campus boundary
 * (cusat_boundary.geojson) rather than individually surveyed GPS fixes, so use
 * them for orientation, not legal/survey purposes. Statistics that the
 * university does not publish per unit are left as "N/A" instead of invented.
 */
const seeds: Seed[] = [
    // ---------------------------------------------------------------- Admin
    { id: 'cusat_admin', name: 'Administrative Block', category: 'Admin', position: [10.0448, 76.3275], description: 'Central administration of the university, housing the Vice-Chancellor, Registrar and academic sections.' },
    { id: 'cusat_vc', name: "Vice-Chancellor's Office", category: 'Admin', position: [10.0449, 76.3277], description: 'Office of the Vice-Chancellor, the executive head of the university.' },
    { id: 'cusat_registrar', name: "Registrar's Office", category: 'Admin', position: [10.0447, 76.3272], description: 'Handles university records, statutory correspondence and general administration.' },
    { id: 'cusat_exam', name: 'Controller of Examinations', category: 'Admin', position: [10.0445, 76.3270], description: 'Examination wing: hall tickets, results, revaluation and degree certificates.' },
    { id: 'cusat_academic', name: 'Academic Section', category: 'Admin', position: [10.0446, 76.3274], description: 'Programme records, transcripts, course registration and academic approvals.' },
    { id: 'cusat_finance', name: 'Finance & Accounts Office', category: 'Admin', position: [10.0444, 76.3276], description: 'Fee collection, scholarships, payroll and university accounts.' },
    { id: 'cusat_admissions', name: 'Admissions Office', category: 'Admin', position: [10.0443, 76.3271], description: 'Coordinates CUSAT CAT counselling, eligibility verification and admissions.' },
    { id: 'cusat_hostel_office', name: 'Central Office for University Hostels', category: 'Admin', position: [10.0430, 76.3279], description: 'Allotment and administration of the 14 university hostels on the Thrikkakara campus.' },
    { id: 'cusat_placement', name: 'Training & Placement Cell', category: 'Admin', position: [10.0418, 76.3269], description: 'Recruiter relations, internships and campus placement drives for all schools.' },
    { id: 'cusat_post', name: 'CUSAT Post Office', category: 'Admin', position: [10.0442, 76.3265], description: 'Department of Posts branch serving the campus and surrounding area.' },
    { id: 'cusat_security', name: 'Chief Security Office & Main Gate', category: 'Admin', position: [10.0440, 76.3240], description: 'Campus security control room and the primary visitor entrance.' },

    // ----------------------------------------------------------- Engineering
    { id: 'cusat_soe', name: 'School of Engineering (SOE)', category: 'Engineering', position: [10.0416, 76.3262], description: 'The largest academic unit at CUSAT, offering B.Tech, M.Tech and Ph.D. programmes across engineering divisions.', established: 1979, events: ['Dhishna (National Techfest)', 'Vipanchika (Arts Festival)', 'Tech Fest'] },
    { id: 'cusat_soe_siberia', name: 'SOE Siberia Campus', category: 'Engineering', position: [10.0390, 76.3275], description: 'Extension block of the School of Engineering with classrooms and the New Lab Building.' },
    { id: 'cusat_nlb', name: 'New Lab Building (NLB)', category: 'Engineering', position: [10.0386, 76.3279], description: 'Modern laboratory building on the Siberia campus housing department centres and labs.' },
    { id: 'cusat_soe_lecture', name: 'SOE Lecture Hall Complex', category: 'Engineering', position: [10.0406, 76.3268], description: 'Shared lecture theatres for undergraduate engineering batches.' },
    { id: 'cusat_cse', name: 'Department of Computer Science & Engineering', category: 'Engineering', position: [10.0412, 76.3266], description: 'B.Tech, M.Tech and Ph.D. programmes in computing, AI, networking and software systems.' },
    { id: 'cusat_it', name: 'Department of Information Technology', category: 'Engineering', position: [10.0410, 76.3270], description: 'B.Tech in Information Technology covering databases, networks, web technologies and software engineering.' },
    { id: 'cusat_ece', name: 'Department of Electronics & Communication Engineering', category: 'Engineering', position: [10.0419, 76.3268], description: 'Signal processing, VLSI, communication systems and embedded systems teaching and research.' },
    { id: 'cusat_eee', name: 'Department of Electrical & Electronics Engineering', category: 'Engineering', position: [10.0421, 76.3264], description: 'Power systems, machines, control systems, power electronics and drives.' },
    { id: 'cusat_mech', name: 'Department of Mechanical Engineering', category: 'Engineering', position: [10.0414, 76.3257], description: 'Thermal, manufacturing, fluid mechanics and machine design programmes and laboratories.' },
    { id: 'cusat_civil', name: 'Department of Civil Engineering', category: 'Engineering', position: [10.0417, 76.3259], description: 'Structural, geotechnical, transportation, environmental and water resources engineering.' },
    { id: 'cusat_safety', name: 'Department of Safety & Fire Engineering', category: 'Engineering', position: [10.0408, 76.3260], description: 'Industrial safety, fire protection, hazard analysis and risk management programmes.' },
    { id: 'cusat_sst', name: 'Department of Ship Technology', category: 'Engineering', position: [10.0419, 76.3272], description: 'Naval architecture and shipbuilding education with ship model testing and hydrodynamics facilities.', established: 1974 },
    { id: 'cusat_inst_tech', name: 'Department of Instrumentation', category: 'Engineering', position: [10.0415, 76.3275], description: 'Measurement science, sensors, process control and embedded instrumentation.' },
    { id: 'cusat_psrt', name: 'Department of Polymer Science & Rubber Technology', category: 'Engineering', position: [10.0423, 76.3277], description: 'Polymer chemistry, rubber technology and plastics processing, among the oldest such departments in India.' },
    { id: 'cusat_soe_annex', name: 'SOE Annex Block', category: 'Engineering', position: [10.0420, 76.3254], description: 'Offices and tutorial rooms for engineering faculty and research scholars.' },
    { id: 'cusat_drawing', name: 'SOE Drawing Hall', category: 'Engineering', position: [10.0411, 76.3255], description: 'Engineering graphics and design studio used by first-year B.Tech batches.' },
    { id: 'cusat_ship_model', name: 'Ship Model Testing Facility', category: 'Engineering', position: [10.0422, 76.3274], description: 'Towing tank and model basin supporting naval architecture research.' },

    // --------------------------------------------------------------- Science
    { id: 'cusat_marine', name: 'School of Marine Sciences', category: 'Science', position: [10.0460, 76.3305], description: 'Flagship CUSAT school for marine biology, oceanography and marine geosciences.', established: 1938 },
    { id: 'cusat_marinebio', name: 'Department of Marine Biology, Microbiology & Biochemistry', category: 'Science', position: [10.0458, 76.3309], description: 'Marine organisms, microbial ecology, fisheries biology and marine biochemistry.' },
    { id: 'cusat_chemoc', name: 'Department of Chemical Oceanography', category: 'Science', position: [10.0462, 76.3301], description: 'Seawater chemistry, nutrients, pollutants and biogeochemical cycles of the Cochin estuary.' },
    { id: 'cusat_physocean', name: 'Department of Physical Oceanography', category: 'Science', position: [10.0464, 76.3298], description: 'Ocean circulation, waves, tides, air-sea interaction and numerical ocean modelling.' },
    { id: 'cusat_marinegeo', name: 'Department of Marine Geology & Geophysics', category: 'Science', position: [10.0466, 76.3303], description: 'Seafloor geology, sedimentology, marine geophysics and palaeoclimate.' },
    { id: 'cusat_atm', name: 'Department of Atmospheric Sciences', category: 'Science', position: [10.0468, 76.3312], description: 'Meteorology, monsoon dynamics, climate science and atmospheric remote sensing.' },
    { id: 'cusat_physics', name: 'Department of Physics', category: 'Science', position: [10.0450, 76.3290], description: 'Condensed matter, materials, optics, spectroscopy and computational physics.', established: 1962 },
    { id: 'cusat_chem', name: 'Department of Applied Chemistry', category: 'Science', position: [10.0472, 76.3300], description: 'Organic, inorganic, physical and analytical chemistry with modern instrumentation.' },
    { id: 'cusat_maths', name: 'Department of Mathematics', category: 'Science', position: [10.0452, 76.3282], description: 'Pure and applied mathematics: analysis, algebra, topology, differential equations and modelling.', established: 1976 },
    { id: 'cusat_stats', name: 'Department of Statistics', category: 'Science', position: [10.0455, 76.3288], description: 'Probability, inference, stochastic processes, multivariate analysis and data science.' },
    { id: 'cusat_bt', name: 'Department of Biotechnology', category: 'Science', position: [10.0476, 76.3295], description: 'Molecular biology, genetic engineering, microbiology, bioinformatics and bioprocess technology.', established: 1991 },
    { id: 'cusat_ca', name: 'Department of Computer Applications', category: 'Science', position: [10.0405, 76.3270], description: 'Master of Computer Applications (MCA) and doctoral research in software and data systems.', established: 1980 },
    { id: 'cusat_photonics', name: 'International School of Photonics', category: 'Science', position: [10.0442, 76.3305], description: 'Laser technology, optics, optoelectronics, fibre optics and photonic materials.', established: 1995 },
    { id: 'cusat_env', name: 'School of Environmental Studies', category: 'Science', position: [10.0478, 76.3288], description: 'Environmental science, pollution monitoring, impact assessment and sustainability.' },
    { id: 'cusat_fisheries', name: 'School of Industrial Fisheries', category: 'Science', position: [10.0456, 76.3318], description: 'Fisheries technology, fish processing, quality assurance and aquaculture.' },
    { id: 'cusat_economics', name: 'Department of Applied Economics', category: 'Science', position: [10.0448, 76.3286], description: 'Applied economics teaching and research, including development and environmental economics.' },
    { id: 'cusat_cbs', name: 'Centre for Budget Studies', category: 'Science', position: [10.0446, 76.3290], description: 'Research centre on public finance, budgets and state fiscal policy.' },
    { id: 'cusat_iuciprs', name: 'Inter University Centre for IPR Studies', category: 'Science', position: [10.0459, 76.3279], description: 'Inter-university centre for intellectual property rights teaching and research.' },
    { id: 'cusat_cis', name: 'Centre for Integrated Studies', category: 'Science', position: [10.0449, 76.3281], description: 'Interdisciplinary centre coordinating cross-school academic programmes.' },

    // ------------------------------------------------------------ Humanities
    { id: 'cusat_sls', name: 'School of Legal Studies', category: 'Humanities', position: [10.0460, 76.3260], description: 'One of Kerala\u2019s oldest law schools, offering LL.B., LL.M. and Ph.D. programmes.', established: 1962, events: ['Moot Court', 'Legal Aid Clinic'] },
    { id: 'cusat_sms', name: 'School of Management Studies', category: 'Humanities', position: [10.0425, 76.3280], description: 'MBA and Ph.D. programmes in finance, marketing, HR, operations and business analytics.', established: 1964, facultyCount: 35, events: ['Talentime', 'Management Conclave', 'Alumni Meet'] },
    { id: 'cusat_english', name: 'Department of English & Foreign Languages', category: 'Humanities', position: [10.0462, 76.3265], description: 'M.A. and Ph.D. programmes in literature, linguistics, cultural studies and communication.' },
    { id: 'cusat_hindi', name: 'Department of Hindi', category: 'Humanities', position: [10.0463, 76.3268], description: 'Hindi language and literature at postgraduate level, plus language courses.' },
    { id: 'cusat_sanskrit', name: 'Department of Sanskrit', category: 'Humanities', position: [10.0461, 76.3271], description: 'Sanskrit language, literature, grammar and Indian knowledge traditions.' },

    // --------------------------------------------------------------- Hostel
    { id: 'cusat_sanathana', name: 'Sanathana Hostel (Men)', category: 'Hostel', position: [10.0356, 76.3246], description: 'The oldest men\u2019s hostel, primarily for first-year postgraduate students, capacity around 162.' },
    { id: 'cusat_siberia_hostel', name: 'Siberia Hostel (Men)', category: 'Hostel', position: [10.0349, 76.3251], description: 'Men\u2019s hostel for senior undergraduate and postgraduate students near the Siberia campus.' },
    { id: 'cusat_sarovar', name: 'Sarovar Hostel (Men)', category: 'Hostel', position: [10.0353, 76.3255], description: 'Men\u2019s hostel for senior students with a floor reserved for research scholars.' },
    { id: 'cusat_sagar', name: 'Sagar Post Metric Hostel (Men)', category: 'Hostel', position: [10.0344, 76.3243], description: 'Post-metric hostel for SC/ST/OEC students, run with the State Welfare Department.' },
    { id: 'cusat_swaraj', name: 'Swaraj Post Metric Hostel (Men)', category: 'Hostel', position: [10.0346, 76.3260], description: 'Post-metric hostel for OBC students on the main campus.' },
    { id: 'cusat_sahara', name: 'Sahara B.Tech Hostel (Men)', category: 'Hostel', position: [10.0339, 76.3251], description: 'B.Tech hostel for School of Engineering students.' },
    { id: 'cusat_aiswarya', name: 'Aiswarya Hostel (Women)', category: 'Hostel', position: [10.0368, 76.3268], description: 'First-year women\u2019s hostel on the main campus, capacity around 164.' },
    { id: 'cusat_athulya', name: 'Athulya Hostel (Women)', category: 'Hostel', position: [10.0364, 76.3272], description: 'Research scholars\u2019 hostel for women.' },
    { id: 'cusat_anaswara', name: 'Anaswara Hostel (Women)', category: 'Hostel', position: [10.0366, 76.3276], description: 'Women\u2019s hostel for senior students, one of the larger hostels on campus.' },
    { id: 'cusat_anagha', name: 'Anagha Post Metric Hostel (Women)', category: 'Hostel', position: [10.0359, 76.3270], description: 'Post-metric hostel for SC/ST/OEC women students.' },
    { id: 'cusat_ananya', name: 'Ananya Post Metric Hostel (Women)', category: 'Hostel', position: [10.0357, 76.3274], description: 'Post-metric hostel for OBC women students.' },
    { id: 'cusat_alakananda', name: 'Alakananda B.Tech Hostel (Women)', category: 'Hostel', position: [10.0370, 76.3274], description: 'B.Tech hostel for women students of the School of Engineering.' },

    // ------------------------------------------------------------------ Lab
    { id: 'cusat_computer_centre', name: 'University Computer Centre', category: 'Lab', position: [10.0438, 76.3260], description: 'Central computing facility providing campus network, servers and student computing access.' },
    { id: 'cusat_central_instrumentation', name: 'Central Instrumentation Facility', category: 'Lab', position: [10.0474, 76.3282], description: 'Shared analytical instrumentation supporting research across departments.' },
    { id: 'cusat_workshop', name: 'Central Workshop', category: 'Lab', position: [10.0402, 76.3252], description: 'Machining, welding, fitting and carpentry workshops for engineering students.' },
    { id: 'cusat_structural_lab', name: 'Structural Engineering Laboratory', category: 'Lab', position: [10.0413, 76.3254], description: 'Concrete, steel and structural testing equipment for civil engineering.' },
    { id: 'cusat_geotech_lab', name: 'Geotechnical Engineering Laboratory', category: 'Lab', position: [10.0415, 76.3252], description: 'Soil mechanics and foundation testing facilities.' },
    { id: 'cusat_fluid_lab', name: 'Fluid Mechanics Laboratory', category: 'Lab', position: [10.0418, 76.3255], description: 'Hydraulics benches and flow measurement equipment for mechanical and civil students.' },
    { id: 'cusat_thermal_lab', name: 'Thermal Engineering Laboratory', category: 'Lab', position: [10.0416, 76.3253], description: 'Heat transfer, IC engines and refrigeration test rigs.' },
    { id: 'cusat_cadcam_lab', name: 'CAD/CAM Laboratory', category: 'Lab', position: [10.0419, 76.3256], description: 'Design software and CNC training for mechanical and production students.' },
    { id: 'cusat_materials_lab', name: 'Materials Testing Laboratory', category: 'Lab', position: [10.0412, 76.3251], description: 'Mechanical testing and metallography equipment for engineering materials.' },
    { id: 'cusat_vlsi_lab', name: 'VLSI Design Laboratory', category: 'Lab', position: [10.0418, 76.3269], description: 'EDA tools and FPGA boards for chip design coursework.' },
    { id: 'cusat_embedded_lab', name: 'Embedded Systems Laboratory', category: 'Lab', position: [10.0420, 76.3270], description: 'Microcontroller, IoT and real-time systems experimentation.' },
    { id: 'cusat_comm_lab', name: 'Communication Systems Laboratory', category: 'Lab', position: [10.0417, 76.3267], description: 'RF, microwave and digital communication measurement equipment.' },
    { id: 'cusat_aiml_lab', name: 'AI & Machine Learning Laboratory', category: 'Lab', position: [10.0411, 76.3264], description: 'GPU workstations and datasets for AI, vision and NLP research.' },
    { id: 'cusat_network_lab', name: 'Networking & Cybersecurity Laboratory', category: 'Lab', position: [10.0409, 76.3266], description: 'Network simulation, routing and security testing facilities.' },
    { id: 'cusat_physics_lab', name: 'Physics Laboratory', category: 'Lab', position: [10.0451, 76.3292], description: 'General and advanced physics experiment stations.' },
    { id: 'cusat_optics_lab', name: 'Optics & Laser Laboratory', category: 'Lab', position: [10.0444, 76.3307], description: 'Laser, interferometry and fibre-optic experiment facilities.' },
    { id: 'cusat_chem_lab', name: 'Analytical Chemistry Laboratory', category: 'Lab', position: [10.0470, 76.3302], description: 'Spectroscopic and chromatographic analysis equipment.' },
    { id: 'cusat_polymer_lab', name: 'Polymer Processing Laboratory', category: 'Lab', position: [10.0424, 76.3279], description: 'Extrusion, moulding and compounding equipment for polymer students.' },
    { id: 'cusat_rubber_lab', name: 'Rubber Testing Laboratory', category: 'Lab', position: [10.0425, 76.3278], description: 'Rubber cure, tensile and ageing test equipment.' },
    { id: 'cusat_microbio_lab', name: 'Microbiology Laboratory', category: 'Lab', position: [10.0459, 76.3307], description: 'Culture, microscopy and molecular biology benches for marine and biotechnology research.' },
    { id: 'cusat_bioinformatics_lab', name: 'Bioinformatics Laboratory', category: 'Lab', position: [10.0477, 76.3297], description: 'Computational biology workstations and sequence analysis tools.' },
    { id: 'cusat_ocean_lab', name: 'Oceanography Laboratory', category: 'Lab', position: [10.0463, 76.3296], description: 'Water sampling, CTD and chemical analysis facilities for marine sciences.' },
    { id: 'cusat_atm_lab', name: 'Atmospheric Instrumentation Laboratory', category: 'Lab', position: [10.0469, 76.3310], description: 'Weather stations, air-quality monitors and atmospheric sensing equipment.' },
    { id: 'cusat_fire_lab', name: 'Fire Safety Laboratory', category: 'Lab', position: [10.0407, 76.3262], description: 'Fire detection, suppression and industrial safety training facilities.' },
    { id: 'cusat_energy_lab', name: 'Energy Systems Laboratory', category: 'Lab', position: [10.0427, 76.3286], description: 'Solar, energy storage and efficiency measurement test benches.' },
    { id: 'cusat_metrology_lab', name: 'Metrology & Instrumentation Laboratory', category: 'Lab', position: [10.0414, 76.3273], description: 'Calibration, sensor characterisation and precision measurement equipment.' },

    // -------------------------------------------------------------- Canteen
    { id: 'cusat_canteen', name: 'Campus Cafe (Main Canteen)', category: 'Canteen', position: [10.0430, 76.3265], description: 'Main dining hall serving South and North Indian meals, open on working days from morning to evening.', events: ['Food Fest'] },
    { id: 'cusat_coffee', name: 'Triveni Coffee House', category: 'Canteen', position: [10.0427, 76.3268], description: 'Popular coffee house near the academic core, open through the working day.' },
    { id: 'cusat_foodcourt', name: 'SOE Food Court', category: 'Canteen', position: [10.0409, 76.3264], description: 'Snack counters and meals for the School of Engineering and Siberia campus.' },
    { id: 'cusat_kiosk', name: 'Library Snacks Kiosk', category: 'Canteen', position: [10.0441, 76.3282], description: 'Tea, coffee and short eats next to the central library.' },
    { id: 'cusat_hostel_mess', name: 'Hostel Mess Complex', category: 'Canteen', position: [10.0350, 76.3258], description: 'Shared mess halls serving the men\u2019s and women\u2019s hostels.' },

    // ------------------------------------------------------------- Facility
    { id: 'cusat_library', name: 'University Library', category: 'Facility', position: [10.0435, 76.3255], description: 'Central library with books, journals, theses, digital resources and reading rooms.', established: 1975, events: ['Book Fair', 'Research Workshop'] },
    { id: 'cusat_oat', name: 'Open Air Theatre (OAT)', category: 'Facility', position: [10.0410, 76.3250], description: 'Outdoor stage for cultural nights, concerts and festival performances.', established: 1988, events: ['Arts Fest Main Stage', 'Sargam Finale'] },
    { id: 'cusat_amenity', name: 'Student Amenity Centre', category: 'Facility', position: [10.0395, 76.3265], description: 'Indoor games, gymnasium and student union offices.', established: 2005 },
    { id: 'cusat_health', name: 'University Health Centre', category: 'Facility', position: [10.0435, 76.3245], description: 'Primary medical care, first aid and referral services for students and staff.', established: 1980, events: ['Blood Donation Camp'] },
    { id: 'cusat_bank', name: 'SBI CUSAT Branch', category: 'Facility', position: [10.0445, 76.3268], description: 'State Bank of India branch and ATM serving the campus.' },
    { id: 'cusat_sports', name: 'University Stadium & Athletics Track', category: 'Facility', position: [10.0390, 76.3235], description: 'Main sports ground with athletics track for university competitions.', established: 1985, events: ['Annual Sports Meet'] },
    { id: 'cusat_indoor', name: 'Indoor Stadium', category: 'Facility', position: [10.0393, 76.3242], description: 'Badminton, table tennis and indoor games courts.' },
    { id: 'cusat_pool', name: 'Swimming Pool', category: 'Facility', position: [10.0396, 76.3238], description: 'Campus swimming pool used for training and university events.' },
    { id: 'cusat_ground', name: 'Cricket & Football Grounds', category: 'Facility', position: [10.0386, 76.3228], description: 'Open playing fields used for inter-department and inter-college tournaments.' },
    { id: 'cusat_guesthouse', name: 'University Guest House', category: 'Facility', position: [10.0440, 76.3248], description: 'Accommodation for visiting academics, examiners and official guests.' },
    { id: 'cusat_coop', name: 'CUSAT Co-operative Store', category: 'Facility', position: [10.0443, 76.3262], description: 'Stationery, textbooks and daily necessities for the campus community.' },
    { id: 'cusat_print', name: 'Printing & Photocopy Centre', category: 'Facility', position: [10.0441, 76.3272], description: 'Photocopying, printing, binding and thesis formatting services.' },
    { id: 'cusat_ciie', name: 'Centre for Innovation, Incubation & Entrepreneurship', category: 'Facility', position: [10.0428, 76.3284], description: 'Mentoring, incubation space and industry connections for student and faculty startups.' },
    { id: 'cusat_auditorium', name: 'Convocation & Auditorium Complex', category: 'Facility', position: [10.0432, 76.3288], description: 'Main auditorium for convocations, conferences and guest lectures.' },
    { id: 'cusat_parking', name: 'Main Parking Bay', category: 'Facility', position: [10.0438, 76.3254], description: 'Two-wheeler and car parking for the administrative and library zone.' },
    { id: 'cusat_busbay', name: 'Campus Bus Bay', category: 'Facility', position: [10.0436, 76.3242], description: 'Pick-up and drop point for university shuttles and city buses.' },
    { id: 'cusat_water', name: 'Water Treatment Plant', category: 'Facility', position: [10.0347, 76.3235], description: 'Campus water supply and treatment facility.' },
    { id: 'cusat_substation', name: 'Electrical Substation', category: 'Facility', position: [10.0400, 76.3247], description: 'KSEB substation and campus power distribution point.' },
    { id: 'cusat_green', name: 'Central Green & Lawns', category: 'Facility', position: [10.0422, 76.3250], description: 'Open green space used for gatherings, informal study and campus events.' },
    { id: 'cusat_main_gate', name: 'Campus Entrance Plaza', category: 'Facility', position: [10.0442, 76.3236], description: 'Main approach to the Thrikkakara campus from Seaport-Airport Road.' },
];

export const institutions: Institution[] = seeds.map((seed) => ({
    id: seed.id,
    name: seed.name,
    category: seed.category,
    description: seed.description,
    position: seed.position,
    facultyCount: seed.facultyCount ?? 'N/A',
    placementRate: seed.placementRate ?? 'N/A',
    established: seed.established,
    color: CATEGORY_COLORS[seed.category],
    events: seed.events,
}));

export const CAMPUS_CATEGORIES = Object.keys(CATEGORY_COLORS) as Category[];

export const getInstitutionById = (id: string): Institution | undefined => {
    return institutions.find(inst => inst.id === id);
};
