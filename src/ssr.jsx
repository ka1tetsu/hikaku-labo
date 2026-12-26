import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import App from './App.jsx';
import InfoPage from './shared/InfoPages.jsx';
import { INFO_PAGES } from './shared/infoContent.js';
import ToolsPage from './tools/ToolsPage.jsx';
import SecuritiesPage from './securities/SecuritiesPage.jsx';
import TravelPage from './travel/TravelPage.jsx';
import HotelDetailPage from './travel/HotelDetailPage.jsx';
import ComparePage from './compare/ComparePage.jsx';
import ServicesPage from './services/ServicesPage.jsx';
import { CardServicePage, HikariAreaPage, HikariServicePage, SecuritiesServicePage, SimPairPage, SimServicePage } from './services/StaticPages.jsx';
import { SERVICES as SECURITIES_SERVICES } from './securities/catalog.js';
import { AREA_PAGES, CARD_DETAIL_PAGES, HIKARI_DETAIL_PAGES, SIM_DETAIL_PAGES, SIM_PAIRS, areaLabel } from './services/pages.js';
import { CARD_SERVICES, HIKARI_SERVICES, SIM_SERVICES } from './services/catalog.js';

// Built HTML file → page element. Used only by scripts/prerender.mjs.
export const PAGES = {
  'index.html': () => <App />,
  'tools/index.html': () => <ToolsPage />,
  'securities/index.html': () => <SecuritiesPage />,
  'travel/index.html': () => <TravelPage />,
  'travel/hotels/index.html': () => <HotelDetailPage />,
  'compare/index.html': () => <ComparePage />,
  'life/index.html': () => <ServicesPage category="life" />,
  'sim/index.html': () => <ServicesPage category="sim" />,
  'hikari/index.html': () => <ServicesPage category="hikari" />,
  'card/index.html': () => <ServicesPage category="card" />,
  'hoken/index.html': () => <ServicesPage category="hoken" />,
};

export function render(file) {
  return renderToString(<StrictMode>{PAGES[file]()}</StrictMode>);
}

// Long-tail pages that exist only as static HTML (no React hydration).
const simName = id => SIM_SERVICES.find(s => s.id === id).name;
const hikariName = id => HIKARI_SERVICES.find(s => s.id === id).name;
const cardName = id => CARD_SERVICES.find(s => s.id === id).name;
export const STATIC_PAGES = [
  ...INFO_PAGES.map(page => ({ ...page, title: page.title + '｜Vivlica', og: 'default', crumbs: [['/', 'Vivlica'], [page.path, page.title]], element: () => <InfoPage page={page} /> })),
  ...SIM_PAIRS.map(pair => ({
    path: pair.path,
    title: `${simName(pair.a)}と${simName(pair.b)}の比較【2026年11月】料金・通話・サポートの違い｜Vivlica`,
    description: `${simName(pair.a)}と${simName(pair.b)}を、データ量ごとの月額料金・通話・店舗サポートで比較。どちらが安いかを使い方別に結論から解説します。`,
    og: 'sim',
    crumbs: [['/life/', '通信・お金の比較'], ['/sim/', '格安SIM比較'], [pair.path, pair.title]],
    element: () => <SimPairPage a={pair.a} b={pair.b} env={import.meta.env} />,
  })),
  ...AREA_PAGES.map(page => ({
    path: page.path,
    title: `${areaLabel(page.area)}の光回線比較【2026年11月】スマホ別のおすすめとセット割｜Vivlica`,
    description: `${areaLabel(page.area)}で申し込める主な光回線を、ドコモ・au・ソフトバンク・楽天モバイルなど使っているスマホ別にセット割と提供エリアで整理。`,
    og: 'hikari',
    crumbs: [['/life/', '通信・お金の比較'], ['/hikari/', '光回線比較'], [page.path, page.title]],
    element: () => <HikariAreaPage area={page.area} env={import.meta.env} />,
  })),
  ...SIM_DETAIL_PAGES.map(page => ({
    path: page.path,
    title: `${simName(page.id)}の料金プラン【2026年11月】全プランの月額・通話・注意点｜Vivlica`,
    description: `${simName(page.id)}の全料金プランを月額つきで掲載。回線・通話・店舗サポートの特徴と注意点を、公式確認の情報で整理しました。`,
    og: 'sim',
    crumbs: [['/life/', '通信・お金の比較'], ['/sim/', '格安SIM比較'], [page.path, simName(page.id)]],
    element: () => <SimServicePage id={page.id} env={import.meta.env} />,
  })),
  ...HIKARI_DETAIL_PAGES.map(page => ({
    path: page.path,
    title: `${hikariName(page.id)}の料金・提供エリア【2026年11月】月額目安とセット割｜Vivlica`,
    description: `${hikariName(page.id)}の戸建て・マンションの月額目安、提供エリア、スマホとのセット割、注意点を公式確認の情報で整理しました。`,
    og: 'hikari',
    crumbs: [['/life/', '通信・お金の比較'], ['/hikari/', '光回線比較'], [page.path, hikariName(page.id)]],
    element: () => <HikariServicePage id={page.id} env={import.meta.env} />,
  })),
  ...CARD_DETAIL_PAGES.map(page => ({
    path: page.path,
    title: `${cardName(page.id)}の年会費・還元率・申込条件【2026年11月】｜Vivlica`,
    description: `${cardName(page.id)}の年会費、基本還元率、申込条件などの詳細を公式確認の情報で整理しました。条件つきの上乗せ還元は含みません。`,
    og: 'card',
    crumbs: [['/life/', '通信・お金の比較'], ['/card/', 'クレジットカード比較'], [page.path, cardName(page.id)]],
    element: () => <CardServicePage id={page.id} env={import.meta.env} />,
  })),
  ...SECURITIES_SERVICES.map(service => ({
    path: `/securities/${service.id}/`,
    title: `${service.name}の手数料・条件・申込前の確認点｜Vivlica`,
    description: `${service.name}（${service.kind}）の手数料・取引条件・注意点を、公式確認済みの事実と出典つきで整理しました。リスク表示も併記します。`,
    og: 'default',
    crumbs: [['/securities/', '証券・FX比較'], [`/securities/${service.id}/`, service.name]],
    element: () => <SecuritiesServicePage id={service.id} env={import.meta.env} />,
  })),
];

export function renderStatic(page) {
  return renderToString(page.element());
}
