import { App, Button, Card, Empty, Image, Pagination, Segmented, Skeleton, Tooltip } from "antd";
import { DeleteOutlined } from "@ant-design/icons";
import { Link } from "react-router-dom";
import { admin, photoUrl } from "../api";
import { StatusTag } from "../components/bits";
import Page from "../components/Page";
import useAction from "../components/useAction";
import useListParams from "../components/useListParams";
import { plural, profileCode, timeAgo } from "../format";
import useLoad from "../useLoad";

/** The newest member photos, to remove the ones that break the rules. */
export default function Photos() {
  const { modal } = App.useApp();
  const { values, page, limit, change, setPage } = useListParams({ limit: 24, status: "all" });
  const { data, error, loading, reload } = useLoad("photos", { status: values.status, page, limit });
  const { run } = useAction();

  const askDelete = (photo) =>
    modal.confirm({
      title: "Delete this photo?",
      content: `It is removed from ${photo.name || "the member"}'s profile. The member can upload another one.`,
      okText: "Delete photo",
      okButtonProps: { danger: true },
      onOk: async () => {
        if (await run(() => admin.delete(`members/${photo.memberId}/photos/${photo.photoId}`))) reload();
      },
    });

  return (
    <Page
      title="Photos"
      subtitle="Newest uploads first. Open a photo to see it large; delete the ones that are not allowed."
      error={error}
      onRetry={reload}
      extra={data && <span className="muted">{plural(data.total, "photo")}</span>}
    >
      <div className="filter-bar">
        <Segmented
          value={values.status}
          onChange={(status) => change({ status })}
          options={[
            { value: "all", label: "All members" },
            { value: "pending", label: "Waiting for verification" },
            { value: "verified", label: "Verified members" },
          ]}
        />
      </div>
      {!data && loading ? (
        <Skeleton active paragraph={{ rows: 8 }} />
      ) : !data?.items?.length ? (
        <Card className="panel">
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No photos here." />
        </Card>
      ) : (
        <>
          <Image.PreviewGroup>
            <div className="photo-grid">
              {data.items.map((photo) => (
                <div key={`${photo.memberId}-${photo.photoId}`} className="photo-tile">
                  <Image src={photoUrl(photo.memberId, photo.photoId, 480)} preview={{ src: photoUrl(photo.memberId, photo.photoId, 1080) }} alt={`Photo of ${photo.name || "a member"}`} />
                  {photo.primary && <span className="photo-badge">Main</span>}
                  <div className="photo-actions">
                    <Tooltip title="Delete photo">
                      <Button size="small" danger icon={<DeleteOutlined />} aria-label="Delete photo" onClick={() => askDelete(photo)} />
                    </Tooltip>
                  </div>
                  <div className="photo-meta">
                    <Link to={`/members/${photo.memberId}`}>{photo.name || "No name"}</Link>
                    <div className="muted small">
                      {profileCode(photo.heartsId)}
                      {photo.uploadedAt && ` · ${timeAgo(photo.uploadedAt)}`}
                    </div>
                    <div style={{ marginTop: 6 }}>
                      <StatusTag member={photo} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Image.PreviewGroup>
          <Pagination
            className="list-pagination"
            style={{ marginTop: 20 }}
            current={page}
            pageSize={limit}
            total={data.total}
            showSizeChanger
            pageSizeOptions={[24, 48, 96]}
            onChange={setPage}
            hideOnSinglePage
          />
        </>
      )}
    </Page>
  );
}
