import { Suspense, useEffect, useState } from "react";
import { Avatar, Badge, Button, Drawer, Dropdown, Grid, Layout as AntLayout, Menu, Spin, Tooltip } from "antd";
import {
  AppstoreOutlined,
  BellOutlined,
  CreditCardOutlined,
  CrownOutlined,
  ExportOutlined,
  FileProtectOutlined,
  FlagOutlined,
  UnorderedListOutlined,
  FireOutlined,
  HeartOutlined,
  IdcardOutlined,
  KeyOutlined,
  LogoutOutlined,
  MailOutlined,
  MenuFoldOutlined,
  MenuOutlined,
  MenuUnfoldOutlined,
  PictureOutlined,
  SafetyCertificateOutlined,
  SettingOutlined,
  StarOutlined,
  TeamOutlined,
  TrophyOutlined,
  UserDeleteOutlined,
} from "@ant-design/icons";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { SITE_URL, setToken } from "../api";
import ChangePassword from "./ChangePassword";
import GlobalSearch from "./GlobalSearch";
import useCounts from "./useCounts";

const sections = [
  { items: [["/", "Dashboard", <AppstoreOutlined />]] },
  {
    title: "Members",
    items: [
      ["/members", "All members", <TeamOutlined />],
      ["/verification", "Verification", <SafetyCertificateOutlined />, "pendingMembers"],
      ["/reports", "Reports", <FlagOutlined />, "openReports"],
      ["/gold-badge", "Gold Badge", <IdcardOutlined />],
      ["/photos", "Photos", <PictureOutlined />],
      ["/interests", "Interests", <HeartOutlined />],
      ["/deleted-members", "Deleted members", <UserDeleteOutlined />],
    ],
  },
  {
    title: "Business",
    items: [
      ["/plans", "Membership plans", <CrownOutlined />],
      ["/addon-packs", "Mini packs", <FireOutlined />],
      ["/payments", "Payments", <CreditCardOutlined />],
    ],
  },
  {
    title: "Engagement",
    items: [
      ["/success-stories", "Success stories", <TrophyOutlined />, "pendingStories"],
      ["/feedback", "Feedback", <StarOutlined />],
      ["/notifications", "Notifications", <BellOutlined />],
      ["/email-templates", "Email templates", <MailOutlined />],
    ],
  },
  {
    title: "System",
    items: [
      ["/dropdowns", "Dropdown lists", <UnorderedListOutlined />],
      ["/policies", "Policies", <FileProtectOutlined />],
      ["/settings", "Settings", <SettingOutlined />],
    ],
  },
];
const titles = Object.fromEntries(sections.flatMap(({ items }) => items.map(([path, label]) => [path, label])));

const menuItems = (counts, collapsed) =>
  sections.flatMap(({ title, items }, index) => {
    const children = items.map(([path, label, icon, countKey]) => ({
      key: path,
      icon: countKey && collapsed && counts[countKey] ? <Badge dot>{icon}</Badge> : icon,
      label: (
        <Link to={path} className="menu-label">
          <span>{label}</span>
          {countKey && counts[countKey] > 0 && <span className="menu-badge">{counts[countKey]}</span>}
        </Link>
      ),
    }));
    if (!title) return children;
    return collapsed ? [{ type: "divider", key: `divider-${index}` }, ...children] : [{ type: "group", key: title, label: title, children }];
  });

const Brand = ({ small }) => (
  <Link to="/" className="brand" aria-label="Abhyasi Matrimony admin, dashboard">
    <img src="/logo192.png" alt="" />
    {!small && (
      <span className="brand-name">
        Abhyasi Matrimony
        <span className="brand-sub">Admin panel</span>
      </span>
    )}
  </Link>
);

