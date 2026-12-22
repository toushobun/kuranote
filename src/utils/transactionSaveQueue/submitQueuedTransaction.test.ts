import { afterEach, describe, expect, it, vi } from "vitest";

import { submitQueuedTransaction } from "./submitQueuedTransaction";

const submission = {
  fields: [["note", "午饭"]] as [string, string][],
  ledgerId: "00000000-0000-4000-8000-000000000100",
  operation: "create" as const,
  requestId: "00000000-0000-4000-8000-000000000001",
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("submitQueuedTransaction", () => {
  it("以 JSON 发给上传接口并返回结果，不跟随跳转", async () => {
    const fetchMock = vi.fn(async () =>
      Response.json({ status: "applied", transactionRecordId: "record-1" }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(submitQueuedTransaction(submission)).resolves.toEqual({
      status: "applied",
      transactionRecordId: "record-1",
    });
    expect(fetchMock).toHaveBeenCalledWith("/api/transactions/queued", {
      body: JSON.stringify(submission),
      headers: { "content-type": "application/json" },
      method: "POST",
      redirect: "manual",
    });
  });

  it("拿不到结果（服务器出错、登录过期被转走）时抛错，交给队列重试", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 500 })),
    );
    await expect(submitQueuedTransaction(submission)).rejects.toThrow();
  });
});
