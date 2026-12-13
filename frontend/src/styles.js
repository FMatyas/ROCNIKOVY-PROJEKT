export const ANIMATION_CSS = `
  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
  }
  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
  * {
    box-sizing: border-box;
  }
  .animate-fade {
    animation: fadeIn 0.35s cubic-bezier(0.22, 1, 0.36, 1) forwards;
  }
  .card-hover {
    transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
  }
  .card-hover:hover {
    transform: translateY(-3px);
  }
  .btn-glow {
    transition: transform 0.15s ease, box-shadow 0.18s ease, background-color 0.18s ease;
  }
  .btn-glow:hover:not(:disabled) {
    transform: translateY(-1px);
  }
  .nav-item {
    transition: transform 0.16s ease, background-color 0.16s ease, color 0.16s ease, border-color 0.16s ease;
  }
  [data-theme="dark"] button.nav-item:not(.nav-active-btn) {
    background-color: transparent !important;
    color: #94a3b8 !important;
    border-color: transparent !important;
  }
  [data-theme="dark"] button.nav-item:not(.nav-active-btn):hover {
    background-color: rgba(56, 189, 248, 0.1) !important;
    color: #f1f5f9 !important;
  }
  [data-theme="light"] button.nav-item:not(.nav-active-btn) {
    background-color: transparent !important;
    color: #5e422c !important;
    border-color: transparent !important;
  }
  [data-theme="light"] button.nav-item:not(.nav-active-btn):hover {
    background-color: rgba(110, 54, 24, 0.1) !important;
    color: #29180c !important;
  }
  input:focus, select:focus, textarea:focus {
    outline: none;
  }
  tr {
    transition: background-color 0.15s ease;
  }
`;

export function getThemePalette(theme = 'dark') {
  if (theme === 'light') {
    // Denní režim: béžová kávová (cappuccino / latté / písková)
    return {
      isLight: true,
      bgApp: '#eadcc7',
      bgAppGlow:
        'radial-gradient(ellipse 80% 45% at 88% 0%, rgba(180, 120, 65, 0.2), transparent 62%), radial-gradient(ellipse 60% 45% at 12% 100%, rgba(130, 82, 42, 0.14), transparent 62%)',
      surfaceCard: 'linear-gradient(180deg, #f3eadb 0%, #e6d7c1 100%)',
      surfaceSubtle: '#dcc9ad',
      surfaceSidebar: 'linear-gradient(180deg, #f1e7d6 0%, #e1d0b7 100%)',
      inputBg: '#f6efe4',
      inputBorder: 'rgba(92, 54, 24, 0.28)',
      borderSoft: 'rgba(92, 54, 24, 0.2)',
      textMain: '#29180c',
      textMuted: '#5e422c',
      accentPrimary: '#7c4722',
      accentSecondary: '#a16207',
      accentGold: '#b45309',
      badgeBg: '#e2cba7',
      badgeText: '#3b210e',
      badgeBorder: 'rgba(110, 64, 26, 0.35)',
      focusRing: 'rgba(124, 71, 34, 0.25)',
      focusBorder: '#7c4722',
      chartPrimary: '#7c4722',
      chartSecondary: '#b45309',
      chartTertiary: '#ca8a04',
      chartGrid: 'rgba(92, 54, 24, 0.18)',
    };
  }

  // Noční režim: půlnoční modro-tyrkysový
  return {
    isLight: false,
    bgApp: '#070e1a',
    bgAppGlow:
      'radial-gradient(ellipse 75% 45% at 88% 0%, rgba(14, 165, 233, 0.18), transparent 60%), radial-gradient(ellipse 55% 40% at 15% 100%, rgba(20, 184, 166, 0.12), transparent 60%)',
    surfaceCard: 'linear-gradient(180deg, #0f1c30 0%, #0b1424 100%)',
    surfaceSubtle: '#14243d',
    surfaceSidebar: 'linear-gradient(180deg, #0c1729 0%, #080f1c 100%)',
    inputBg: '#08111f',
    inputBorder: 'rgba(56, 189, 248, 0.25)',
    borderSoft: 'rgba(148, 163, 184, 0.16)',
    textMain: '#f1f5f9',
    textMuted: '#94a3b8',
    accentPrimary: '#0284c7',
    accentSecondary: '#0d9488',
    accentGold: '#38bdf8',
    badgeBg: 'rgba(56, 189, 248, 0.15)',
    badgeText: '#7dd3fc',
    badgeBorder: 'rgba(56, 189, 248, 0.32)',
    focusRing: 'rgba(56, 189, 248, 0.22)',
    focusBorder: '#38bdf8',
    chartPrimary: '#38bdf8',
    chartSecondary: '#2dd4bf',
    chartTertiary: '#0284c7',
    chartGrid: 'rgba(148, 163, 184, 0.16)',
  };
}

