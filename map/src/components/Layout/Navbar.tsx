import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Menu, Search, Bell, User, MapPin } from 'lucide-react';
import { institutions } from '../../data/institutions';
import type { Institution } from '../../data/institutions';
import { supabase } from '../../lib/supabase';
import './Navbar.css';

interface NavbarProps {
    onSearchSelect?: (id: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onSearchSelect }) => {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<Institution[]>([]);
    const [isFocused, setIsFocused] = useState(false);
    const [userName, setUserName] = useState<string | null>(null);
    const searchRef = useRef<HTMLDivElement>(null);

    // Fetch user name for profile display
    useEffect(() => {
        const client = supabase;
        if (!client) return;

        const getUser = async () => {
            const { data: { user } } = await client.auth.getUser();
            if (user) {
                const { data } = await client
                    .from('profile_users')
                    .select('name')
                    .eq('id', user.id)
                    .single();
                if (data) setUserName(data.name);
            }
        };
        getUser();

        // Listen for auth changes
        const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => {
            if (session?.user) {
                getUser();
            } else {
                setUserName(null);
            }
        });

        return () => subscription.unsubscribe();
    }, []);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
                setIsFocused(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        if (query.trim().length > 1) {
            const lowerQuery = query.toLowerCase();
            const filtered = institutions.filter(inst =>
                inst.name.toLowerCase().includes(lowerQuery) ||
                inst.category.toLowerCase().includes(lowerQuery)
            ).slice(0, 8);
            setResults(filtered);
        } else {
            setResults([]);
        }
    }, [query]);

    const handleSelect = (inst: Institution) => {
        setQuery('');
        setIsFocused(false);
        if (onSearchSelect) {
            onSearchSelect(inst.id);
        }
    };

    return (
        <header className="navbar glass-panel">
            <div className="navbar-left">
                <button className="btn btn-ghost icon-btn">
                    <Menu size={24} />
                </button>
                <div className="brand">
                    <span className="brand-text">Wiki <span className="text-primary">CUSAT</span></span>
                </div>
            </div>

            <div className="navbar-center">
                <div className="search-container" ref={searchRef} style={{ position: 'relative', width: '100%' }}>
                    <div className="search-bar">
                        <Search size={18} className="search-icon" />
                        <input
                            type="text"
                            placeholder="Locate departments, hostels, labs..."
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            onFocus={() => setIsFocused(true)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && results.length > 0) {
                                    handleSelect(results[0]);
                                }
                            }}
                        />
                    </div>

                    {isFocused && results.length > 0 && (
                        <div className="search-dropdown glass-panel bento-box">
                            {results.map(inst => (
                                <div 
                                    key={inst.id} 
                                    className="search-result-item"
                                    onClick={() => handleSelect(inst)}
                                >
                                    <div className="result-icon" style={{ backgroundColor: inst.color }}>
                                        <MapPin size={16} color="white" />
                                    </div>
                                    <div className="result-text" style={{ flex: 1, overflow: 'hidden' }}>
                                        <div className="result-name">{inst.name}</div>
                                        <div className="result-category" style={{ color: inst.color }}>{inst.category}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <div className="navbar-right">
                <button className="btn btn-ghost icon-btn relative hide-mobile">
                    <Bell size={20} />
                    <span className="notification-badge"></span>
                </button>
                <Link to="/profile" className="user-profile-link">
                    {userName && <span className="user-name-label">{userName.split(' ')[0]}</span>}
                    <div className="avatar">
                        <User size={20} />
                    </div>
                </Link>
            </div>
        </header>
    );
};
