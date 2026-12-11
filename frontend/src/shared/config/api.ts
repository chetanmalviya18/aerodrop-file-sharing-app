import axios from "axios";

export const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() ||
  "http://localhost:2000/api";

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
});

export interface IceConfigResponse {
  iceServers: RTCIceServer[];
  maxFileSizeBytes: number;
}

export async function fetchIceServers(): Promise<RTCIceServer[]> {
  const res = await api.get<IceConfigResponse>("/ice-config");
  return res.data.iceServers;
}
