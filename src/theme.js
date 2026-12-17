/** Colours and sizes of the admin panel, in one place. */
export const colors = {
  brand: "#a31c36",
  brandDark: "#7d1a2d",
  sider: "#1b1220",
  text: "#1d2433",
  muted: "#5b6476",
  border: "#e9ebf0",
  page: "#f5f6f8",
};

export const theme = {
  token: {
    colorPrimary: colors.brand,
    colorLink: colors.brand,
    colorLinkHover: "#c4223c",
    colorText: colors.text,
    colorTextSecondary: colors.muted,
    colorBorderSecondary: colors.border,
    colorBgLayout: colors.page,
    borderRadius: 10,
    borderRadiusLG: 14,
    borderRadiusSM: 6,
    controlHeight: 36,
    fontFamily: "Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  },
  components: {
    Layout: { headerBg: "#ffffff", siderBg: colors.sider, bodyBg: colors.page, headerHeight: 64, headerPadding: "0 24px" },
    Menu: {
      darkItemBg: colors.sider,
      darkSubMenuItemBg: colors.sider,
      darkItemColor: "rgba(255,255,255,0.72)",
      darkItemHoverBg: "rgba(255,255,255,0.07)",
      darkItemHoverColor: "#ffffff",
      darkItemSelectedBg: colors.brand,
      darkItemSelectedColor: "#ffffff",
      darkGroupTitleColor: "rgba(255,255,255,0.42)",
      itemBorderRadius: 8,
      itemHeight: 40,
      itemMarginInline: 12,
    },
    Table: { headerBg: "#f8f9fb", headerColor: colors.muted, headerSplitColor: "transparent", rowHoverBg: "#fdf7f8" },
    Card: { headerFontSize: 15 },
    Button: { fontWeight: 500, primaryShadow: "none", defaultShadow: "none", dangerShadow: "none" },
  },
};
