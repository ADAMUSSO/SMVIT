import type {Config} from '@docusaurus/types';
import {themes as prismThemes} from 'prism-react-renderer';

const {
  RELEASE_TAG = 'dev',
  COMMIT_SHA = 'local',
  BUILD_DATE = '',
  GITHUB_REPO_URL = '',
  // Kam vedie „← Hravo shop“. Pri servovaní z backendu (/docs/) je obchod na koreni.
  SHOP_URL = '/',
  SITE_URL = 'https://knife-framework.github.io',
  BASE_URL = '/',
} = process.env;

const commitLink =
  GITHUB_REPO_URL && COMMIT_SHA ? `${GITHUB_REPO_URL}/commit/${COMMIT_SHA}` : '';

const config: Config = {
  title: 'Hravo · Docs',
  url: SITE_URL,
  baseUrl: BASE_URL,
  deploymentBranch: 'gh-pages',
  favicon: 'img/hravo.svg',
  customFields: { shopUrl: SHOP_URL },
  stylesheets: [
    'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400..800&family=Familjen+Grotesk:wght@400..700&display=swap',
  ],

  i18n: {
    // PRJ-007 Hravo píše dokumentáciu po anglicky. Slovenské stránky šablóny sú obsah v docs/sk/
    // (cesta /sk/…); druhý jazyk buildu by sa s ňou bil o rovnaké URL, preto iba jeden locale.
    defaultLocale: 'en',
    locales: ['en'],
  },

  presets: [
    [
      'classic',
      {
        docs: {
          path: 'docs',
          routeBasePath: '/',
          sidebarPath: require.resolve('./sidebars.ts'),
          includeCurrentVersion: true,
          editCurrentVersion: false,
          // zobrazíme konkrétny dokument ako homepage, aby sa hneď ukázal sidebar
          //homePageId: 'sk/index',
          // aktivujeme tag stránky pre dokumentáciu a presunieme ich z default /tags na /doc-tags,
          // aby nebol konflikt s blogom (ak by sa neskôr zapol)
          // dočasne vypínam pre warning v builde 21.11.2025,//tagsBasePath: 'doc-tags',
        },
        // Blog nepoužívame – vypneme, aby nevznikal duplicitný /tags
        blog: false,
        theme: { customCss: require.resolve('./src/css/custom.css') },
      },
    ],
  ],

  // Mermaid diagramy v ```mermaid blokoch (PRJ-007 Hravo – SDLC architektúra)
  markdown: { mermaid: true },
  themes: ['@docusaurus/theme-mermaid'],

  // (Optional) Plugins — buildInfoPlugin disabled (file not present)
  plugins: [],

  themeConfig: {
    docs: {
      sidebar: {
        hideable: true,              // umožní používateľovi zložiť/rozbaliť sidebar
        autoCollapseCategories: false, // nechávame sekcie otvorené (Home uvidí celý strom)
      },
    },
    navbar: {
      title: 'Hravo · Docs',
      logo: {
        alt: 'Hravo',
        src: 'img/hravo.svg',
        target: '_self', // alebo '_blank' ak chceš nové okno
        href: '/', // ← sem vložíš svoj cieľový link
      },
      items: [
        { to: '/en/sthdf/PRJ-007-Hravo/', label: 'Project', position: 'left' },
        { to: '/en/sthdf/PRJ-007-Hravo/projects/7ds/', label: '7Ds', position: 'left' },
        { to: '/en/sthdf/PRJ-007-Hravo/projects/sdlc/', label: 'SDLC', position: 'left' },
        { to: '/en/sthdf/PRJ-007-Hravo/projects/q12/', label: 'Q12', position: 'left' },
        { to: '/en/knifes/K-TOPIC-HRAVO-001-parts-and-materials/', label: 'Parts', position: 'left' },
        { to: '/en/knifes/', label: 'KNIFE', position: 'left' },
        // Čisté HTML: Docusaurus by k href '/' pridal baseUrl (/docs/) a odkaz by viedol späť do dokumentácie.
        { type: 'html', position: 'right', value: `<a class="navbar__item navbar__link hv-shop-link" href="${SHOP_URL}">← Hravo shop</a>` },
        { href: 'https://github.com/ADAMUSSO/SMVIT', label: 'GitHub', position: 'right' },
        { to: '/sk/help/', label: 'Course help (SK)', position: 'right' },
      ],
    },

    // Announcement bar hore (možno kedykoľvek vypnúť/komentovať)
   // announcementBar: {
    //  id: 'build_info',
    //  content: commitLink
    //    ? `🔖 <strong>Release:</strong> ${RELEASE_TAG} &nbsp;•&nbsp; <strong>Commit:</strong> <a href="${commitLink}" target="_blank" rel="noopener noreferrer">${COMMIT_SHA}</a> &nbsp;•&nbsp; <strong>Build:</strong> ${BUILD_DATE}`
    //    : `🔖 <strong>Release:</strong> ${RELEASE_TAG} &nbsp;•&nbsp; <strong>Commit:</strong> ${COMMIT_SHA} &nbsp;•&nbsp; <strong>Build:</strong> ${BUILD_DATE}`,
   //   backgroundColor: '#f7f70aff',
    //  textColor: '#091E42',
   //   isCloseable: true,
   // },

    footer: {
      style: 'dark',
      links: [
        {
          title: 'Hravo',
          items: [
            { html: `<a class="footer__link-item" href="${SHOP_URL}">← Back to the shop</a>` },
            { label: 'Project overview', to: '/en/sthdf/PRJ-007-Hravo/' },
            { label: 'Parts and materials', to: '/en/knifes/K-TOPIC-HRAVO-001-parts-and-materials/' },
          ],
        },
        {
          title: 'Documentation',
          items: [
            { label: '7Ds', to: '/en/sthdf/PRJ-007-Hravo/projects/7ds/' },
            { label: 'SDLC', to: '/en/sthdf/PRJ-007-Hravo/projects/sdlc/' },
            { label: 'Q12', to: '/en/sthdf/PRJ-007-Hravo/projects/q12/' },
            { label: 'KNIFE entries', to: '/en/knifes/' },
          ],
        },
        {
          title: 'Elsewhere',
          items: [
            { label: 'Project repository', href: 'https://github.com/ADAMUSSO/SMVIT' },
            { label: 'KNIFE class template', href: 'https://github.com/06-STH-Projects/2026_sthdf_class_template' },
            { label: 'Course (systemthinking.sk)', href: 'https://systemthinking.sk' },
          ],
        },
      ],
      copyright: `© ${new Date().getFullYear()} PRJ-007 Hravo · STHDF, FIIT STU · KNIFE template © Roman Kazička (CC-BY-NC-SA-4.0)<br/>
<small>Release ${RELEASE_TAG} · commit ${COMMIT_SHA}${BUILD_DATE ? ` · built ${BUILD_DATE}` : ''}</small>`,
    },

    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
    },
  },

  future: {
    experimental_faster: false, // disables experimental minifier causing build crashes
  },
};

export default config;