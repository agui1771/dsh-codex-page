window.__ModuleLoader__.load({
  id: '@dsh-local/view-7824a3d1-dc42-4d18-8d98-e6abd479c500',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const NS = 'codexView';
    const PANEL_ID = 'codex-page';
    const CODEX_URL = 'http://127.0.0.1:18923/password=__CODEX_PASSWORD__';

    const en = {
      title: 'Codex',
      refresh: 'Refresh',
      frameTitle: 'Codex',
    };
    const zh = {
      title: 'Codex',
      refresh: '刷新',
      frameTitle: 'Codex',
    };

    function CodexIcon({ size }) {
      return h(
        'svg',
        {
          width: size ?? 18,
          height: size ?? 18,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
          style: { display: 'block' },
        },
        h('rect', { x: 2.5, y: 4.5, width: 19, height: 15, rx: 3 }),
        h('path', { d: 'M7.5 9.5l3 2.5-3 2.5' }),
        h('path', { d: 'M12.5 14.5h4' }),
      );
    }

    function RefreshGlyph({ size }) {
      return h(
        'svg',
        {
          width: size ?? 14,
          height: size ?? 14,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 2,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
          style: { display: 'block' },
        },
        h('path', { d: 'M20 11a8 8 0 1 0-2.3 5.4' }),
        h('path', { d: 'M20 4v7h-7' }),
      );
    }

    function CodexPage({ t }) {
      const [reloadKey, setReloadKey] = React.useState(0);
      return h(
        'div',
        {
          style: {
            position: 'relative',
            width: '100%',
            height: '100%',
            minWidth: 0,
            minHeight: 0,
            overflow: 'hidden',
            background: 'var(--dsw-alias-bg-base)',
            color: 'var(--dsw-alias-label-primary)',
          },
        },
        h('iframe', {
          key: reloadKey,
          src: CODEX_URL,
          title: t('frameTitle'),
          allow: 'clipboard-read; clipboard-write; fullscreen',
          style: {
            position: 'absolute',
            inset: 0,
            display: 'block',
            width: '100%',
            height: '100%',
            border: 0,
            background: 'var(--dsw-alias-bg-base)',
          },
        }),
        h(
          'button',
          {
            type: 'button',
            onClick: () => setReloadKey((value) => value + 1),
            'aria-label': t('refresh'),
            title: t('refresh'),
            style: {
              position: 'absolute',
              top: '8px',
              right: '8px',
              zIndex: 1,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '6px 10px',
              borderRadius: '999px',
              border: '1px solid var(--dsw-alias-border-l2)',
              background: 'var(--dsw-alias-bg-overlay)',
              color: 'var(--dsw-alias-label-primary)',
              font: 'inherit',
              fontSize: '12px',
              lineHeight: '16px',
              cursor: 'pointer',
            },
          },
          h(RefreshGlyph, { size: 14 }),
          h('span', null, t('refresh')),
        ),
      );
    }

    return {
      inject: ['slots', 'locale', 'layout'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'codex-view: dictionaries');
        const t = ctx.locale.bind(NS);

        ctx.effect(
          () => () => {
            if (ctx.layout.panelInfo.getSnapshot().activePanelId === PANEL_ID) {
              ctx.layout.selectPanel(null);
            }
          },
          'codex-view: leave owned panel',
        );

        ctx.slots.inject('main', () =>
          ctx.slots.register(
            { name: 'main', key: PANEL_ID, locale: NS },
            CodexPage,
          ),
        );

        ctx.slots.inject('sidebar.panellist', () =>
          ctx.slots.register(
            {
              name: 'sidebar.panellist',
              id: PANEL_ID,
              order: 30,
              locale: NS,
              label: () => t('title'),
            },
            CodexIcon,
          ),
        );
      },
    };
  },
});
