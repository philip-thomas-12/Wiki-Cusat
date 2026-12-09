import React, { useRef, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Map, { Marker, Popup, NavigationControl, GeolocateControl } from 'react-map-gl/maplibre';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import './CampusMap.css';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Users, Briefcase, Navigation, MessageSquare, X, GraduationCap, Trophy, Lightbulb, HelpCircle } from 'lucide-react';
import { institutions, CAMPUS_CATEGORIES } from '../../data/institutions';
import boundaryUrl from '../../data/cusat_boundary.geojson?url';
import { ForumView } from '../Chat/ForumView';
// No API Token Required for MapLibre/CartoDB Vector Tiles!

const CUSAT_BOUNDS: maplibregl.LngLatBoundsLike = [
    [76.310, 10.025], // Southwest coordinate [lng, lat]
    [76.340, 10.055]  // Northeast coordinate [lng, lat]
];

// Modern vector basemap, no API token required.
const OPENFREEMAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty';

// Used only if cusat_boundary.geojson cannot be fetched.
const BOUNDARY_FALLBACK: any = {
    type: 'FeatureCollection',
    features: [
        {
            type: 'Feature',
            properties: { name: 'CUSAT Thrikkakara Campus' },
            geometry: {
                type: 'Polygon',
                coordinates: [[
                    [76.315, 10.053],
                    [76.333, 10.050],
                    [76.335, 10.035],
                    [76.326, 10.032],
                    [76.312, 10.036],
                    [76.315, 10.053]
                ]]
            }
        }
    ]
};

// Start from a full planetary view
const PLANETARY_CENTER = { longitude: 76.326, latitude: 10.041, zoom: 2.5, pitch: 0, bearing: 0 };
const CUSAT_CENTER = { longitude: 76.326, latitude: 10.041, zoom: 15.5 };

/** Great-circle distance in metres, used for the offline routing estimate. */
const haversineMeters = (lat1: number, lng1: number, lat2: number, lng2: number) => {
    const toRad = (value: number) => (value * Math.PI) / 180;
    const radius = 6371000;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return 2 * radius * Math.asin(Math.sqrt(a));
};

// Satellite raster fallback (Esri World Imagery, no token required)
const MAP_STYLE = {
    version: 8,
    sources: {
        'satellite': {
            type: 'raster',
            tiles: [
                'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
            ],
            tileSize: 256,
            attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
        }
    },
    layers: [
        {
            id: 'satellite-layer',
            type: 'raster',
            source: 'satellite',
            minzoom: 0,
            maxzoom: 22
        }
    ]
};

// Forum Categories
const FORUM_CATEGORIES = [
    { id: 'academic', name: 'Academic', icon: GraduationCap, color: '#0ea5e9' },
    { id: 'sports', name: 'Sports & Extra', icon: Trophy, color: '#f59e0b' },
    { id: 'project-help', name: 'Project Help', icon: Lightbulb, color: '#10b981' },
    { id: 'misc', name: 'Misc', icon: HelpCircle, color: '#8b5cf6' }
];

interface CampusMapProps {
    focusedInstitutionId?: string | null;
}

