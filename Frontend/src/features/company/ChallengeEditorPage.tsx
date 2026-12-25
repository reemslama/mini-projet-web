import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Stack } from "@astryxdesign/core/Stack";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { TextInput } from "@astryxdesign/core/TextInput";
import { challengesApi, type ChallengeCreate } from "../../api-clients/ms1-challenges";
import { PageHeader, Loading, ErrorState } from "../../app/ui";

export function ChallengeEditorPage({ mode }: { mode: "new" | "edit" }) {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(mode === "edit");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState("");
  const [deadline, setDeadline] = useState("");
  const [prizeAmount, setPrizeAmount] = useState("");
  const [currency, setCurrency] = useState("EUR");

  useEffect(() => {
    if (mode !== "edit" || !id) return;
    (async () => {
      setLoading(true);
      try {
        const c = await challengesApi.get(id);
        setTitle(c.title ?? "");
        setDescription(c.description ?? "");
        setTags((c.tags ?? []).join(", "));
        setDeadline((c.deadline ?? "").slice(0, 10));
        setPrizeAmount(c.prizeAmount != null ? String(c.prizeAmount) : "");
        setCurrency(c.currency ?? "EUR");
      } catch (e: any) {
        setError(e?.message ?? "Failed to load challenge.");
      } finally {
        setLoading(false);
      }
    })();
  }, [mode, id]);

  const save = async (publishAfter = false) => {
    setSaving(true);
    setError(null);
    try {
      const body: ChallengeCreate = {
        title,
        description,
        tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
        deadline: deadline ? new Date(deadline).toISOString() : undefined,
        prizeAmount: prizeAmount ? Number(prizeAmount) : undefined,
        currency,
      } as any;
      const saved = mode === "edit" && id ? await challengesApi.update(id, body) : await challengesApi.create(body);
      const savedId = (saved as any).id ?? id;
      if (publishAfter && savedId) await challengesApi.publish(savedId);
      navigate("/company");
    } catch (e: any) {
      setError(e?.message ?? "Could not save challenge.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading label="Loading challenge…" />;

  return (
    <Stack gap={6}>
      <PageHeader title={mode === "new" ? "Create challenge" : "Edit challenge"} subtitle="Define the problem, criteria, and rewards." />
      {error ? <ErrorState message={error} /> : null}
      <Card padding={5}>
        <Stack gap={4}>
          <TextInput label="Title" value={title} onChange={setTitle} isRequired />
          <TextInput label="Description" value={description} onChange={setDescription} isRequired />
          <TextInput label="Tags (comma separated)" value={tags} onChange={setTags} placeholder="ai, backend, security" />
          <TextInput label="Deadline" value={deadline} onChange={setDeadline} placeholder="YYYY-MM-DD" />
          <TextInput label="Prize amount" value={prizeAmount} onChange={setPrizeAmount} placeholder="1000" />
          <TextInput label="Currency" value={currency} onChange={setCurrency} placeholder="EUR" />
          <Stack gap={2} align="center" wrap="wrap">
            <Button label="Save draft" variant="secondary" isLoading={saving} onClick={() => void save(false)} />
            <Button label="Save & publish" variant="primary" isLoading={saving} onClick={() => void save(true)} />
            <Button label="Cancel" variant="ghost" onClick={() => navigate("/company")} />
          </Stack>
        </Stack>
      </Card>
    </Stack>
  );
}