export function getStyles(theme = 'dark') {
  const p = getThemePalette(theme);
  const { isLight } = p;

  return {
    loadingContainer: {
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: p.bgApp,
      backgroundImage: p.bgAppGlow,
      gap: '1rem',
      fontFamily: 'Inter, system-ui, sans-serif',
    },
    spinner: {
      width: '40px',
      height: '40px',
      border: `4px solid ${p.borderSoft}`,
      borderTop: `4px solid ${p.accentGold}`,
      borderRadius: '50%',
      animation: 'spin 0.8s linear infinite',
    },
    authContainer: {
      display: 'flex',
      minHeight: '100vh',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: p.bgApp,
      backgroundImage: p.bgAppGlow,
      fontFamily: 'Inter, system-ui, sans-serif',
      padding: '1rem',
    },
    authCard: {
      width: '100%',
      maxWidth: '420px',
      background: p.surfaceCard,
      padding: '2.4rem',
      borderRadius: '1.4rem',
      border: `1px solid ${p.borderSoft}`,
      boxShadow: isLight
        ? '0 20px 40px -16px rgba(58, 32, 12, 0.18)'
        : '0 26px 56px -14px rgba(0, 0, 0, 0.78)',
    },
    authHeaderBadge: {
      display: 'inline-block',
      padding: '0.3rem 0.85rem',
      backgroundColor: p.badgeBg,
      color: p.badgeText,
      border: `1px solid ${p.badgeBorder}`,
      borderRadius: '2rem',
      fontSize: '0.75rem',
      fontWeight: '700',
      marginBottom: '1rem',
    },
    authTitle: {
      fontSize: '1.85rem',
      fontWeight: '800',
      color: p.textMain,
      marginBottom: '0.5rem',
      letterSpacing: '-0.025em',
    },
    authSubtitle: {
      color: p.textMuted,
      marginBottom: '1.75rem',
      fontSize: '0.88rem',
      lineHeight: 1.5,
    },
    errorBox: {
      backgroundColor: isLight ? '#f5d5d2' : 'rgba(239, 68, 68, 0.16)',
      border: '1px solid rgba(220, 38, 38, 0.38)',
      color: isLight ? '#881313' : '#fca5a5',
      padding: '0.85rem 1rem',
      borderRadius: '0.75rem',
      marginBottom: '1.2rem',
      fontSize: '0.875rem',
    },
    form: {
      display: 'flex',
      flexDirection: 'column',
      gap: '1.15rem',
    },
    inputGroup: {
      display: 'flex',
      flexDirection: 'column',
      gap: '0.375rem',
    },
    label: {
      fontSize: '0.8rem',
      fontWeight: '700',
      color: p.textMain,
    },
    input: {
      padding: '0.8rem 0.95rem',
      backgroundColor: p.inputBg,
      border: `1px solid ${p.inputBorder}`,
      borderRadius: '0.75rem',
      color: p.textMain,
      fontSize: '0.92rem',
      width: '100%',
      boxSizing: 'border-box',
      fontVariantNumeric: 'tabular-nums',
    },
    primaryButton: {
      padding: '0.84rem 1.15rem',
      background: isLight
        ? 'linear-gradient(135deg, #6f4224 0%, #4a2a14 100%)'
        : 'linear-gradient(135deg, #0284c7 0%, #0d9488 100%)',
      color: '#f8fafc',
      border: `1px solid ${p.borderSoft}`,
      borderRadius: '0.75rem',
      fontWeight: '800',
      cursor: 'pointer',
      fontSize: '0.92rem',
      marginTop: '0.4rem',
    },
    primaryButtonInline: {
      padding: '0.76rem 1.4rem',
      background: isLight
        ? 'linear-gradient(135deg, #6f4224 0%, #4a2a14 100%)'
        : 'linear-gradient(135deg, #0284c7 0%, #0d9488 100%)',
      color: '#f8fafc',
      border: `1px solid ${p.borderSoft}`,
      borderRadius: '0.75rem',
      fontWeight: '800',
      cursor: 'pointer',
      fontSize: '0.9rem',
    },
    switchText: {
      textAlign: 'center',
      fontSize: '0.875rem',
      color: p.textMuted,
      marginTop: '1.25rem',
    },
    linkButton: {
      background: 'none',
      border: 'none',
      color: isLight ? '#6f4224' : '#38bdf8',
      cursor: 'pointer',
      fontWeight: '800',
      textDecoration: 'underline',
    },
    appContainer: {
      display: 'flex',
      minHeight: '100vh',
      backgroundColor: p.bgApp,
      backgroundImage: p.bgAppGlow,
      color: p.textMain,
      fontFamily: 'Inter, system-ui, sans-serif',
    },
    sidebar: {
      width: '276px',
      flexShrink: 0,
      background: p.surfaceSidebar,
      borderRight: `1px solid ${p.borderSoft}`,
      padding: '1.65rem 1.3rem',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
    },
    logoArea: {
      display: 'flex',
      alignItems: 'center',
      gap: '0.75rem',
      marginBottom: '1.75rem',
      paddingInline: '0.2rem',
    },
    logoIcon: {
      width: '40px',
      height: '40px',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: '12px',
      fontSize: '1.3rem',
      backgroundColor: p.badgeBg,
      border: `1px solid ${p.badgeBorder}`,
    },
    logoText: {
      fontSize: '1.25rem',
      fontWeight: '800',
      color: p.textMain,
      letterSpacing: '-0.025em',
      margin: 0,
    },
    themeToggleBtn: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: '6px',
      padding: '0.42rem 0.9rem',
      borderRadius: '999px',
      border: `1px solid ${p.badgeBorder}`,
      backgroundColor: p.badgeBg,
      color: p.badgeText,
      fontSize: '0.78rem',
      fontWeight: '700',
      cursor: 'pointer',
    },
    nav: {
      display: 'flex',
      flexDirection: 'column',
      gap: '0.35rem',
    },
    navButton: {
      width: '100%',
      textAlign: 'left',
      padding: '0.8rem 1rem',
      backgroundColor: 'transparent',
      border: '1px solid transparent',
      borderRadius: '0.75rem',
      color: p.textMuted,
      cursor: 'pointer',
      fontSize: '0.92rem',
      fontWeight: '600',
    },
    navActive: {
      background: isLight
        ? 'linear-gradient(135deg, #6f4224 0%, #4a2a14 100%)'
        : 'linear-gradient(135deg, #0284c7 0%, #0d9488 100%)',
      color: '#f8fafc',
      border: `1px solid ${p.borderSoft}`,
      fontWeight: '800',
      boxShadow: isLight
        ? '0 8px 18px -6px rgba(92, 54, 24, 0.35)'
        : '0 8px 18px -6px rgba(2, 132, 199, 0.45)',
    },
    userSection: {
      borderTop: `1px solid ${p.borderSoft}`,
      paddingTop: '1.15rem',
      display: 'flex',
      alignItems: 'center',
      gap: '0.8rem',
    },
    userAvatar: {
      width: '40px',
      height: '40px',
      flexShrink: 0,
      borderRadius: '12px',
      background: isLight
        ? 'linear-gradient(135deg, #6f4224 0%, #b45309 100%)'
        : 'linear-gradient(135deg, #0284c7 0%, #2dd4bf 100%)',
      color: '#ffffff',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontWeight: '800',
      fontSize: '1.05rem',
    },
    userName: {
      fontWeight: '700',
      color: p.textMain,
      fontSize: '0.9rem',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
      margin: '0 0 2px 0',
    },
    logoutButton: {
      background: 'none',
      border: 'none',
      color: isLight ? '#991b1b' : '#fda4af',
      cursor: 'pointer',
      fontSize: '0.8rem',
      padding: '0',
      fontWeight: '700',
    },
    mainContent: {
      flex: 1,
      padding: '2.4rem',
      overflowY: 'auto',
      maxWidth: '1440px',
    },
    headerFlex: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: '1rem',
      marginBottom: '1.9rem',
    },
    pageTitle: {
      fontSize: '2.05rem',
      fontWeight: '800',
      letterSpacing: '-0.03em',
      margin: 0,
      color: p.textMain,
    },
    liveBadge: {
      fontSize: '0.76rem',
      color: p.badgeText,
      backgroundColor: p.badgeBg,
      padding: '0.42rem 0.9rem',
      borderRadius: '2rem',
      fontWeight: '700',
      border: `1px solid ${p.badgeBorder}`,
    },
    subTitle: {
      fontSize: '1.12rem',
      fontWeight: '700',
      marginBottom: '1.2rem',
      color: p.textMain,
      marginTop: 0,
    },
    statsGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
      gap: '1.3rem',
      marginBottom: '1.3rem',
    },
    cardGlass: {
      background: p.surfaceCard,
      border: `1px solid ${p.borderSoft}`,
      borderRadius: '1.2rem',
      padding: '1.6rem',
      boxShadow: isLight
        ? '0 12px 26px -14px rgba(58, 32, 12, 0.16)'
        : '0 16px 32px -16px rgba(0, 0, 0, 0.72)',
    },
    cardCenter: {
      background: p.surfaceCard,
      border: `1px dashed ${p.inputBorder}`,
      borderRadius: '1.2rem',
      padding: '3.5rem 2rem',
      textAlign: 'center',
    },
    cardHeader: {
      display: 'flex',
      alignItems: 'center',
      gap: '0.75rem',
      marginBottom: '0.85rem',
    },
    cardIconBlue: {
      padding: '0.55rem',
      backgroundColor: p.badgeBg,
      border: `1px solid ${p.badgeBorder}`,
      borderRadius: '0.65rem',
      fontSize: '1.1rem',
    },
    cardIconEmerald: {
      padding: '0.55rem',
      backgroundColor: p.surfaceSubtle,
      border: `1px solid ${p.borderSoft}`,
      borderRadius: '0.65rem',
      fontSize: '1.1rem',
    },
    cardIconPurple: {
      padding: '0.55rem',
      backgroundColor: p.surfaceSubtle,
      border: `1px solid ${p.borderSoft}`,
      borderRadius: '0.65rem',
      fontSize: '1.1rem',
    },
    cardTitle: {
      fontSize: '0.88rem',
      fontWeight: '700',
      color: p.textMuted,
      margin: 0,
    },
    cardValueBlue: {
      fontSize: '2.05rem',
      fontWeight: '800',
      color: isLight ? '#7c4722' : '#38bdf8',
      margin: 0,
      letterSpacing: '-0.03em',
      fontVariantNumeric: 'tabular-nums',
    },
    cardValueEmerald: {
      fontSize: '2.05rem',
      fontWeight: '800',
      color: isLight ? '#4a2a14' : '#2dd4bf',
      margin: 0,
      letterSpacing: '-0.03em',
      fontVariantNumeric: 'tabular-nums',
    },
    cardValueWhite: {
      fontSize: '1.55rem',
      fontWeight: '800',
      color: p.textMain,
      margin: 0,
      letterSpacing: '-0.02em',
    },
    unit: {
      fontSize: '0.95rem',
      fontWeight: '600',
      color: p.textMuted,
    },
    textMuted: {
      color: p.textMuted,
      marginBottom: '1.2rem',
      fontSize: '0.9rem',
      lineHeight: 1.5,
    },
    inlineForm: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
      gap: '1.15rem',
      alignItems: 'end',
    },
    table: {
      width: '100%',
      borderCollapse: 'collapse',
      marginTop: '0.5rem',
      fontVariantNumeric: 'tabular-nums',
    },
    th: {
      textAlign: 'left',
      padding: '0.9rem 1rem',
      borderBottom: `1px solid ${p.borderSoft}`,
      color: p.textMuted,
      fontSize: '0.75rem',
      fontWeight: '700',
      textTransform: 'uppercase',
      letterSpacing: '0.06em',
    },
    td: {
      padding: '0.9rem 1rem',
      borderBottom: `1px solid ${p.borderSoft}`,
      fontSize: '0.92rem',
      color: p.textMain,
    },
    trHover: {
      transition: 'background-color 0.15s ease',
    },
  };
}

export const styles = getStyles('dark');