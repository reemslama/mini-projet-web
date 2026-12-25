import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
import { VStack, HStack } from "@astryxdesign/core/Stack";

import { Grid } from "@astryxdesign/core/Grid";
import { TextInput } from "@astryxdesign/core/TextInput";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Link } from "@astryxdesign/core/Link";
import { Badge } from "@astryxdesign/core/Badge";
import type { TableColumn } from "@astryxdesign/core/Table";
import {
  challengesApi,
  type Challenge,
  type ChallengeStatus,
} from "../../api-clients/ms1-challenges";
import { useAsyncData } from "../../app/view-state";
import {
  DataTable,
  PageHeader,
  StateView,
  StatusBadge,
  formatDate,
} from "../../app/ui";

const PAGE_SIZE = 10;

const STATUS_VALUES: ChallengeStatus[] = [
  "DRAFT",
  "PUBLISHED",
  "IN_PROGRESS",
  "JUDGING",
  "CLOSED",
  "CANCELLED",
];

const STATUS_LABELS: Record<ChallengeStatus, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  IN_PROGRESS: "In progress",
  JUDGING: "Judging",
  CLOSED: "Closed",
  CANCELLED: "Cancelled",
};

const STATUS_OPTIONS = STATUS_VALUES.map((status) => ({
  value: status,
  label: STATUS_LABELS[status],
}));

const COLUMNS: TableColumn<Challenge>[] = [
  {
    key: "title",
    header: "Challenge",
    renderCell: (challenge) =>
      challenge.id ? (
        <Link href={`/challenges/${challenge.id}`}>{challenge.title}</Link>
      ) : (
        challenge.title
      ),
  },
  {
    key: "status",
    header: "Status",
    renderCell: (challenge) => <StatusBadge status={challenge.status} />,
  },
  {
    key: "deadline",
    header: "Deadline",
    renderCell: (challenge) => <Text hasTabularNumbers>{formatDate(challenge.deadline)}</Text>,
  },
  {
    key: "tags",
    header: "Tags",
    renderCell: (challenge) =>
      challenge.tags && challenge.tags.length > 0 ? (
        <HStack gap={1} wrap="wrap">
          {challenge.tags.map((tag) => (
            <Badge key={tag} variant="neutral" label={tag} />
          ))}
        </HStack>
      ) : (
        <Text type="supporting" color="secondary">
          No tags
        </Text>
      ),
  },
];