export default function Layout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const screens = Grid.useBreakpoint();
  const wide = screens.lg !== false;
  const phone = screens.md === false;
  const counts = useCounts();
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem("abhyasi-admin-menu") === "small");
  const [changingPassword, setChangingPassword] = useState(false);
  const section = `/${pathname.split("/")[1]}`;

  useEffect(() => setMenuOpen(false), [pathname]);
  // Below 1200px the menu starts small, so that lists keep their room
  useEffect(() => {
    if (screens.xl !== undefined) setCollapsed(!screens.xl || localStorage.getItem("abhyasi-admin-menu") === "small");
  }, [screens.xl]);
  useEffect(() => {
    document.title = `${titles[section] || "Member"} | Admin | Abhyasi Matrimony`;
  }, [section]);

  const toggle = () => {
    localStorage.setItem("abhyasi-admin-menu", collapsed ? "full" : "small");
    setCollapsed(!collapsed);
  };

  const menu = (small) => <Menu theme="dark" mode="inline" selectedKeys={[section]} items={menuItems(counts, small)} style={{ border: 0 }} />;
  const account = {
    items: [
      { key: "password", icon: <KeyOutlined />, label: "Change password" },
      { type: "divider" },
      { key: "logout", icon: <LogoutOutlined />, label: "Log out", danger: true },
    ],
    onClick: ({ key }) => {
      if (key === "password") return setChangingPassword(true);
      setToken(null);
      navigate("/login", { replace: true });
    },
  };
  const siteLink = (
    <a href={SITE_URL} target="_blank" rel="noreferrer">
      <ExportOutlined /> Open the website
    </a>
  );

  return (
    <AntLayout style={{ minHeight: "100vh" }}>
      {wide ? (
        <AntLayout.Sider className="app-sider" width={248} collapsedWidth={76} collapsed={collapsed} trigger={null}>
          <div className="sider-inner">
            <Brand small={collapsed} />
            {menu(collapsed)}
            {!collapsed && <div className="sider-footer">{siteLink}</div>}
          </div>
        </AntLayout.Sider>
      ) : (
        <Drawer
          placement="left"
          width={272}
          open={menuOpen}
          onClose={() => setMenuOpen(false)}
          closable={false}
          styles={{ body: { padding: 0, background: "#1b1220" } }}
        >
          <div className="sider-inner">
            <Brand />
            {menu(false)}
            <div className="sider-footer">{siteLink}</div>
          </div>
        </Drawer>
      )}
      <AntLayout style={{ minWidth: 0 }}>
        <AntLayout.Header className="app-header">
          {wide ? (
            <Button
              type="text"
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              aria-label={collapsed ? "Show the full menu" : "Make the menu small"}
              onClick={toggle}
            />
          ) : (
            <Button type="text" icon={<MenuOutlined />} aria-label="Open menu" onClick={() => setMenuOpen(true)} />
          )}
          {phone ? (
            <Link to="/" className="header-brand">
              <img src="/logo192.png" alt="" />
              Admin
            </Link>
          ) : (
            <GlobalSearch />
          )}
          <div className="header-spacer" />
          {phone && (
            <Tooltip title="Search members">
              <Button type="text" icon={<TeamOutlined />} aria-label="Members" onClick={() => navigate("/members")} />
            </Tooltip>
          )}
          <Tooltip title={counts.pendingMembers ? `${counts.pendingMembers} profiles wait for verification` : "No profile waits for verification"}>
            <Button type="text" aria-label="Verification queue" onClick={() => navigate("/verification")}>
              <Badge count={counts.pendingMembers} size="small" offset={[4, -2]}>
                <SafetyCertificateOutlined style={{ fontSize: 18 }} />
              </Badge>
            </Button>
          </Tooltip>
          <Dropdown menu={account} trigger={["click"]} placement="bottomRight">
            <Button type="text" className="account-button" aria-label="Account">
              <Avatar size={30}>A</Avatar>
              {!phone && <span>Admin</span>}
            </Button>
          </Dropdown>
        </AntLayout.Header>
        <AntLayout.Content className="app-content">
          <Suspense fallback={<Spin style={{ display: "block", margin: "80px auto" }} />}>
            <Outlet />
          </Suspense>
        </AntLayout.Content>
      </AntLayout>
      <ChangePassword open={changingPassword} onClose={() => setChangingPassword(false)} />
    </AntLayout>
  );
}
