// ==============================================================================
// JARVIS LIVE THEME ENGINE — Control en tiempo real de www.lifextreme.com.pe
// Escucha cambios dictados por voz en /voz y transforma la web al instante.
// ==============================================================================
(() => {
    const POLL_MS = 2500;
    const STYLE_ID = 'jarvis-live-theme-style';
    const BANNER_ID = 'jarvis-live-banner';
    const TOAST_ID = 'jarvis-live-toast';

    let lastUpdatedAt = -1;
    let originalHeroText = null;
    let firstLoad = true;

    function showLiveToast(label) {
        if (firstLoad || !label) return;
        let toast = document.getElementById(TOAST_ID);
        if (!toast) {
            toast = document.createElement('div');
            toast.id = TOAST_ID;
            toast.style.cssText = [
                'position:fixed', 'bottom:22px', 'left:22px', 'z-index:999999',
                'background:rgba(7,12,28,0.92)', 'color:#f8fafc',
                'border:1px solid rgba(56,189,248,0.55)', 'border-radius:999px',
                'padding:10px 18px', 'font-family:Inter,system-ui,sans-serif',
                'font-size:13px', 'font-weight:600', 'letter-spacing:0.01em',
                'box-shadow:0 12px 32px rgba(0,0,0,0.45)', 'backdrop-filter:blur(10px)',
                'display:flex', 'align-items:center', 'gap:8px',
                'transition:opacity 0.35s ease, transform 0.35s ease'
            ].join(';');
            document.body.appendChild(toast);
        }
        toast.innerHTML = `<span style="width:9px;height:9px;border-radius:999px;background:#22d3ee;box-shadow:0 0 10px #22d3ee;display:inline-block;"></span><span>Jarvis en vivo: ${label}</span>`;
        toast.style.opacity = '1';
        toast.style.transform = 'translateY(0)';
        clearTimeout(toast._t);
        toast._t = setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(10px)';
        }, 4200);
    }

    function applyBanner(text, primary, secondary) {
        let bar = document.getElementById(BANNER_ID);
        if (!text) {
            if (bar) bar.remove();
            return;
        }
        if (!bar) {
            bar = document.createElement('div');
            bar.id = BANNER_ID;
            document.body.prepend(bar);
        }
        const c1 = primary || '#2563eb';
        const c2 = secondary || '#06b6d4';
        bar.style.cssText = [
            'position:fixed', 'top:0', 'left:0', 'right:0', 'z-index:999998',
            `background:linear-gradient(90deg, ${c1}, ${c2})`,
            'color:#ffffff', 'text-align:center', 'padding:10px 16px',
            'font-family:Inter,system-ui,sans-serif', 'font-size:14px', 'font-weight:600',
            'box-shadow:0 6px 24px rgba(0,0,0,0.35)', 'letter-spacing:0.01em'
        ].join(';');
        bar.textContent = `⚡ ${text}`;
    }

    function applyHeroTitle(heroTitle) {
        const h1 = document.querySelector('h1');
        if (!h1) return;
        if (originalHeroText === null) {
            originalHeroText = h1.innerHTML;
        }
        if (heroTitle) {
            h1.textContent = heroTitle;
        } else if (originalHeroText !== null) {
            h1.innerHTML = originalHeroText;
        }
    }

    function applyTheme(theme) {
        const existing = document.getElementById(STYLE_ID);

        if (!theme || !theme.active) {
            if (existing) existing.remove();
            applyBanner('', '', '');
            applyHeroTitle('');
            if (!firstLoad) showLiveToast('Diseño original restaurado');
            return;
        }

        const primary = theme.primary || '';
        const secondary = theme.secondary || primary;
        const bgTint = theme.bgTint || '';
        const surfaceMode = theme.surfaceMode || '';

        let css = `
            body, header, nav, section, button, a {
                transition: background-color 0.55s ease, color 0.55s ease, border-color 0.55s ease !important;
            }
        `;

        if (primary) {
            css += `
                :root {
                    --jarvis-primary: ${primary};
                    --jarvis-secondary: ${secondary};
                }
                header, nav, .navbar, #main-nav {
                    border-bottom: 2px solid ${primary} !important;
                    box-shadow: 0 8px 28px ${primary}33 !important;
                }
                body::after {
                    content: '';
                    position: fixed;
                    inset: 0;
                    pointer-events: none;
                    z-index: 9990;
                    background: radial-gradient(circle at 50% 0%, ${primary}2e, transparent 62%),
                                linear-gradient(180deg, ${bgTint || 'transparent'} 0%, transparent 45%);
                    box-shadow: inset 0 0 0 4px ${primary}88;
                }
                button[class*="bg-"], a[class*="bg-orange"], a[class*="bg-emerald"], a[class*="bg-amber"], a[class*="bg-cyan"], a[class*="bg-blue"],
                .btn-primary, .cta-btn {
                    background: linear-gradient(135deg, ${primary}, ${secondary}) !important;
                    border-color: ${primary} !important;
                    color: #ffffff !important;
                }
                h1, h2 {
                    text-shadow: 0 4px 28px ${primary}66 !important;
                }
                [class*="text-orange"], [class*="text-amber"], [class*="text-emerald"], [class*="text-cyan"] {
                    color: ${secondary} !important;
                }
            `;
        }

        if (surfaceMode === 'dark') {
            css += `
                html, body {
                    background-color: #060b19 !important;
                    color: #f8fafc !important;
                }
                section, main, footer {
                    background-color: #0b132b !important;
                    color: #f1f5f9 !important;
                }
            `;
        } else if (surfaceMode === 'light') {
            css += `
                html, body {
                    background-color: #f8fafc !important;
                    color: #0f172a !important;
                }
            `;
        }

        let styleEl = existing;
        if (!styleEl) {
            styleEl = document.createElement('style');
            styleEl.id = STYLE_ID;
            document.head.appendChild(styleEl);
        }
        styleEl.textContent = css;

        applyBanner(theme.bannerText || '', primary, secondary);
        applyHeroTitle(theme.heroTitle || '');

        const toastMsg = theme.colorName || (theme.bannerText ? 'Banner actualizado' : (theme.heroTitle ? 'Título actualizado' : 'Tema actualizado'));
        showLiveToast(toastMsg);
    }

    async function pollLiveTheme() {
        try {
            const res = await fetch('/api/max-chat?action=get_live_theme', { cache: 'no-store' });
            if (!res.ok) return;
            const data = await res.json();
            const theme = data && data.theme;
            if (!theme) return;
            const stamp = Number(theme.updatedAt || 0);
            if (stamp !== lastUpdatedAt) {
                lastUpdatedAt = stamp;
                applyTheme(theme);
            }
            firstLoad = false;
        } catch (_) {
            // Silencioso si hay microcorte de red
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            pollLiveTheme();
            setInterval(pollLiveTheme, POLL_MS);
        });
    } else {
        pollLiveTheme();
        setInterval(pollLiveTheme, POLL_MS);
    }
})();
