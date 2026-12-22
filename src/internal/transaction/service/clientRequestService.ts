import type { ClientRequestRepository } from "internal/transaction/repository/clientRequestRepository";

export interface ClientRequestService {
  /** 后台上传重发前确认这次保存是否已经写入，已写入时返回记录 ID。 */
  findAppliedRecordId(requestId: string): Promise<string | null>;
}

type ClientRequestServiceDependencies = {
  clientRequestRepository: ClientRequestRepository;
};

export function createClientRequestService({
  clientRequestRepository,
}: ClientRequestServiceDependencies): ClientRequestService {
  return {
    findAppliedRecordId: (requestId) =>
      clientRequestRepository.findAppliedRecordId(requestId),
  };
}
