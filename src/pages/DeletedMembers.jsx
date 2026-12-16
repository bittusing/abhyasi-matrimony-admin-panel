import { useState } from "react";
import Page from "../components/Page";
import PagedTable from "../components/PagedTable";
import { formatDate, phoneOf, profileCode } from "../format";
import useLoad from "../useLoad";

/** The choices on the "Delete profile" page of the website and the app */
const reasons = {
  1: "Found a match here",
  2: "Found a match elsewhere",
  3: "Unhappy with the service",
  4: "Will marry later",
  5: "Wants to change the profile",
  6: "Privacy",
  7: "Other",
};

const columns = [
  { title: "Name", dataIndex: "name", render: (name, { heartsId }) => <>{name || "No name"}<div style={{ color: "#5b6372", fontSize: 13 }}>{profileCode(heartsId)}</div></> },
  { title: "Contact", render: (_, member) => <>{phoneOf(member)}<div style={{ color: "#5b6372", fontSize: 13 }}>{member.email}</div></> },
  { title: "Deleted on", dataIndex: "deletedAt", render: formatDate },
  { title: "By", dataIndex: "deletedBy", render: (by) => (by === "admin" ? "Admin" : "Member") },
  { title: "Reason", render: (_, { reasonForDeletion, deletionComment }) => [reasons[reasonForDeletion], deletionComment].filter(Boolean).join(": ") || "–" },
];

export default function DeletedMembers() {
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useLoad("deletedMembers", { page, limit: 20 });
  return (
    <Page title="Deleted members" error={error} onRetry={reload}>
      <PagedTable columns={columns} dataSource={data?.members} data={data} loading={loading} page={page} onPage={setPage} locale={{ emptyText: "No member has been deleted." }} />
    </Page>
  );
}
