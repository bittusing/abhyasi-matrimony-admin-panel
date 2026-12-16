import { Link } from "react-router-dom";
import { phoneOf, profileCode } from "../format";

/** Who a payment or a review belongs to */
export default function MemberLink({ member }) {
  if (!member) return <span style={{ color: "#5b6372" }}>Deleted member</span>;
  return (
    <>
      <Link to={`/members/${member._id}`}>{member.name || "No name"}</Link>
      <div style={{ color: "#5b6372", fontSize: 13 }}>
        {profileCode(member.heartsId)} · {phoneOf(member)}
      </div>
    </>
  );
}
