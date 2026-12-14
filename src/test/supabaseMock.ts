import { vi, type Mock } from "vitest";

export type SupabaseMockResponse = {
  count?: number | null;
  data?: unknown;
  error: unknown | null;
};

type QueryMethodName =
  | "eq"
  | "gt"
  | "gte"
  | "in"
  | "insert"
  | "is"
  | "limit"
  | "lt"
  | "maybeSingle"
  | "or"
  | "order"
  | "range"
  | "select"
  | "single"
  | "update"
  | "upsert";

export type SupabaseQueryMethodCall = {
  args: unknown[];
  method: QueryMethodName;
};

export type SupabaseQueryRecord = {
  calls: SupabaseQueryMethodCall[];
  response: SupabaseMockResponse;
  table: string;
};

type SupabaseQueryMock = PromiseLike<SupabaseMockResponse> &
  Record<QueryMethodName, Mock>;

function toResponse(
  response: Partial<SupabaseMockResponse> = {},
): SupabaseMockResponse {
  return {
    count: null,
    data: null,
    error: null,
    ...response,
  };
}

function createQueryMock(
  record: SupabaseQueryRecord,
  beforeQueryResponse?: (table: string) => Promise<void>,
): SupabaseQueryMock {
  const query = {} as SupabaseQueryMock;

  const addCall = (method: QueryMethodName, args: unknown[]) => {
    record.calls.push({ args, method });
    return query;
  };

  query.select = vi.fn((...args: unknown[]) => addCall("select", args));
  query.insert = vi.fn((...args: unknown[]) => addCall("insert", args));
  query.update = vi.fn((...args: unknown[]) => addCall("update", args));
  query.upsert = vi.fn((...args: unknown[]) => addCall("upsert", args));
  query.eq = vi.fn((...args: unknown[]) => addCall("eq", args));
  query.gt = vi.fn((...args: unknown[]) => addCall("gt", args));
  query.gte = vi.fn((...args: unknown[]) => addCall("gte", args));
  query.lt = vi.fn((...args: unknown[]) => addCall("lt", args));
  query.is = vi.fn((...args: unknown[]) => addCall("is", args));
  query.order = vi.fn((...args: unknown[]) => addCall("order", args));
  query.range = vi.fn((...args: unknown[]) => addCall("range", args));
  query.limit = vi.fn((...args: unknown[]) => addCall("limit", args));
  query.or = vi.fn((...args: unknown[]) => addCall("or", args));
  query.in = vi.fn((...args: unknown[]) => addCall("in", args));
  query.maybeSingle = vi.fn(async (...args: unknown[]) => {
    addCall("maybeSingle", args);
    return record.response;
  });
  query.single = vi.fn(async (...args: unknown[]) => {
    addCall("single", args);
    return record.response;
  });
  query.then = <TResult1 = SupabaseMockResponse, TResult2 = never>(
    onfulfilled?:
      | ((value: SupabaseMockResponse) => TResult1 | PromiseLike<TResult1>)
      | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ) =>
    Promise.resolve(beforeQueryResponse?.(record.table))
      .then(() => record.response)
      .then(onfulfilled, onrejected);

  return query;
}

export function createSupabaseMock(
  options: {
    beforeQueryResponse?: (table: string) => Promise<void>;
    queryResponses?: Partial<SupabaseMockResponse>[];
    rpcResponse?: Partial<SupabaseMockResponse>;
  } = {},
) {
  const queryResponses = (options.queryResponses ?? []).map(toResponse);
  const queries: SupabaseQueryRecord[] = [];
  const rpc = vi.fn(async () => toResponse(options.rpcResponse));
  const from = vi.fn((table: string) => {
    const response = queryResponses.shift() ?? toResponse();
    const record: SupabaseQueryRecord = {
      calls: [],
      response,
      table,
    };

    queries.push(record);

    return createQueryMock(record, options.beforeQueryResponse);
  });

  return {
    client: { from, rpc },
    from,
    queries,
    queueQueryResponse(response: Partial<SupabaseMockResponse>) {
      queryResponses.push(toResponse(response));
    },
    rpc,
  };
}
