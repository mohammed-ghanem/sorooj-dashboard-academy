export interface ILiveBroadcast {
  youtube_url: string;
  description: string;
  broadcast_date: string;
  start_time: string;
  is_visible: boolean;
}

export function emptyLiveBroadcast(): ILiveBroadcast {
  return {
    youtube_url: "",
    description: "",
    broadcast_date: "",
    start_time: "",
    is_visible: false,
  };
}

export type ILiveBroadcastPayload = {
  youtube_url: string | null;
  description: string | null;
  broadcast_date: string | null;
  start_time: string | null;
  is_visible: boolean | null;
};

export function clearedLiveBroadcastPayload(): ILiveBroadcastPayload {
  return {
    youtube_url: null,
    description: null,
    broadcast_date: null,
    start_time: null,
    is_visible: null,
  };
}
