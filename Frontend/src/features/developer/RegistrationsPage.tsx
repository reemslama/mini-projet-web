import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Stack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { Table } from "@astryxdesign/core/Table";
import { useAuth } from "../../core/auth/auth";
import { participantsApi } from "../../api-clients/ms2-participants";
import { PageHeader, Loading, ErrorState, Empty, formatDate } from "../../app/ui";

export function RegistrationsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    if (!user?.id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await participantsApi.listApplications({ deposantId: user.id });
      setRows(Array.isArray(data) ? data : []);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load registrations.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, [user?.id]);

  const withdraw = async (id: string) => {
    try {
      await participantsApi.updateApplication(id, { statut: "WITHDRAWN" } as any);
      await load();
    } catch (e: any) {
      setError(e?.message ?? "Could not withdraw.");
    }
  };

  return (
    <Stack gap={6}>
      <PageHeader title="My registrations" subtitle="Challenges you have applied to." action={{ label: "Browse challenges", onClick: () => navigate("/challenges"), variant: "secondary" }} />
      {loading ? <Loading /> : null}
      {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}
      {!loading && !error && rows.length === 0 ? <Empty title="No registrations" message="You haven't registered for any challenge yet." actionLabel="Find a challenge" onAction={() => navigate("/challenges")} /> : null}
      {!loading && !error && rows.length > 0 ? (
        <Table aria-label="Registrations">
          <Table.Header>
            <Table.Row>
              <Table.Head>Challenge</Table.Head>
              <Table.Head>Status</Table.Head>
              <Table.Head>Date</Table.Head>
              <Table.Head>Action</Table.Head>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {rows.map((r: any, i) => (
              <Table.Row key={r.id ?? i}>
                <Table.Cell><Text type="body">{r.challengeId ?? "—"}</Text></Table.Cell>
                <Table.Cell><Badge label={r.statut ?? r.status ?? "PENDING"} variant="info" /></Table.Cell>
                <Table.Cell><Text type="supporting" color="secondary">{formatDate(r.createdAt ?? r.dateCandidature)}</Text></Table.Cell>
                <Table.Cell>
                  <Stack gap={1} align="center" wrap="wrap">
                    <Button label="Open challenge" variant="ghost" size="sm" onClick={() => navigate(`/challenges/${r.challengeId}`)} />
                    {r.id && (r.statut ?? r.status) !== "WITHDRAWN" ? <Button label="Withdraw" variant="ghost" size="sm" onClick={() => void withdraw(r.id)} /> : null}
                  </Stack>
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table>
      ) : null}
    </Stack>
  );
}
