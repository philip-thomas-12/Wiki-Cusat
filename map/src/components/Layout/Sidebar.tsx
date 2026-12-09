import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Map, Users, FlaskConical, Building, BookOpen, Utensils, Landmark, Server } from 'lucide-react';
import './Sidebar.css';

interface NavItemProps {
    icon: React.ReactNode;
    label: string;
    active?: boolean;
    onClick: () => void;
}

const NavItem: React.FC<NavItemProps> = ({ icon, label, active, onClick }) => (
    <button
        type="button"
        className={`nav-item ${active ? 'active' : ''}`}
        onClick={onClick}
        aria-current={active ? 'page' : undefined}
    >
        <span className="nav-icon">{icon}</span>
        <span className="nav-label">{label}</span>
    </button>
);

/**
 * Navigation is expressed as map filters (?category=...) so every entry leads
 * somewhere real instead of being a decorative button.
 */
export const Sidebar: React.FC = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const activeCategory = searchParams.get('category');
    const onMap = window.location.pathname.startsWith('/map');

    const goToCategory = (category?: string) => {
        navigate(category ? `/map?category=${encodeURIComponent(category)}` : '/map');
    };

    return (
        <aside className="sidebar glass-panel">
            <nav className="sidebar-nav">
                <div className="nav-section">
                    <h3 className="section-title">Explore</h3>
                    <NavItem icon={<Map size={20} />} label="Campus Map" active={onMap && !activeCategory} onClick={() => goToCategory()} />
                    <NavItem icon={<BookOpen size={20} />} label="Departments" active={activeCategory === 'Engineering'} onClick={() => goToCategory('Engineering')} />
                    <NavItem icon={<FlaskConical size={20} />} label="Sciences" active={activeCategory === 'Science'} onClick={() => goToCategory('Science')} />
                    <NavItem icon={<Landmark size={20} />} label="Humanities & Law" active={activeCategory === 'Humanities'} onClick={() => goToCategory('Humanities')} />
                </div>

                <div className="nav-section">
                    <h3 className="section-title">Campus life</h3>
                    <NavItem icon={<Users size={20} />} label="Hostels" active={activeCategory === 'Hostel'} onClick={() => goToCategory('Hostel')} />
                    <NavItem icon={<Server size={20} />} label="Laboratories" active={activeCategory === 'Lab'} onClick={() => goToCategory('Lab')} />
                    <NavItem icon={<Building size={20} />} label="Facilities" active={activeCategory === 'Facility'} onClick={() => goToCategory('Facility')} />
                    <NavItem icon={<Utensils size={20} />} label="Canteens" active={activeCategory === 'Canteen'} onClick={() => goToCategory('Canteen')} />
                </div>
            </nav>

            <div className="sidebar-footer">
                <button
                    type="button"
                    className="ai-assistant-btn"
                    onClick={() => navigate('/map')}
                >
                    ✨ Back to campus map
                </button>
            </div>
        </aside>
    );
};
