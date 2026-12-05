// The Properties screens as lazy route modules (see App.tsx). Everything they
// import, Ant Design included, lands in a separate chunk that loads on first
// visit to the home (search) page, so the admin tabs don't download antd.

import { AntdTheme } from "../AntdTheme";
import { PropertiesTablePage, SearchHome } from "./PropertiesDashboard";
import { PropertyPage } from "./PropertyPage";

export function SearchRoute() {
  return (
    <AntdTheme>
      <SearchHome />
    </AntdTheme>
  );
}

export function PropertiesTableRoute() {
  return (
    <AntdTheme>
      <PropertiesTablePage />
    </AntdTheme>
  );
}

export function PropertyRoute() {
  return (
    <AntdTheme>
      <PropertyPage />
    </AntdTheme>
  );
}
