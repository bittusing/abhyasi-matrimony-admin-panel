import { Suspense, useEffect, useState } from "react";
import { Button, Drawer, Dropdown, Grid, Layout as AntLayout, Menu, Spin } from "antd";
import {
  BellOutlined,
  CreditCardOutlined,
  CrownOutlined,
  DashboardOutlined,
  MenuOutlined,
  SettingOutlined,
  StarOutlined,
  TeamOutlined,
  UserDeleteOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { setToken } from "../api";
import ChangePassword from "./ChangePassword";

const item = (path, label, icon) => ({ key: path, icon, label: <Link to={path}>{label}</Link> });
const items = [
  item("/", "Overview", <DashboardOutlined />),
  item("/members", "Members", <TeamOutlined />),
  item("/plans", "Membership plans", <CrownOutlined />),
  item("/payments", "Payments", <CreditCardOutlined />),
  item("/notifications", "Notifications", <BellOutlined />),
  item("/feedback", "Feedback", <StarOutlined />),
  item("/deleted-members", "Deleted members", <UserDeleteOutlined />),
  item("/settings", "Settings", <SettingOutlined />),
];

const Brand = () => (
  <Link to="/" style={{ display: "flex", alignItems: "center", gap: 10, padding: "16px 20px", color: "#7d1a2d", fontWeight: 600, fontSize: 16 }}>
    <img src="/logo192.png" alt="" width={34} height={34} style={{ borderRadius: 8 }} />
    Abhyasi Matrimony
  </Link>
);

export default function Layout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const wide = Grid.useBreakpoint().lg !== false;
  const [menuOpen, setMenuOpen] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => setMenuOpen(false), [pathname]);

  const menu = (
    <Menu mode="inline" style={{ border: 0 }} selectedKeys={[`/${pathname.split("/")[1]}`]} items={items} />
  );
  const account = {
    items: [
      { key: "password", label: "Change password" },
      { key: "logout", label: "Log out", danger: true },
    ],
    onClick: ({ key }) => {
      if (key === "password") return setChangingPassword(true);
      setToken(null);
      navigate("/login", { replace: true });
    },
  };

  return (
    <AntLayout style={{ minHeight: "100vh" }}>
      {wide ? (
        <AntLayout.Sider width={232} style={{ position: "sticky", top: 0, height: "100vh", borderRight: "1px solid #e6e8ec" }}>
          <Brand />
          {menu}
        </AntLayout.Sider>
      ) : (
        <Drawer placement="left" width={260} open={menuOpen} onClose={() => setMenuOpen(false)} title={null} closable={false} styles={{ body: { padding: 0 } }}>
          <Brand />
          {menu}
        </Drawer>
      )}
      <AntLayout style={{ minWidth: 0 }}>
        <AntLayout.Header
          style={{ position: "sticky", top: 0, zIndex: 20, display: "flex", alignItems: "center", padding: "0 20px", height: 56, borderBottom: "1px solid #e6e8ec" }}
        >
          {!wide && <Button type="text" icon={<MenuOutlined />} aria-label="Open menu" onClick={() => setMenuOpen(true)} />}
          <Dropdown menu={account} trigger={["click"]}>
            <Button type="text" icon={<UserOutlined />} style={{ marginLeft: "auto" }}>
              Admin
            </Button>
          </Dropdown>
        </AntLayout.Header>
        <AntLayout.Content style={{ padding: wide ? 24 : 12, width: "100%", maxWidth: 1280, margin: "0 auto", boxSizing: "border-box" }}>
          <Suspense fallback={<Spin style={{ display: "block", margin: "80px auto" }} />}>
            <Outlet />
          </Suspense>
        </AntLayout.Content>
      </AntLayout>
      <ChangePassword open={changingPassword} onClose={() => setChangingPassword(false)} />
    </AntLayout>
  );
}
