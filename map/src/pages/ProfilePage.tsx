import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { User, Github, Linkedin, Edit2, LogOut, Briefcase, GraduationCap, Award, BookOpen, Globe, Map as MapIcon, UserPlus, Save, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import './Profile.css';

export const ProfilePage: React.FC = () => {
    const navigate = useNavigate();
    const { id } = useParams<{ id: string }>();
    const [loading, setLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [saveLoading, setSaveLoading] = useState(false);
    const [isOwnProfile, setIsOwnProfile] = useState(true);
    
    // Comprehensive state for user profile
    const [profile, setProfile] = useState<any>(null);

    useEffect(() => {
        fetchUserProfile();
    }, [id]);

    const fetchUserProfile = async () => {
        try {
            setLoading(true);
            if (!supabase) {
                navigate('/login');
                return;
            }

            const { data: { user } } = await supabase.auth.getUser();
            
            if (!user && !id) {
                navigate('/login');
                return;
            }

            const targetId = id || user?.id;
            const ownProfile = !id || id === user?.id;
            setIsOwnProfile(ownProfile);

            if (!targetId) return;

            // 1. Get base profile info
            const { data: baseProfile, error: profileError } = await supabase
                .from('profile_users')
                .select('*')
                .eq('id', targetId)
                .single();

            if (profileError) throw profileError;

            // 2. Get detailed info based on role
            let details = {};
            if (baseProfile.role === 'student' || baseProfile.role === 'alumnus') {
                const { data: studentData } = await supabase
                    .from('student_details')
                    .select('*')
                    .eq('id', targetId)
                    .single();
                details = studentData || {};
            } else if (baseProfile.role === 'teacher') {
                const { data: teacherData } = await supabase
                    .from('teacher_details')
                    .select('*')
                    .eq('id', targetId)
                    .single();
                details = teacherData || {};
            }

            setProfile({
                ...baseProfile,
                email: ownProfile && user ? user.email : null,
                details
            });
        } catch (error) {
            console.error('Error fetching profile:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        try {
            setSaveLoading(true);
            if (!supabase) return;

            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            // Update base profile
            const { error: baseError } = await supabase
                .from('profile_users')
                .update({
                    name: profile.name,
                    linkedin_url: profile.linkedin_url,
                    github_url: profile.github_url
                })
                .eq('id', user.id);

            if (baseError) throw baseError;

            // Update detailed info
            if (profile.role === 'student' || profile.role === 'alumnus') {
                const { error: detailError } = await supabase
                    .from('student_details')
                    .update({
                        student_id: profile.details.student_id,
                        department: profile.details.department,
                        branch: profile.details.branch,
                        semester: profile.details.semester,
                        graduation_year: profile.details.graduation_year,
                        clubs: profile.details.clubs
                    })
                    .eq('id', user.id);
                if (detailError) throw detailError;
            } else if (profile.role === 'teacher') {
                const { error: detailError } = await supabase
                    .from('teacher_details')
                    .update({
                        employee_id: profile.details.employee_id,
                        department: profile.details.department,
                        specialization: profile.details.specialization,
                        qualification: profile.details.qualification,
                        research_papers: profile.details.research_papers
                    })
                    .eq('id', user.id);
                if (detailError) throw detailError;
            }

            setIsEditing(false);
            // Optional: Re-fetch or just keep local state if it's already updated
        } catch (error) {
            console.error('Error saving profile:', error);
            alert('Failed to save profile changes.');
        } finally {
            setSaveLoading(false);
        }
    };

    const handleLogout = async () => {
        await supabase?.auth.signOut();
        navigate('/login');
    };

    if (loading) {
        return (
            <div className="profile-container bento-container flex items-center justify-center">
                <div className="text-center">
                    <div className="spinner-large mb-4"></div>
                    <p className="text-secondary animate-pulse">Synchronizing your CUSAT Identity...</p>
                </div>
            </div>
        );
    }

    if (!profile) return null;

    const roleName = profile.role.toUpperCase();

    return (
        <div className="profile-page-wrapper">
            <div className="profile-container">
            <div className="profile-nav-top">
                <Link to="/map" className="btn btn-ghost btn-sm">
                    <MapIcon size={18} /> Back to Map
                </Link>
            </div>
            
            <div className="profile-grid bento-grid">
                
                {/* 1. Profile Header (Main Bento Box) */}
                <div className={`bento-box col-span-8 row-span-2 profile-main ${isEditing ? 'editing-glow' : ''}`}>
                    <div className="profile-header-content">
                        <div className="profile-avatar-wrapper">
                            <div className="profile-avatar">
                                <User size={64} />
                            </div>
                            <div className="role-badge">{roleName}</div>
                        </div>
                        <div className="profile-info">
                            {isEditing ? (
                                <input 
                                    className="edit-input-h1" 
                                    value={profile.name} 
                                    onChange={(e) => setProfile({...profile, name: e.target.value})}
                                />
                            ) : (
                                <h1>{profile.name}</h1>
                            )}
                            {profile.email && <p className="profile-id"><span className="text-muted">Email:</span> {profile.email}</p>}
                            <div className="profile-actions">
                                {isOwnProfile && (
                                    <>
                                        {isEditing ? (
                                            <>
                                                <button className="btn btn-primary btn-sm" onClick={handleSave} disabled={saveLoading}>
                                                    <Save size={14} /> {saveLoading ? 'Saving...' : 'Save Changes'}
                                                </button>
                                                <button className="btn btn-ghost btn-sm" onClick={() => setIsEditing(false)}>
                                                    <X size={14} /> Cancel
                                                </button>
                                            </>
                                        ) : (
                                            <button className="btn btn-primary btn-sm" onClick={() => setIsEditing(true)}>
                                                <Edit2 size={14} /> Edit Profile
                                            </button>
                                        )}
                                        <button className="btn btn-ghost btn-sm text-accent" onClick={handleLogout}><LogOut size={14} /> Logout</button>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* 2. Knowledge Contribution Stats (For Students/Teachers/Alumni) */}
                {(profile.role === 'student' || profile.role === 'alumnus' || profile.role === 'teacher') && (
                    <div className="bento-box col-span-4 row-span-1 stats-box">
                        <div className="stat-header">
                            {profile.role === 'teacher' ? <Award size={20} className="text-primary" /> : <BookOpen size={20} className="text-primary" />}
                            <span>{profile.role === 'teacher' ? 'Faculty Impact' : 'Knowledge Impact'}</span>
                        </div>
                        <div className="stat-value text-gradient">
                            {profile.role === 'teacher' ? 'Verified' : (profile.details?.knowledge_points || 0)}
                        </div>
                        <p className="stat-label">{profile.role === 'teacher' ? 'Official Member' : 'Contributions Indexed'}</p>
                        {profile.role !== 'teacher' && (
                            <div className="progress-bar-bg">
                                <div 
                                    className="progress-bar-fill" 
                                    style={{width: `${Math.min((profile.details?.knowledge_points || 0), 100)}%`}}
                                ></div>
                            </div>
                        )}
                    </div>
                )}

                {/* 3. Social Integration Links */}
                <div className="bento-box col-span-4 row-span-1 social-box">
                    <div className="stat-header">
                        <Globe size={20} className="text-secondary" />
                        <span>Connected Accounts</span>
                    </div>
                    <div className="social-links">
                        {isEditing ? (
                            <div className="edit-social-fields">
                                <div className="mini-input-group">
                                    <Github size={14} />
                                    <input 
                                        placeholder="GitHub URL" 
                                        value={profile.github_url || ''} 
                                        onChange={(e) => setProfile({...profile, github_url: e.target.value})}
                                    />
                                </div>
                                <div className="mini-input-group">
                                    <Linkedin size={14} />
                                    <input 
                                        placeholder="LinkedIn URL" 
                                        value={profile.linkedin_url || ''} 
                                        onChange={(e) => setProfile({...profile, linkedin_url: e.target.value})}
                                    />
                                </div>
                            </div>
                        ) : (
                            <>
                                <a href={profile.github_url} target="_blank" rel="noreferrer" className={`social-pill github ${!profile.github_url ? 'disabled' : ''}`}>
                                    <Github size={16} /> GitHub
                                </a>
                                <a href={profile.linkedin_url} target="_blank" rel="noreferrer" className={`social-pill linkedin ${!profile.linkedin_url ? 'disabled' : ''}`}>
                                    <Linkedin size={16} /> LinkedIn
                                </a>
                            </>
                        )}
                    </div>
                </div>

                {/* 4. Academic / Professional Details */}
                {profile.role !== 'outsider' && (
                    <div className="bento-box col-span-4 row-span-2 academic-box">
                        <div className="box-header">
                            <GraduationCap size={20} />
                            <h3>{profile.role === 'teacher' ? 'Faculty Data' : 'Academic Data'}</h3>
                        </div>
                        <div className="details-list">
                            <div className="detail-item">
                                <span className="label">ID Number</span>
                                {isEditing ? (
                                    <input 
                                        className="edit-detail-input"
                                        value={profile.details?.[profile.role === 'teacher' ? 'employee_id' : 'student_id'] || ''} 
                                        onChange={(e) => setProfile({
                                            ...profile, 
                                            details: {
                                                ...profile.details, 
                                                [profile.role === 'teacher' ? 'employee_id' : 'student_id']: e.target.value
                                            }
                                        })}
                                    />
                                ) : (
                                    <span className="value">{profile.details?.[profile.role === 'teacher' ? 'employee_id' : 'student_id'] || 'N/A'}</span>
                                )}
                            </div>

                            <div className="detail-item">
                                <span className="label">Department</span>
                                {isEditing ? (
                                    <input 
                                        className="edit-detail-input"
                                        value={profile.details?.department || ''} 
                                        onChange={(e) => setProfile({
                                            ...profile, 
                                            details: {...profile.details, department: e.target.value}
                                        })}
                                    />
                                ) : (
                                    <span className="value">{profile.details?.department || 'Not Set'}</span>
                                )}
                            </div>
                            
                            {(profile.role === 'student' || profile.role === 'alumnus') ? (
                                <>
                                    <div className="detail-item">
                                        <span className="label">Branch</span>
                                        {isEditing ? (
                                            <input 
                                                className="edit-detail-input"
                                                value={profile.details?.branch || ''} 
                                                onChange={(e) => setProfile({
                                                    ...profile, 
                                                    details: {...profile.details, branch: e.target.value}
                                                })}
                                            />
                                        ) : (
                                            <span className="value">{profile.details?.branch || 'Not Set'}</span>
                                        )}
                                    </div>
                                    <div className="detail-item">
                                        <span className="label">Semester</span>
                                        {isEditing ? (
                                            <input 
                                                type="number"
                                                className="edit-detail-input"
                                                value={profile.details?.semester || ''} 
                                                onChange={(e) => setProfile({
                                                    ...profile, 
                                                    details: {...profile.details, semester: parseInt(e.target.value)}
                                                })}
                                            />
                                        ) : (
                                            <span className="value">S{profile.details?.semester || '?'}</span>
                                        )}
                                    </div>
                                    {profile.role === 'alumnus' && (
                                        <div className="detail-item">
                                            <span className="label">Graduation Year</span>
                                            {isEditing ? (
                                                <input 
                                                    type="number"
                                                    className="edit-detail-input"
                                                    value={profile.details?.graduation_year || ''} 
                                                    onChange={(e) => setProfile({
                                                        ...profile, 
                                                        details: {...profile.details, graduation_year: parseInt(e.target.value)}
                                                    })}
                                                />
                                            ) : (
                                                <span className="value">{profile.details?.graduation_year || 'Not Set'}</span>
                                            )}
                                        </div>
                                    )}
                                </>
                            ) : (
                                <>
                                    <div className="detail-item">
                                        <span className="label">Specialization</span>
                                        {isEditing ? (
                                            <input 
                                                className="edit-detail-input"
                                                value={profile.details?.specialization || ''} 
                                                onChange={(e) => setProfile({
                                                    ...profile, 
                                                    details: {...profile.details, specialization: e.target.value}
                                                })}
                                            />
                                        ) : (
                                            <span className="value">{profile.details?.specialization || 'Not Set'}</span>
                                        )}
                                    </div>
                                    <div className="detail-item">
                                        <span className="label">Qualification</span>
                                        {isEditing ? (
                                            <input 
                                                className="edit-detail-input"
                                                value={profile.details?.qualification || ''} 
                                                onChange={(e) => setProfile({
                                                    ...profile, 
                                                    details: {...profile.details, qualification: e.target.value}
                                                })}
                                            />
                                        ) : (
                                            <span className="value">{profile.details?.qualification || 'Not Set'}</span>
                                        )}
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                )}

                {/* 5. Projects / Research & Contributions */}
                <div className={`bento-box ${profile.role === 'outsider' ? 'col-span-12' : 'col-span-8'} row-span-2 projects-box`}>
                    <div className="box-header">
                        <Briefcase size={20} />
                        <h3>{profile.role === 'teacher' ? 'Research & Papers' : 'Synchronized Projects'}</h3>
                    </div>
                    
                    {profile.role === 'teacher' ? (
                        <div className="research-content">
                             {isEditing ? (
                                <textarea 
                                    className="edit-textarea"
                                    value={profile.details?.research_papers || ''} 
                                    onChange={(e) => setProfile({
                                        ...profile, 
                                        details: {...profile.details, research_papers: e.target.value}
                                    })}
                                    placeholder="Enter your published research papers..."
                                />
                            ) : (
                                <p className="research-papers-text">
                                    {profile.details?.research_papers || 'No research papers listed yet.'}
                                </p>
                            )}
                        </div>
                    ) : (
                        <div className="projects-grid">
                            {(profile.details?.projects || ['Wiki CUSAT']).map((proj: string, idx: number) => (
                                <div key={idx} className="project-card">
                                    <div className="project-icon"><Award size={18} /></div>
                                    <div className="project-info">
                                        <h4>{proj}</h4>
                                        <span className="badge-sync">Indexed</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                    
                    <div className="sync-section">
                        <p className="text-muted">Last indexed via AI Core 2 hours ago</p>
                        <button className="btn-sync" onClick={() => fetchUserProfile()}>Re-Sync Profile</button>
                    </div>
                </div>

                {/* 6. Clubs & Community */}
                <div className="bento-box col-span-12 row-span-1 clubs-box">
                    <div className="box-header">
                        <UserPlus size={20} />
                        <h3>Verified Organizations & Clubs</h3>
                    </div>
                    <div className="clubs-flex">
                        {(profile.details?.clubs || []).map((club: string, idx: number) => (
                            <div key={idx} className="club-chip-wrapper">
                                <span className="club-chip">{club}</span>
                                {isEditing && (
                                    <button 
                                        className="remove-club-btn"
                                        onClick={() => {
                                            const currentClubs = profile.details?.clubs || [];
                                            const newClubs = currentClubs.filter((_: any, i: number) => i !== idx);
                                            setProfile({
                                                ...profile,
                                                details: {...profile.details, clubs: newClubs}
                                            });
                                        }}
                                    >
                                        <X size={10} />
                                    </button>
                                )}
                            </div>
                        ))}
                        {isEditing && (
                            <button className="add-club-btn" onClick={() => {
                                const newClub = prompt('Enter club name:');
                                if (newClub) {
                                    setProfile({
                                        ...profile,
                                        details: {...profile.details, clubs: [...(profile.details.clubs || []), newClub]}
                                    });
                                }
                            }}>+ Add Club</button>
                        )}
                    </div>
                </div>

            </div>
        </div>
    </div>
    );
};
