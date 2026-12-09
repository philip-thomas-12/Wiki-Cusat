import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Users, FolderKanban, Building2, Briefcase, MapPin } from 'lucide-react';
import { Layout } from './components/Layout/Layout';
import { BentoGrid, BentoCard } from './components/Layout/BentoGrid';
import { getInstitutionById } from './data/institutions';
import Map, { NavigationControl, Marker } from 'react-map-gl/maplibre';
import { CommunityChat } from './components/Chat/CommunityChat';
import 'maplibre-gl/dist/maplibre-gl.css';

export const InstitutionDetail: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();

    const institutionData = getInstitutionById(id || '');

    if (!institutionData) {
        return (
            <Layout>
                <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-pure)' }}>
                    <h1>Institution not found</h1>
                    <button className="btn" onClick={() => navigate('/')} style={{ marginTop: '1rem' }}>Return to Map</button>
                </div>
            </Layout>
        );
    }

    return (
        <Layout>
            <div style={{ padding: '0 1.5rem', marginBottom: '1rem' }}>
                <button
                    className="btn btn-ghost"
                    onClick={() => navigate('/')}
                    style={{ padding: '0.5rem', borderRadius: 'var(--radius-full)' }}
                >
                    <ArrowLeft size={20} style={{ marginRight: '0.5rem' }} /> Back to Campus Map
                </button>
            </div>

            <BentoGrid>
                {/* Header Content */}
                <BentoCard className="col-span-12 row-span-1" delay={100}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', height: '100%' }}>
                        <div>
                            <div style={{ color: institutionData.color, fontWeight: '600', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '0.5rem', fontSize: '0.85rem' }}>
                                {institutionData.category}
                            </div>
                            <h1 className="text-gradient" style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>
                                {institutionData.name}
                            </h1>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', maxWidth: '800px' }}>
                                {institutionData.description}
                            </p>
                        </div>
                    </div>
                </BentoCard>

                {/* Maps & Street View */}
                <BentoCard className="col-span-12 row-span-3" delay={150} style={{ padding: 0, overflow: 'hidden', position: 'relative', minHeight: '450px', borderRadius: 'var(--radius-xl)' }}>
                    <Map
                        initialViewState={{
                            longitude: (institutionData.position as any)[1],
                            latitude: (institutionData.position as any)[0],
                            zoom: 17,
                            pitch: 45
                        }}
                        mapStyle={{
                            version: 8,
                            sources: {
                                satellite: {
                                    type: 'raster',
                                    tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
                                    tileSize: 256
                                }
                            },
                            layers: [{ id: 'satellite', type: 'raster', source: 'satellite' }]
                        } as any}
                        style={{ width: '100%', height: '100%' }}
                    >
                        <NavigationControl position="top-right" />
                        <Marker
                            longitude={(institutionData.position as any)[1]}
                            latitude={(institutionData.position as any)[0]}
                        >
                            <div style={{
                                width: '24px',
                                height: '24px',
                                backgroundColor: institutionData.color,
                                borderRadius: '50%',
                                boxShadow: `0 0 20px ${institutionData.color}`,
                                border: '3px solid rgba(255,255,255,0.9)'
                            }} />
                        </Marker>
                    </Map>
                    <div style={{ position: 'absolute', bottom: '1.5rem', right: '1.5rem', zIndex: 10 }}>
                        <a
                            href={`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${(institutionData.position as any)[0]},${(institutionData.position as any)[1]}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn"
                            style={{ background: 'var(--color-brand-secondary)', color: 'var(--bg-abyss)', boxShadow: '0 0 20px rgba(14, 165, 233, 0.4)', border: 'none', display: 'flex', alignItems: 'center' }}
                        >
                            <MapPin size={18} style={{ marginRight: '0.5rem' }} />
                            Launch Street View
                        </a>
                    </div>
                </BentoCard>

                {/* Quick Stats */}
                <BentoCard className="col-span-4 row-span-1" delay={200} style={{ background: 'linear-gradient(135deg, rgba(14,165,233,0.1), rgba(16,185,129,0.05))' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', height: '100%' }}>
                        <div style={{ background: institutionData.color !== 'var(--text-muted)' ? institutionData.color : 'var(--bg-surface-3)', padding: '1rem', borderRadius: 'var(--radius-lg)', boxShadow: `0 0 20px ${institutionData.color !== 'var(--text-muted)' ? institutionData.color : 'rgba(255,255,255,0.1)'}` }}>
                            <Users size={32} color={institutionData.color !== 'var(--text-muted)' ? "white" : "var(--text-pure)"} style={{ filter: 'drop-shadow(0 0 4px rgba(255,255,255,0.5))' }} />
                        </div>
                        <div>
                            {institutionData.facultyCount === 'N/A' || institutionData.facultyCount === 0 ? (
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 12px', background: 'rgba(255, 255, 255, 0.05)', borderRadius: 'var(--radius-full)', border: '1px solid var(--border-subtle)', marginBottom: '4px' }}>
                                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--color-brand-secondary)', boxShadow: '0 0 8px var(--color-brand-secondary)' }}></div>
                                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Data Pending</span>
                                </div>
                            ) : (
                                <div style={{ fontSize: '2rem', fontWeight: '800', fontFamily: 'var(--font-display)', color: 'var(--text-pure)' }}>
                                    {institutionData.facultyCount}
                                </div>
                            )}
                            <div style={{ color: 'var(--color-brand-secondary)', fontWeight: '600', fontSize: '0.9rem', textTransform: 'uppercase' }}>
                                Total Faculty
                            </div>
                        </div>
                    </div>
                </BentoCard>

                <BentoCard className="col-span-4 row-span-1" delay={300} style={{ background: 'linear-gradient(135deg, rgba(244,63,94,0.1), rgba(139,92,246,0.05))' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', height: '100%' }}>
                        <div style={{ background: 'var(--color-accent)', padding: '1rem', borderRadius: 'var(--radius-lg)', boxShadow: '0 0 20px rgba(244,63,94,0.4)' }}>
                            <Briefcase size={32} color="white" style={{ filter: 'drop-shadow(0 0 4px rgba(255,255,255,0.5))' }} />
                        </div>
                        <div>
                            {institutionData.placementRate === 'N/A' ? (
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 12px', background: 'rgba(255, 255, 255, 0.05)', borderRadius: 'var(--radius-full)', border: '1px solid var(--border-subtle)', marginBottom: '4px' }}>
                                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--color-accent)', boxShadow: '0 0 8px var(--color-accent)' }}></div>
                                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Data Pending</span>
                                </div>
                            ) : (
                                <div style={{ fontSize: '2rem', fontWeight: '800', fontFamily: 'var(--font-display)', color: 'var(--text-pure)' }}>
                                    {institutionData.placementRate}
                                </div>
                            )}
                            <div style={{ color: 'var(--color-accent)', fontWeight: '600', fontSize: '0.9rem', textTransform: 'uppercase' }}>
                                Placement Rate
                            </div>
                        </div>
                    </div>
                </BentoCard>

                <BentoCard className="col-span-4 row-span-1" delay={400}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', height: '100%' }}>
                        <div style={{ background: 'var(--bg-surface-3)', border: '1px solid var(--border-strong)', padding: '1rem', borderRadius: 'var(--radius-lg)', boxShadow: '0 0 20px rgba(255,255,255,0.05)' }}>
                            <Building2 size={32} color="var(--text-secondary)" />
                        </div>
                        <div>
                            <div style={{ fontSize: '2rem', fontWeight: '800', fontFamily: 'var(--font-display)', color: 'var(--text-pure)' }}>
                                {institutionData.established ?? 'N/A'}
                            </div>
                            <div style={{ color: 'var(--text-muted)', fontWeight: '600', fontSize: '0.9rem', textTransform: 'uppercase' }}>
                                Established
                            </div>
                        </div>
                    </div>
                </BentoCard>

                {/* Events Section */}
                {institutionData.events && institutionData.events.length > 0 && (
                    <BentoCard className="col-span-12 row-span-2" delay={450}>
                        <div className="bento-header">
                            <h2 className="bento-title">Upcoming & Past Events</h2>
                        </div>
                        <div className="bento-content" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', overflowY: 'auto', paddingRight: '0.5rem' }}>
                            {institutionData.events.map((evt, idx) => (
                                <div key={idx} style={{
                                    background: 'var(--bg-surface-3)',
                                    borderLeft: '4px solid var(--color-brand-primary)',
                                    padding: '1rem 1.25rem',
                                    borderRadius: 'var(--radius-md)',
                                    fontSize: '0.95rem',
                                    color: 'var(--text-pure)',
                                    fontWeight: '500',
                                    display: 'flex',
                                    alignItems: 'center',
                                    boxShadow: 'var(--shadow-sm)'
                                }}>
                                    {evt}
                                </div>
                            ))}
                        </div>
                    </BentoCard>
                )}

                {/* Detailed Sections */}
                {institutionData.projects && institutionData.projects.length > 0 && (
                    <BentoCard className="col-span-6 row-span-2" delay={500}>
                        <div className="bento-header">
                            <h2 className="bento-title">Active Projects</h2>
                            <FolderKanban size={20} style={{ color: 'var(--text-muted)' }} />
                        </div>
                        <div className="bento-content" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {institutionData.projects.map((proj, idx) => (
                                <div key={idx} style={{ padding: '1rem', background: 'var(--bg-surface-3)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
                                    <h3 style={{ color: 'var(--text-pure)', marginBottom: '0.25rem' }}>{proj.title}</h3>
                                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{proj.description}</p>
                                </div>
                            ))}
                        </div>
                    </BentoCard>
                )}

                {/* Live room-scoped community discussion */}
                <BentoCard className={institutionData.projects && institutionData.projects.length > 0 ? "col-span-6 row-span-2" : "col-span-12 row-span-2"} delay={600}>
                    <div className="bento-header">
                        <h2 className="bento-title">Department Discussion</h2>
                    </div>
                    <div className="bento-content" style={{ position: 'relative', height: '100%', minHeight: '380px' }}>
                        <CommunityChat roomId={institutionData.id} roomName={institutionData.name} />
                    </div>
                </BentoCard>

            </BentoGrid>
        </Layout>
    );
};
