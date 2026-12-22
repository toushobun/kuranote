import { vi } from "vitest";

export const routerMock = {
  push: vi.fn(),
  replace: vi.fn(),
  back: vi.fn(),
  forward: vi.fn(),
  refresh: vi.fn(),
  prefetch: vi.fn(),
};
export function useRouter() {
  return routerMock;
}

/** 当前网址（#1279：记录页的 returnTo、列表行链接）；测试可改写 searchParams。 */
export const navigationLocationMock = {
  pathname: "/transactions",
  searchParams: new URLSearchParams(),
};
export function usePathname() {
  return navigationLocationMock.pathname;
}
export function useSearchParams() {
  return navigationLocationMock.searchParams;
}
