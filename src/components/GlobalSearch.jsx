import { useEffect, useRef, useState } from "react";
import { AutoComplete, Avatar, Input } from "antd";
import { SearchOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { admin, photoUrl } from "../api";
import { initialOf, phoneOf, profileCode, statusOf } from "../format";

/** Finds a member by name, phone, email or profile ID from any page. */
export default function GlobalSearch() {
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [options, setOptions] = useState([]);
  const latest = useRef(0);

  useEffect(() => {
    const query = text.trim();
    if (query.length < 2) {
      setOptions([]);
      return undefined;
    }
    const request = ++latest.current;
    const timer = setTimeout(async () => {
      try {
        const { members = [] } = await admin.get("members", { q: query, limit: 6 });
        if (request !== latest.current) return;
        setOptions(
          members.map((member) => ({
            value: member._id,
            label: (
              <div className="search-option">
                <Avatar size={32} shape="square" src={member.photoId ? photoUrl(member._id, member.photoId, 96) : undefined}>
                  {initialOf(member.name)}
                </Avatar>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600 }}>{member.name || "No name"}</div>
                  <div className="muted small">
                    {profileCode(member.heartsId)} · {phoneOf(member)} · {statusOf(member).text}
                  </div>
                </div>
              </div>
            ),
          }))
        );
      } catch {
        if (request === latest.current) setOptions([]);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [text]);

  const showAll = () => {
    const query = text.trim();
    if (query) navigate(`/members?q=${encodeURIComponent(query)}`);
  };

  return (
    <AutoComplete
      className="header-search"
      value={text}
      options={options}
      onChange={setText}
      onSelect={(id) => {
        setText("");
        navigate(`/members/${id}`);
      }}
      popupMatchSelectWidth={420}
      notFoundContent={text.trim().length >= 2 ? "No member found" : null}
    >
      <Input
        prefix={<SearchOutlined className="faint" />}
        placeholder="Search members by name, phone or profile ID"
        aria-label="Search members"
        allowClear
        onPressEnter={showAll}
      />
    </AutoComplete>
  );
}
