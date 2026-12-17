import { useEffect } from "react";
import { Alert, App, Button, Card, Descriptions, Drawer, Empty, Grid, Image, Input, Pagination, Result, Skeleton } from "antd";
import { CheckOutlined, DeleteOutlined, FileTextOutlined, UserOutlined } from "@ant-design/icons";
import { Link, useSearchParams } from "react-router-dom";
import { admin, BACKEND, photoUrl } from "../api";
import { MemberCell, Pill } from "../components/bits";
import Page from "../components/Page";
import useAction from "../components/useAction";
import { refreshCounts } from "../components/useCounts";
import { ageOf, formatTime, genderOf, phoneOf, plural, profileCode, timeAgo } from "../format";
import useLoad from "../useLoad";

const shown = (rows) => rows.filter(([, value]) => value !== undefined && value !== null && value !== "" && value !== "Not filled");

function Review({ id, onDone }) {
  const { modal } = App.useApp();
  const { data, error, reload } = useLoad(`members/${id}`);
  const { run, busy } = useAction();

  if (!data) {
    return <Card className="panel">{error ? <Alert type="error" showIcon message={error} action={<Button onClick={reload}>Try again</Button>} /> : <Skeleton active avatar paragraph={{ rows: 10 }} />}</Card>;
  }
  const { member, sections, srcm } = data;
  const basic = sections.basic || {};
  const critical = sections.critical || {};
  const isFile = srcm?.srcmIdFilename && /\.pdf$/i.test(srcm.srcmIdFilename);

  const verify = async () => {
    if (await run(() => admin.post(`members/${id}/verify`))) onDone(id);
  };
  const remove = () => {
    let reason = "";
    modal.confirm({
      title: `Delete ${member.name || "this member"}?`,
      content: (
        <>
          <p>The profile, photos, interests and chats are removed. This cannot be undone.</p>
          <Input placeholder="Reason (kept in the list of deleted members)" onChange={(event) => (reason = event.target.value)} />
        </>
      ),
      okText: "Delete member",
      okButtonProps: { danger: true },
      onOk: async () => {
        if (await run(() => admin.delete(`members/${id}`, { reason }))) onDone(id);
      },
    });
  };

  return (
    <div className="stack">
      <Card className="panel">
        <div className="hero-main">
          <MemberCell member={{ ...member, _id: id, photoId: member.profilePic?.find((photo) => photo.primary)?.id || member.profilePic?.[0]?.id }} size={72} link={false} sub={profileCode(member.heartsId)} />
          <div className="hero-actions" style={{ marginLeft: "auto" }}>
            <Button type="primary" icon={<CheckOutlined />} loading={busy} onClick={verify}>
              Verify member
            </Button>
            <Link to={`/members/${id}`}>
              <Button className="label-wide" icon={<UserOutlined />}>Full profile</Button>
            </Link>
            <Button danger icon={<DeleteOutlined />} onClick={remove} aria-label="Delete member" />
          </div>
        </div>
        <Descriptions
          style={{ marginTop: 16 }}
          size="small"
          column={{ xs: 1, sm: 2, md: 2, lg: 2, xl: 2, xxl: 3 }}
          items={shown([
            ["Gender", genderOf(member.gender)],
            ["Age", ageOf(critical.dob) ? `${ageOf(critical.dob)} years (${critical.dob})` : critical.dob],
            ["Marital status", critical.maritalStatus],
            ["Height", basic.height],
            ["Religion", basic.religion],
            ["Caste", basic.cast],
            ["Mother tongue", basic.motherTongue],
            ["Lives in", [basic.city, basic.state, basic.country].filter(Boolean).join(", ")],
            ["Education", sections.education?.qualification],
            ["Occupation", sections.career?.occupation],
            ["Income", sections.career?.income],
            ["Phone", phoneOf(member)],
            ["Email", member.email],
            ["Registered", formatTime(member.createdAt)],
          ]).map(([label, value]) => ({ key: label, label, children: value }))}
        />
      </Card>

      <div className="grid grid-2">
        <Card className="panel" title={`Photos (${member.profilePic?.length || 0})`}>
          {member.profilePic?.length ? (
            <Image.PreviewGroup>
              <div className="photo-grid small-tiles">
                {member.profilePic.map((photo) => (
                  <div key={photo.id} className="photo-tile">
                    <Image src={photoUrl(id, photo.id, 480)} preview={{ src: photoUrl(id, photo.id, 1080) }} alt={photo.primary ? "Main photo" : "Photo"} />
                    {photo.primary && <span className="photo-badge">Main</span>}
                  </div>
                ))}
              </div>
            </Image.PreviewGroup>
          ) : (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No photo uploaded" />
          )}
        </Card>
        <Card className="panel" title="Heartfulness (SRCM) ID">
          {srcm ? (
            <>
              <div className="id-proof">
                {srcm.fileUrl && !isFile ? (
                  <Image src={`${BACKEND}${srcm.fileUrl}`} alt="Uploaded ID card" style={{ maxHeight: 280, objectFit: "contain" }} />
                ) : srcm.fileUrl ? (
                  <a href={`${BACKEND}${srcm.fileUrl}`} target="_blank" rel="noreferrer">
                    <FileTextOutlined /> Open the ID file
                  </a>
                ) : (
                  <span className="faint">No ID file uploaded</span>
                )}
              </div>
              <Descriptions
                style={{ marginTop: 12 }}
                size="small"
                column={1}
                items={shown([
                  ["ID number", srcm.srcmIdNumber],
                  ["Satsang centre", srcm.satsangCentreName || srcm.satsangCenter],
                  ["Preceptor", srcm.preceptorsName],
                  ["Preceptor's phone", srcm.preceptorsContactNumber],
                  ["Preceptor's email", srcm.preceptorsEmail],
                ]).map(([label, value]) => ({ key: label, label, children: value }))}
              />
            </>
          ) : (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Not submitted" />
          )}
        </Card>
      </div>

      {member.description && (
        <Card className="panel" title="Introduction">
          <div style={{ whiteSpace: "pre-line" }}>{member.description}</div>
        </Card>
      )}
    </div>
  );
}

