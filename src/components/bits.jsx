import { Avatar, Skeleton } from "antd";
import { Link } from "react-router-dom";
import { photoUrl } from "../api";
import { initialOf, phoneOf, profileCode, statusOf } from "../format";

const stop = (event) => event.stopPropagation();

/** A number with a label and an icon, linking to the list behind it. */
export function StatCard({ icon, label, value, hint, to, tone = "brand", attention, loading }) {
  const body = (
    <>
      <div className={`stat-icon tone-${tone}`}>{icon}</div>
      <div className="stat-body">
        <div className="stat-label">{label}</div>
        <div className="stat-value">
          {loading ? <Skeleton.Input active size="small" /> : typeof value === "number" ? value.toLocaleString("en-IN") : value}
        </div>
        {hint && <div className="stat-hint">{hint}</div>}
      </div>
    </>
  );
  const className = `stat-card${attention ? " attention" : ""}`;
  return to ? (
    <Link to={to} className={className}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

/** A coloured pill with a dot; the word always says what the colour means. */
export function Pill({ tone = "neutral", children }) {
  return (
    <span className={`status-pill ${tone}`}>
      <i aria-hidden="true" />
      {children}
    </span>
  );
}

/** Verified, waiting for the admin, or stopped in the forms */
export function StatusTag({ member, withStep }) {
  const { tone, text, step } = statusOf(member);
  return (
    <>
      <Pill tone={tone}>{text}</Pill>
      {withStep && step && <div className="faint small">at {step}</div>}
    </>
  );
}

/** Photo, name and profile ID of a member */
export function MemberCell({ member, size = 40, sub, link = true }) {
  const { _id, name, heartsId, photoId } = member;
  return (
    <div className="member-cell">
      <Avatar size={size} shape="square" src={photoId ? photoUrl(_id, photoId, 160) : undefined}>
        {initialOf(name)}
      </Avatar>
      <div className="member-cell-text">
        {link ? (
          <Link to={`/members/${_id}`} onClick={stop}>
            {name || "No name"}
          </Link>
        ) : (
          <b>{name || "No name"}</b>
        )}
        <div className="muted small">{sub ?? profileCode(heartsId)}</div>
      </div>
    </div>
  );
}

/** Who a payment, review or story belongs to; the member may have been deleted. */
export function MemberLink({ member, withPhone = true }) {
  if (!member) return <span className="faint">Deleted member</span>;
  return (
    <div className="member-cell-text">
      <Link to={`/members/${member._id}`} onClick={stop}>
        {member.name || "No name"}
      </Link>
      <div className="muted small">
        {profileCode(member.heartsId)}
        {withPhone && member.phoneNumber && ` · ${phoneOf(member)}`}
      </div>
    </div>
  );
}
