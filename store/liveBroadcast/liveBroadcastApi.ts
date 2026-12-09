/* eslint-disable @typescript-eslint/no-explicit-any */
import { createApi } from "@reduxjs/toolkit/query/react";
import { axiosBaseQuery } from "../base/axiosBaseQuery";
import {
  type ILiveBroadcast,
  type ILiveBroadcastPayload,
  emptyLiveBroadcast,
} from "@/types/liveBroadcast";

function asBool(value: unknown): boolean {
  if (value === true || value === 1 || value === "1") return true;
  return false;
}

function asTime(value: unknown): string {
  const raw = String(value ?? "").trim();
  const match = /^(\d{2}):(\d{2})/.exec(raw);
  return match ? `${match[1]}:${match[2]}` : "";
}

function normalizeLiveBroadcast(raw: any): ILiveBroadcast {
  if (!raw || typeof raw !== "object") return emptyLiveBroadcast();
  return {
    youtube_url: String(raw.youtube_url ?? raw.youtubeUrl ?? "").trim(),
    description: String(raw.description ?? ""),
    broadcast_date: String(raw.broadcast_date ?? raw.broadcastDate ?? "").slice(
      0,
      10,
    ),
    start_time: asTime(raw.start_time ?? raw.startTime),
    is_visible: asBool(raw.is_visible ?? raw.isVisible),
  };
}

function pickBroadcast(response: any): any {
  const data = response?.data ?? response;
  if (!data || typeof data !== "object") return null;
  return (
    data.live_broadcast ??
    data.liveBroadcast ??
    data.broadcast ??
    (data.youtube_url || data.youtubeUrl ? data : null)
  );
}

export const liveBroadcastApi = createApi({
  reducerPath: "liveBroadcastApi",
  baseQuery: axiosBaseQuery(),
  tagTypes: ["LiveBroadcast"],
  endpoints: (builder) => ({
    getLiveBroadcast: builder.query<ILiveBroadcast, void>({
      query: () => ({
        url: "/live-broadcast",
        method: "get",
      }),
      transformResponse: (response: any) =>
        normalizeLiveBroadcast(pickBroadcast(response)),
      providesTags: ["LiveBroadcast"],
    }),

    updateLiveBroadcast: builder.mutation<
      { message: string; broadcast: ILiveBroadcast },
      ILiveBroadcastPayload
    >({
      query: (broadcast) => ({
        url: "/live-broadcast",
        method: "put",
        data: {
          youtube_url: broadcast.youtube_url,
          description: broadcast.description,
          broadcast_date: broadcast.broadcast_date,
          start_time: broadcast.start_time,
          is_visible: broadcast.is_visible,
        },
      }),
      transformResponse: (response: any) => ({
        message: String(response?.message ?? response?.data?.message ?? ""),
        broadcast: normalizeLiveBroadcast(pickBroadcast(response)),
      }),
      invalidatesTags: ["LiveBroadcast"],
    }),
  }),
});

export const { useGetLiveBroadcastQuery, useUpdateLiveBroadcastMutation } =
  liveBroadcastApi;
