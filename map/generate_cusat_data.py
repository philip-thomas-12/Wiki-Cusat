import json
import random

# Base coordinates: Center 10.041, 76.326.
# Bounds: Lat: 10.035 to 10.049, Lng: 76.318 to 76.334

def rand_lat(): return round(random.uniform(10.035, 10.049), 5)
def rand_lng(): return round(random.uniform(76.318, 76.334), 5)

categories = {
    'Hostel': {'color': '#f59e0b'},
    'Engineering': {'color': 'var(--color-brand-secondary)'},
    'Science': {'color': 'var(--color-brand-tertiary)'},
    'Humanities': {'color': 'var(--color-brand-primary)'},
    'Facility': {'color': 'var(--text-muted)'},
    'Canteen': {'color': '#ef4444'},
    'Sports': {'color': '#22c55e'},
    'Admin': {'color': '#64748b'},
    'Research Lab': {'color': 'var(--color-accent)'},
}

data = []
id_counter = 1

def add_inst(name, cat, desc, fac, place, est):
    global id_counter
    data.append({
        'id': f'loc_{id_counter}',
        'name': name,
        'category': cat,
        'description': desc,
        'position': [rand_lat(), rand_lng()],
        'facultyCount': fac,
        'placementRate': place,
        'established': est,
        'color': categories[cat]['color'],
        'projects': [{'title': f'Research {id_counter}', 'description': 'Ongoing advanced studies'}] if cat in ['Engineering', 'Science', 'Research Lab'] else []
    })
    id_counter += 1

# 1-10 Hostels
hostels = ['Sanathana Boys Hostel', 'Siberia Boys Hostel', 'Sarovar Boys Hostel', 'Swaraj Boys Hostel', 'Sagar Boys Hostel', 'Anaswara Girls Hostel', 'Athulya Girls Hostel', 'Aiswarya Girls Hostel', 'Ananya Girls Hostel', 'Anagha Girls Hostel']
for h in hostels: add_inst(h, 'Hostel', f'Student residential facility providing safe and comfortable housing.', 'N/A', 'N/A', random.randint(1980, 2010))

# 11-20 Schools
schools = ['School of Engineering (SOE)', 'School of Management Studies (SMS)', 'School of Legal Studies (SLS)', 'School of Environmental Studies', 'School of Marine Sciences', 'School of Industrial Fisheries', 'School of Computer Science Studies', 'School of Architecture', 'School of Photonics', 'School of Earth Sciences']
for s in schools: add_inst(s, 'Engineering' if 'Engineering' in s else 'Science', f'Premier {s} providing advanced degrees and research programs.', random.randint(20, 100), f'{random.randint(80, 99)}%', random.randint(1971, 2005))

# 21-30 SOE Departments
soe_depts = ['Dept of Computer Science & IT', 'Dept of Electronics & Communication', 'Dept of Electrical & Electronics', 'Dept of Mechanical Engineering', 'Dept of Civil Engineering', 'Dept of Safety & Fire Engineering', 'Dept of AI & Robotics', 'Dept of Basic Sciences (SOE)', 'Central Workshop (SOE)', 'SOE Seminar Hall']
for d in soe_depts: add_inst(d, 'Engineering', f'Specialized engineering division focusing on {d.split("of ")[-1]}.', random.randint(15, 45), f'{random.randint(85, 98)}%', random.randint(1979, 2020))

# 31-40 Science Departments
sci_depts = ['Dept of Physics', 'Dept of Applied Chemistry', 'Dept of Mathematics', 'Dept of Statistics', 'Dept of Biotechnology', 'Dept of Polymer Science', 'Dept of Ship Technology', 'Dept of Instrumentation', 'Dept of Atmospheric Sciences', 'Dept of Chemical Oceanography']
for d in sci_depts: add_inst(d, 'Science', f'Academic and research department focusing on fundamental and applied {d.split("of ")[-1]}.', random.randint(10, 30), f'{random.randint(60, 90)}%', random.randint(1971, 2000))