export const CampusMap: React.FC<CampusMapProps> = ({ focusedInstitutionId }) => {
    const mapRef = useRef<any>(null);
    const navigate = useNavigate();
    const [popupInfo, setPopupInfo] = useState<any | null>(null);
    const [showForum, setShowForum] = useState(false);
    const [activeForumCategory, setActiveForumCategory] = useState('academic');

    // Basemap, boundary and category-filter state
    const [mapStyle, setMapStyle] = useState<any>(OPENFREEMAP_STYLE);
    const [basemap, setBasemap] = useState<'vector' | 'raster'>('vector');
    const [boundary, setBoundary] = useState<any>(BOUNDARY_FALLBACK);
    const [searchParams, setSearchParams] = useSearchParams();
    const activeCategory = searchParams.get('category');
    const visibleInstitutions = activeCategory
        ? institutions.filter(inst => inst.category === activeCategory)
        : institutions;

    // Routing State
    const [routeStartId, setRouteStartId] = useState<string>('');
    const [routeEndId, setRouteEndId] = useState<string>('');
    const [routeGeoJSON, setRouteGeoJSON] = useState<any>(null);
    const [routeSummary, setRouteSummary] = useState<{ distance: number; duration: number; mode: 'osrm' | 'straight' } | null>(null);
    const [isRouting, setIsRouting] = useState(false);

    // Load the campus boundary GeoJSON.
    useEffect(() => {
        let cancelled = false;
        fetch(boundaryUrl)
            .then(res => {
                if (!res.ok) throw new Error(`boundary ${res.status}`);
                return res.json();
            })
            .then(data => {
                if (!cancelled) setBoundary(data);
            })
            .catch(err => console.warn('Using built-in campus boundary:', err));
        return () => { cancelled = true; };
    }, []);

    // Use OpenFreeMap vector tiles when reachable, else the Esri raster fallback.
    useEffect(() => {
        let cancelled = false;
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 4000);

        fetch(OPENFREEMAP_STYLE, { signal: controller.signal })
            .then(res => {
                if (!res.ok) throw new Error(`style ${res.status}`);
            })
            .catch(() => {
                if (!cancelled) {
                    console.warn('OpenFreeMap unreachable, using Esri raster basemap.');
                    setBasemap('raster');
                    setMapStyle(MAP_STYLE);
                }
            })
            .finally(() => clearTimeout(timer));

        return () => {
            cancelled = true;
            clearTimeout(timer);
            controller.abort();
        };
    }, []);

    // Draw (or re-draw after a basemap switch) the campus boundary.
    useEffect(() => {
        if (!mapRef.current) return;
        const map = mapRef.current.getMap();

        const drawBoundary = () => {
            if (map.getSource('campus-boundary')) {
                (map.getSource('campus-boundary') as any).setData(boundary);
                return;
            }
            map.addSource('campus-boundary', { type: 'geojson', data: boundary });
            map.addLayer({
                id: 'campus-fill',
                type: 'fill',
                source: 'campus-boundary',
                paint: { 'fill-color': '#0ea5e9', 'fill-opacity': 0.05 }
            });
            map.addLayer({
                id: 'campus-border',
                type: 'line',
                source: 'campus-boundary',
                paint: {
                    'line-color': '#0ea5e9',
                    'line-width': 3,
                    'line-dasharray': [2, 4],
                    'line-opacity': 0.8
                }
            });
        };

        if (map.isStyleLoaded()) drawBoundary();
        map.on('style.load', drawBoundary);
        return () => { map.off('style.load', drawBoundary); };
    }, [boundary, mapStyle]);

    // Cinematic "Earth to Campus" swoop animation.
    useEffect(() => {
        const timer = setTimeout(() => {
            mapRef.current?.flyTo({
                center: [CUSAT_CENTER.longitude, CUSAT_CENTER.latitude],
                zoom: CUSAT_CENTER.zoom,
                pitch: 65,
                bearing: -20,
                duration: 6500,
                essential: true
            });
        }, 1500);
        return () => clearTimeout(timer);
    }, []);

    useEffect(() => {
        if (focusedInstitutionId && mapRef.current) {
            const inst = institutions.find(i => i.id === focusedInstitutionId);
            if (inst) {
                // Leaflet position is [lat, lng], Mapbox expects [lng, lat]
                const lat = (inst.position as any)[0];
                const lng = (inst.position as any)[1];

                mapRef.current.flyTo({
                    center: [lng, lat],
                    zoom: 18,
                    duration: 1500,
                    essential: true
                });

                setTimeout(() => {
                    setPopupInfo(inst);
                }, 1200);
            }
        }
    }, [focusedInstitutionId]);

    // Walking directions via OSRM, with an offline straight-line estimate as fallback.
    useEffect(() => {
        if (!(routeStartId && routeEndId && routeStartId !== routeEndId)) {
            setRouteGeoJSON(null);
            setRouteSummary(null);
            return;
        }

        const startNode = institutions.find(i => i.id === routeStartId);
        const endNode = institutions.find(i => i.id === routeEndId);
        if (!startNode || !endNode) return;

        const startLat = (startNode.position as any)[0];
        const startLng = (startNode.position as any)[1];
        const endLat = (endNode.position as any)[0];
        const endLng = (endNode.position as any)[1];

        let cancelled = false;
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 6000);
        setIsRouting(true);
        setRouteSummary(null);

        const fitToPoints = (points: any[][]) => {
            if (!mapRef.current || points.length === 0) return;
            const bounds = points.reduce(
                (acc: any, coord: any[]) => acc.extend(coord),
                new maplibregl.LngLatBounds(points[0], points[0])
            );
            mapRef.current.fitBounds(bounds, { padding: 80, pitch: 60, bearing: -10, duration: 2000 });
        };

        const straightLineFallback = () => {
            if (cancelled) return;
            const meters = haversineMeters(startLat, startLng, endLat, endLng);
            const coordinates = [[startLng, startLat], [endLng, endLat]];
            setRouteGeoJSON({
                type: 'Feature',
                properties: { mode: 'straight' },
                geometry: { type: 'LineString', coordinates }
            });
            // Average walking pace of ~1.4 m/s.
            setRouteSummary({ distance: meters, duration: meters / 1.4, mode: 'straight' });
            fitToPoints(coordinates);
            setIsRouting(false);
        };

        fetch(
            `https://router.project-osrm.org/route/v1/foot/${startLng},${startLat};${endLng},${endLat}?overview=full&geometries=geojson`,
            { signal: controller.signal }
        )
            .then(res => res.json())
            .then(data => {
                const route = data?.routes?.[0];
                if (!route?.geometry) throw new Error('No route returned');
                if (cancelled) return;
                setRouteGeoJSON({ type: 'Feature', properties: {}, geometry: route.geometry });
                setRouteSummary({ distance: route.distance, duration: route.duration, mode: 'osrm' });
                fitToPoints(route.geometry.coordinates);
                setIsRouting(false);
            })
            .catch(() => {
                console.warn('OSRM routing unavailable, using straight-line estimate.');
                straightLineFallback();
            })
            .finally(() => clearTimeout(timer));

        return () => {
            cancelled = true;
            clearTimeout(timer);
            controller.abort();
        };
    }, [routeStartId, routeEndId]);

    // Handle drawing the route imperatively to avoid react-map-gl v7 compat bugs with MapLibre
    useEffect(() => {
        if (!mapRef.current) return;
        const map = mapRef.current.getMap();

        // Wait for style to load if it hasn't already
        if (!map.isStyleLoaded()) {
            map.once('styledata', updateRoute);
            return;
        }
        updateRoute();

        function updateRoute() {
            if (!routeGeoJSON) {
                if (map.getLayer('route-glow')) map.removeLayer('route-glow');
                if (map.getLayer('route-core')) map.removeLayer('route-core');
                if (map.getSource('my-route')) map.removeSource('my-route');
                return;
            }

            if (map.getSource('my-route')) {
                map.getSource('my-route').setData(routeGeoJSON);
            } else {
                map.addSource('my-route', {
                    type: 'geojson',
                    data: routeGeoJSON
                });

                map.addLayer({
                    id: 'route-glow',
                    type: 'line',
                    source: 'my-route',
                    paint: {
                        'line-color': '#0ea5e9',
                        'line-width': 12,
                        'line-blur': 10,
                        'line-opacity': 0.6
                    }
                });

                map.addLayer({
                    id: 'route-core',
                    type: 'line',
                    source: 'my-route',
                    layout: {
                        'line-join': 'round',
                        'line-cap': 'round'
                    },
                    paint: {
                        'line-color': '#38bdf8',
                        'line-width': 4
                    }
                });
            }
        }
    }, [routeGeoJSON]);



    return (
        <div className="campus-map-wrapper" style={{ height: '100%', width: '100%', borderRadius: 'inherit', overflow: 'hidden', position: 'relative' }}>

            {/* Category filter chips */}
            <div className="map-filter-bar">
                <button
                    className={`map-filter-chip ${!activeCategory ? 'active' : ''}`}
                    onClick={() => setSearchParams({})}
                >
                    All ({institutions.length})
                </button>
                {CAMPUS_CATEGORIES.map(cat => (
                    <button
                        key={cat}
                        className={`map-filter-chip ${activeCategory === cat ? 'active' : ''}`}
                        onClick={() => setSearchParams({ category: cat })}
                    >
                        {cat} ({institutions.filter(i => i.category === cat).length})
                    </button>
                ))}
                {basemap === 'raster' && (
                    <span className="map-basemap-note">Satellite basemap (vector tiles unreachable)</span>
                )}
            </div>

            {/* Route Selection Floating UI overlay */}
            <div style={{ position: 'absolute', top: '6rem', left: '1rem', zIndex: 10, background: 'rgba(28, 28, 34, 0.85)', backdropFilter: 'blur(24px)', padding: '1rem', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(255, 255, 255, 0.1)', display: 'flex', flexDirection: 'column', gap: '0.75rem', width: '320px', boxShadow: '0 8px 32px rgba(0,0,0,0.4)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-pure)', fontWeight: 'bold' }}>
                    <Navigation size={18} color="var(--color-brand-secondary)" />
                    Get Directions
                </div>
                <select
                    value={routeStartId}
                    onChange={e => setRouteStartId(e.target.value)}
                    style={{ background: 'var(--bg-surface-3)', border: '1px solid var(--border-strong)', color: 'var(--text-pure)', padding: '0.5rem', borderRadius: 'var(--radius-sm)', width: '100%', outline: 'none' }}
                >
                    <option value="">Select Starting Point...</option>
                    {institutions.map(inst => (
                        <option key={inst.id} value={inst.id}>{inst.name}</option>
                    ))}
                </select>
                <select
                    value={routeEndId}
                    onChange={e => setRouteEndId(e.target.value)}
                    style={{ background: 'var(--bg-surface-3)', border: '1px solid var(--border-strong)', color: 'var(--text-pure)', padding: '0.5rem', borderRadius: 'var(--radius-sm)', width: '100%', outline: 'none' }}
                >
                    <option value="">Select Destination...</option>
                    {institutions.map(inst => (
                        <option key={inst.id} value={inst.id}>{inst.name}</option>
                    ))}
                </select>
                {isRouting && <div style={{ color: 'var(--color-accent)', fontSize: '0.8rem', textAlign: 'center' }}>Calculating Route...</div>}
                {(routeStartId || routeEndId) && (
                    <button
                        onClick={() => { setRouteStartId(''); setRouteEndId(''); setRouteGeoJSON(null); }}
                        style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', fontSize: '0.8rem', cursor: 'pointer', marginTop: '0.25rem' }}
                    >
                        Clear Route
                    </button>
                )}
            </div>

            {/* Active Route Details (Lower Left Sidebar) */}
            {(routeStartId && routeEndId && isRouting === false && routeGeoJSON) && (
                <div style={{ position: 'absolute', bottom: '1.5rem', left: '1.5rem', zIndex: 10, background: 'rgba(28, 28, 34, 0.90)', backdropFilter: 'blur(24px)', padding: '1.25rem', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(255, 255, 255, 0.15)', display: 'flex', flexDirection: 'column', gap: '1rem', width: '320px', boxShadow: '0 8px 32px rgba(0,0,0,0.5)' }}>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 'bold' }}>
                        Active Route
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', position: 'relative' }}>
                        {/* Connecting Line Graphic */}
                        <div style={{ position: 'absolute', left: '7px', top: '14px', bottom: '14px', width: '2px', background: 'var(--border-strong)' }}></div>

                        {/* Start Point */}
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
                            <div style={{ width: '16px', height: '16px', borderRadius: '50%', background: 'var(--color-brand-secondary)', border: '4px solid rgba(28, 28, 34, 1)', zIndex: 2, flexShrink: 0, marginTop: '2px' }}></div>
                            <div>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>From</div>
                                <div style={{ fontSize: '0.95rem', color: 'var(--text-pure)', fontWeight: '500' }}>
                                    {institutions.find(i => i.id === routeStartId)?.name}
                                </div>
                            </div>
                        </div>

                        {/* End Point */}
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', marginTop: '0.5rem' }}>
                            <div style={{ width: '16px', height: '16px', borderRadius: '50%', background: 'var(--color-accent)', border: '4px solid rgba(28, 28, 34, 1)', zIndex: 2, flexShrink: 0, marginTop: '2px' }}></div>
                            <div>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>To</div>
                                <div style={{ fontSize: '0.95rem', color: 'var(--text-pure)', fontWeight: '500' }}>
                                    {institutions.find(i => i.id === routeEndId)?.name}
                                </div>
                            </div>
                        </div>
                    </div>

                    {routeSummary && (
                        <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'flex-end', borderTop: '1px solid var(--border-subtle)', paddingTop: '0.85rem' }}>
                            <div>
                                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Distance</div>
                                <div style={{ fontSize: '1.15rem', color: 'var(--text-pure)', fontWeight: 700 }}>
                                    {routeSummary.distance < 1000
                                        ? `${Math.round(routeSummary.distance)} m`
                                        : `${(routeSummary.distance / 1000).toFixed(2)} km`}
                                </div>
                            </div>
                            <div>
                                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Walk time</div>
                                <div style={{ fontSize: '1.15rem', color: 'var(--text-pure)', fontWeight: 700 }}>
                                    {Math.max(1, Math.round(routeSummary.duration / 60))} min
                                </div>
                            </div>
                            <div style={{ marginLeft: 'auto', fontSize: '0.68rem', color: routeSummary.mode === 'osrm' ? 'var(--color-accent)' : 'var(--text-muted)' }}>
                                {routeSummary.mode === 'osrm' ? 'Live walking route' : 'Straight-line estimate'}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Forum Launcher Button (Bottom Left) */}
            <button
                onClick={() => setShowForum(true)}
                className="forum-launcher-btn"
                style={{
                    position: 'absolute',
                    bottom: '1.5rem',
                    left: (routeStartId && routeEndId && routeGeoJSON) ? '350px' : '1.5rem',
                    zIndex: 20,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.75rem 1.5rem',
                    background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                    color: 'white',
                    border: 'none',
                    borderRadius: 'var(--radius-full)',
                    fontWeight: 800,
                    fontSize: '0.9rem',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    boxShadow: '0 8px 32px rgba(234, 88, 12, 0.4)',
                    cursor: 'pointer',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    width: '240px'
                }}
            >
                <div className="btn-icon">
                    <MessageSquare size={20} fill="currentColor" />
                </div>
                <span>Campus Forum</span>
                <div style={{ marginLeft: 'auto', display: 'flex', gap: '2px' }}>
                    <div className="pulse-dot"></div>
                    <div className="pulse-dot" style={{ animationDelay: '0.2s' }}></div>
                </div>
            </button>

            {/* Forum Modal Overlay - rendered via Portal to escape overflow:hidden */}
            {showForum && createPortal(
                <div className="forum-modal-overlay">
                    <div className="forum-modal-content">
                        <button className="close-forum-btn" onClick={() => setShowForum(false)}>
                            <X size={24} />
                        </button>

                        <div className="forum-sidebar">
                            <div className="sidebar-header">
                                <h2 className="text-gradient">TOPICS</h2>
                            </div>
                            <div className="category-list">
                                {FORUM_CATEGORIES.map(cat => {
                                    const IconComponent = cat.icon;
                                    return (
                                        <button
                                            key={cat.id}
                                            className={`category-item ${activeForumCategory === cat.id ? 'active' : ''}`}
                                            onClick={() => setActiveForumCategory(cat.id)}
                                        >
                                            <IconComponent size={20} style={{ color: activeForumCategory === cat.id ? 'white' : cat.color }} />
                                            <span>{cat.name}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="forum-main-area">
                            <div className="forum-view-wrapper">
                                <div className="category-hero" style={{ 
                                    background: `linear-gradient(to bottom, ${FORUM_CATEGORIES.find(c => c.id === activeForumCategory)?.color}22, transparent)`,
                                    padding: '2rem',
                                    borderRadius: '2rem 2rem 0 0',
                                    borderBottom: '1px solid rgba(255,255,255,0.05)'
                                }}>
                                    <h2 style={{ fontSize: '2rem', fontWeight: 900, textTransform: 'uppercase', fontStyle: 'italic' }}>
                                        {FORUM_CATEGORIES.find(c => c.id === activeForumCategory)?.name}
                                    </h2>
                                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                                        Showing activity for the {activeForumCategory} channel
                                    </p>
                                </div>
                                <div className="forum-content-scroller" style={{ height: 'calc(90vh - 120px)', overflowY: 'auto' }}>
                                    <ForumView roomId={activeForumCategory} />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            <Map
                ref={mapRef}
                initialViewState={PLANETARY_CENTER}
                mapStyle={mapStyle}
                onError={(e: any) => {
                    if (basemap !== 'raster') {
                        console.warn('Basemap failed to load, switching to satellite imagery.', e?.error);
                        setBasemap('raster');
                        setMapStyle(MAP_STYLE);
                    }
                }}
                maxBounds={CUSAT_BOUNDS}
                minZoom={2} // Allow zooming out entirely to see the globe
                style={{ width: '100%', height: '100%' }}
            >
                <GeolocateControl position="top-right" />
                <NavigationControl position="top-right" visualizePitch={true} />



                {/* Note: 3D Buildings require Mapbox vector tiles or an OSM vector server. 
                    Since we want a 100% free solution without tokens, we use CartoDB raster tiles 
                    which gives a beautiful dark map with 3D camera pitch, but no buildings popping out. */}

                {visibleInstitutions.map(inst => {
                    const lat = (inst.position as any)[0];
                    const lng = (inst.position as any)[1];

                    return (
                        <Marker
                            key={inst.id}
                            longitude={lng}
                            latitude={lat}
                            onClick={e => {
                                e.originalEvent.stopPropagation();
                                navigate(`/institution/${inst.id}`); // Navigate directly on click since hover shows the popup
                            }}
                        >
                            <div
                                className="custom-leaflet-marker"
                                onMouseEnter={() => setPopupInfo(inst)}
                                onMouseLeave={() => setPopupInfo(null)}
                                style={{
                                    width: '20px',
                                    height: '20px',
                                    backgroundColor: inst.color,
                                    borderRadius: '50%',
                                    boxShadow: `0 0 15px ${inst.color}`,
                                    cursor: 'pointer',
                                    border: '2px solid rgba(255,255,255,0.8)'
                                }}
                            />
                        </Marker>
                    );
                })}

                {popupInfo && (
                    <Popup
                        anchor="bottom"
                        longitude={(popupInfo.position as any)[1]}
                        latitude={(popupInfo.position as any)[0]}
                        onClose={() => setPopupInfo(null)}
                        closeButton={false}
                        className="premium-mapbox-popup"
                        offset={15}
                        style={{ padding: 0 }}
                    >
                        <div
                            className="popup-content-card"
                            onClick={() => navigate(`/institution/${popupInfo.id}`)}
                            style={{ cursor: 'pointer', padding: '1rem', background: 'rgba(28, 28, 34, 0.95)', backdropFilter: 'blur(24px)', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(255, 255, 255, 0.08)', width: '280px', color: 'white' }}
                        >
                            <div className="popup-category" style={{ color: popupInfo.color, fontWeight: 'bold', fontSize: '11px', textTransform: 'uppercase', marginBottom: '4px' }}>
                                {popupInfo.category}
                            </div>
                            <h3 className="popup-title" style={{ margin: '0 0 8px 0', fontSize: '16px' }}>{popupInfo.name}</h3>
                            <p className="popup-desc" style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: '0 0 12px 0' }}>{popupInfo.description}</p>

                            {popupInfo.events && popupInfo.events.length > 0 && (
                                <div className="popup-events" style={{ marginBottom: '12px', display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                                    {popupInfo.events.slice(0, 3).map((evt: string, idx: number) => (
                                        <span key={idx} style={{ background: 'var(--bg-surface-3)', border: '1px solid var(--border-subtle)', padding: '2px 6px', borderRadius: '4px', fontSize: '10px', color: 'var(--text-secondary)' }}>{evt}</span>
                                    ))}
                                    {popupInfo.events.length > 3 && (
                                        <span style={{ padding: '2px 6px', fontSize: '10px', color: 'var(--text-muted)' }}>+{popupInfo.events.length - 3} more</span>
                                    )}
                                </div>
                            )}

                            <div className="popup-stats" style={{ display: 'flex', gap: '12px', marginBottom: '12px' }}>
                                <div className="stat-item" style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: 'var(--text-pure)' }}>
                                    <Users size={14} color="var(--color-brand-secondary)" />
                                    <span>{popupInfo.facultyCount}</span>
                                </div>
                                {popupInfo.placementRate !== 'N/A' && (
                                    <div className="stat-item" style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: 'var(--text-pure)' }}>
                                        <Briefcase size={14} color="var(--color-accent)" />
                                        <span>{popupInfo.placementRate}</span>
                                    </div>
                                )}
                            </div>

                            <div className="popup-action" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--color-brand-secondary)', fontSize: '13px', fontWeight: 'bold' }}>
                                View Details &rarr;
                            </div>
                        </div>
                    </Popup>
                )}
            </Map>
        </div>
    );
};
