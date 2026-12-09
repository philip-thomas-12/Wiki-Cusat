import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Lock, LogIn, ArrowRight } from 'lucide-react';
import { supabase, SUPABASE_SETUP_HINT } from '../lib/supabase';
import './Auth.css';

// One shared demo account, so an interviewer can see a filled profile without
// creating anything. Change or delete it in Supabase > Authentication > Users.
const DEMO_EMAIL = 'demo.wikicusat@gmail.com';
const DEMO_PASSWORD = 'DemoCusat2026';

export const LoginPage: React.FC = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const navigate = useNavigate();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        try {
            if (!supabase) {
                setError(SUPABASE_SETUP_HINT);
                return;
            }

            const { data, error: loginError } = await supabase.auth.signInWithPassword({
                email,
                password,
            });

            if (loginError) throw loginError;
            
            // Store user info in localStorage for the forum/chat 
            if (data.user) {
                const name = data.user.user_metadata?.full_name || email.split('@')[0];
                localStorage.setItem('wiki_user_name', name);
                localStorage.setItem('wiki_user_id', data.user.id);
            }
            
            navigate('/map');
        } catch (err: any) {
            setError(err.message || 'Invalid login credentials');
        } finally {
            setLoading(false);
        }
    };

    // Guest entry: no account and no session. Map, chat and forum fall back to
    // "Guest" / "Campus User", so they work for a quick demo.
    const enterGuest = () => {
        localStorage.setItem('wiki_user_name', 'Guest');
        localStorage.removeItem('wiki_user_id');
        navigate('/map');
    };

    const fillDemoAccount = () => {
        setEmail(DEMO_EMAIL);
        setPassword(DEMO_PASSWORD);
        setError(null);
    };

    return (
        <div className="auth-container">
            <div className="auth-card bento-box animate-fade-up">
                <div className="auth-header">
                    <h1 className="text-gradient">Welcome Back</h1>
                    <p className="subtitle">Sign in to your Wiki CUSAT account</p>
                </div>

                <form className="auth-form" onSubmit={handleLogin}>
                    {error && (
                        <div className="error-banner">
                            {error}
                        </div>
                    )}
                    <div className="input-group">
                        <label>Email Address</label>
                        <div className="input-wrapper">
                            <Mail size={18} className="input-icon" />
                            <input 
                                type="email" 
                                placeholder="name@email.com" 
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    <div className="input-group">
                        <div className="label-row">
                            <label>Password</label>
                            <a href="#" className="forgot-link">Forgot?</a>
                        </div>
                        <div className="input-wrapper">
                            <Lock size={18} className="input-icon" />
                            <input 
                                type="password" 
                                placeholder="••••••••" 
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    <button type="submit" className="btn btn-primary auth-submit" disabled={loading}>
                        {loading ? 'Signing In...' : 'Sign In'} <LogIn size={18} />
                    </button>
                </form>

                <button
                    type="button"
                    className="btn btn-ghost auth-submit"
                    style={{ marginTop: '0.75rem' }}
                    onClick={enterGuest}
                >
                    Continue as guest (demo) <ArrowRight size={18} />
                </button>

                <button
                    type="button"
                    className="auth-link"
                    style={{ background: 'none', border: 'none', cursor: 'pointer', marginTop: '0.5rem', fontSize: '0.85rem' }}
                    onClick={fillDemoAccount}
                >
                    Fill demo account ({DEMO_EMAIL})
                </button>

                <div className="auth-footer">
                    <p>Don't have an account? <Link to="/signup" className="auth-link">Create one for free <ArrowRight size={14} /></Link></p>
                </div>
            </div>
        </div>
    );
};