export function ChallengesPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const search = searchParams.get("search") ?? "";
  const status = searchParams.get("status") ?? "";
  const tag = searchParams.get("tag") ?? "";
  const minPrizeRaw = searchParams.get("minPrize") ?? "";
  const minPrize =
    minPrizeRaw.trim() !== "" && !Number.isNaN(Number(minPrizeRaw))
      ? Number(minPrizeRaw)
      : null;
  const pageParam = Number(searchParams.get("page") ?? "0");
  const page = Number.isInteger(pageParam) && pageParam > 0 ? pageParam : 0;
  const statusFilter = STATUS_VALUES.includes(status as ChallengeStatus)
    ? (status as ChallengeStatus)
    : undefined;

  const state = useAsyncData(
    () =>
      challengesApi.list({
        tag: tag.trim() || undefined,
        status: statusFilter,
        minPrize: minPrize ?? undefined,
        page,
        size: PAGE_SIZE,
      }),
    [tag, statusFilter, minPrize, page],
  );

  const activeFilterCount =
    (search.trim() ? 1 : 0) +
    (status ? 1 : 0) +
    (tag.trim() ? 1 : 0) +
    (minPrize !== null ? 1 : 0);

  const updateParams = (
    updates: Record<string, string | null>,
    resetPage = true,
  ) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [key, value] of Object.entries(updates)) {
          if (value === null || value === "") {
            next.delete(key);
          } else {
            next.set(key, value);
          }
        }
        if (resetPage) {
          next.delete("page");
        }
        return next;
      },
      { replace: true },
    );
  };

  const clearFilters = () => {
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const searchQuery = useMemo(() => search.trim().toLowerCase(), [search]);

  return (
    <Layout
      height="fill"
      contentWidth={1200}
      header={
        <PageHeader
          title="Challenges"
          description="Browse hackathons and bounties from the Arène catalogue."
          actions={
            <Button
              label="Create a challenge"
              variant="secondary"
              href="/company/challenges/new"
            />
          }
        />
      }
      content={
        <LayoutContent role="main" padding={6}>
          <VStack gap={6}>
            <VStack gap={3}>
              <Grid columns={{ minWidth: 180, max: 4 }} gap={4}>
                <TextInput
                  label="Filter this page"
                  description="Matches title, description, or tags on the current page only."
                  placeholder="Title, description, or tag"
                  value={search}
                  onChange={(value) => updateParams({ search: value })}
                  startIcon="search"
                />
                <Selector
                  label="Status"
                  placeholder="All statuses"
                  value={status || null}
                  onChange={(value) => updateParams({ status: value ?? "" })}
                  options={STATUS_OPTIONS}
                  hasClear
                />
                <TextInput
                  label="Tag"
                  description="Server filter."
                  placeholder="e.g. react"
                  value={tag}
                  onChange={(value) => updateParams({ tag: value })}
                />
                <NumberInput
                  label="Minimum prize"
                  description="Server filter."
                  placeholder="0"
                  value={minPrize}
                  onChange={(value) =>
                    updateParams({
                      minPrize: typeof value === "number" ? String(value) : "",
                    })
                  }
                  min={0}
                />
              </Grid>
              <HStack gap={3} vAlign="start" hAlign="between" wrap="wrap">
                <VStack gap={1}>
                  <Text type="supporting" color="secondary">
                    Status, tag, and minimum prize update results from the server. Title filter narrows only the current page.
                  </Text>
                  {activeFilterCount > 0 ? (
                    <HStack gap={1} vAlign="center" wrap="wrap">
                      <Text type="supporting" color="secondary" weight="semibold">
                        {`${activeFilterCount} active filter${activeFilterCount === 1 ? "" : "s"}:`}
                      </Text>
                      {search.trim() ? <Badge label={`Page title: ${search.trim()}`} variant="neutral" /> : null}
                      {statusFilter ? <Badge label={`Status: ${STATUS_LABELS[statusFilter]}`} variant="neutral" /> : null}
                      {tag.trim() ? <Badge label={`Tag: ${tag.trim()}`} variant="neutral" /> : null}
                      {minPrize !== null ? <Badge label={`Min prize: ${minPrize}`} variant="neutral" /> : null}
                    </HStack>
                  ) : (
                    <Text type="supporting" color="secondary">
                      No active filters.
                    </Text>
                  )}
                </VStack>
                {activeFilterCount > 0 ? (
                  <Button
                    label="Clear filters"
                    variant="secondary"
                    size="sm"
                    onClick={clearFilters}
                  />
                ) : null}
              </HStack>
            </VStack>

            <StateView
              state={state}
              onRetry={state.reload}
              emptyTitle="No challenges match these filters"
              emptyDescription="Try a different status, tag or minimum prize, or clear the filters."
              emptyActions={
                activeFilterCount > 0 ? (
                  <Button
                    label="Clear filters"
                    variant="secondary"
                    onClick={clearFilters}
                  />
                ) : undefined
              }
              skeletonRows={6}
              render={(data) => {
                const content = Array.isArray(data.content) ? data.content : [];
                const visible = searchQuery
                  ? content.filter((challenge) => {
                      const haystack = [
                        challenge.title,
                        challenge.description,
                        ...(challenge.tags ?? []),
                      ]
                        .join(" ")
                        .toLowerCase();
                      return haystack.includes(searchQuery);
                    })
                  : content;
                const totalPages = Math.max(1, data.totalPages ?? 1);
                const totalElements = data.totalElements ?? content.length;
                const pageLabel = `Page ${Math.min(page + 1, totalPages)} of ${totalPages}`;

                return (
                  <VStack gap={4}>
                    <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
                      <VStack gap={0}>
                        <Text type="body" weight="semibold" hasTabularNumbers>
                          {`${totalElements} challenge${totalElements === 1 ? "" : "s"}`}
                        </Text>
                        <Text type="supporting" color="secondary">
                          {searchQuery
                            ? `Showing ${visible.length} of ${content.length} on this page after the page-title filter.`
                            : `${pageLabel}. Server filters determine which challenges appear.`}
                        </Text>
                      </VStack>
                      {searchQuery ? (
                        <Badge label="Page filter active" variant="neutral" />
                      ) : null}
                    </HStack>

                    {searchQuery && visible.length === 0 ? (
                      <StateView
                        state={{ status: "empty", data: null, error: null }}
                        emptyTitle="No challenges match this page filter"
                        emptyDescription="The current page has results, but none match your page-title filter. Clear the page filter or change server filters."
                        emptyActions={
                          <Button
                            label="Clear page filter"
                            variant="secondary"
                            onClick={() => updateParams({ search: "" })}
                          />
                        }
                        render={() => null}
                      />
                    ) : (
                      <DataTable
                        data={visible}
                        columns={COLUMNS}
                        idKey={(challenge) => challenge.id ?? challenge.title}
                        emptyTitle="No challenges on this page"
                      />
                    )}

                    <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
                      <Text type="supporting" color="secondary" hasTabularNumbers>
                        {`${pageLabel} · ${totalElements} total`}
                      </Text>
                      <HStack gap={2}>
                        <Button
                          label="Previous"
                          variant="secondary"
                          size="sm"
                          isDisabled={page <= 0}
                          onClick={() =>
                            updateParams(
                              { page: page > 1 ? String(page - 1) : null },
                              false,
                            )
                          }
                        />
                        <Button
                          label="Next"
                          variant="secondary"
                          size="sm"
                          isDisabled={page + 1 >= data.totalPages}
                          onClick={() =>
                            updateParams({ page: String(page + 1) }, false)
                          }
                        />
                      </HStack>
                    </HStack>
                  </VStack>
                );
              }}
            />
          </VStack>
        </LayoutContent>
      }
    />
  );
}