/** Profiles that finished registration, oldest first, with everything needed to verify them. */
export default function Verification() {
  const [params, setParams] = useSearchParams();
  const page = Number(params.get("page")) || 1;
  const selected = params.get("id");
  const wide = Grid.useBreakpoint().xl !== false;
  const { data, error, loading, reload } = useLoad("members", { status: "pending", sort: "oldest", page, limit: 20 });
  const list = data?.members || [];

  const go = (id, nextPage = page) => setParams(Object.fromEntries(Object.entries({ id, page: nextPage > 1 ? String(nextPage) : undefined }).filter(([, value]) => value)), { replace: true });

  // On wide screens the first profile opens by itself
  useEffect(() => {
    if (wide && !selected && list.length) go(list[0]._id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wide, selected, data]);

  const done = (id) => {
    const index = list.findIndex(({ _id }) => _id === id);
    const next = list[index + 1] || list[index - 1];
    go(wide ? next?._id : undefined);
    reload();
    refreshCounts();
  };

  const review = selected && <Review key={selected} id={selected} onDone={done} />;

  return (
    <Page
      title="Verification"
      subtitle="Profiles that finished registration and wait for your check, oldest first. Verified profiles become visible to other members."
      error={error}
      onRetry={reload}
      extra={data && <Pill tone={data.total ? "warning" : "good"}>{data.total ? `${plural(data.total, "profile")} waiting` : "All caught up"}</Pill>}
    >
      {data && !data.total ? (
        <Card className="panel">
          <Result status="success" title="All caught up" subTitle="No profile is waiting for verification right now." />
        </Card>
      ) : (
        <div className="review-layout">
          <Card className="panel review-list" loading={!data && loading}>
            {list.map((member) => (
              <button key={member._id} type="button" className={`review-item${member._id === selected ? " selected" : ""}`} onClick={() => go(member._id)}>
                <MemberCell member={member} link={false} sub={`${profileCode(member.heartsId)} · waiting ${timeAgo(member.createdAt).replace(" ago", "")}`} />
              </button>
            ))}
            {data?.total > 20 && <Pagination className="list-pagination" simple current={page} pageSize={20} total={data.total} onChange={(next) => go(undefined, next)} />}
          </Card>
          {wide && <div className="review-panel">{review || <Card className="panel"><Empty description="Choose a profile on the left" /></Card>}</div>}
        </div>
      )}
      {!wide && (
        <Drawer title="Review profile" placement="right" width="100%" open={Boolean(selected)} onClose={() => go(undefined)} destroyOnClose>
          {review}
        </Drawer>
      )}
    </Page>
  );
}
