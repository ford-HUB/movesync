import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { ApiError, errorMessage } from "@/lib/api/api-error";

import type { RouteDetail, RouteFilters } from "../schemas/route-schemas";
import { routesService } from "../services/routes-service";

export const routeKeys = {
  all: ["routes"] as const,
  lists: () => [...routeKeys.all, "list"] as const,
  list: (filters: RouteFilters) => [...routeKeys.lists(), filters] as const,
  detail: (id: string) => [...routeKeys.all, "detail", id] as const,
};

export const useRoutes = (filters: RouteFilters) =>
  useQuery({ queryKey: routeKeys.list(filters), queryFn: () => routesService.list(filters), placeholderData: keepPreviousData });

export const useRouteDetail = (id: string) =>
  useQuery({ queryKey: routeKeys.detail(id), queryFn: () => routesService.detail(id) });

export function useRouteMutation<TInput>(mutationFn: (input: TInput) => Promise<RouteDetail>, successMessage: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (route) => {
      queryClient.setQueryData(routeKeys.detail(route.id), route);
      void queryClient.invalidateQueries({ queryKey: routeKeys.lists() });
      toast.success(successMessage);
    },
    onError: (error) => {
      if (!(error instanceof ApiError && error.status === 400)) toast.error(errorMessage(error));
    },
  });
}
