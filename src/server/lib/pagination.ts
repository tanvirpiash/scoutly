import * as v from "valibot";

export const paginationInput = {
  search: v.optional(v.string(), ""),
  page: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1)), 1),
  per_page: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(500)), 10),
  sort_by: v.optional(v.string(), "id"),
  sort_order: v.optional(v.picklist(["asc", "desc"]), "asc"),
};

interface PaginationLink {
  url: string | null;
  label: string;
  page: number | null;
  active: boolean;
}

/** Builds the Laravel-style paginator envelope the frontend types expect. */
export function paginate<T>(opts: { data: T[]; total: number; page: number; perPage: number; path: string }) {
  const { data, total, page, perPage, path } = opts;
  const lastPage = Math.max(1, Math.ceil(total / perPage));
  const url = (p: number) => `${path}?page=${p}`;
  const from = total === 0 ? 0 : (page - 1) * perPage + 1;
  const links: PaginationLink[] = [
    { url: page > 1 ? url(page - 1) : null, label: "&laquo; Previous", page: page > 1 ? page - 1 : null, active: false },
    ...Array.from({ length: lastPage }, (_, i) => ({ url: url(i + 1), label: String(i + 1), page: i + 1, active: i + 1 === page })),
    {
      url: page < lastPage ? url(page + 1) : null,
      label: "Next &raquo;",
      page: page < lastPage ? page + 1 : null,
      active: false,
    },
  ];
  return {
    status: true,
    message: "Data retrieved successfully",
    current_page: page,
    data,
    first_page_url: url(1),
    from,
    last_page: lastPage,
    last_page_url: url(lastPage),
    links,
    next_page_url: page < lastPage ? url(page + 1) : null,
    path,
    per_page: perPage,
    prev_page_url: page > 1 ? url(page - 1) : null,
    to: total === 0 ? 0 : from + data.length - 1,
    total,
  };
}

export const offsetOf = (page: number, perPage: number) => (page - 1) * perPage;
