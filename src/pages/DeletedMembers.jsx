import { Pill } from "../components/bits";
import DataTable from "../components/DataTable";
import Page from "../components/Page";
import useListParams from "../components/useListParams";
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
const reasonOf = ({ reasonForDeletion, deletionComment }) => [reasons[reasonForDeletion], deletionComment].filter(Boolean).join(": ") || "–";
const By = ({ deletedBy }) => <Pill tone={deletedBy === "admin" ? "brand" : "neutral"}>{deletedBy === "admin" ? "Admin" : "Member"}</Pill>;

const columns = [
  {
    title: "Member",
    dataIndex: "name",
    render: (name, { heartsId }) => (
      <>
        <b>{name || "No name"}</b>
        <div className="muted small">{profileCode(heartsId)}</div>
      </>
    ),
  },
  {
    title: "Contact",
    render: (_, member) => (
      <>
        <span className="nowrap">{phoneOf(member)}</span>
        <div className="muted small">{member.email}</div>
      </>
    ),
  },
  { title: "Joined", dataIndex: "createdAt", render: (date) => <span className="nowrap">{formatDate(date)}</span> },
  { title: "Deleted on", dataIndex: "deletedAt", render: (date) => <span className="nowrap">{formatDate(date)}</span> },
  { title: "By", render: (_, row) => <By {...row} /> },
  { title: "Reason", render: (_, row) => <div style={{ maxWidth: 420 }}>{reasonOf(row)}</div> },
];

export default function DeletedMembers() {
  const { page, limit, setPage } = useListParams({ limit: 20 });
  const { data, error, loading, reload } = useLoad("deletedMembers", { page, limit });
  return (
    <Page title="Deleted members" subtitle="Profiles removed by the member or by an admin, newest first." error={error} onRetry={reload}>
      <DataTable
        columns={columns}
        rows={data?.members}
        total={data?.total}
        loading={loading}
        page={page}
        limit={limit}
        onPage={setPage}
        empty="No member has been deleted."
        renderCard={(row) => (
          <>
            <div className="list-card-top">
              <div>
                <b>{row.name || "No name"}</b>
                <div className="muted small">{profileCode(row.heartsId)}</div>
              </div>
              <By {...row} />
            </div>
            <div className="list-card-lines">
              <span>{reasonOf(row)}</span>
              <span>
                {phoneOf(row)} · deleted {formatDate(row.deletedAt)}
              </span>
            </div>
          </>
        )}
      />
    </Page>
  );
}