# 41-50 Humanities & Others
hum_depts = ['Dept of Applied Economics', 'Dept of Commerce', 'Dept of Hindi', 'Dept of Foreign Languages', 'Dept of Youth Welfare', 'Dept of Physical Education', 'DDU Kaushal Kendra', 'Centre for Science in Society (C-SiS)', 'IUCIPRS', 'NCAAH']
for d in hum_depts: add_inst(d, 'Humanities', f'Department facilitating research and education in humanities and specialized studies.', random.randint(10, 25), 'N/A', random.randint(1975, 2015))

# 51-60 Admin & Facilities
admin_facs = ['Main Administrative Office', 'IRAA Hub', 'Controller of Examinations', 'CUSAT Health Centre', 'Central University Library', 'SOE Reference Library', 'STIC Hub', 'CUSAT Post Office', 'State Bank of India (CUSAT Branch)', 'SBI ATM Kiosk']
for f in admin_facs: add_inst(f, 'Admin' if 'Admin' in f or 'Office' in f else 'Facility', f'Centralized university facility supporting students and administration.', 'N/A', 'N/A', random.randint(1971, 1995))

# 61-70 Canteens & Dining
canteens = ['Triveni Coffee House', 'Indian Coffee Board', 'SOE Main Canteen', 'Science Block Canteen', 'Hostel Mess Central', 'Staff Canteen', 'Milma Booth Kiosk', 'Campus Juice Shop', 'Night Canteen', 'Student Amenity Cafeteria']
for c in canteens: add_inst(c, 'Canteen', f'Campus dining and social gathering location.', 'N/A', 'N/A', random.randint(1990, 2022))

# 71-80 Student Amenities
sports = ['Student Amenity Centre', 'Open Air Theatre (OAT)', 'University Seminar Complex', 'Main Auditorium', 'CUSAT Gymnasium', 'Indoor Sports Stadium', 'Main Athletics Field', 'Basketball Court Complex', 'Volleyball Courts', 'Tennis Courts']
for s in sports: add_inst(s, 'Sports' if 'Court' in s or 'Stadium' in s or 'Gym' in s or 'Field' in s else 'Facility', f'University amenity for recreation and events.', 'N/A', 'N/A', random.randint(1980, 2015))

# 81-90 Research Labs
labs = ['Advanced Polymer Lab', 'Microwave Research Lab', 'AI & Machine Learning Lab', 'VLSI Design Centre', 'Optoelectronics Lab', 'Industrial Catalysis Lab', 'Bioinformatics Centre', 'Marine Technology Lab', 'Nano Technology Lab', 'Robotics & Automation Lab']
for l in labs: add_inst(l, 'Research Lab', f'State-of-the-art laboratory for advanced university research.', random.randint(5, 15), 'N/A', random.randint(2000, 2023))

# 91-100 Misc
misc = ['Main Gate (Arch)', 'South Gate', 'Campus Security Office', 'University Guest House', 'Visiting Faculty Complex', 'Vice Chancellor Residence', 'Staff Quarters Type A', 'Staff Quarters Type B', 'Botanical Garden', 'Campus Eco Park']
for m in misc: add_inst(m, 'Facility', f'Campus infrastructure and support facility.', 'N/A', 'N/A', random.randint(1971, 2000))

# Generate TS code
ts_code = """import type { LatLngExpression } from 'leaflet';

export interface Institution {
    id: string;
    name: string;
    category: string;
    description: string;
    position: LatLngExpression;
    facultyCount: number | string;
    placementRate: string;
    established: number;
    color: string;
    projects?: { title: string; description: string }[];
}

export const institutions: Institution[] = """

ts_code += json.dumps(data, indent=4) + ";\n\n"
ts_code += """export const getInstitutionById = (id: string): Institution | undefined => {
  return institutions.find(inst => inst.id === id);
};
"""

with open('src/data/institutions.ts', 'w') as f:
    f.write(ts_code)

print(f"Generated {len(data)} institutions!")
